/**
 * Idempotent PDF → JSON / WebP / MiniSearch ingest for the F-150 manual PWA.
 *
 * Usage:
 *   pnpm ingest
 *   pnpm ingest -- --only=owners --skip-images
 *   pnpm ingest -- --only=owners --pages=1-20
 */
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VEHICLE } from "../data/vehicle";
import { buildHeadingTree } from "./lib/headings";
import { renderPagesToWebp } from "./lib/images";
import { buildOutlineTree, countNodes, formatTreePreview } from "./lib/outline";
import { openPdf } from "./lib/pdf";
import { buildSearchIndexJson } from "./lib/search-index";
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
  let pageRange: IngestOptions["pageRange"];

  for (const arg of argv) {
    if (arg === "--") continue;
    if (arg === "--skip-images") skipImages = true;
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
    pageRange,
    outDir: path.join(ROOT, "public", "content"),
    pdfDir: path.join(ROOT, "content", "pdfs"),
  };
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
      end: opts.pageRange?.end ?? (id === "owners" && !opts.pageRange ? undefined : doc.numPages),
      // For owners without --pages, render all (long). Prefer --skip-images for tree review.
    });
    console.log(`  Wrote ${written} new WebP page(s)`);
  } else {
    console.log(`  Skipping images (--skip-images)`);
  }

  console.log(`  Nodes: ${countNodes(tree)}`);
  return tree;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await mkdir(opts.outDir, { recursive: true });

  const sources: SourcePdfId[] =
    opts.only === "all" ? ["owners", "towing", "spec"] : [opts.only as SourcePdfId];

  const allTrees: ManualNode[] = [];
  for (const id of sources) {
    const tree = await ingestSource(id, opts);
    allTrees.push(...tree);
  }

  const manualPath = path.join(opts.outDir, "manual.json");
  await writeFile(manualPath, JSON.stringify(allTrees, null, 2));
  console.log(`\nWrote ${path.relative(ROOT, manualPath)}`);

  const vehiclePath = path.join(opts.outDir, "vehicle.json");
  await writeFile(
    vehiclePath,
    JSON.stringify(
      {
        ...VEHICLE,
        generatedAt: new Date().toISOString(),
        notes: [
          "Profile is locked to this VIN. Manual UI defaults to 5.0L sections.",
          "Trim (XLT Sport), 6.5 ft bed and LPG are owner-confirmed (not all encoded in VIN).",
        ],
      },
      null,
      2,
    ),
  );
  console.log(`Wrote ${path.relative(ROOT, vehiclePath)}`);

  const index = buildSearchIndexJson(allTrees);
  const indexPath = path.join(opts.outDir, "search-index.json");
  await writeFile(indexPath, JSON.stringify(index));
  console.log(`Wrote ${path.relative(ROOT, indexPath)}`);

  const preview = formatTreePreview(allTrees);
  const previewPath = path.join(ROOT, "content", "tree-preview.txt");
  await mkdir(path.dirname(previewPath), { recursive: true });
  await writeFile(
    previewPath,
    `# F-150 manual tree preview\n# VIN ${VEHICLE.vin} · ${VEHICLE.displayName}\n# Generated ${new Date().toISOString()}\n# Sources: ${sources.join(", ")}\n# Engine filter default: ${VEHICLE.engine.filterKey}\n\n${preview}\n`,
  );
  console.log(`Wrote ${path.relative(ROOT, previewPath)}`);

  // Print a compact top-level summary to stdout for review.
  console.log("\n======== TREE SUMMARY (top-level) ========");
  for (const n of allTrees) {
    const childCount = n.children.length;
    console.log(
      `- ${n.title}  [${n.sourcePdf}]  p.${n.pageStart}–${n.pageEnd}  (${childCount} children)`,
    );
  }
  console.log("==========================================");
  console.log(`Full tree: content/tree-preview.txt`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
