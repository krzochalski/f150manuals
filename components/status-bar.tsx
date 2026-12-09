"use client";

import { useOnline } from "@/lib/online";

export function StatusBar() {
  const online = useOnline();
  return (
    <div
      className="flex items-center gap-2 px-4 py-1 text-xs md:px-8"
      aria-live="polite"
    >
      <span
        className={`inline-block h-2 w-2 rounded-full ${online ? "bg-ok" : "bg-danger"}`}
      />
      <span className="text-muted">{online ? "Online" : "Offline"}</span>
    </div>
  );
}
