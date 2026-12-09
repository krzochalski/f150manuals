import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import sharp from "sharp";
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { SourcePdfId } from "./types";

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Render PDF pages to WebP (~1200px wide, quality ~70) for Spark transfer budget.
 * Idempotent: skips pages that already exist unless force=true.
 */
export async function renderPagesToWebp(
  doc: PDFDocumentProxy,
  sourcePdf: SourcePdfId,
  outRoot: string,
  opts: { start?: number; end?: number; force?: boolean; maxWidth?: number; quality?: number } = {},
): Promise<number> {
  const maxWidth = opts.maxWidth ?? 1200;
  const quality = opts.quality ?? 70;
  const start = opts.start ?? 1;
  const end = opts.end ?? doc.numPages;
  const dir = path.join(outRoot, "pages", sourcePdf);
  await mkdir(dir, { recursive: true });

  let written = 0;
  for (let pageNum = start; pageNum <= end; pageNum++) {
    const dest = path.join(dir, `${pageNum}.webp`);
    if (!opts.force && (await exists(dest))) continue;

    const page = await doc.getPage(pageNum);
    const base = page.getViewport({ scale: 1 });
    const scale = maxWidth / base.width;
    const viewport = page.getViewport({ scale });

    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    // pdf.js expects a canvas-like context; napi-rs canvas is compatible enough.
    await page.render({
      canvasContext: ctx as unknown as CanvasRenderingContext2D,
      viewport,
      // @ts-expect-error pdfjs types expect canvas factory in some builds
      canvas,
    }).promise;

    const png = canvas.toBuffer("image/png");
    const webp = await sharp(png).webp({ quality }).toBuffer();
    await writeFile(dest, webp);
    written++;
    if (pageNum % 25 === 0 || pageNum === end) {
      console.log(`    ${sourcePdf}: rendered page ${pageNum}/${end}`);
    }
  }
  return written;
}
