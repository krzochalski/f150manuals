"use client";

import { useEffect, useState } from "react";

export interface ServiceEntry {
  id: string;
  date: string;
  km: number;
  work: string;
  cost?: number;
  workshop?: string;
  intervalId?: string;
}

const SERVICE_KEY = "f150.serviceLog";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent("f150-storage", { detail: { key } }));
}

function useLocalList<T>(key: string): [T[], (next: T[]) => void] {
  const [items, setItems] = useState<T[]>(() => readJson<T[]>(key, []));

  useEffect(() => {
    const sync = () => setItems(readJson<T[]>(key, []));
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) sync();
    };
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent).detail as { key?: string } | undefined;
      if (!detail?.key || detail.key === key) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("f150-storage", onCustom);
    sync();
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("f150-storage", onCustom);
    };
  }, [key]);

  const save = (next: T[]) => {
    writeJson(key, next);
    setItems(next);
  };

  return [items, save];
}

export function useServiceLog() {
  const [entries, setEntries] = useLocalList<ServiceEntry>(SERVICE_KEY);

  function addServiceEntry(entry: Omit<ServiceEntry, "id">) {
    const id = `svc_${Date.now()}`;
    setEntries([{ id, ...entry }, ...entries]);
  }

  function deleteServiceEntry(id: string) {
    setEntries(entries.filter((e) => e.id !== id));
  }

  return { entries, addServiceEntry, deleteServiceEntry };
}
