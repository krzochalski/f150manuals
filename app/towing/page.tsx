"use client";

import { useEffect, useState } from "react";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

interface TowingPayload {
  rows: Array<{
    id: string;
    raw: string;
    isMyConfig: boolean;
  }>;
}

export default function TowingPage() {
  const [data, setData] = useState<TowingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content/towing.json")
      .then((r) => {
        if (!r.ok) throw new Error("Run pnpm ingest");
        return r.json();
      })
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  const mine = data?.rows.filter((r) => r.isMyConfig) ?? [];
  const other = data?.rows.filter((r) => !r.isMyConfig) ?? [];

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold md:text-2xl">Towing</h2>
        <p className="mt-2 text-sm text-muted">
          Highlighted for{" "}
          <strong className="text-foreground">
            {VEHICLE.engine.label}, {VEHICLE.cab} {VEHICLE.drive}, {VEHICLE.bedLengthFt}{" "}
            ft / {VEHICLE.wheelbaseIn}&quot; WB
          </strong>
          . Always verify against the door sticker and the Ford towing guide PDF.
        </p>
        {error && <p className="mt-4 text-sm text-danger">{error}</p>}

        <h3 className="mt-6 text-sm font-medium tracking-wide text-accent uppercase">
          My configuration
        </h3>
        <ul className="mt-3 flex flex-col gap-3">
          {mine.map((row) => (
            <li
              key={row.id}
              className="rounded-xl border-2 border-accent bg-surface px-4 py-3"
            >
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                {row.raw}
              </pre>
            </li>
          ))}
          {!error && mine.length === 0 && (
            <li className="text-sm text-muted">
              No auto-matched rows yet — open the towing PDF under content.
            </li>
          )}
        </ul>

        {other.length > 0 && (
          <>
            <h3 className="mt-8 text-sm font-medium tracking-wide text-muted uppercase">
              Other extracted rows
            </h3>
            <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {other.slice(0, 12).map((row) => (
                <li
                  key={row.id}
                  className="max-h-48 overflow-auto rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted">
                    {row.raw}
                  </pre>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
