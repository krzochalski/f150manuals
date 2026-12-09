import { readFileSync } from "node:fs";
import {
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";

export async function openPdf(path: string): Promise<PDFDocumentProxy> {
  const data = new Uint8Array(readFileSync(path));
  return getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
}

export async function resolvePageIndex(
  doc: PDFDocumentProxy,
  dest: unknown,
): Promise<number | null> {
  try {
    let explicit: any = dest;
    if (typeof dest === "string") {
      explicit = await doc.getDestination(dest);
    }
    if (!Array.isArray(explicit) || !explicit[0]) return null;
    const ref = explicit[0];
    if (typeof ref === "object" && ref !== null) {
      return await doc.getPageIndex(ref);
    }
    if (typeof ref === "number") return ref;
    return null;
  } catch {
    return null;
  }
}

export async function extractPageText(page: PDFPageProxy): Promise<string> {
  const content = await page.getTextContent();
  const parts: string[] = [];
  let lastY: number | null = null;
  for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
    if (!item.str) continue;
    const y = item.transform?.[5];
    if (lastY !== null && y !== undefined && Math.abs(lastY - y) > 2) {
      parts.push("\n");
    } else if (parts.length && !parts[parts.length - 1]!.endsWith("\n")) {
      parts.push(" ");
    }
    parts.push(item.str);
    if (y !== undefined) lastY = y;
  }
  return parts.join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export interface TextItemWithStyle {
  str: string;
  fontHeight: number;
  y: number;
}

export async function extractStyledTextItems(
  page: PDFPageProxy,
): Promise<TextItemWithStyle[]> {
  const content = await page.getTextContent();
  const out: TextItemWithStyle[] = [];
  for (const item of content.items as Array<{
    str?: string;
    transform?: number[];
    height?: number;
  }>) {
    if (!item.str?.trim()) continue;
    const fontHeight =
      item.height ||
      (item.transform ? Math.hypot(item.transform[2] ?? 0, item.transform[3] ?? 0) : 0);
    out.push({
      str: item.str,
      fontHeight,
      y: item.transform?.[5] ?? 0,
    });
  }
  return out;
}
