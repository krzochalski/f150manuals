"use client";

import Link from "next/link";
import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";

export default function MorePage() {
  const { user, signIn, signOut } = useAuth();
  const { lang, setLang, t, highContrast, setHighContrast } = useI18n();

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">{t("more")}</h2>
        <ul className="mt-4 flex flex-col gap-2">
          <li>
            <Link
              href="/towing"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              {t("towing")}
            </Link>
          </li>
          <li>
            <Link
              href="/warning-lights"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              {t("warningLights")}
            </Link>
          </li>
          <li>
            <Link
              href="/offline"
              className="tap-target block rounded-xl border border-border bg-surface px-4 py-3"
            >
              {t("offline")}
            </Link>
          </li>
        </ul>

        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface px-4 py-3">
          <div>
            <p className="text-sm font-medium">{t("language")}</p>
            <div className="mt-2 flex gap-2">
              {(["en", "pl"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`tap-target rounded-lg px-3 py-1.5 text-sm uppercase ${
                    lang === code
                      ? "bg-accent text-background font-semibold"
                      : "border border-border"
                  }`}
                  onClick={() => setLang(code)}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-sm font-medium">{t("highContrast")}</span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-accent"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
            />
          </label>

          {user ? (
            <button
              type="button"
              className="tap-target rounded-lg border border-border px-3 py-2 text-sm"
              onClick={() => void signOut()}
            >
              {t("signOut")} · {user.email}
            </button>
          ) : (
            <button
              type="button"
              className="tap-target rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-background"
              onClick={() => void signIn()}
            >
              {t("signIn")}
            </button>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <p className="text-muted">VIN</p>
          <p className="mt-1 font-mono text-base">{VEHICLE.vin}</p>
          <p className="mt-2 text-muted">
            {VEHICLE.displayName}
            <br />
            {VEHICLE.engine.label} · {VEHICLE.transmission.code}
          </p>
        </div>
      </div>
    </main>
  );
}