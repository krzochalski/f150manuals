import Link from "next/link";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

export default function MorePage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">More</h2>
        <ul className="mt-4 flex flex-col gap-2">
          <li>
            <Link
              href="/towing"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              Towing (my config highlighted)
            </Link>
          </li>
          <li>
            <Link
              href="/warning-lights"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              Warning lights
            </Link>
          </li>
          <li>
            <Link
              href="/offline"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              Offline download
            </Link>
          </li>
        </ul>
        <div className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <p className="text-muted">This truck</p>
          <p className="mt-1 font-mono">{VEHICLE.vin}</p>
          <p className="mt-2 text-muted">
            {VEHICLE.displayName}
            <br />
            {VEHICLE.engine.label} · {VEHICLE.transmission.code}
            <br />
            Built {VEHICLE.plant.city}, {VEHICLE.plant.state}
          </p>
        </div>
      </div>
    </main>
  );
}
