"use client";

import { useEffect, useMemo, useState } from "react";
import { VehicleHeader } from "@/components/vehicle-header";
import { nextDue, SERVICE_INTERVALS } from "@/data/service-intervals";
import { VEHICLE } from "@/data/vehicle";
import { useAuth } from "@/lib/auth-context";
import {
  addServiceEntry,
  deleteServiceEntry,
  watchServiceLog,
  type ServiceEntry,
} from "@/lib/user-data";

export default function ServicePage() {
  const { user, ready, signIn } = useAuth();
  const [odometerKm, setOdometerKm] = useState<number>(VEHICLE.odometerKmApprox);
  const [entries, setEntries] = useState<ServiceEntry[]>([]);
  const [work, setWork] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [km, setKm] = useState(String(VEHICLE.odometerKmApprox));
  const [cost, setCost] = useState("");
  const [workshop, setWorkshop] = useState("");
  const [intervalId, setIntervalId] = useState(SERVICE_INTERVALS[0]?.id ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      setEntries([]);
      return;
    }
    return watchServiceLog(user.uid, setEntries);
  }, [user]);

  const dueRows = useMemo(() => {
    return SERVICE_INTERVALS.map((interval) => {
      const related = entries.filter((e) => e.intervalId === interval.id);
      const last = related[0];
      const due = nextDue({
        interval,
        lastKm: last?.km,
        lastDate: last?.date,
        currentKm: odometerKm,
      });
      return { interval, due, last };
    });
  }, [entries, odometerKm]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !work.trim()) return;
    setSaving(true);
    try {
      await addServiceEntry(user.uid, {
        work: work.trim(),
        date,
        km: Number(km) || odometerKm,
        cost: cost ? Number(cost) : undefined,
        workshop: workshop.trim() || undefined,
        intervalId: intervalId || undefined,
      });
      setWork("");
      setCost("");
      setWorkshop("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">Service log</h2>
        <p className="mt-1 text-sm text-muted">
          Intervals tuned for {VEHICLE.shortName} · {VEHICLE.engine.label} + LPG
        </p>

        <label className="mt-4 block">
          <span className="text-sm text-muted">Current odometer (km)</span>
          <input
            type="number"
            className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 font-mono"
            value={odometerKm}
            onChange={(e) => setOdometerKm(Number(e.target.value) || 0)}
          />
        </label>

        <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">
          Next due
        </h3>
        <ul className="mt-2 flex flex-col gap-2">
          {dueRows.map(({ interval, due, last }) => (
            <li
              key={interval.id}
              className={`rounded-xl border px-4 py-3 ${
                due.overdue ? "border-danger/50 bg-danger/5" : "border-border bg-surface"
              }`}
            >
              <p className="font-medium">{interval.name}</p>
              <p className="text-sm text-muted">
                Due: <span className="text-foreground">{due.label}</span>
                {last ? ` · last ${last.date} @ ${last.km.toLocaleString("en-GB")} km` : ""}
              </p>
              {interval.note && (
                <p className="mt-1 text-xs text-muted">{interval.note}</p>
              )}
            </li>
          ))}
        </ul>

        {!ready && (
          <p className="mt-6 text-sm text-muted">Loading account…</p>
        )}
        {ready && !user && (
          <div className="mt-6 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm text-muted">
              Sign in to save service history and sync across devices (Firestore on
              Spark).
            </p>
            <button
              type="button"
              className="tap-target mt-3 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-background"
              onClick={() => void signIn()}
            >
              Sign in with Google
            </button>
          </div>
        )}

        {user && (
          <>
            <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Add entry
              </h3>
              <label className="block">
                <span className="text-sm text-muted">Work</span>
                <input
                  required
                  className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                  value={work}
                  onChange={(e) => setWork(e.target.value)}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm text-muted">Date</span>
                  <input
                    type="date"
                    className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-muted">Km</span>
                  <input
                    type="number"
                    className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                    value={km}
                    onChange={(e) => setKm(e.target.value)}
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-sm text-muted">Interval (optional)</span>
                <select
                  className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                  value={intervalId}
                  onChange={(e) => setIntervalId(e.target.value)}
                >
                  <option value="">—</option>
                  {SERVICE_INTERVALS.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm text-muted">Cost</span>
                  <input
                    type="number"
                    className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-muted">Workshop</span>
                  <input
                    className="tap-target mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2"
                    value={workshop}
                    onChange={(e) => setWorkshop(e.target.value)}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="tap-target rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-background disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save entry"}
              </button>
            </form>

            <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted">
              History
            </h3>
            {entries.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No entries yet.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-border bg-surface px-4 py-3"
                  >
                    <ServiceEntrySummary entry={entry} />
                    <button
                      type="button"
                      className="tap-target mt-2 text-xs text-danger"
                      onClick={() => void deleteServiceEntry(user.uid, entry.id)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function ServiceEntrySummary({ entry }: { entry: ServiceEntry }) {
  const interval = SERVICE_INTERVALS.find((i) => i.id === entry.intervalId);
  return (
    <>
      <p className="font-medium">{entry.work}</p>
      <p className="text-sm text-muted">
        {entry.date} · {entry.km.toLocaleString("en-GB")} km
        {interval ? ` · ${interval.name}` : ""}
        {entry.workshop ? ` · ${entry.workshop}` : ""}
        {entry.cost != null ? ` · ${entry.cost}` : ""}
      </p>
    </>
  );
}