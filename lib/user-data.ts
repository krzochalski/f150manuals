"use client";

import { useEffect, useState } from "react";

export interface Bookmark {
  id: string;
  path: string;
  title: string;
}

export interface Note {
  id: string;
  path: string;
  title: string;
  body: string;
  updatedAt?: string;
}

export interface ServiceEntry {
  id: string;
  date: string;
  km: number;
  work: string;
  cost?: number;
  workshop?: string;
  intervalId?: string;
}

const KEYS = {
  bookmarks: "f150.bookmarks",
  notes: "f150.notes",
  service: "f150.serviceLog",
} as const;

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

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useLocalList<Bookmark>(KEYS.bookmarks);

  function toggleBookmark(bookmark: { path: string; title: string }) {
    const existing = bookmarks.find((b) => b.path === bookmark.path);
    if (existing) {
      setBookmarks(bookmarks.filter((b) => b.id !== existing.id));
      return;
    }
    const id = bookmark.path.replace(/\//g, "_");
    setBookmarks([{ id, path: bookmark.path, title: bookmark.title }, ...bookmarks]);
  }

  return { bookmarks, toggleBookmark };
}

export function useNotes() {
  const [notes, setNotes] = useLocalList<Note>(KEYS.notes);

  function saveNote(note: { path: string; title: string; body: string }) {
    const existing = notes.find((n) => n.path === note.path);
    const updatedAt = new Date().toISOString();
    if (existing) {
      setNotes(
        notes.map((n) =>
          n.id === existing.id ? { ...existing, ...note, updatedAt } : n,
        ),
      );
      return existing.id;
    }
    const id = `note_${Date.now()}`;
    setNotes([{ id, ...note, updatedAt }, ...notes]);
    return id;
  }

  return { notes, saveNote };
}

export function useServiceLog() {
  const [entries, setEntries] = useLocalList<ServiceEntry>(KEYS.service);

  function addServiceEntry(entry: Omit<ServiceEntry, "id">) {
    const id = `svc_${Date.now()}`;
    setEntries([{ id, ...entry }, ...entries]);
  }

  function deleteServiceEntry(id: string) {
    setEntries(entries.filter((e) => e.id !== id));
  }

  return { entries, addServiceEntry, deleteServiceEntry };
}
