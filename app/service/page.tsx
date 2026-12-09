import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

const INTERVALS = [
  { name: "Engine oil", every: "10,000 km / 1 yr (7,500 km on LPG short trips)" },
  { name: "LPG filters", every: "10–15,000 km" },
  { name: "Air + cabin filters", every: "20,000 km" },
  { name: "Spark plugs", every: "50–60,000 km" },
  { name: "Trans / t-case / diffs", every: "60,000 km" },
  { name: "Brake fluid", every: "2 years" },
  { name: "Coolant", every: "5 years / 100,000 km" },
] as const;

export default function ServicePage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">Service log</h2>
        <p className="mt-1 text-sm text-muted">
          Current odometer ~{VEHICLE.odometerKmApprox.toLocaleString("en-GB")} km ·
          intervals for this VIN + LPG
        </p>
        <ul className="mt-5 flex flex-col gap-2">
          {INTERVALS.map((row) => (
            <li
              key={row.name}
              className="rounded-xl border border-border bg-surface px-4 py-3"
            >
              <p className="font-medium">{row.name}</p>
              <p className="text-sm text-muted">{row.every}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Sign-in + offline Firestore entries come next.
        </p>
      </div>
    </main>
  );
}
