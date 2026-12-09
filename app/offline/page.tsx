"use client";

import { useCallback, useEffect, useState } from "react";
import { VehicleHeader } from "@/components/vehicle-header";
import { useI18n } from "@/lib/i18n";

const CACHE_NAME = "f150-offline-v1";

const KEY_URLS = [
  "/content/manual.json",
  "/content/search-index.json",
  "/content/quick-ref.json",
  "/content/towing.json",
  "/content/warning-lights.json",
  "/content/vehicle.json",
  "/content/pdfs/2023-f-150.pdf",
  "/content/pdfs/2023_Ford%20F-150_Towing%20Info_r2_Jun23.pdf",
  "/content/pdfs/f150-2023-spec-sheet-publishable-file.pdf",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/",
  "/offline",
  "/map",
  "/search",
  "/quick-ref",
  "/service",
  "/more",
];

const BATCH_SIZE = 15;

export default function OfflinePage() {
  const { t } = useI18n();
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [available, setAvailable] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  const checkCache = useCallback(async () => {
    if (!("caches" in window)) return;
    const cache = await caches.open(CACHE_NAME);
    let hit = 0;
    for (const url of KEY_URLS) {
      if (await cache.match(url)) hit++;
    }
    setAvailable(hit >= KEY_URLS.length - 2);
    setProgress(KEY_URLS.length ? Math.round((hit / KEY_URLS.length) * 100) : 0);
  }, []);

  useEffect(() => {
    void checkCache();
    if (navigator.storage?.persisted) {
      void navigator.storage.persisted().then(setPersisted);
    }
  }, [checkCache]);

  async function onDownload() {
    if (!("caches" in window)) {
      setStatus("Cache Storage not supported in this browser.");
      return;
    }
    setDownloading(true);
    setStatus(null);
    try {
      if (navigator.storage?.persist) {
        const ok = await navigator.storage.persist();
        setPersisted(ok);
      }
      const cache = await caches.open(CACHE_NAME);
      let done = 0;
      for (let i = 0; i < KEY_URLS.length; i += BATCH_SIZE) {
        const batch = KEY_URLS.slice(i, i + BATCH_SIZE);
        await cache.addAll(batch);
        done += batch.length;
        setProgress(Math.round((done / KEY_URLS.length) * 100));
      }
      setAvailable(true);
      setStatus(t("availableOffline"));
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Download failed");
      await checkCache();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold">{t("offline")}</h2>
          {available && (
            <span className="rounded-full bg-ok/20 px-2 py-0.5 text-xs font-medium text-ok">
              {t("availableOffline")}
            </span>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">
          Caches key JSON, PDFs, and shell routes. Page images load on demand when you
          open sections (or use Serwist precache after install).
        </p>
        {persisted != null && (
          <p className="mt-1 text-xs text-muted">
            Storage persist: {persisted ? "granted" : "not granted (may still work)"}
          </p>
        )}

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-muted">{progress}% of key URLs in cache</p>

        <button
          type="button"
          className="tap-target mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-background disabled:opacity-50"
          disabled={downloading}
          onClick={() => void onDownload()}
        >
          {downloading ? "Downloading…" : t("downloadOffline")}
        </button>

        {status && <p className="mt-3 text-sm text-muted">{status}</p>}

        <ul className="mt-6 flex flex-col gap-1 text-xs text-muted">
          {KEY_URLS.map((url) => (
            <li key={url} className="font-mono break-all">
              {url}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}