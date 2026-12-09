/// <reference lib="webworker" />
import MiniSearch from "minisearch";
import {
  SEARCH_INDEX_OPTIONS,
  type SearchHit,
} from "../lib/search-options";

let mini: MiniSearch | null = null;
let loading: Promise<void> | null = null;

async function ensureIndex(): Promise<MiniSearch> {
  if (mini) return mini;
  if (!loading) {
    loading = (async () => {
      const res = await fetch("/content/search-index.json");
      if (!res.ok) throw new Error("search-index.json missing — run pnpm ingest");
      const json = await res.json();
      mini = MiniSearch.loadJS(json, { ...SEARCH_INDEX_OPTIONS });
    })();
  }
  await loading;
  return mini!;
}

self.onmessage = async (event: MessageEvent<{ id: number; query: string }>) => {
  const { id, query } = event.data;
  try {
    const index = await ensureIndex();
    const q = query.trim();
    if (!q) {
      self.postMessage({ id, hits: [] as SearchHit[] });
      return;
    }
    const raw = index.search(q, { ...SEARCH_INDEX_OPTIONS.searchOptions });
    const hits: SearchHit[] = raw.slice(0, 40).map((r) => ({
      id: String(r.id),
      title: String((r as { title?: string }).title ?? r.id),
      path: String((r as { path?: string }).path ?? ""),
      sourcePdf: String((r as { sourcePdf?: string }).sourcePdf ?? ""),
      pageStart: Number((r as { pageStart?: number }).pageStart ?? 0),
      score: r.score,
    }));
    self.postMessage({ id, hits });
  } catch (err) {
    self.postMessage({
      id,
      error: err instanceof Error ? err.message : "Search failed",
    });
  }
};

export {};
