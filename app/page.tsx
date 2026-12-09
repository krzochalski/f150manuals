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
      <section className="px-4 py-5 md:px-8 md:py-8">
        <p className="max-w-2xl text-sm text-muted md:text-base">
          Everything in this app defaults to VIN{" "}
          <span className="font-mono text-foreground">{VEHICLE.vin}</span>. Raptor,
          Police and other-engine pages stay hidden unless you ask for them.
        </p>
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
          {LINKS.map((item) => (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                className="tap-target block h-full rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:bg-surface-2 active:bg-surface-2"
              >
                <span className="block text-base font-medium text-accent">{item.title}</span>
                <span className="mt-1 block text-sm text-muted">{item.body}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 hidden text-sm text-muted md:block">
          Tip: press <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>{" "}
          / <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">Ctrl+K</kbd> to
          search.
        </p>
      </section>
    </main>
  );
}
