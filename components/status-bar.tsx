"use client";

import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";

export function StatusBar() {
  const { online } = useAuth();
  const { t } = useI18n();
  return (
    <div
      className="flex items-center gap-2 px-4 py-1 text-xs md:px-8"
      aria-live="polite"
    >
      <span
        className={`inline-block h-2 w-2 rounded-full ${online ? "bg-ok" : "bg-danger"}`}
      />
      <span className="text-muted">{online ? t("online") : t("offlineStatus")}</span>
    </div>
  );
}
