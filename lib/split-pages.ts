/**
 * Split section text into per-page chunks using Ford manual footer markers.
 * Falls back to a single chunk when markers are missing.
 */
export function splitTextByManualPages(
  text: string,
  pageStart: number,
  pageEnd: number,
): Array<{ page: number; text: string }> {
  if (!text.trim()) {
    const pages: Array<{ page: number; text: string }> = [];
    for (let p = pageStart; p <= pageEnd; p++) pages.push({ page: p, text: "" });
    return pages.length ? pages : [{ page: pageStart, text: "" }];
  }

  // Footers look like: "\n40\n2023 F-150 (TFD) ..."
  const parts = text.split(
    /\n(?=\d{1,3}\n2023 F-150 \(TFD\)[^\n]*\n(?:Capacities and Specifications|[A-Z][^\n]{0,60})?\n?)/,
  );

  if (parts.length <= 1) {
    // Try simpler: split before standalone page number + TFD line
    const alt = text.split(/\n(?=\d{1,3}\n2023 F-150)/);
    if (alt.length > 1) {
      return assignPages(alt, pageStart, pageEnd);
    }
    return [{ page: pageStart, text }];
  }

  return assignPages(parts, pageStart, pageEnd);
}

function assignPages(
  parts: string[],
  pageStart: number,
  pageEnd: number,
): Array<{ page: number; text: string }> {
  const out: Array<{ page: number; text: string }> = [];
  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i]!.trim();
    if (!chunk) continue;
    // Prefer explicit leading page number
    const m = chunk.match(/^(\d{1,3})\n/);
    let page = pageStart + i;
    if (m) {
      const n = Number(m[1]);
      if (n >= pageStart - 2 && n <= pageEnd + 2) page = n;
    } else {
      page = Math.min(pageStart + out.length, pageEnd);
    }
    out.push({ page, text: chunk });
  }
  if (!out.length) return [{ page: pageStart, text: parts.join("\n") }];
  return out;
}
