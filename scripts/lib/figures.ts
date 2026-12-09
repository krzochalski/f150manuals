/**
 * Extract cropped WebPs for every significant PDF image in the manual.
 * - Match to E#### art labels when possible
 * - Keep unmatched images as page-index crops
 * - Ink-bbox fallback for art labels with no raster image
 */
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import sharp from "sharp";
import type { ManualNode, SourcePdfId } from "./types";

type Mat = [number, number, number, number, number, number];

export interface FigureAsset {
  id: string;
  artId?: string;
  page: number;
  src: string;
  width: number;
  height: number;
  method: "image" | "ink";
  /** PDF space (for ordering / inject). */
  x: number;
  y: number;
  w: number;
  h: number;
}

const MIN_IMAGE_SIZE = 16; // PDF units — skip hairlines / bullets

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function multiply(a: Mat, b: Mat): Mat {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

interface ArtLabel {
  id: string;
  x: number;
  y: number;
}

interface ImagePlacement {
  index: number;
  name: string;
  ctm: Mat;
  w: number;
  h: number;
  x: number;
  y: number;
}

async function collectArts(page: PDFPageProxy): Promise<ArtLabel[]> {
  const content = await page.getTextContent();
  const arts: ArtLabel[] = [];
  const seen = new Set<string>();
  for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
    const raw = item.str?.trim() ?? "";
    const m = raw.match(/^E\d{4,}$/i);
    if (!m || !item.transform) continue;
    const id = m[0]!.toUpperCase();
    if (seen.has(id)) continue;
    seen.add(id);
    arts.push({ id, x: item.transform[4]!, y: item.transform[5]! });
  }
  return arts;
}

async function collectImages(page: PDFPageProxy): Promise<ImagePlacement[]> {
  const ops = await page.getOperatorList();
  const stack: Mat[] = [];
  let ctm: Mat = [1, 0, 0, 1, 0, 0];
  const images: ImagePlacement[] = [];
  let index = 0;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i]!;
    const args = ops.argsArray[i] as unknown[];
    if (fn === OPS.save) stack.push([...ctm] as Mat);
    else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
    else if (fn === OPS.transform) ctm = multiply(ctm, args as unknown as Mat);
    else if (fn === OPS.paintImageXObject) {
      const w = Math.abs(ctm[0]);
      const h = Math.abs(ctm[3]);
      if (Math.max(w, h) < MIN_IMAGE_SIZE) continue;
      if (Math.min(w, h) < 3 && Math.max(w, h) < 40) continue;
      // Deduplicate near-identical placements (same bitmap stamped twice)
      const x = ctm[4];
      const y = ctm[5];
      const dup = images.find(
        (im) =>
          Math.abs(im.x - x) < 1.5 &&
          Math.abs(im.y - y) < 1.5 &&
          Math.abs(im.w - w) < 1.5 &&
          Math.abs(im.h - h) < 1.5,
      );
      if (dup) continue;
      images.push({
        index: index++,
        name: String(args[0] ?? ""),
        ctm: [...ctm] as Mat,
        w,
        h,
        x,
        y,
      });
    }
  }
  return images;
}

function matchImageToArt(
  art: ArtLabel,
  images: ImagePlacement[],
  used: Set<number>,
): ImagePlacement | null {
  const scored = images
    .map((im) => {
      if (used.has(im.index)) return null;
      const cx = im.x + im.w / 2;
      const cy = im.y + im.h / 2;
      const dist = Math.hypot(cx - art.x, cy - art.y);
      const verticallyNear = im.y <= art.y + 140 && im.y + im.h >= art.y - 20;
      const horizontallyNear = Math.abs(cx - (art.x + 40)) < 160 || Math.abs(im.x - art.x) < 120;
      if (!verticallyNear || !horizontallyNear || dist > 280) return null;
      const score = dist - Math.max(im.w, im.h) * 0.15;
      return { im, score };
    })
    .filter(Boolean) as Array<{ im: ImagePlacement; score: number }>;
  scored.sort((a, b) => a.score - b.score);
  const best = scored[0];
  if (!best) return null;
  used.add(best.im.index);
  return best.im;
}

function imageCropBox(
  im: ImagePlacement,
  pageWidth: number,
  pageHeight: number,
  scale: number,
  padPx: number,
): { left: number; top: number; width: number; height: number } {
  const corners = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ].map(([x, y]) => {
    const px = im.ctm[0] * x + im.ctm[2] * y + im.ctm[4];
    const py = im.ctm[1] * x + im.ctm[3] * y + im.ctm[5];
    return [px * scale, (pageHeight - py) * scale] as [number, number];
  });
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const left = Math.max(0, Math.floor(Math.min(...xs) - padPx));
  const top = Math.max(0, Math.floor(Math.min(...ys) - padPx));
  const right = Math.min(pageWidth * scale, Math.ceil(Math.max(...xs) + padPx));
  const bottom = Math.min(pageHeight * scale, Math.ceil(Math.max(...ys) + padPx));
  return {
    left,
    top,
    width: Math.max(1, Math.floor(right - left)),
    height: Math.max(1, Math.floor(bottom - top)),
  };
}

function inkCropBox(
  data: Buffer,
  width: number,
  height: number,
  art: ArtLabel,
  neighbors: ArtLabel[],
  pageHeight: number,
  scale: number,
): { left: number; top: number; width: number; height: number } | null {
  const artX = art.x * scale;
  const artY = (pageHeight - art.y) * scale;

  const others = neighbors.filter((n) => n.id !== art.id);
  let maxWpt = 90;
  let maxHpt = 70;
  for (const n of others) {
    const dx = (n.x - art.x) * scale;
    const dy = (art.y - n.y) * scale;
    if (dx > 8 * scale && dx < maxWpt * scale) maxWpt = dx / scale - 4;
    if (dy > 8 * scale && dy < maxHpt * scale) maxHpt = dy / scale - 2;
  }
  maxWpt = Math.max(28, Math.min(110, maxWpt));
  maxHpt = Math.max(22, Math.min(90, maxHpt));

  const searchLeft = Math.max(0, Math.floor(artX - 4 * scale));
  const searchRight = Math.min(width - 1, Math.floor(artX + maxWpt * scale));
  const searchBottom = Math.min(height - 1, Math.floor(artY - 1 * scale));
  const searchTop = Math.max(0, Math.floor(artY - maxHpt * scale));

  let minX = searchRight;
  let minY = searchBottom;
  let maxX = searchLeft;
  let maxY = searchTop;
  let found = false;
  for (let y = searchTop; y <= searchBottom; y++) {
    for (let x = searchLeft; x <= searchRight; x++) {
      const i = (y * width + x) * 4;
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      if (r < 245 || g < 245 || b < 245) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return null;
  const pad = Math.round(2.5 * scale);
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const w = Math.min(width - left, maxX - minX + 1 + pad * 2);
  const h = Math.min(height - top, maxY - minY + 1 + pad * 2);
  if (w < 10 || h < 10) return null;
  if (w > 420 || h > 420) return null;
  return { left, top, width: w, height: h };
}

async function renderPagePng(
  page: PDFPageProxy,
  scale: number,
): Promise<{ png: Buffer; pageWidth: number; pageHeight: number }> {
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const ctx = canvas.getContext("2d");
  await page.render({
    canvasContext: ctx as unknown as CanvasRenderingContext2D,
    viewport,
    // @ts-expect-error napi canvas
    canvas,
  }).promise;
  return {
    png: canvas.toBuffer("image/png"),
    pageWidth: base.width,
    pageHeight: base.height,
  };
}

async function writeCrop(
  dir: string,
  id: string,
  png: Buffer,
  box: { left: number; top: number; width: number; height: number },
  quality: number,
  force: boolean,
): Promise<{ width: number; height: number; wrote: boolean } | null> {
  const dest = path.join(dir, `${id}.webp`);
  if (!force && (await exists(dest))) {
    try {
      const meta = await sharp(dest).metadata();
      return { width: meta.width ?? box.width, height: meta.height ?? box.height, wrote: false };
    } catch {
      /* rewrite */
    }
  }
  try {
    const webp = await sharp(png).extract(box).webp({ quality }).toBuffer();
    const meta = await sharp(webp).metadata();
    await writeFile(dest, webp);
    return { width: meta.width ?? box.width, height: meta.height ?? box.height, wrote: true };
  } catch {
    return null;
  }
}

/** Prefer the embedded bitmap — page-render CTM crops often clip soft edges. */
async function extractRawXObjectWebp(
  page: PDFPageProxy,
  imageName: string,
  quality: number,
  minWidth = 360,
): Promise<Buffer | null> {
  try {
    const objs = page.objs as {
      has: (id: string) => boolean;
      get: (id: string) => {
        width?: number;
        height?: number;
        data?: Uint8Array | Uint8ClampedArray;
      } | null;
    };
    // Must run getOperatorList first (collectImages does). Sync get after has().
    if (!objs.has(imageName)) return null;
    const obj = objs.get(imageName);
    if (!obj?.data || !obj.width || !obj.height) return null;
    const channels = Math.round(obj.data.length / (obj.width * obj.height));
    if (![1, 2, 3, 4].includes(channels)) return null;
    const raw = Buffer.from(
      obj.data.buffer instanceof ArrayBuffer
        ? new Uint8Array(obj.data.buffer, obj.data.byteOffset, obj.data.byteLength)
        : obj.data,
    );
    let pipeline = sharp(raw, {
      raw: {
        width: obj.width,
        height: obj.height,
        channels: channels as 1 | 2 | 3 | 4,
      },
    });
    if (obj.width < minWidth) {
      const scaleUp = minWidth / obj.width;
      pipeline = pipeline.resize({
        width: Math.round(obj.width * scaleUp),
        height: Math.round(obj.height * scaleUp),
        kernel: "lanczos3",
      });
    }
    return pipeline.webp({ quality }).toBuffer();
  } catch {
    return null;
  }
}

async function writeRawOrCrop(
  dir: string,
  id: string,
  page: PDFPageProxy,
  im: ImagePlacement,
  rendered: { png: Buffer; pageWidth: number; pageHeight: number } | null,
  scale: number,
  quality: number,
  force: boolean,
): Promise<{ width: number; height: number; wrote: boolean } | null> {
  const dest = path.join(dir, `${id}.webp`);
  if (!force && (await exists(dest))) {
    try {
      const meta = await sharp(dest).metadata();
      return { width: meta.width ?? 0, height: meta.height ?? 0, wrote: false };
    } catch {
      /* rewrite */
    }
  }

  const rawWebp = await extractRawXObjectWebp(page, im.name, quality);
  if (rawWebp) {
    await writeFile(dest, rawWebp);
    const meta = await sharp(rawWebp).metadata();
    return { width: meta.width ?? 0, height: meta.height ?? 0, wrote: true };
  }

  if (!rendered) return null;
  // Extra pad — CTM unit-square crops clip antialiased edges
  const pad = Math.round(8 * scale);
  const box = imageCropBox(im, rendered.pageWidth, rendered.pageHeight, scale, pad);
  return writeCrop(dir, id, rendered.png, box, quality, true);
}

/**
 * Extract cropped figures for one PDF — every significant image + art ink fallbacks.
 */
export async function extractFigureCrops(
  doc: PDFDocumentProxy,
  sourcePdf: SourcePdfId,
  outRoot: string,
  opts: { force?: boolean; scale?: number; quality?: number } = {},
): Promise<FigureAsset[]> {
  const scale = opts.scale ?? 2.75;
  const quality = opts.quality ?? 82;
  const force = opts.force ?? false;
  const dir = path.join(outRoot, "figures", sourcePdf);
  await mkdir(dir, { recursive: true });

  const assets: FigureAsset[] = [];
  let wroteCount = 0;

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const arts = await collectArts(page);
    const images = await collectImages(page);
    if (!arts.length && !images.length) continue;

    const usedImages = new Set<number>();
    const artMatches: Array<{ art: ArtLabel; im: ImagePlacement }> = [];
    const pendingInk: ArtLabel[] = [];

    for (const art of arts) {
      const im = matchImageToArt(art, images, usedImages);
      if (im) artMatches.push({ art, im });
      else pendingInk.push(art);
    }

    const orphanImages = images.filter((im) => !usedImages.has(im.index));
    if (!artMatches.length && !orphanImages.length && !pendingInk.length) continue;

    const plannedIds = [
      ...artMatches.map((m) => m.art.id),
      ...orphanImages.map((im) => `p${pageNum}-i${im.index}`),
      ...pendingInk.map((a) => a.id),
    ];
    const missing: string[] = [];
    if (!force) {
      for (const id of plannedIds) {
        if (!(await exists(path.join(dir, `${id}.webp`)))) missing.push(id);
      }
    } else {
      missing.push(...plannedIds);
    }

    // Fast path: all crops exist — register assets without re-rendering
    if (!missing.length) {
      for (const { art, im } of artMatches) {
        assets.push({
          id: art.id,
          artId: art.id,
          page: pageNum,
          src: `/content/figures/${sourcePdf}/${art.id}.webp`,
          width: 0,
          height: 0,
          method: "image",
          x: im.x,
          y: im.y,
          w: im.w,
          h: im.h,
        });
      }
      for (const im of orphanImages) {
        const id = `p${pageNum}-i${im.index}`;
        assets.push({
          id,
          page: pageNum,
          src: `/content/figures/${sourcePdf}/${id}.webp`,
          width: 0,
          height: 0,
          method: "image",
          x: im.x,
          y: im.y,
          w: im.w,
          h: im.h,
        });
      }
      for (const art of pendingInk) {
        if (assets.some((a) => a.id === art.id)) continue;
        if (!(await exists(path.join(dir, `${art.id}.webp`)))) continue;
        assets.push({
          id: art.id,
          artId: art.id,
          page: pageNum,
          src: `/content/figures/${sourcePdf}/${art.id}.webp`,
          width: 0,
          height: 0,
          method: "ink",
          x: art.x,
          y: art.y,
          w: 0,
          h: 0,
        });
      }
      continue;
    }

    // Ensure XObjects are loaded (collectImages already ran getOperatorList).
    let rendered: { png: Buffer; pageWidth: number; pageHeight: number } | null = null;
    const ensureRendered = async () => {
      if (!rendered) rendered = await renderPagePng(page, scale);
      return rendered;
    };

    for (const { art, im } of artMatches) {
      // Try raw bitmap first (no render). Fall back to padded page crop.
      let saved = await writeRawOrCrop(
        dir,
        art.id,
        page,
        im,
        null,
        scale,
        quality,
        force,
      );
      if (!saved) {
        saved = await writeRawOrCrop(
          dir,
          art.id,
          page,
          im,
          await ensureRendered(),
          scale,
          quality,
          force,
        );
      }
      if (!saved) {
        pendingInk.push(art);
        continue;
      }
      if (saved.wrote) wroteCount++;
      assets.push({
        id: art.id,
        artId: art.id,
        page: pageNum,
        src: `/content/figures/${sourcePdf}/${art.id}.webp`,
        width: saved.width,
        height: saved.height,
        method: "image",
        x: im.x,
        y: im.y,
        w: im.w,
        h: im.h,
      });
    }

    for (const im of orphanImages) {
      const id = `p${pageNum}-i${im.index}`;
      let saved = await writeRawOrCrop(dir, id, page, im, null, scale, quality, force);
      if (!saved) {
        saved = await writeRawOrCrop(
          dir,
          id,
          page,
          im,
          await ensureRendered(),
          scale,
          quality,
          force,
        );
      }
      if (!saved) continue;
      if (saved.wrote) wroteCount++;
      assets.push({
        id,
        page: pageNum,
        src: `/content/figures/${sourcePdf}/${id}.webp`,
        width: saved.width,
        height: saved.height,
        method: "image",
        x: im.x,
        y: im.y,
        w: im.w,
        h: im.h,
      });
    }

    const stillInk = pendingInk.filter((a) => !assets.some((x) => x.id === a.id));
    if (stillInk.length) {
      const pageRender = await ensureRendered();
      const rgba = await sharp(pageRender.png)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      for (const art of stillInk) {
        const box = inkCropBox(
          rgba.data,
          rgba.info.width,
          rgba.info.height,
          art,
          arts,
          pageRender.pageHeight,
          scale,
        );
        if (!box) continue;
        const saved = await writeCrop(dir, art.id, pageRender.png, box, quality, force);
        if (!saved) continue;
        if (saved.wrote) wroteCount++;
        assets.push({
          id: art.id,
          artId: art.id,
          page: pageNum,
          src: `/content/figures/${sourcePdf}/${art.id}.webp`,
          width: saved.width,
          height: saved.height,
          method: "ink",
          x: art.x,
          y: art.y,
          w: box.width / scale,
          h: box.height / scale,
        });
      }
    }

    if (pageNum % 50 === 0 || pageNum === doc.numPages) {
      console.log(
        `    figures[${sourcePdf}]: page ${pageNum}/${doc.numPages} (${assets.length} assets, ${wroteCount} new)`,
      );
    }
  }

  return assets;
}

/** Link E#### figure blocks to cropped src. */
export function applyFigureSrcs(nodes: ManualNode[], assets: FigureAsset[]): number {
  const byArt = new Map<string, FigureAsset>();
  for (const a of assets) {
    if (a.artId) byArt.set(a.artId.toUpperCase(), a);
  }
  let linked = 0;
  function walk(list: ManualNode[]) {
    for (const n of list) {
      for (const b of n.content?.blocks ?? []) {
        if (b.type === "figure" && b.artId) {
          const asset = byArt.get(b.artId.toUpperCase());
          if (asset) {
            b.src = asset.src;
            linked++;
          }
        }
      }
      if (n.children.length) walk(n.children);
    }
  }
  walk(nodes);
  return linked;
}

function walkLeaves(nodes: ManualNode[], out: ManualNode[] = []): ManualNode[] {
  for (const n of nodes) {
    if (!n.children.length) out.push(n);
    else walkLeaves(n.children, out);
  }
  return out;
}

function leafCoversPage(leaf: ManualNode, page: number): boolean {
  return leaf.pageStart <= page && leaf.pageEnd >= page;
}

/** Pick a single leaf for an asset so shared pages don't duplicate figures. */
function assignLeafForAsset(asset: FigureAsset, leaves: ManualNode[]): ManualNode | null {
  const covering = leaves.filter((l) => leafCoversPage(l, asset.page));
  if (!covering.length) return null;

  if (asset.artId) {
    const id = asset.artId.toUpperCase();
    const mentioned = covering.find(
      (l) =>
        l.content?.blocks.some((b) => b.type === "figure" && b.artId?.toUpperCase() === id) ||
        new RegExp(`\\b${id}\\b`, "i").test(l.text),
    );
    // Already represented in structured text — no inject needed
    if (mentioned) return null;
  }

  covering.sort(
    (a, b) =>
      a.pageEnd - a.pageStart - (b.pageEnd - b.pageStart) || a.path.localeCompare(b.path),
  );
  return covering[0] ?? null;
}

/**
 * Inject crops not already represented by structured E#### figure blocks.
 * Each asset is assigned to at most one leaf (tightest page span).
 */
export function injectUnlinkedFigures(nodes: ManualNode[], assets: FigureAsset[]): number {
  const leaves = walkLeaves(nodes);
  const sorted = [...assets].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);

  let injected = 0;
  for (const asset of sorted) {
    const leaf = assignLeafForAsset(asset, leaves);
    if (!leaf) continue;
    if (!leaf.content) {
      leaf.content = { version: 1, blocks: [], quality: "auto" };
    }
    if (leaf.content.blocks.some((b) => b.type === "figure" && b.src === asset.src)) {
      continue;
    }
    if (
      asset.artId &&
      leaf.content.blocks.some(
        (b) => b.type === "figure" && b.artId?.toUpperCase() === asset.artId!.toUpperCase(),
      )
    ) {
      continue;
    }

    leaf.content.blocks.push({
      type: "figure",
      page: asset.page,
      artId: asset.artId,
      src: asset.src,
    });
    injected++;
  }

  return injected;
}
