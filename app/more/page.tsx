"use client";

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
              Towing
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
              Offline
            </Link>
          </li>
        </ul>

        <div className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <p className="text-muted">This truck</p>
          <p className="mt-1 font-medium">{VEHICLE.displayName}</p>
          <p className="mt-2 text-muted">
            {VEHICLE.engine.label} · {VEHICLE.transmission.code}
            <br />
            {VEHICLE.cab} {VEHICLE.drive} · {VEHICLE.bedLengthFt} ft bed
          </p>
          <p className="mt-3 text-xs text-muted">
            Service log stays on this device.
          </p>
        </div>
      </div>
    </main>
  );
}
