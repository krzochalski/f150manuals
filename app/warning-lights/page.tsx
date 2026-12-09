"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VehicleHeader } from "@/components/vehicle-header";

interface Light {
  id: string;
  name: string;
  meaning: string;
  sourcePage: number;
  sourcePath: string;
}

export default function WarningLightsPage() {
  const [items, setItems] = useState<Light[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content/warning-lights.json")
      .then((r) => {
        if (!r.ok) throw new Error("Run pnpm ingest");
        return r.json();
      })
      .then((d: { items: Light[] }) => setItems(d.items))
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold md:text-2xl">Warning lights</h2>
        <p className="mt-1 text-sm text-muted">
          From Symbols Glossary — open the section for diagrams on the page image.
        </p>
        {error && <p className="mt-4 text-sm text-danger">{error}</p>}
        <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/section/${item.sourcePath}`}
                className="tap-target flex h-full flex-col justify-center rounded-xl border border-border bg-surface px-3 py-3 text-center text-sm hover:bg-surface-2"
              >
                <span className="font-medium leading-snug">{item.name}</span>
                <span className="mt-1 text-[10px] text-muted">p.{item.sourcePage}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
