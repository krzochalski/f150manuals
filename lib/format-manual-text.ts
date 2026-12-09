export type ManualBlock =
  | { type: "heading"; text: string; level: 1 | 2 }
  | { type: "paragraph"; text: string }
  | { type: "warning"; text: string }
  | { type: "note"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; title?: string; rows: string[][] }
  | { type: "caption"; text: string };

const FOOTER_RE =
  /^\d{2,3}$|^\d{3}\s*$|2023 F-150 \(TFD\)|Edition date:|Canada\/United States|Capacities and Specifications$/i;
const ART_RE = /^E\d{4,}$/i;
const WARNING_RE = /^WARNING:\s*/i;
const NOTE_RE = /^Note:\s*/i;
const BULLET_RE = /^[•·\-–]\s+/;

function isAllCapsHeading(line: string): boolean {
  // Part numbers / SKUs — not headings
  if (/^(WSS-|XO-|CXO-|FL-|FA-|SP-|BAGM-|XT-|VC-|XY-|FP-|WW-)/i.test(line)) {
    return false;
  }
  if (/^[A-Z0-9-]{3,20}$/.test(line) && /[0-9]/.test(line)) return false;
  const letters = line.replace(/[^A-Za-z]/g, "");
  if (letters.length < 8) return false;
  if (line.length > 90) return false;
  // Prefer multi-word titles like "ENGINE OIL CAPACITY…"
  if (!/\s/.test(line) && letters.length < 16) return false;
  const upper = letters.replace(/[^A-Z]/g, "").length;
  return upper / letters.length > 0.85;
}

function cleanLines(raw: string): string[] {
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0)
    .filter((l) => !ART_RE.test(l))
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
      !WARNING_RE.test(line) &&
      !NOTE_RE.test(line) &&
      !isAllCapsHeading(line) &&
      !/^(Capacities|Materials|Quantity|Variant|Specification|Name|Including)\b/i.test(
        line,
      ) &&
      !BULLET_RE.test(prev) &&
      !WARNING_RE.test(prev) &&
      !NOTE_RE.test(prev) &&
      !isAllCapsHeading(prev) &&
      !/[.!?:"”)]$/.test(prev) &&
      !/:$/.test(prev) &&
      /^[a-z(]/.test(line)
    ) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    // Join "ENGINE OIL CAPACITY AND" + "SPECIFICATION - 5.0L"
    if (
      prev &&
      isAllCapsHeading(prev) &&
      isAllCapsHeading(line) &&
      prev.length + line.length < 100
    ) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    // Join WARNING split across lines
    if (prev && WARNING_RE.test(prev) && !WARNING_RE.test(line) && !isAllCapsHeading(line)) {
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
  return /^(Capacities|Materials|Specification Name|Quantity Variant|Refrigerant)/i.test(
    line,
  );
}

export function formatManualText(raw: string): ManualBlock[] {
  if (!raw.trim()) return [];

  const lines = reflow(cleanLines(raw));
  const blocks: ManualBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;

    if (WARNING_RE.test(line)) {
      let text = line.replace(WARNING_RE, "").trim();
      i++;
      while (
        i < lines.length &&
        !WARNING_RE.test(lines[i]!) &&
        !NOTE_RE.test(lines[i]!) &&
        !BULLET_RE.test(lines[i]!) &&
        !isAllCapsHeading(lines[i]!) &&
        !looksLikeTableHeader(lines[i]!)
      ) {
        // Continue warning until sentence end cluster
        text += ` ${lines[i]}`;
        i++;
        if (/[.!]$/.test(text) && text.length > 60) break;
      }
      blocks.push({ type: "warning", text: text.replace(/\s+/g, " ").trim() });
      continue;
    }

    if (NOTE_RE.test(line)) {
      let text = line.replace(NOTE_RE, "").trim();
      i++;
      while (
        i < lines.length &&
        !WARNING_RE.test(lines[i]!) &&
        !NOTE_RE.test(lines[i]!) &&
        !BULLET_RE.test(lines[i]!) &&
        !isAllCapsHeading(lines[i]!)
      ) {
        text += ` ${lines[i]}`;
        i++;
        if (/[.!]$/.test(text)) break;
      }
      blocks.push({ type: "note", text: text.replace(/\s+/g, " ").trim() });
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
          !WARNING_RE.test(lines[i]!) &&
          !isAllCapsHeading(lines[i]!) &&
          !looksLikeTableHeader(lines[i]!) &&
          !/^[A-Z]/.test(lines[i]!) // new sentence-ish
        ) {
          // continuation of bullet
          if (/^[a-z]/.test(lines[i]!)) {
            item += ` ${lines[i]}`;
            i++;
          } else break;
        }
        items.push(item);
      }
      blocks.push({ type: "list", items });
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
          isAllCapsHeading(rowLine) ||
          (looksLikeTableHeader(rowLine) && rows.length > 0)
        ) {
          break;
        }
        // Split "7.75 qt (7.33 L) All." style into cells when possible
        const qty = rowLine.match(
          /^([\d.,]+\s*(?:–|-)?\s*[\d.,]*\s*(?:qt|fl oz|oz|L|kg|ml|pt)(?:\s*\([^)]+\))?)\s+(.+)$/i,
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
        if (rows.length > 20) break;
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

    // Regular paragraph — absorb soft wraps already handled
    blocks.push({ type: "paragraph", text: line });
    i++;
  }

  // Merge consecutive short paragraphs that belong together
  const merged: ManualBlock[] = [];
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
