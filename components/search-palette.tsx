"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { VEHICLE } from "@/data/vehicle";
import { useManualSearch } from "@/lib/use-manual-search";

export function SearchPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, setQuery, hits, loading, error } = useManualSearch();

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-[12vh] md:p-8 md:pt-[15vh]">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close search"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search manual"
        className="relative z-10 flex max-h-[70vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${VEHICLE.engine.filterKey} manual…`}
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted"
            aria-label="Search"
          />
          <button
            type="button"
            onClick={onClose}
            className="tap-target flex items-center justify-center text-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-2">
          {error && <p className="px-3 py-2 text-sm text-danger">{error}</p>}
          {loading && <p className="px-3 py-2 text-sm text-muted">Searching…</p>}
          {!loading && query.trim() && hits.length === 0 && !error && (
            <p className="px-3 py-2 text-sm text-muted">No matches.</p>
          )}
          <ul>
            {hits.map((hit) => (
              <li key={hit.id}>
                <Link
                  href={`/section/${hit.path}`}
                  onClick={onClose}
                  className="block rounded-lg px-3 py-3 hover:bg-surface-2"
                >
                  <span className="block font-medium">{hit.title}</span>
                  <span className="text-xs text-muted">
                    {hit.sourcePdf} · p.{hit.pageStart}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
