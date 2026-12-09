"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isIrrelevantVariantTitle, VEHICLE } from "@/data/vehicle";
import type { SearchHit } from "@/lib/search-options";

function rankForMyTruck(hits: SearchHit[]): SearchHit[] {
  const key = VEHICLE.engine.filterKey.toLowerCase();
  return [...hits]
    .filter((h) => !isIrrelevantVariantTitle(h.title))
    .map((h) => {
      let boost = 0;
      const t = h.title.toLowerCase();
      if (t.includes("5.0") || t.includes("5.0l")) boost += 20;
      if (/\b(2\.7|3\.3|3\.5|5\.2)\b/.test(t) && !t.includes("5.0")) boost -= 15;
      if (/ecoboost|powerboost|hybrid/i.test(h.title) && !/excluding/i.test(h.title))
        boost -= 10;
      if (t.includes(key.toLowerCase())) boost += 5;
      return { ...h, score: h.score + boost };
    })
    .sort((a, b) => b.score - a.score);
}

export function useManualSearch() {
  const workerRef = useRef<Worker | null>(null);
  const reqId = useRef(0);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("../workers/search.worker.ts", import.meta.url));
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<{ id: number; hits?: SearchHit[]; error?: string }>) => {
      if (event.data.id !== reqId.current) return;
      setLoading(false);
      if (event.data.error) {
        setError(event.data.error);
        setHits([]);
        return;
      }
      setError(null);
      setReady(true);
      setHits(rankForMyTruck(event.data.hits ?? []));
    };
    // Warm the index
    reqId.current += 1;
    worker.postMessage({ id: reqId.current, query: "" });
    setReady(true);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const search = useCallback((next: string) => {
    setQuery(next);
    const worker = workerRef.current;
    if (!worker) return;
    reqId.current += 1;
    const id = reqId.current;
    if (!next.trim()) {
      setHits([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    worker.postMessage({ id, query: next });
  }, []);

  return { query, setQuery: search, hits, loading, error, ready };
}
