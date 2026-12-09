import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { detectEngineFilter, slugify, uniqueSlug } from "./slug";
import { extractPageText, resolvePageIndex } from "./pdf";
import {
  attachStructuredContent,
  buildPagePathIndex,
  contentCoverageStats,
  resolveCrossRefs,
} from "./structure-text";
import type { ManualNode, SourcePdfId } from "./types";

interface OutlineItem {
  title: string;
  dest: unknown;
  items?: OutlineItem[];
}

interface FlatOutline {
  title: string;
  pageIndex: number; // 0-based
  depth: number;
  engineFilter: string | null;
}

async function flattenOutline(
  doc: PDFDocumentProxy,
  items: OutlineItem[] | null | undefined,
  depth = 0,
  out: FlatOutline[] = [],
): Promise<FlatOutline[]> {
  if (!items?.length) return out;
  for (const item of items) {
    const title = (item.title ?? "").replace(/\s+/g, " ").trim();
    if (!title) continue;
    const pageIndex = await resolvePageIndex(doc, item.dest);
    if (pageIndex === null) {
      // Still walk children; some parents may lack dests.
      await flattenOutline(doc, item.items, depth + 1, out);
      continue;
    }
    out.push({
      title,
      pageIndex,
      depth,
      engineFilter: detectEngineFilter(title),
    });
    await flattenOutline(doc, item.items, depth + 1, out);
  }
  return out;
}

function assignPageEnds(
  flat: FlatOutline[],
  numPages: number,
): Array<FlatOutline & { pageEnd: number }> {
  return flat.map((node, i) => {
    // End at the page before the next bookmark at the same or shallower depth
    // (not the next child, which usually shares this node's start page).
    let pageEnd = numPages - 1;
    for (let j = i + 1; j < flat.length; j++) {
      const candidate = flat[j]!;
      if (candidate.depth <= node.depth) {
        pageEnd = Math.max(node.pageIndex, candidate.pageIndex - 1);
        break;
      }
    }
    return { ...node, pageEnd };
  });
}

function buildTree(
  flat: Array<FlatOutline & { pageEnd: number }>,
  sourcePdf: SourcePdfId,
  usedSlugs: Set<string>,
): ManualNode[] {
  const roots: ManualNode[] = [];
  const stack: ManualNode[] = [];

  for (const item of flat) {
    const slug = uniqueSlug(slugify(item.title), usedSlugs);
    const node: ManualNode = {
      id: `${sourcePdf}:${slug}`,
      title: item.title,
      slug,
      path: "", // filled below
      sourcePdf,
      pageStart: item.pageIndex + 1,
      pageEnd: item.pageEnd + 1,
      text: "",
      children: [],
      engineFilter: item.engineFilter,
    };

    while (stack.length > item.depth) stack.pop();
    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1]!.children.push(node);
    }
    stack.push(node);
  }

  function assignPaths(nodes: ManualNode[], parentPath: string) {
    for (const n of nodes) {
      n.path = parentPath ? `${parentPath}/${n.slug}` : n.slug;
      assignPaths(n.children, n.path);
    }
  }
  assignPaths(roots, "");
  return roots;
}

async function loadPageTextCache(
  doc: PDFDocumentProxy,
  start: number,
  end: number,
  cache: Map<number, string>,
): Promise<void> {
  for (let p = start; p <= end; p++) {
    if (cache.has(p)) continue;
    const page = await doc.getPage(p);
    cache.set(p, await extractPageText(page));
  }
}

/**
 * Synthetic Front Matter root covering PDF pages 1–24 (no outline bookmarks).
 */
export function buildFrontMatterNode(
  sourcePdf: SourcePdfId,
  usedSlugs: Set<string>,
  firstContentPage: number,
): ManualNode {
  const end = Math.max(1, firstContentPage - 1);
  const coverEnd = Math.min(2, end);
  const contentsEnd = Math.min(20, end);

  const childrenDef: Array<{ title: string; start: number; end: number }> = [];
  if (end >= 1) {
    childrenDef.push({ title: "Cover", start: 1, end: coverEnd });
  }
  if (end > coverEnd) {
    childrenDef.push({
      title: "Table of Contents",
      start: coverEnd + 1,
      end: Math.max(coverEnd + 1, contentsEnd),
    });
  }
  if (end > contentsEnd) {
    childrenDef.push({
      title: "Copyright and Publication Info",
      start: contentsEnd + 1,
      end,
    });
  }

  const rootSlug = uniqueSlug("front-matter", usedSlugs);
  const children: ManualNode[] = childrenDef.map((c) => {
    const slug = uniqueSlug(slugify(c.title), usedSlugs);
    return {
      id: `${sourcePdf}:${slug}`,
      title: c.title,
      slug,
      path: `${rootSlug}/${slug}`,
      sourcePdf,
      pageStart: c.start,
      pageEnd: c.end,
      text: "",
      children: [],
    };
  });

  return {
    id: `${sourcePdf}:${rootSlug}`,
    title: "Front Matter",
    slug: rootSlug,
    path: rootSlug,
    sourcePdf,
    pageStart: 1,
    pageEnd: end,
    text: "",
    children,
  };
}

export async function buildOutlineTree(
  doc: PDFDocumentProxy,
  sourcePdf: SourcePdfId,
): Promise<ManualNode[]> {
  const outline = (await doc.getOutline()) as OutlineItem[] | null;
  const flat = await flattenOutline(doc, outline);
  // Drop TOC / copyright noise at the very start if they point to early pages without content value
  const cleaned = flat.filter((f) => {
    const t = f.title.toLowerCase();
    return t !== "table of contents" && !t.startsWith("copyright");
  });
  const withEnds = assignPageEnds(cleaned, doc.numPages);
  const used = new Set<string>();
  const tree = buildTree(withEnds, sourcePdf, used);

  const firstContentPage = tree.reduce(
    (min, n) => Math.min(min, n.pageStart),
    doc.numPages,
  );

  const front = buildFrontMatterNode(sourcePdf, used, firstContentPage);
  const roots = firstContentPage > 1 ? [front, ...tree] : tree;

  const cache = new Map<number, string>();
  console.log(`  Extracting text for pages 1–${doc.numPages}…`);
  await loadPageTextCache(doc, 1, doc.numPages, cache);

  console.log(`  Structuring reflow content for ${countNodes(roots)} nodes…`);
  attachStructuredContent(roots, cache);

  const pageIndex = buildPagePathIndex(roots);
  resolveCrossRefs(roots, pageIndex);

  const stats = contentCoverageStats(roots);
  console.log(
    `  Content: ${stats.withContent}/${stats.nodes} nodes structured, ${stats.emptyLeaves} empty leaves, ${stats.figuresOnly} figures-only`,
  );
  console.log(
    `  Blocks: ${Object.entries(stats.blockCounts)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ")}`,
  );
  console.log(`  Pages covered in tree: ${stats.pagesCovered.size}/${doc.numPages}`);

  return roots;
}

export function formatTreePreview(nodes: ManualNode[], depth = 0): string {
  const lines: string[] = [];
  for (const n of nodes) {
    const eng = n.engineFilter ? ` [${n.engineFilter}]` : "";
    const blocks = n.content?.blocks.length
      ? ` {${n.content.blocks.length} blocks}`
      : "";
    lines.push(
      `${"  ".repeat(depth)}- ${n.title} (p.${n.pageStart}–${n.pageEnd})${eng}${blocks}`,
    );
    if (n.children.length) lines.push(formatTreePreview(n.children, depth + 1));
  }
  return lines.join("\n");
}

export function countNodes(nodes: ManualNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countNodes(n.children), 0);
}
