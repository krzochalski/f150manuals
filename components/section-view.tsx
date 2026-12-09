"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ManualText } from "@/components/manual-text";
import { PageFigure } from "@/components/page-figure";
import type { ChapterContent } from "@/lib/format-manual-text";

interface ManualNode {
  id: string;
  title: string;
  path: string;
  pageStart: number;
  pageEnd: number;
  text: string;
  content?: ChapterContent;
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

function flattenTree(nodes: ManualNode[]): ManualNode[] {
  const out: ManualNode[] = [];
  function walk(ns: ManualNode[]) {
    for (const n of ns) {
      out.push(n);
      walk(n.children);
    }
  }
  walk(nodes);
  return out;
}

function uniqueFigurePages(node: ManualNode): number[] {
  const fromBlocks = new Set<number>();
  for (const b of node.content?.blocks ?? []) {
    if (b.type === "figure") fromBlocks.add(b.page);
  }
  if (fromBlocks.size > 0) return [...fromBlocks].sort((a, b) => a - b);
  const pages: number[] = [];
  for (let p = node.pageStart; p <= node.pageEnd; p++) pages.push(p);
  return pages;
}

export function SectionView({ path }: { path: string }) {
  const [tree, setTree] = useState<ManualNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** Mobile-first: read mode (reflowed HTML). Optional full-page strip. */
  const [mode, setMode] = useState<"read" | "pages">("read");
  const [showScans, setShowScans] = useState(false);
  const [modePath, setModePath] = useState(path);
  if (path !== modePath) {
    setModePath(path);
    setMode("read");
    setShowScans(false);
  }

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

  const flat = useMemo(() => flattenTree(tree), [tree]);
  const nav = useMemo(() => {
    if (!path) return { prev: null, next: null };
    const i = flat.findIndex((n) => n.path === path);
    if (i < 0) return { prev: null, next: null };
    return { prev: flat[i - 1] ?? null, next: flat[i + 1] ?? null };
  }, [flat, path]);

  const pageList = useMemo(() => {
    if (!node) return [] as number[];
    const pages: number[] = [];
    for (let p = node.pageStart; p <= node.pageEnd; p++) pages.push(p);
    return pages;
  }, [node]);

  const scanPages = useMemo(() => (node ? uniqueFigurePages(node) : []), [node]);

  return (
    <main className="px-4 py-4 md:px-8 md:py-6 md:max-w-3xl">
      <Link href="/map" className="tap-target inline-flex items-center text-sm text-accent">
        ← Contents
      </Link>
      {!path && (
        <p className="mt-4 text-sm text-muted">Pick a section from the table of contents.</p>
      )}
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {!error && path && !node && (
        <p className="mt-4 text-sm text-muted">Loading section…</p>
      )}

      {node && (
        <>
          <h1 className="mt-3 text-2xl font-semibold leading-tight">{node.title}</h1>
          <p className="mt-1 text-xs text-muted">
            p.{node.pageStart}
            {node.pageEnd !== node.pageStart ? `–${node.pageEnd}` : ""}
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
                    <span className="ml-2 text-xs text-muted">p.{c.pageStart}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div
            className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "read"}
              className={`tap-target rounded-lg text-sm font-medium ${
                mode === "read" ? "bg-accent text-accent-fg" : "text-muted"
              }`}
              onClick={() => setMode("read")}
            >
              Read
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "pages"}
              className={`tap-target rounded-lg text-sm font-medium ${
                mode === "pages" ? "bg-accent text-accent-fg" : "text-muted"
              }`}
              onClick={() => setMode("pages")}
            >
              Pages only
            </button>
          </div>

          {mode === "read" && (
            <article className="manual-article mt-4">
              {node.children.length > 0 ? (
                <p className="mb-4 text-sm text-muted">
                  Open a subsection for the full reflowed article. Parent chapters span
                  equipment variants.
                </p>
              ) : (
                <>
                  <ManualText
                    content={node.content}
                    text={node.text}
                    sourcePdf={node.sourcePdf}
                    title={node.title}
                  />

                  {pageList.length > 0 && (
                    <div className="mt-8 border-t border-border pt-4">
                      <button
                        type="button"
                        className="tap-target text-sm font-medium text-accent"
                        onClick={() => setShowScans((v) => !v)}
                        aria-expanded={showScans}
                      >
                        {showScans ? "Hide page scans" : "Open page scans"}
                        <span className="ml-2 text-xs text-muted">
                          ({scanPages.length || pageList.length})
                        </span>
                      </button>
                      {showScans && (
                        <div className="mt-4 flex flex-col gap-6">
                          {(scanPages.length ? scanPages : pageList).map((page) => (
                            <PageFigure
                              key={page}
                              sourcePdf={node.sourcePdf}
                              page={page}
                              title={node.title}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </article>
          )}

          {mode === "pages" && (
            <div className="mt-4 flex flex-col gap-6">
              {pageList.map((page) => (
                <PageFigure
                  key={page}
                  sourcePdf={node.sourcePdf}
                  page={page}
                  title={node.title}
                />
              ))}
            </div>
          )}

          <nav className="mt-8 flex justify-between gap-4 border-t border-border pt-4 text-sm">
            {nav.prev ? (
              <Link href={`/section/${nav.prev.path}`} className="tap-target text-accent">
                ← {nav.prev.title}
              </Link>
            ) : (
              <span />
            )}
            {nav.next ? (
              <Link
                href={`/section/${nav.next.path}`}
                className="tap-target text-right text-accent"
              >
                {nav.next.title} →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </main>
  );
}
