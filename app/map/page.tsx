"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";
import { filterForMyTruck } from "@/lib/manual-filter";

interface ManualNode {
  id: string;
  title: string;
  path: string;
  pageStart: number;
  pageEnd: number;
  engineFilter?: string | null;
  children: ManualNode[];
}

export default function MapPage() {
  const [tree, setTree] = useState<ManualNode[]>([]);
  const [showAllEngines, setShowAllEngines] = useState(false);
  const [showSpecialVariants, setShowSpecialVariants] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content/manual.json")
      .then((r) => {
        if (!r.ok) throw new Error("manual.json missing — run pnpm ingest");
        return r.json();
      })
      .then((data: ManualNode[]) => setTree(data))
      .catch((e: Error) => setError(e.message));
  }, []);

  const filtered = useMemo(
    () => filterForMyTruck(tree, { showAllEngines, showSpecialVariants }),
    [tree, showAllEngines, showSpecialVariants],
  );

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-xl font-semibold md:text-2xl">Manual map</h2>
            <p className="mt-1 text-sm text-muted">
              Showing content for {VEHICLE.engine.filterKey} · {VEHICLE.cab}{" "}
              {VEHICLE.drive}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
            <label className="tap-target flex items-center gap-3 rounded-lg border border-border bg-surface px-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--accent)]"
                checked={showAllEngines}
                onChange={(e) => setShowAllEngines(e.target.checked)}
              />
              Show all engines
            </label>
            <label className="tap-target flex items-center gap-3 rounded-lg border border-border bg-surface px-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--accent)]"
                checked={showSpecialVariants}
                onChange={(e) => setShowSpecialVariants(e.target.checked)}
              />
              Show Raptor / Police
            </label>
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-danger">{error}</p>}

        <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((chapter) => (
            <li
              key={chapter.id}
              className="flex flex-col rounded-xl border border-border bg-surface"
            >
              <Link
                href={`/section/${chapter.path}`}
                className="tap-target block px-4 py-3 hover:bg-surface-2"
              >
                <span className="font-medium">{chapter.title}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  p.{chapter.pageStart}–{chapter.pageEnd}
                  {chapter.children.length
                    ? ` · ${chapter.children.length} sections`
                    : ""}
                </span>
              </Link>
              {chapter.children.length > 0 && (
                <ul className="border-t border-border px-2 py-1">
                  {chapter.children.slice(0, 8).map((child) => (
                    <li key={child.id}>
                      <Link
                        href={`/section/${child.path}`}
                        className="tap-target block rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-foreground active:bg-surface-2 active:text-foreground"
                      >
                        {child.title}
                        {child.engineFilter ? (
                          <span className="ml-2 text-xs text-accent">
                            {child.engineFilter}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                  {chapter.children.length > 8 && (
                    <li className="px-3 py-2 text-xs text-muted">
                      +{chapter.children.length - 8} more…
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
