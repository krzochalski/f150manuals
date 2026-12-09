"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { VEHICLE } from "@/data/vehicle";
import { useManualSearch } from "@/lib/use-manual-search";

export function SearchPanel({ autoFocus = false }: { autoFocus?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, setQuery, hits, loading, error, ready } = useManualSearch();

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  return (
    <div className="px-4 py-4">
      <h2 className="text-xl font-semibold">Search</h2>
      <p className="mt-1 text-sm text-muted">
        Results prefer {VEHICLE.engine.filterKey} · {VEHICLE.cab} {VEHICLE.drive}
      </p>

      <label className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-surface px-3 focus-within:border-accent">
        <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Oil, fuses, coolant, MERCON…"
          className="tap-target w-full bg-transparent text-base outline-none placeholder:text-muted"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the manual"
        />
      </label>

      <p className="mt-2 text-xs text-muted">
        {!ready && "Loading index…"}
        {ready && loading && "Searching…"}
        {ready && !loading && query.trim() && `${hits.length} hits`}
        {ready && !loading && !query.trim() && "Type to search the whole manual"}
      </p>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      <ul className="mt-4 flex flex-col gap-2">
        {hits.map((hit) => (
          <li key={hit.id}>
            <Link
              href={`/section/${hit.path}`}
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3 active:bg-surface-2"
            >
              <span className="block font-medium leading-snug">{hit.title}</span>
              <span className="mt-1 block text-xs text-muted">
                {hit.sourcePdf} · p.{hit.pageStart}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {query.trim() && !loading && hits.length === 0 && !error && (
        <p className="mt-4 text-sm text-muted">No matches. Try fewer words.</p>
      )}
    </div>
  );
}
