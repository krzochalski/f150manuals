"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { VEHICLE } from "@/data/vehicle";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import {
  saveNote,
  toggleBookmark,
  watchBookmarks,
  watchNotes,
  type Bookmark,
  type Note,
} from "@/lib/user-data";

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
  const { user, signIn } = useAuth();
  const { t } = useI18n();
  const [tree, setTree] = useState<ManualNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteBody, setNoteBody] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);

  useEffect(() => {
    fetch("/content/manual.json")
      .then((r) => {
        if (!r.ok) throw new Error("Run pnpm ingest to generate manual.json");
        return r.json();
      })
      .then((data: ManualNode[]) => setTree(data))
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!user) {
      setBookmarks([]);
      setNotes([]);
      return;
    }
    const u1 = watchBookmarks(user.uid, setBookmarks);
    const u2 = watchNotes(user.uid, setNotes);
    return () => {
      u1();
      u2();
    };
  }, [user]);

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

  const pdfHref = useMemo(() => {
    if (!node) return null;
    const file = PDF_FILES[node.sourcePdf] ?? `${node.sourcePdf}.pdf`;
    return `/content/pdfs/${encodeURIComponent(file)}#page=${node.pageStart}`;
  }, [node]);

  const pages = useMemo(() => {
    if (!node) return [];
    const list: number[] = [];
    for (let p = node.pageStart; p <= node.pageEnd; p++) list.push(p);
    return list;
  }, [node]);

  const onToggleBookmark = useCallback(async () => {
    if (!user || !node) return;
    await toggleBookmark(user.uid, { path: node.path, title: node.title }, bookmark?.id);
  }, [user, node, bookmark?.id]);

  const onSaveNote = useCallback(async () => {
    if (!user || !node) return;
    setNoteSaving(true);
    try {
      await saveNote(
        user.uid,
        { path: node.path, title: node.title, body: noteBody },
        note?.id,
      );
    } finally {
      setNoteSaving(false);
    }
  }, [user, node, noteBody, note?.id]);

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
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold leading-tight">{node.title}</h1>
              <p className="mt-1 text-sm text-muted">
                p.{node.pageStart}–{node.pageEnd}
                {node.engineFilter
                  ? ` · ${node.engineFilter}`
                  : ` · ${VEHICLE.engine.filterKey} default`}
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
                  Open PDF @ p.{node.pageStart}
                </a>
              )}
              {user ? (
                <button
                  type="button"
                  className="tap-target rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium"
                  onClick={() => void onToggleBookmark()}
                >
                  {bookmark ? "★ Bookmarked" : `☆ ${t("starSection")}`}
                </button>
              ) : (
                <button
                  type="button"
                  className="tap-target rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted"
                  onClick={() => void signIn()}
                >
                  {t("signIn")} · {t("starSection")}
                </button>
              )}
            </div>
          </div>

          {user && (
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
                className="tap-target mt-2 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
                disabled={noteSaving}
                onClick={() => void onSaveNote()}
              >
                {noteSaving ? "…" : t("addNote")}
              </button>
            </div>
          )}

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

          {pages.length > 0 && (
            <div className="mt-6 flex flex-col gap-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Manual pages
              </h2>
              {pages.map((page) => (
                <img
                  key={page}
                  src={`/content/pages/${node.sourcePdf}/${page}.webp`}
                  alt={`${node.title} page ${page}`}
                  loading="lazy"
                  className="w-full rounded-lg border border-border bg-surface"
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
