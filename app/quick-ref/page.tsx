import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

const PLACEHOLDER = [
  {
    label: "Engine oil",
    value: "5.0L capacity & spec — from Capacities p.604–605 after full ingest extract",
  },
  {
    label: "Transmission",
    value: `${VEHICLE.transmission.label} · ${VEHICLE.transmission.fluid}`,
  },
  {
    label: "Fuel",
    value: VEHICLE.fuel.aftermarketLpg
      ? `Gasoline + LPG. ${VEHICLE.fuel.lpgNote}`
      : VEHICLE.fuel.primary,
  },
  {
    label: "Config",
    value: `${VEHICLE.cab} ${VEHICLE.drive} · ${VEHICLE.bedLengthFt} ft bed · ${VEHICLE.wheelbaseIn}" WB`,
  },
] as const;

export default function QuickRefPage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">Quick reference</h2>
        <p className="mt-1 text-sm text-muted">
          Locked to VIN {VEHICLE.vin} · {VEHICLE.engine.label}
        </p>
        <ul className="mt-5 flex flex-col gap-3">
          {PLACEHOLDER.map((row) => (
            <li
              key={row.label}
              className="rounded-xl border border-border bg-surface px-4 py-3"
            >
              <p className="text-xs tracking-wide text-accent uppercase">{row.label}</p>
              <p className="mt-1 text-sm leading-relaxed">{row.value}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
