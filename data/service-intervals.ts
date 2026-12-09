import { VEHICLE } from "@/data/vehicle";

export interface ServiceInterval {
  id: string;
  name: string;
  everyKm?: number;
  everyMonths?: number;
  note?: string;
}

export const SERVICE_INTERVALS: ServiceInterval[] = [
  {
    id: "oil",
    name: "Engine oil + filter",
    everyKm: 10000,
    everyMonths: 12,
    note: "On LPG with short trips use 7,500 km.",
  },
  {
    id: "lpg-filters",
    name: "LPG filters",
    everyKm: 12500,
    note: "Every 10–15k km (using 12.5k midpoint).",
  },
  {
    id: "air-cabin",
    name: "Air + cabin filters",
    everyKm: 20000,
  },
  {
    id: "plugs",
    name: "Spark plugs",
    everyKm: 55000,
    note: "50–60k km window.",
  },
  {
    id: "driveline",
    name: "Transmission / transfer case / differentials",
    everyKm: 60000,
  },
  {
    id: "brake-fluid",
    name: "Brake fluid",
    everyMonths: 24,
  },
  {
    id: "coolant",
    name: "Coolant",
    everyKm: 100000,
    everyMonths: 60,
  },
];

export function nextDue(opts: {
  interval: ServiceInterval;
  lastKm?: number | null;
  lastDate?: string | null;
  currentKm?: number;
}): { dueKm?: number; dueDate?: string; overdue: boolean; label: string } {
  const currentKm = opts.currentKm ?? VEHICLE.odometerKmApprox;
  let dueKm: number | undefined;
  let dueDate: string | undefined;
  let overdue = false;

  if (opts.interval.everyKm) {
    const base = opts.lastKm ?? currentKm;
    // If never logged, due at current + interval from now baseline using approx odo start
    dueKm = (opts.lastKm != null ? opts.lastKm : 0) + opts.interval.everyKm;
    if (opts.lastKm == null) {
      // First due estimate from current odo
      dueKm = currentKm + opts.interval.everyKm;
    }
    overdue = currentKm >= dueKm;
  }

  if (opts.interval.everyMonths) {
    const base = opts.lastDate ? new Date(opts.lastDate) : new Date();
    const d = new Date(base);
    d.setMonth(d.getMonth() + opts.interval.everyMonths);
    dueDate = d.toISOString().slice(0, 10);
    if (opts.lastDate && new Date() >= d) overdue = true;
  }

  const parts: string[] = [];
  if (dueKm != null) parts.push(`${dueKm.toLocaleString("en-GB")} km`);
  if (dueDate) parts.push(dueDate);
  return {
    dueKm,
    dueDate,
    overdue,
    label: parts.join(" / ") || "—",
  };
}
