"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ManualText } from "@/components/manual-text";
import { PageFigure } from "@/components/page-figure";
import { VEHICLE } from "@/data/vehicle";
import { useI18n } from "@/lib/i18n";
import { splitTextByManualPages } from "@/lib/split-pages";
import { useBookmarks, useNotes } from "@/lib/user-data";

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

const PDF_FILES: Record<string, string> = {
  owners: "2023-f-150.pdf",
  towing: "2023_Ford F-150_Towing Info_r2_Jun23.pdf",
  spec: "f150-2023-spec-sheet-publishable-file.pdf",
};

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

export function SectionView({ path }: { path: string }) {
  const { t } = useI18n();
  const { bookmarks, toggleBookmark } = useBookmarks();
  const { notes, saveNote } = useNotes();
  const [tree, setTree] = useState<ManualNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [noteBody, setNoteBody] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  /** Mobile-first: read mode (text+figures). Optional full-page strip. */
  const [mode, setMode] = useState<"read" | "pages">("read");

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

  const bookmark = useMemo(
    () => bookmarks.find((b) => b.path === path),
    [bookmarks, path],
  );
  const note = useMemo(() => notes.find((n) => n.path === path), [notes, path]);

  useEffect(() => {
    setNoteBody(note?.body ?? "");
  }, [note?.body, path]);

  useEffect(() => {
    setMode("read");
  }, [path]);

  const pdfHref = useMemo(() => {
    if (!node) return null;
    const file = PDF_FILES[node.sourcePdf] ?? `${node.sourcePdf}.pdf`;
    return `/content/pdfs/${encodeURIComponent(file)}#page=${node.pageStart}`;
  }, [node]);

  const pageChunks = useMemo(() => {
    if (!node) return [];
    const end = Math.min(node.pageEnd, node.pageStart + 24);
    return splitTextByManualPages(node.text, node.pageStart, end);
  }, [node]);

  const pageList = useMemo(() => {
    if (!node) return [] as number[];
    const end = Math.min(node.pageEnd, node.pageStart + 24);
    const pages: number[] = [];
    for (let p = node.pageStart; p <= end; p++) pages.push(p);
    return pages;
  }, [node]);

  const onToggleBookmark = useCallback(() => {
    if (!node) return;
    toggleBookmark({ path: node.path, title: node.title });
  }, [node, toggleBookmark]);

  const onSaveNote = useCallback(() => {
    if (!node) return;
    setNoteSaving(true);
    try {
      saveNote({ path: node.path, title: node.title, body: noteBody });
    } finally {
      setNoteSaving(false);
    }
  }, [node, noteBody, saveNote]);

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
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold leading-tight">{node.title}</h1>
              <p className="mt-1 text-sm text-muted">
                p.{node.pageStart}–{node.pageEnd}
                {node.engineFilter
                  ? ` · ${node.engineFilter}`
                  : ` · ${VEHICLE.engine.filterKey}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {pdfHref && (
                <a
                  href={pdfHref}
                  className="tap-target rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open PDF
                </a>
              )}
              <button
                type="button"
                className="tap-target rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium"
                onClick={onToggleBookmark}
              >
                {bookmark ? "★ Bookmarked" : `☆ ${t("starSection")}`}
              </button>
            </div>
          </div>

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
            <article className="mt-4">
              {/* Parent chapters: pick a subsection — avoids mixing Raptor/Police pages */}
              {node.children.length > 0 ? (
                <p className="mb-4 text-sm text-muted">
                  Open a subsection below for readable text and diagrams. Parent chapters
                  span many variants.
                </p>
              ) : (
                <>
                  {pageChunks.map((chunk) => (
                    <section
                      key={`${chunk.page}-${chunk.text.slice(0, 12)}`}
                      className="mb-8 border-b border-border pb-6 last:border-0"
                    >
                      <div className="manual-sheet rounded-xl border border-border bg-[#f7f4ee] px-3 py-4 text-[#1a1a1a] dark:bg-[#1c1a16] dark:text-[#f2eee6]">
                        <ManualText text={chunk.text} />
                      </div>
                      <PageFigure
                        sourcePdf={node.sourcePdf}
                        page={chunk.page}
                        title={node.title}
                      />
                    </section>
                  ))}

                  {pageChunks.length <= 1 &&
                    pageList
                      .filter((p) => p !== pageChunks[0]?.page)
                      .map((page) => (
                        <PageFigure
                          key={page}
                          sourcePdf={node.sourcePdf}
                          page={page}
                          title={node.title}
                        />
                      ))}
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

          <div className="mt-4 rounded-xl border border-border bg-surface p-3">
            <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
              {t("notes")}
            </label>
            <textarea
              className="tap-target mt-2 min-h-[5rem] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder={t("addNote")}
            />
            <button
              type="button"
              className="tap-target mt-2 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-fg disabled:opacity-50"
              disabled={noteSaving}
              onClick={onSaveNote}
            >
              {noteSaving ? "…" : t("addNote")}
            </button>
          </div>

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
