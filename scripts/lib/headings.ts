import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractPageText, extractStyledTextItems } from "./pdf";
import { detectEngineFilter, slugify, uniqueSlug } from "./slug";
import type { ManualNode, SourcePdfId } from "./types";

interface HeadingHit {
  title: string;
  pageIndex: number; // 0-based
}

/**
 * Detect section headings by font size outliers on each page.
 * Used for towing + AU spec PDFs that lack a useful outline.
 */
export async function detectHeadingsByFontSize(
  doc: PDFDocumentProxy,
): Promise<HeadingHit[]> {
  const hits: HeadingHit[] = [];
  const seen = new Set<string>();

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const items = await extractStyledTextItems(page);
    if (!items.length) continue;

    const heights = items.map((it) => it.fontHeight).filter((h) => h > 0);
    if (!heights.length) continue;
    heights.sort((a, b) => a - b);
    const median = heights[Math.floor(heights.length / 2)] ?? 10;
    const threshold = Math.max(median * 1.35, median + 1.5);

    // Group large-font runs on the same line (similar y).
    const large = items.filter((it) => it.fontHeight >= threshold);
    large.sort((a, b) => b.y - a.y || a.str.localeCompare(b.str));

    const lines: { y: number; parts: string[] }[] = [];
    for (const it of large) {
      const line = lines.find((l) => Math.abs(l.y - it.y) < 2);
      if (line) line.parts.push(it.str);
      else lines.push({ y: it.y, parts: [it.str] });
    }

    for (const line of lines) {
      const title = line.parts.join(" ").replace(/\s+/g, " ").trim();
      if (title.length < 4 || title.length > 120) continue;
      if (/^\d+$/.test(title)) continue;
      const key = `${i}:${title.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ title, pageIndex: i - 1 });
    }
  }

  return hits;
}

export async function buildHeadingTree(
  doc: PDFDocumentProxy,
  sourcePdf: SourcePdfId,
  chapterTitle: string,
): Promise<ManualNode[]> {
  const used = new Set<string>();
  const chapterSlug = uniqueSlug(slugify(chapterTitle), used);
  const headings = await detectHeadingsByFontSize(doc);

  const children: ManualNode[] = [];
  for (let i = 0; i < headings.length; i++) {
    const h = headings[i]!;
    const next = headings[i + 1];
    const pageStart = h.pageIndex + 1;
    const pageEnd = next ? next.pageIndex : doc.numPages;
    const slug = uniqueSlug(slugify(h.title), used);

    const chunks: string[] = [];
    for (let p = pageStart; p <= pageEnd; p++) {
      const page = await doc.getPage(p);
      chunks.push(await extractPageText(page));
    }

    children.push({
      id: `${sourcePdf}:${slug}`,
      title: h.title,
      slug,
      path: `${chapterSlug}/${slug}`,
      sourcePdf,
      pageStart,
      pageEnd,
      text: chunks.join("\n\n").trim(),
      children: [],
      engineFilter: detectEngineFilter(h.title),
    });
  }

  // Whole-doc fallback text if no headings found.
  if (!children.length) {
    const chunks: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      chunks.push(await extractPageText(page));
    }
    children.push({
      id: `${sourcePdf}:full`,
      title: chapterTitle,
      slug: "full",
      path: `${chapterSlug}/full`,
      sourcePdf,
      pageStart: 1,
      pageEnd: doc.numPages,
      text: chunks.join("\n\n").trim(),
      children: [],
    });
  }

  return [
    {
      id: `${sourcePdf}:${chapterSlug}`,
      title: chapterTitle,
      slug: chapterSlug,
      path: chapterSlug,
      sourcePdf,
      pageStart: 1,
      pageEnd: doc.numPages,
      text: "",
      children,
    },
  ];
}
