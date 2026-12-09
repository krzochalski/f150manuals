"use client";

import { useState } from "react";

/** Inline cropped manual illustration (E#### art). Falls back to full page scan. */
export function CroppedFigure({
  src,
  page,
  sourcePdf,
  artId,
  caption,
  title,
}: {
  src?: string;
  page: number;
  sourcePdf: string;
  artId?: string;
  caption?: string;
  title?: string;
}) {
  const [failed, setFailed] = useState(false);
  const pageSrc = `/content/pages/${sourcePdf}/${page}.webp`;
  const imgSrc = !failed && src ? src : pageSrc;
  const usingCrop = Boolean(src && !failed);

  return (
    <figure className="mt-4">
      {(caption || artId) && (
        <figcaption className="mb-2 text-sm text-muted italic">
          {caption || artId}
        </figcaption>
      )}
      <div
        className={
          usingCrop
            ? "overflow-hidden rounded-lg border border-border bg-white"
            : "max-h-[70vh] overflow-auto overscroll-contain rounded-lg border border-border bg-[#ddd] touch-pan-x touch-pan-y"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={title || caption || artId || `Page ${page}`}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (src && !failed) setFailed(true);
          }}
          className={
            usingCrop
              ? "mx-auto block h-auto w-full max-w-md bg-white object-contain"
              : "block h-auto bg-white"
          }
          style={usingCrop ? undefined : { width: "max(100%, 720px)", maxWidth: "none" }}
        />
      </div>
      {!usingCrop && (
        <p className="mt-1 text-[11px] text-muted">Page {page} scan · pan to inspect</p>
      )}
    </figure>
  );
}
