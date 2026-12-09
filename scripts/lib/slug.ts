export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";
}

export function uniqueSlug(base: string, used: Set<string>): string {
  let slug = base || "section";
  let i = 2;
  while (used.has(slug)) {
    slug = `${base}-${i}`;
    i++;
  }
  used.add(slug);
  return slug;
}

/** Detect engine / special-variant labels in bookmark titles. */
export function detectEngineFilter(title: string): string | null {
  const t = title.toLowerCase();
  // "Excluding: Hybrid…" applies to gas trucks like ours — not an HEV filter.
  if (/excluding:\s*hybrid/i.test(title)) return null;
  if (/\b5\.0\b/.test(t) || /5\.0l/.test(t) || /ti-vct/.test(t)) return "5.0L";
  if (/\b5\.2\b/.test(t) || /5\.2l/.test(t)) return "5.2L";
  if (
    /3\.5l?\s*ecoboost|ecoboost™?\s*3\.5|3\.5\s*l\s*ecoboost/.test(t) ||
    /\b3\.5\b.*ecoboost/.test(t)
  )
    return "3.5L EcoBoost";
  if (
    /2\.7l?\s*ecoboost|ecoboost™?\s*2\.7|2\.7\s*l\s*ecoboost/.test(t) ||
    /\b2\.7\b.*ecoboost/.test(t)
  )
    return "2.7L EcoBoost";
  if (/3\.3l|3\.3\s*l/.test(t)) return "3.3L";
  if (/powerboost/.test(t) || (/hybrid/.test(t) && !/excluding/.test(t)))
    return "PowerBoost";
  if (/diesel|3\.0l?\s*diesel|power\s*stroke/.test(t)) return "3.0L Diesel";
  return null;
}
