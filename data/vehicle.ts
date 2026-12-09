/**
 * Canonical profile for THIS truck. All UI defaults, quick-ref, towing
 * highlights and engine filtering hang off this object.
 */
export const VEHICLE = {
  vin: "1FTFW1E53PKF20002",
  year: 2023,
  make: "Ford",
  model: "F-150",
  trim: "XLT Sport",
  cab: "SuperCrew",
  drive: "4x4",
  bedLengthFt: 6.5,
  wheelbaseIn: 157,
  engine: {
    code: "5",
    label: "5.0L Ti-VCT V8",
    filterKey: "5.0L",
    displacementL: 5.0,
    cylinders: 8,
    /** Match titles like "5.0L", "5.0 L", "Ti-VCT". */
    titleMatchers: [/\b5\.0\b/i, /ti-?vct/i, /5\.0l-?4v/i],
  },
  transmission: {
    code: "10R80",
    label: "10R80 10-speed automatic",
    fluid: "Motorcraft MERCON ULV",
  },
  fuel: {
    primary: "Gasoline",
    aftermarketLpg: true,
    lpgNote:
      "Aftermarket LPG. Prefer oil every 7,500 km on short trips; LPG filters every 10–15k km.",
  },
  plant: {
    city: "Kansas City",
    state: "Missouri",
  },
  gvwrClass: "2F (7,001–8,000 lb)",
  odometerKmApprox: 52000,
  displayName: "2023 F-150 XLT Sport SuperCrew 4x4",
  shortName: "My F-150",
} as const;

export type Vehicle = typeof VEHICLE;

/** Sections matching other engines are hidden unless "show all engines" is on. */
export function isMyEngineSection(
  title: string,
  engineFilter?: string | null,
): boolean {
  if (engineFilter) {
    return engineFilter === VEHICLE.engine.filterKey;
  }
  // "Excluding: Hybrid / Raptor / Police" means the gas SuperCrew content — keep it.
  if (/excluding:\s*(hybrid|hev|raptor|police)/i.test(title)) return true;
  // Title mentions some other known engine and not ours → not mine.
  const other =
    /\b(2\.7|3\.3|3\.5|5\.2)\b/i.test(title) ||
    /ecoboost|powerboost|hybrid|diesel|power\s*stroke/i.test(title);
  const mine = VEHICLE.engine.titleMatchers.some((re) => re.test(title));
  if (other && !mine) return false;
  return true;
}

export function isIrrelevantVariantTitle(title: string): boolean {
  // Police / Raptor-only content is out of scope for this VIN.
  return /\bpolice\s*responder\b/i.test(title) || /\braptor\b/i.test(title);
}
