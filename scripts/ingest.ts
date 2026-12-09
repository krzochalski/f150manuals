/**
 * Idempotent PDF → JSON / WebP / MiniSearch ingest for the F-150 manual PWA.
 *
 * Usage:
 *   pnpm ingest
 *   pnpm ingest -- --only=owners --skip-images
 *   pnpm ingest -- --only=owners --skip-figures
 *   pnpm ingest -- --only=owners --force-figures
 *   pnpm ingest -- --only=owners --pages=1-20
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VEHICLE } from "../data/vehicle";
import {
  buildQuickRefJson,
  extractTowingRows,
  extractWarningLights,
  mergeTreesBySource,
} from "./lib/extractors";
import {
  applyFigureSrcs,
  extractFigureCrops,
  injectUnlinkedFigures,
} from "./lib/figures";
import { buildHeadingTree } from "./lib/headings";
import { renderPagesToWebp } from "./lib/images";
import { buildOutlineTree, countNodes, formatTreePreview } from "./lib/outline";
import { openPdf, extractPageText } from "./lib/pdf";
import { buildSearchIndexJson } from "./lib/search-index";
import {
  attachStructuredContent,
  contentCoverageStats,
} from "./lib/structure-text";
import type { IngestOptions, ManualNode, SourcePdfId } from "./lib/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const PDFS: Record<SourcePdfId, { file: string; label: string }> = {
  owners: { file: "2023-f-150.pdf", label: "2023 F-150 Owner's Manual" },
  towing: {
    file: "2023_Ford F-150_Towing Info_r2_Jun23.pdf",
    label: "2023 F-150 Towing Guide",
  },
  spec: {
    file: "f150-2023-spec-sheet-publishable-file.pdf",
    label: "2023 F-150 Spec Sheet (Australian spec, metric)",
  },
};

function parseArgs(argv: string[]): IngestOptions {
  let only: IngestOptions["only"] = "all";
  let skipImages = false;
  let skipFigures = false;
  let forceFigures = false;
  let pageRange: IngestOptions["pageRange"];

  for (const arg of argv) {
    if (arg === "--") continue;
    if (arg === "--skip-images") skipImages = true;
    else if (arg === "--skip-figures") skipFigures = true;
    else if (arg === "--force-figures") forceFigures = true;
    else if (arg.startsWith("--only=")) {
      const v = arg.slice("--only=".length) as SourcePdfId | "all";
      only = v;
    } else if (arg.startsWith("--pages=")) {
      const [a, b] = arg.slice("--pages=".length).split("-").map(Number);
      if (a && b) pageRange = { start: a, end: b };
    }
  }

  return {
    only,
    skipImages,
    skipFigures,
    forceFigures,
    pageRange,
    outDir: path.join(ROOT, "public", "content"),
    pdfDir: path.join(ROOT, "content", "pdfs"),
  };
}

async function loadExistingManual(outDir: string): Promise<ManualNode[]> {
  try {
    const raw = await readFile(path.join(outDir, "manual.json"), "utf8");
    return JSON.parse(raw) as ManualNode[];
  } catch {
    return [];
  }
}

async function ingestSource(
  id: SourcePdfId,
  opts: IngestOptions,
): Promise<ManualNode[]> {
  const meta = PDFS[id];
  const pdfPath = path.join(opts.pdfDir, meta.file);
  console.log(`\n▶ ${meta.label}`);
  console.log(`  PDF: ${pdfPath}`);

  const doc = await openPdf(pdfPath);
  console.log(`  Pages: ${doc.numPages}`);

  let tree: ManualNode[];
  if (id === "owners") {
    tree = await buildOutlineTree(doc, id);
  } else {
    tree = await buildHeadingTree(doc, id, meta.label);
    // Towing/spec: structure page text into content.blocks for reflow + figures
    console.log(`  Structuring reflow content…`);
    const cache = new Map<number, string>();
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      cache.set(p, await extractPageText(page));
    }
    attachStructuredContent(tree, cache);
  }

  const pdfOutDir = path.join(opts.outDir, "pdfs");
  await mkdir(pdfOutDir, { recursive: true });
  const pdfOut = path.join(pdfOutDir, meta.file);
  await copyFile(pdfPath, pdfOut);
  console.log(`  Copied PDF → ${path.relative(ROOT, pdfOut)}`);

  if (!opts.skipImages) {
    console.log(`  Rendering WebP pages…`);
    const written = await renderPagesToWebp(doc, id, opts.outDir, {
      start: opts.pageRange?.start,
      end: opts.pageRange?.end,
    });
    console.log(`  Wrote ${written} new WebP page(s)`);
  } else {
    console.log(`  Skipping images (--skip-images)`);
  }

  if (!opts.skipFigures) {
    console.log(`  Extracting cropped figures (all images)…`);
    const crops = await extractFigureCrops(doc, id, opts.outDir, {
      force: opts.forceFigures,
    });
    const linked = applyFigureSrcs(tree, crops);
    const injected = injectUnlinkedFigures(tree, crops);
    await writeFile(
      path.join(opts.outDir, `figures-${id}.json`),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          sourcePdf: id,
          count: crops.length,
          linked,
          injected,
          withArtId: crops.filter((c) => c.artId).length,
          orphanImages: crops.filter((c) => !c.artId).length,
          items: crops,
        },
        null,
        2,
      ),
    );
    console.log(
      `  Figures: ${crops.length} crops (${crops.filter((c) => c.artId).length} art, ${crops.filter((c) => !c.artId).length} orphan), ${linked} linked, ${injected} injected`,
    );
  } else {
    console.log(`  Skipping figures (--skip-figures)`);
  }

  console.log(`  Nodes: ${countNodes(tree)}`);
  return tree;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await mkdir(opts.outDir, { recursive: true });

  const sources: SourcePdfId[] =
    opts.only === "all" ? ["owners", "towing", "spec"] : [opts.only as SourcePdfId];

  const incoming: ManualNode[] = [];
  for (const id of sources) {
    incoming.push(...(await ingestSource(id, opts)));
  }

  const existing = opts.only === "all" ? [] : await loadExistingManual(opts.outDir);
  const allTrees =
    opts.only === "all"
      ? incoming
      : mergeTreesBySource(existing, incoming, sources);

  const manualPath = path.join(opts.outDir, "manual.json");
  await writeFile(manualPath, JSON.stringify(allTrees, null, 2));
  console.log(`\nWrote ${path.relative(ROOT, manualPath)} (${allTrees.length} roots)`);

  const { vin: _vin, ...publicVehicle } = VEHICLE;
  await writeFile(
    path.join(opts.outDir, "vehicle.json"),
    JSON.stringify(
      {
        ...publicVehicle,
        generatedAt: new Date().toISOString(),
        notes: [
          "Profile is locked to this truck. Manual UI defaults to 5.0L sections.",
          "Trim (XLT Sport), 6.5 ft bed and LPG are owner-confirmed.",
        ],
      },
      null,
      2,
    ),
  );

  await writeFile(
    path.join(opts.outDir, "quick-ref.json"),
    JSON.stringify(buildQuickRefJson(), null, 2),
  );

  const towingRows = extractTowingRows(allTrees);
  await writeFile(
    path.join(opts.outDir, "towing.json"),
    JSON.stringify(
      {
        match: {
          engine: VEHICLE.engine.label,
          cab: VEHICLE.cab,
          drive: VEHICLE.drive,
          bedLengthFt: VEHICLE.bedLengthFt,
          wheelbaseIn: VEHICLE.wheelbaseIn,
        },
        rows: towingRows,
      },
      null,
      2,
    ),
  );

  const lights = extractWarningLights(allTrees);
  await writeFile(
    path.join(opts.outDir, "warning-lights.json"),
    JSON.stringify({ items: lights }, null, 2),
  );

  // Spec sheet note file
  const specNodes = allTrees.filter((n) => n.sourcePdf === "spec");
  await writeFile(
    path.join(opts.outDir, "spec-sheet.json"),
    JSON.stringify(
      {
        label: "Australian spec, metric",
        disclaimer:
          "RHD market document — use for dimensions and weights only; not for US equipment lists.",
        nodes: specNodes,
      },
      null,
      2,
    ),
  );

  const index = buildSearchIndexJson(allTrees);
  await writeFile(path.join(opts.outDir, "search-index.json"), JSON.stringify(index));

  const preview = formatTreePreview(allTrees);
  await writeFile(
    path.join(ROOT, "content", "tree-preview.txt"),
    `# F-150 manual tree preview\n# ${VEHICLE.displayName}\n# Generated ${new Date().toISOString()}\n# Sources present: ${[...new Set(allTrees.map((n) => n.sourcePdf))].join(", ")}\n\n${preview}\n`,
  );

  const ownersRoots = allTrees.filter((n) => n.sourcePdf === "owners");
  const coverage = contentCoverageStats(ownersRoots);
  const missingPages: number[] = [];
  for (let p = 1; p <= 786; p++) {
    if (!coverage.pagesCovered.has(p)) missingPages.push(p);
  }
  const coverageReport = {
    generatedAt: new Date().toISOString(),
    ownersNodes: coverage.nodes,
    withContent: coverage.withContent,
    emptyLeaves: coverage.emptyLeaves,
    figuresOnly: coverage.figuresOnly,
    blockCounts: coverage.blockCounts,
    pagesCovered: coverage.pagesCovered.size,
    pagesExpected: 786,
    missingPages: missingPages.slice(0, 50),
    missingPageCount: missingPages.length,
  };
  await writeFile(
    path.join(opts.outDir, "content-coverage.json"),
    JSON.stringify(coverageReport, null, 2),
  );

  // Combined figure index across sources
  const figureSummaries: object[] = [];
  for (const id of ["owners", "towing", "spec"] as SourcePdfId[]) {
    try {
      const raw = await readFile(path.join(opts.outDir, `figures-${id}.json`), "utf8");
      figureSummaries.push(JSON.parse(raw));
    } catch {
      /* missing source ok */
    }
  }
  if (figureSummaries.length) {
    await writeFile(
      path.join(opts.outDir, "figures.json"),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          sources: figureSummaries,
        },
        null,
        2,
      ),
    );
  }

  console.log(`Wrote quick-ref.json, towing.json (${towingRows.length} rows), warning-lights.json (${lights.length}), search-index.json`);
  console.log(
    `Owners coverage: ${coverage.pagesCovered.size}/786 pages, ${coverage.withContent}/${coverage.nodes} structured, missing ${missingPages.length}`,
  );
  console.log("\n======== TREE SUMMARY (top-level) ========");
  for (const n of allTrees) {
    console.log(
      `- ${n.title}  [${n.sourcePdf}]  p.${n.pageStart}–${n.pageEnd}  (${n.children.length} children)`,
    );
  }
  console.log("==========================================");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
