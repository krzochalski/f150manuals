import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { detectEngineFilter, slugify, uniqueSlug } from "./slug";
import { extractPageText, resolvePageIndex } from "./pdf";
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

async function fillTexts(
  doc: PDFDocumentProxy,
  nodes: ManualNode[],
  pageTextCache: Map<number, string>,
): Promise<void> {
  async function textForRange(start: number, end: number): Promise<string> {
    const chunks: string[] = [];
    for (let p = start; p <= end; p++) {
      if (!pageTextCache.has(p)) {
        const page = await doc.getPage(p);
        pageTextCache.set(p, await extractPageText(page));
      }
      const t = pageTextCache.get(p);
      if (t) chunks.push(t);
    }
    return chunks.join("\n\n").trim();
  }

  async function walk(list: ManualNode[]) {
    for (const n of list) {
      // Leaf-ish: own pages minus overlapping child starts handled by pageEnd already.
      n.text = await textForRange(n.pageStart, n.pageEnd);
      if (n.children.length) await walk(n.children);
    }
  }
  await walk(nodes);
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
  const cache = new Map<number, string>();
  console.log(`  Extracting text for ${withEnds.length} outline nodes…`);
  await fillTexts(doc, tree, cache);
  return tree;
}

export function formatTreePreview(nodes: ManualNode[], depth = 0): string {
  const lines: string[] = [];
  for (const n of nodes) {
    const eng = n.engineFilter ? ` [${n.engineFilter}]` : "";
    lines.push(
      `${"  ".repeat(depth)}- ${n.title} (p.${n.pageStart}–${n.pageEnd})${eng}`,
    );
    if (n.children.length) lines.push(formatTreePreview(n.children, depth + 1));
  }
  return lines.join("\n");
}

export function countNodes(nodes: ManualNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countNodes(n.children), 0);
}
