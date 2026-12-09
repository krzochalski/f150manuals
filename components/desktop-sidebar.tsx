"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { VEHICLE } from "@/data/vehicle";
import { NAV_ITEMS } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

export function DesktopSidebar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border md:bg-surface">
      <div className="border-b border-border px-4 py-4">
        <Link href="/" className="block">
          <p className="text-xs tracking-[0.14em] text-accent uppercase">
            {VEHICLE.shortName}
          </p>
          <p className="mt-1 text-sm font-semibold leading-snug">
            {VEHICLE.displayName}
          </p>
          <p className="mt-2 font-mono text-[11px] text-muted">{VEHICLE.vin}</p>
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Primary">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          if (href === "/search") {
            return (
              <button
                key={href}
                type="button"
                onClick={onOpenSearch}
                className={cn(
                  "tap-target flex items-center gap-3 rounded-lg px-3 text-left text-sm font-medium",
                  "text-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span className="flex-1">{label}</span>
                <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted">
                  ⌘K
                </kbd>
              </button>
            );
          }
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "tap-target flex items-center gap-3 rounded-lg px-3 text-sm font-medium",
                active
                  ? "bg-surface-2 text-accent"
                  : "text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border px-4 py-3 text-xs text-muted">
        {VEHICLE.engine.label}
        <br />
        {VEHICLE.cab} {VEHICLE.drive} · {VEHICLE.bedLengthFt} ft
      </div>
    </aside>
  );
}
