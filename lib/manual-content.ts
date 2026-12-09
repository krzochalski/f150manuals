/** Structured reflow blocks for owner's manual chapters (ingest + UI). */

export type ContentBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "warning" | "note" | "caution"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "procedure"; steps: { n: number; text: string }[] }
  | { type: "table"; title?: string; headers?: string[]; rows: string[][] }
  | {
      type: "figure";
      page: number;
      artId?: string;
      caption?: string;
      /** Cropped figure URL when extracted at ingest. */
      src?: string;
    }
  | { type: "crossRef"; label: string; page?: number; path?: string }
  | { type: "caption"; text: string };

export interface ChapterContent {
  version: 1;
  blocks: ContentBlock[];
  quality: "auto";
  /** Leaf has only page figures (little/no extractable prose). */
  figuresOnly?: boolean;
}

export type ManualBlock = ContentBlock;

const FOOTER_RE =
  /^\d{2,3}$|^\d{3}\s*$|2023 F-150 \(TFD\)|Edition date:|Canada\/United States|Capacities and Specifications$/i;
const ART_RE = /^E\d{4,}$/i;
const WARNING_RE = /^WARNING:\s*/i;
const NOTE_RE = /^Note:\s*/i;
const CAUTION_RE = /^CAUTION:\s*/i;
const BULLET_RE = /^[•·\-–]\s+/;
const STEP_RE = /^(\d{1,2})\.\s+/;
const CROSS_REF_RE =
  /^See\s+(.+?)\s*\(page\s+(\d{1,3})\)\.?$/i;

function isAllCapsHeading(line: string): boolean {
  if (/^(WSS-|XO-|CXO-|FL-|FA-|SP-|BAGM-|XT-|VC-|XY-|FP-|WW-)/i.test(line)) {
    return false;
  }
  if (/^[A-Z0-9-]{3,20}$/.test(line) && /[0-9]/.test(line)) return false;
  const letters = line.replace(/[^A-Za-z]/g, "");
  if (letters.length < 8) return false;
  if (line.length > 90) return false;
  if (!/\s/.test(line) && letters.length < 16) return false;
  const upper = letters.replace(/[^A-Z]/g, "").length;
  return upper / letters.length > 0.85;
}

/** Collapse "C H E C K I N G" / multi-space ALL CAPS toward normal words. */
function normalizeSpacedCaps(line: string): string {
  if (/^([A-Z]\s+){3,}[A-Z]/.test(line) && line.length < 80) {
    return line.replace(/\s+/g, "");
  }
  return line.replace(/\s{2,}/g, " ").trim();
}

function cleanLines(raw: string): string[] {
  return raw
    .replace(/\r/g, "")
    .replace(/\u00ad/g, "") // soft hyphen
    .split("\n")
    .map((l) => normalizeSpacedCaps(l.replace(/\s+/g, " ").trim()))
    .filter((l) => l.length > 0)
    .filter((l) => !FOOTER_RE.test(l));
}

/** Join lines that are soft-wrapped mid-sentence (PDF extraction artifact). */
function reflow(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    if (
      prev &&
      !BULLET_RE.test(line) &&
      !STEP_RE.test(line) &&
      !WARNING_RE.test(line) &&
      !NOTE_RE.test(line) &&
      !CAUTION_RE.test(line) &&
      !ART_RE.test(line) &&
      !isAllCapsHeading(line) &&
      !CROSS_REF_RE.test(line) &&
      !/^(Capacities|Materials|Quantity|Variant|Specification|Name|Including)\b/i.test(
        line,
      ) &&
      !BULLET_RE.test(prev) &&
      !STEP_RE.test(prev) &&
      !WARNING_RE.test(prev) &&
      !NOTE_RE.test(prev) &&
      !CAUTION_RE.test(prev) &&
      !isAllCapsHeading(prev) &&
      !/[.!?:"”)]$/.test(prev) &&
      !/:$/.test(prev) &&
      /^[a-z(]/.test(line)
    ) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    if (
      prev &&
      isAllCapsHeading(prev) &&
      isAllCapsHeading(line) &&
      prev.length + line.length < 100
    ) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    if (
      prev &&
      (WARNING_RE.test(prev) || CAUTION_RE.test(prev) || NOTE_RE.test(prev)) &&
      !WARNING_RE.test(line) &&
      !CAUTION_RE.test(line) &&
      !NOTE_RE.test(line) &&
      !isAllCapsHeading(line) &&
      !ART_RE.test(line)
    ) {
      if (!/[.!?]$/.test(prev) || prev.length < 40) {
        out[out.length - 1] = `${prev} ${line}`;
        continue;
      }
    }
    out.push(line);
  }
  return out;
}

function looksLikeTableHeader(line: string): boolean {
  return /^(Capacities|Materials|Specification Name|Quantity Variant|Refrigerant|Recommended Restraint)/i.test(
    line,
  );
}

function absorbCallout(
  lines: string[],
  start: number,
  prefix: RegExp,
): { text: string; next: number } {
  let text = lines[start]!.replace(prefix, "").trim();
  let i = start + 1;
  while (
    i < lines.length &&
    !WARNING_RE.test(lines[i]!) &&
    !NOTE_RE.test(lines[i]!) &&
    !CAUTION_RE.test(lines[i]!) &&
    !BULLET_RE.test(lines[i]!) &&
    !STEP_RE.test(lines[i]!) &&
    !ART_RE.test(lines[i]!) &&
    !isAllCapsHeading(lines[i]!) &&
    !looksLikeTableHeader(lines[i]!)
  ) {
    text += ` ${lines[i]}`;
    i++;
    if (/[.!]$/.test(text) && text.length > 60) break;
  }
  return { text: text.replace(/\s+/g, " ").trim(), next: i };
}

export interface StructureOptions {
  /** PDF page index (1-based) for figure blocks on this chunk. */
  page?: number;
}

/**
 * Convert raw PDF page/section text into structured ContentBlocks.
 */
export function structureManualText(
  raw: string,
  opts: StructureOptions = {},
): ContentBlock[] {
  if (!raw.trim()) return [];

  const page = opts.page ?? 1;
  const lines = reflow(cleanLines(raw));
  const blocks: ContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;

    if (ART_RE.test(line)) {
      const artId = line.toUpperCase();
      i++;
      let caption = "";
      while (
        i < lines.length &&
        !ART_RE.test(lines[i]!) &&
        !WARNING_RE.test(lines[i]!) &&
        !NOTE_RE.test(lines[i]!) &&
        !CAUTION_RE.test(lines[i]!) &&
        !BULLET_RE.test(lines[i]!) &&
        !STEP_RE.test(lines[i]!) &&
        !isAllCapsHeading(lines[i]!) &&
        lines[i]!.length < 120
      ) {
        // Short legend lines after art codes → caption; stop on long prose
        if (lines[i]!.length > 90 && /[.!?]$/.test(lines[i]!)) break;
        if (
          lines[i]!.length > 40 &&
          /^[A-Z]/.test(lines[i]!) &&
          !/^(Minimum|Maximum|A |B |C |D )/.test(lines[i]!)
        ) {
          break;
        }
        caption = caption ? `${caption} ${lines[i]}` : lines[i]!;
        i++;
        if (caption.length > 160) break;
      }
      blocks.push({
        type: "figure",
        page,
        artId,
        caption: caption.trim() || undefined,
      });
      continue;
    }

    if (WARNING_RE.test(line)) {
      const { text, next } = absorbCallout(lines, i, WARNING_RE);
      blocks.push({ type: "warning", text });
      i = next;
      continue;
    }

    if (CAUTION_RE.test(line)) {
      const { text, next } = absorbCallout(lines, i, CAUTION_RE);
      blocks.push({ type: "caution", text });
      i = next;
      continue;
    }

    if (NOTE_RE.test(line)) {
      const { text, next } = absorbCallout(lines, i, NOTE_RE);
      blocks.push({ type: "note", text });
      i = next;
      continue;
    }

    const cross = line.match(CROSS_REF_RE);
    if (cross) {
      blocks.push({
        type: "crossRef",
        label: cross[1]!.replace(/\s+/g, " ").trim(),
        page: Number(cross[2]),
      });
      i++;
      continue;
    }

    // Inline "See Foo (page N)." inside a longer paragraph — split later via resolve
    if (STEP_RE.test(line)) {
      const steps: { n: number; text: string }[] = [];
      while (i < lines.length && STEP_RE.test(lines[i]!)) {
        const m = lines[i]!.match(STEP_RE)!;
        let text = lines[i]!.replace(STEP_RE, "").trim();
        const n = Number(m[1]);
        i++;
        while (
          i < lines.length &&
          !STEP_RE.test(lines[i]!) &&
          !BULLET_RE.test(lines[i]!) &&
          !WARNING_RE.test(lines[i]!) &&
          !NOTE_RE.test(lines[i]!) &&
          !CAUTION_RE.test(lines[i]!) &&
          !ART_RE.test(lines[i]!) &&
          !isAllCapsHeading(lines[i]!) &&
          !looksLikeTableHeader(lines[i]!)
        ) {
          if (/^[a-z]/.test(lines[i]!)) {
            text += ` ${lines[i]}`;
            i++;
          } else if (
            lines[i]!.length < 80 &&
            !/^[A-Z][A-Z\s]{8,}/.test(lines[i]!) &&
            !/[.!?]$/.test(text)
          ) {
            text += ` ${lines[i]}`;
            i++;
          } else break;
        }
        steps.push({ n, text: text.replace(/\s+/g, " ").trim() });
      }
      blocks.push({ type: "procedure", steps });
      continue;
    }

    if (BULLET_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length && BULLET_RE.test(lines[i]!)) {
        let item = lines[i]!.replace(BULLET_RE, "").trim();
        i++;
        while (
          i < lines.length &&
          !BULLET_RE.test(lines[i]!) &&
          !STEP_RE.test(lines[i]!) &&
          !WARNING_RE.test(lines[i]!) &&
          !isAllCapsHeading(lines[i]!) &&
          !looksLikeTableHeader(lines[i]!) &&
          !ART_RE.test(lines[i]!)
        ) {
          if (/^[a-z]/.test(lines[i]!)) {
            item += ` ${lines[i]}`;
            i++;
          } else break;
        }
        items.push(item);
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    if (looksLikeTableHeader(line)) {
      const title = line;
      i++;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i]!;
        if (
          WARNING_RE.test(rowLine) ||
          NOTE_RE.test(rowLine) ||
          CAUTION_RE.test(rowLine) ||
          isAllCapsHeading(rowLine) ||
          ART_RE.test(rowLine) ||
          STEP_RE.test(rowLine) ||
          (looksLikeTableHeader(rowLine) && rows.length > 0)
        ) {
          break;
        }
        const qty = rowLine.match(
          /^([\d.,]+\s*(?:–|-)?\s*[\d.,]*\s*(?:qt|fl oz|oz|L|kg|ml|pt|lb|in|mm)(?:\s*\([^)]+\))?)\s+(.+)$/i,
        );
        if (qty) {
          rows.push([qty[1]!, qty[2]!]);
        } else if (/^WSS-|^XO-|^FL-|^FA-|^SP-|^BAGM-|^XT-|^VC-|^XY-|^FP-/i.test(rowLine)) {
          const parts = rowLine.split(/\s+/);
          const code = parts[0]!;
          rows.push([code, parts.slice(1).join(" ")]);
        } else if (/^(Specification|Name|Quantity|Variant|Including)/i.test(rowLine)) {
          rows.push([rowLine]);
        } else {
          rows.push([rowLine]);
        }
        i++;
        if (rows.length > 40) break;
      }
      blocks.push({ type: "table", title, rows });
      continue;
    }

    if (isAllCapsHeading(line)) {
      blocks.push({
        type: "heading",
        text: line,
        level: line.length < 40 ? 1 : 2,
      });
      i++;
      continue;
    }

    // Paragraph — may embed "See X (page N)."
    const para = line.replace(/\s+/g, " ").trim();
    const embedded = para.match(/^(.*?)\bSee\s+(.+?)\s*\(page\s+(\d{1,3})\)\.?\s*(.*)$/i);
    if (embedded && embedded[2] && embedded[3]) {
      const before = embedded[1]!.trim();
      const after = embedded[4]!.trim();
      if (before) blocks.push({ type: "paragraph", text: before });
      blocks.push({
        type: "crossRef",
        label: embedded[2].replace(/\s+/g, " ").trim(),
        page: Number(embedded[3]),
      });
      if (after) blocks.push({ type: "paragraph", text: after });
    } else {
      blocks.push({ type: "paragraph", text: para });
    }
    i++;
  }

  // Merge consecutive short paragraphs that belong together
  const merged: ContentBlock[] = [];
  for (const b of blocks) {
    const prev = merged[merged.length - 1];
    if (
      b.type === "paragraph" &&
      prev?.type === "paragraph" &&
      !/[.!?]$/.test(prev.text) &&
      /^[a-z]/.test(b.text)
    ) {
      prev.text = `${prev.text} ${b.text}`;
    } else {
      merged.push(b);
    }
  }

  return merged;
}

/** @deprecated Use structureManualText — kept for call sites expecting ManualBlock[]. */
export function formatManualText(raw: string): ContentBlock[] {
  return structureManualText(raw);
}

/**
 * Cut text at the start of the next sibling section title (section bleed).
 */
export function trimBleedText(text: string, nextTitles: string[]): string {
  if (!text || !nextTitles.length) return text;
  let cut = text;
  for (const title of nextTitles) {
    const norm = title.replace(/\s+/g, " ").trim();
    if (norm.length < 6) continue;
    // Match title as its own line / ALL CAPS form near end of shared page
    const escaped = norm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const re = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*(?:\\n|$)`, "i");
    const m = cut.match(re);
    if (m && m.index !== undefined && m.index > 40) {
      cut = cut.slice(0, m.index).trim();
    }
  }
  return cut;
}

export function buildChapterContent(
  blocks: ContentBlock[],
): ChapterContent {
  const prose = blocks.filter(
    (b) =>
      b.type === "paragraph" ||
      b.type === "warning" ||
      b.type === "note" ||
      b.type === "caution" ||
      b.type === "list" ||
      b.type === "procedure" ||
      b.type === "table" ||
      b.type === "heading",
  );
  return {
    version: 1,
    blocks,
    quality: "auto",
    figuresOnly: prose.length === 0 && blocks.some((b) => b.type === "figure"),
  };
}

/** Flatten block text for search indexing. */
export function blocksToSearchText(blocks: ContentBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "heading":
      case "paragraph":
      case "warning":
      case "note":
      case "caution":
      case "caption":
        parts.push(b.text);
        break;
      case "list":
        parts.push(...b.items);
        break;
      case "procedure":
        parts.push(...b.steps.map((s) => s.text));
        break;
      case "table":
        if (b.title) parts.push(b.title);
        for (const row of b.rows) parts.push(row.join(" "));
        break;
      case "crossRef":
        parts.push(b.label);
        break;
      case "figure":
        if (b.caption) parts.push(b.caption);
        break;
    }
  }
  return parts.join("\n");
}
