"use client";

import { useEffect, useMemo, useState } from "react";
import { TocEntry } from "@/components/toc-entry";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";
import { filterForMyTruck } from "@/lib/manual-filter";

interface ManualNode {
  id: string;
  title: string;
  path: string;
  pageStart: number;
  pageEnd: number;
  sourcePdf?: string;
  engineFilter?: string | null;
  children: ManualNode[];
}

function TocBranch({
  nodes,
  depth = 0,
}: {
  nodes: ManualNode[];
  depth?: number;
}) {
  return (
    <ul className="m-0 p-0">
      {nodes.map((node) => {
        const isChapter = depth === 0 && node.children.length > 0;
        return (
          <li key={node.id} className="list-none">
            <TocEntry
              href={`/section/${node.path}`}
              title={node.title}
              page={node.pageStart}
              depth={depth}
              chapter={isChapter}
            />
            {node.children.length > 0 && (
              <TocBranch nodes={node.children} depth={depth + 1} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Split a flat chapter list into two columns like the printed TOC. */
function splitColumns<T>(items: T[]): [T[], T[]] {
  const mid = Math.ceil(items.length / 2);
  return [items.slice(0, mid), items.slice(mid)];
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

  const owners = useMemo(
    () => filtered.filter((n) => (n.sourcePdf ?? "owners") === "owners"),
    [filtered],
  );
  const extras = useMemo(
    () => filtered.filter((n) => n.sourcePdf && n.sourcePdf !== "owners"),
    [filtered],
  );

  const [left, right] = useMemo(() => splitColumns(owners), [owners]);

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold tracking-tight md:text-3xl">
              Table of Contents
            </h2>
            <p className="mt-1 text-sm text-muted">
              2023 F-150 Owner&apos;s Manual · filtered for {VEHICLE.engine.filterKey}{" "}
              · {VEHICLE.cab} {VEHICLE.drive}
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

        {/* Printed-manual style: white/cream paper panel, two columns on desktop */}
        <div className="toc-paper mt-6 rounded-sm border border-border bg-[#f4f1ea] px-4 py-5 text-[#1a1a1a] shadow-sm md:px-8 md:py-8 dark:bg-[#1a1814] dark:text-[#f0ebe3]">
          <p className="mb-6 text-center font-serif text-lg font-semibold tracking-wide md:text-xl">
            Table of Contents
          </p>

          <div className="grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2">
            <div>
              <TocBranch nodes={left} />
            </div>
            <div>
              <TocBranch nodes={right} />
            </div>
          </div>

          {extras.length > 0 && (
            <div className="mt-10 border-t border-[#1a1a1a]/20 pt-6 dark:border-[#f0ebe3]/20">
              <p className="mb-3 font-serif text-base font-semibold">Additional guides</p>
              <TocBranch nodes={extras} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
