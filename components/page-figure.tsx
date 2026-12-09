"use client";

import { useState } from "react";

/** Pan/zoom-friendly page figure — readable on a phone by scrolling the image. */
export function PageFigure({
  sourcePdf,
  page,
  title,
  artId,
}: {
  sourcePdf: string;
  page: number;
  title: string;
  artId?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = `/content/pages/${sourcePdf}/${page}.webp`;

  if (failed) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-surface px-3 py-6 text-center text-sm text-muted">
        Page {page} image not available.
      </div>
    );
  }

  return (
    <figure className="mt-3">
      <figcaption className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
        Page {page}
        {artId ? ` · ${artId}` : ""}
      </figcaption>
      <div className="max-h-[75vh] overflow-auto overscroll-contain rounded-lg border border-border bg-[#ddd] touch-pan-x touch-pan-y">
        {/* Wider than the phone so diagrams stay readable; user pans horizontally */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${title} page ${page}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="block h-auto bg-white"
          style={{ width: "max(100%, 720px)", maxWidth: "none" }}
        />
      </div>
      <p className="mt-1 text-[11px] text-muted">
        Scroll the figure to pan · pinch to zoom in the browser
      </p>
    </figure>
  );
}
