"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "pl";

const DICT = {
  en: {
    map: "Contents",
    search: "Search",
    quickRef: "Quick ref",
    service: "Service",
    more: "More",
    offline: "Offline",
    warningLights: "Warning lights",
    towing: "Towing",
    showAllEngines: "Show all engines",
    showSpecial: "Show Raptor / Police",
    signIn: "Sign in with Google",
    signOut: "Sign out",
    online: "Online",
    offlineStatus: "Offline",
    pendingSync: "Pending sync",
    highContrast: "High contrast",
    language: "Language",
    bookmarks: "Bookmarks",
    notes: "Notes",
    addNote: "Add note",
    starSection: "Bookmark",
    availableOffline: "Available offline",
    downloadOffline: "Download for offline",
    updateAvailable: "Update available",
  },
  pl: {
    map: "Spis treści",
    search: "Szukaj",
    quickRef: "Szybkie info",
    service: "Serwis",
    more: "Więcej",
    offline: "Offline",
    warningLights: "Kontrolki",
    towing: "Holowanie",
    showAllEngines: "Pokaż wszystkie silniki",
    showSpecial: "Pokaż Raptor / Police",
    signIn: "Zaloguj przez Google",
    signOut: "Wyloguj",
    online: "Online",
    offlineStatus: "Offline",
    pendingSync: "Oczekuje na sync",
    highContrast: "Wysoki kontrast",
    language: "Język",
    bookmarks: "Zakładki",
    notes: "Notatki",
    addNote: "Dodaj notatkę",
    starSection: "Dodaj zakładkę",
    availableOffline: "Dostępne offline",
    downloadOffline: "Pobierz offline",
    updateAvailable: "Dostępna aktualizacja",
  },
} as const;

export type UiKey = keyof (typeof DICT)["en"];

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: UiKey) => string;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
};

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [highContrast, setHcState] = useState(false);

  useEffect(() => {
    const l = localStorage.getItem("f150.lang");
    const hc = localStorage.getItem("f150.hc");
    if (l === "en" || l === "pl") setLangState(l);
    if (hc === "1") setHcState(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("hc", highContrast);
  }, [highContrast]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("f150.lang", l);
  }, []);

  const setHighContrast = useCallback((v: boolean) => {
    setHcState(v);
    localStorage.setItem("f150.hc", v ? "1" : "0");
  }, []);

  const t = useCallback((key: UiKey) => DICT[lang][key] ?? DICT.en[key], [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t, highContrast, setHighContrast }),
    [lang, setLang, t, highContrast, setHighContrast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}
