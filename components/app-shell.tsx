"use client";

import { useCallback, useEffect, useState } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { DesktopSidebar } from "@/components/desktop-sidebar";
import { Providers } from "@/components/providers";
import { SearchPalette } from "@/components/search-palette";
import { StatusBar } from "@/components/status-bar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Providers>
      <StatusBar />
      <div className="mx-auto flex min-h-full w-full max-w-7xl">
        <DesktopSidebar onOpenSearch={openSearch} />
        <div className="pb-nav md:pb-0 min-h-full min-w-0 flex-1">{children}</div>
      </div>
      <div className="md:hidden">
        <BottomNav />
      </div>
      <SearchPalette open={searchOpen} onClose={closeSearch} />
    </Providers>
  );
}