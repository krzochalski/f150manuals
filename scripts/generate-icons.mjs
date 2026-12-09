import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "public", "icons");

const BG = "#003478";
const LABEL = "#ffffff";

async function makeIcon(size) {
  const fontSize = Math.round(size * 0.22);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${BG}" rx="${Math.round(size * 0.12)}"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
    font-family="system-ui,Segoe UI,sans-serif" font-weight="700" font-size="${fontSize}" fill="${LABEL}">F150</text>
</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

await mkdir(outDir, { recursive: true });

for (const size of [192, 512]) {
  const buf = await makeIcon(size);
  const file = path.join(outDir, `icon-${size}.png`);
  await sharp(buf).toFile(file);
  console.log("wrote", file);
}