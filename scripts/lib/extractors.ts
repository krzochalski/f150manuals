import type { ManualNode, SourcePdfId } from "./types";
import { VEHICLE } from "../../data/vehicle";
import { QUICK_REF } from "../../data/quick-ref";

export interface TowingRow {
  id: string;
  engine: string;
  cab: string;
  drive: string;
  box: string;
  wheelbase: string;
  axleRatio?: string;
  maxTowingLb?: string;
  payloadLb?: string;
  raw: string;
  isMyConfig: boolean;
}

export interface WarningLight {
  id: string;
  name: string;
  meaning: string;
  sourcePage: number;
  sourcePath: string;
}

function walk(nodes: ManualNode[], fn: (n: ManualNode) => void) {
  for (const n of nodes) {
    fn(n);
    if (n.children.length) walk(n.children, fn);
  }
}

export function extractWarningLights(tree: ManualNode[]): WarningLight[] {
  const lights: WarningLight[] = [];
  walk(tree, (n) => {
    if (!/symbols used on your vehicle/i.test(n.title)) return;
    const lines = n.text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    // Pattern: optional E-code, then name line(s). Skip pure codes / page footers.
    let i = 0;
    while (i < lines.length) {
      const line = lines[i]!;
      if (/^E\d+/i.test(line) || /^\d{2,3}$/.test(line) || /2023 F-150/i.test(line)) {
        i++;
        continue;
      }
      if (/symbols used/i.test(line) || /these are some/i.test(line)) {
        i++;
        continue;
      }
      // Collect short symbol name (1-6 words typically)
      if (line.length >= 3 && line.length <= 80 && !/^\W+$/.test(line)) {
        const name = line.replace(/\s+/g, " ");
        const id = name.toLowerCase().replace(/[^\w]+/g, "-").slice(0, 60);
        if (!lights.some((l) => l.id === id)) {
          lights.push({
            id,
            name,
            meaning: name,
            sourcePage: n.pageStart,
            sourcePath: n.path,
          });
        }
      }
      i++;
    }
  });
  return lights.slice(0, 120);
}

export function extractTowingRows(tree: ManualNode[]): TowingRow[] {
  const rows: TowingRow[] = [];
  const myEngine = /5\.0/;
  const myCab = /supercrew|crew/i;
  const myDrive = /4x4|4wd/i;
  const myBox = /6\.5/;

  walk(tree, (n) => {
    if (n.sourcePdf !== "towing") return;
    const text = n.text;
    if (!text || text.length < 40) return;
    // Keep sections that mention capacity-like numbers
    if (!/\d{1,2},\d{3}/.test(text) && !/towing|payload|gcwr/i.test(text + n.title))
      return;

    const engineMatch = text.match(/5\.0\s*L|2\.7\s*L|3\.5\s*L|3\.3\s*L|PowerBoost/i);
    const isMine =
      myEngine.test(n.title + " " + text) &&
      (myCab.test(n.title + " " + text) || /157/.test(text)) &&
      (myDrive.test(n.title + " " + text) || /4x4|4wd/i.test(text));

    rows.push({
      id: n.id,
      engine: engineMatch?.[0] ?? "",
      cab: myCab.test(n.title + text) ? "SuperCrew" : "",
      drive: myDrive.test(n.title + text) ? "4x4" : "",
      box: myBox.test(n.title + text) ? "6.5 ft" : "",
      wheelbase: /157/.test(text) ? '157"' : "",
      raw: `${n.title}\n${text.slice(0, 500)}`,
      isMyConfig: Boolean(
        isMine ||
          (myEngine.test(n.title) && /supercrew|6\.5|157|4x4/i.test(n.title + text)),
      ),
    });
  });

  // Prefer my-config rows first
  return rows.sort((a, b) => Number(b.isMyConfig) - Number(a.isMyConfig));
}

export function buildQuickRefJson(): unknown {
  return {
    vin: VEHICLE.vin,
    vehicle: VEHICLE.displayName,
    items: QUICK_REF,
    generatedAt: new Date().toISOString(),
  };
}

export function mergeTreesBySource(
  existing: ManualNode[],
  incoming: ManualNode[],
  replacedSources: SourcePdfId[],
): ManualNode[] {
  const keep = existing.filter((n) => !replacedSources.includes(n.sourcePdf));
  return [...keep, ...incoming];
}
