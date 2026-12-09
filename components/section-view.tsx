"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VEHICLE } from "@/data/vehicle";

interface ManualNode {
  id: string;
  title: string;
  path: string;
  pageStart: number;
  pageEnd: number;
  text: string;
  engineFilter?: string | null;
  children: ManualNode[];
  sourcePdf: string;
}

function findNode(nodes: ManualNode[], path: string): ManualNode | null {
  for (const n of nodes) {
    if (n.path === path) return n;
    const hit = findNode(n.children, path);
    if (hit) return hit;
  }
  return null;
}

export function SectionView({ path }: { path: string }) {
  const [tree, setTree] = useState<ManualNode[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content/manual.json")
      .then((r) => {
        if (!r.ok) throw new Error("Run pnpm ingest to generate manual.json");
        return r.json();
      })
      .then((data: ManualNode[]) => setTree(data))
      .catch((e: Error) => setError(e.message));
  }, []);

  const node = useMemo(() => (path ? findNode(tree, path) : null), [tree, path]);

  return (
    <main className="px-4 py-4 md:px-8 md:py-6 md:max-w-3xl">
      <Link href="/map" className="tap-target inline-flex items-center text-sm text-accent">
        ← Map
      </Link>
      {!path && (
        <p className="mt-4 text-sm text-muted">Pick a section from the manual map.</p>
      )}
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {!error && path && !node && (
        <p className="mt-4 text-sm text-muted">Loading section…</p>
      )}
      {node && (
        <>
          <h1 className="mt-3 text-2xl font-semibold leading-tight">{node.title}</h1>
          <p className="mt-1 text-sm text-muted">
            p.{node.pageStart}–{node.pageEnd}
            {node.engineFilter
              ? ` · ${node.engineFilter}`
              : ` · ${VEHICLE.engine.filterKey} default`}
          </p>
          {node.children.length > 0 && (
            <ul className="mt-4 flex flex-col gap-1 rounded-xl border border-border bg-surface p-2">
              {node.children.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/section/${c.path}`}
                    className="tap-target block rounded-lg px-3 py-2 text-sm active:bg-surface-2"
                  >
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <article className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-foreground/90">
            {node.text || (
              <span className="text-muted">No extracted text for this node.</span>
            )}
          </article>
        </>
      )}
    </main>
  );
}
