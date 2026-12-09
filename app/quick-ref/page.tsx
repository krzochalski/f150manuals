"use client";

import Link from "next/link";
import { useMemo } from "react";
import { VehicleHeader } from "@/components/vehicle-header";
import { QUICK_REF } from "@/data/quick-ref";
import { VEHICLE } from "@/data/vehicle";

export default function QuickRefPage() {
  const groups = useMemo(() => {
    const map = new Map<string, typeof QUICK_REF>();
    for (const item of QUICK_REF) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return [...map.entries()];
  }, []);

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold md:text-2xl">Quick reference</h2>
        <p className="mt-1 text-sm text-muted">
          VIN {VEHICLE.vin} · {VEHICLE.engine.label}
        </p>

        <div className="mt-6 space-y-8">
          {groups.map(([category, items]) => (
            <section key={category}>
              <h3 className="text-sm font-medium tracking-wide text-accent uppercase">
                {category}
              </h3>
              <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border bg-surface px-4 py-3"
                  >
                    <p className="font-medium">{item.label}</p>
                    <p className="mt-1 text-sm leading-relaxed">{item.value}</p>
                    {item.note && (
                      <p className="mt-2 text-xs text-muted">{item.note}</p>
                    )}
                    {item.sourcePath && (
                      <Link
                        href={`/section/${item.sourcePath}`}
                        className="mt-2 inline-block text-xs text-accent"
                      >
                        Manual p.{item.sourcePage} →
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
