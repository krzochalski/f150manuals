"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";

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

export function watchBookmarks(
  uid: string,
  cb: (items: Bookmark[]) => void,
): Unsubscribe {
  const q = collection(getDb(), "users", uid, "bookmarks");
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bookmark, "id">) })));
    },
    () => cb([]),
  );
}

export function watchNotes(uid: string, cb: (items: Note[]) => void): Unsubscribe {
  const q = query(
    collection(getDb(), "users", uid, "notes"),
    orderBy("updatedAt", "desc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs.map((d) => {
          const data = d.data() as Omit<Note, "id"> & { updatedAt?: { toDate?: () => Date } };
          return {
            id: d.id,
            path: data.path,
            title: data.title,
            body: data.body,
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? undefined,
          };
        }),
      );
    },
    () => cb([]),
  );
}

export function watchServiceLog(
  uid: string,
  cb: (items: ServiceEntry[]) => void,
): Unsubscribe {
  const q = query(
    collection(getDb(), "users", uid, "serviceLog"),
    orderBy("date", "desc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceEntry, "id">) })));
    },
    () => cb([]),
  );
}

export async function toggleBookmark(
  uid: string,
  bookmark: { path: string; title: string },
  existingId?: string,
) {
  if (existingId) {
    await deleteDoc(doc(getDb(), "users", uid, "bookmarks", existingId));
    return;
  }
  await setDoc(doc(getDb(), "users", uid, "bookmarks", bookmark.path.replace(/\//g, "_")), {
    path: bookmark.path,
    title: bookmark.title,
  });
}

export async function saveNote(
  uid: string,
  note: { path: string; title: string; body: string },
  id?: string,
) {
  if (id) {
    await updateDoc(doc(getDb(), "users", uid, "notes", id), {
      ...note,
      updatedAt: serverTimestamp(),
    });
    return id;
  }
  const ref = await addDoc(collection(getDb(), "users", uid, "notes"), {
    ...note,
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function addServiceEntry(
  uid: string,
  entry: Omit<ServiceEntry, "id">,
) {
  await addDoc(collection(getDb(), "users", uid, "serviceLog"), entry);
}

export async function deleteServiceEntry(uid: string, id: string) {
  await deleteDoc(doc(getDb(), "users", uid, "serviceLog", id));
}
