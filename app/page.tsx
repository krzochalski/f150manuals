import Link from "next/link";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

const LINKS = [
  {
    href: "/quick-ref",
    title: "Quick reference",
    body: `Oil, fluids, torques and Motorcraft parts for the ${VEHICLE.engine.label}.`,
  },
  {
    href: "/map",
    title: "Manual map",
    body: "Chapters filtered to your SuperCrew 4x4 — other engines behind a toggle.",
  },
  {
    href: "/towing",
    title: "Towing",
    body: `Rows for ${VEHICLE.engine.label}, ${VEHICLE.cab} ${VEHICLE.drive}, ${VEHICLE.bedLengthFt} ft / ${VEHICLE.wheelbaseIn}" WB.`,
  },
  {
    href: "/service",
    title: "Service log",
    body: `Intervals for petrol + LPG. Odometer ~${VEHICLE.odometerKmApprox.toLocaleString("en-GB")} km.`,
  },
] as const;

export default function Home() {
  return (
    <main>
      <VehicleHeader />
      <section className="px-4 py-5">
        <p className="text-sm text-muted">
          Everything in this app defaults to VIN{" "}
          <span className="font-mono text-foreground">{VEHICLE.vin}</span>. Raptor,
          Police and other-engine pages stay hidden unless you ask for them.
        </p>
        <ul className="mt-5 flex flex-col gap-3">
          {LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="tap-target block rounded-xl border border-border bg-surface px-4 py-3 active:bg-surface-2"
              >
                <span className="block text-base font-medium text-accent">{item.title}</span>
                <span className="mt-1 block text-sm text-muted">{item.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
