import { VEHICLE } from "@/data/vehicle";

export function VehicleHeader({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <header className="border-b border-border bg-surface px-4 py-3">
        <p className="text-xs tracking-wide text-muted uppercase">{VEHICLE.shortName}</p>
        <h1 className="text-lg font-semibold leading-tight">{VEHICLE.displayName}</h1>
        <p className="mt-0.5 font-mono text-xs text-muted">{VEHICLE.vin}</p>
      </header>
    );
  }

  return (
    <header className="relative overflow-hidden border-b border-border bg-surface px-4 pb-5 pt-4">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse at 20% 0%, color-mix(in oklab, var(--accent) 35%, transparent), transparent 55%)",
        }}
      />
      <p className="relative text-xs tracking-[0.14em] text-accent uppercase">
        Owner&apos;s manual · VIN-matched
      </p>
      <h1 className="relative mt-2 text-2xl font-semibold leading-tight tracking-tight">
        {VEHICLE.displayName}
      </h1>
      <p className="relative mt-1 text-sm text-muted">
        {VEHICLE.engine.label} · {VEHICLE.transmission.label}
        {VEHICLE.fuel.aftermarketLpg ? " · LPG" : ""}
      </p>
      <p className="relative mt-3 font-mono text-sm text-foreground/90">{VEHICLE.vin}</p>
      <dl className="relative mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <div>
          <dt className="text-muted">Cab / drive</dt>
          <dd>
            {VEHICLE.cab} {VEHICLE.drive}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Bed / WB</dt>
          <dd>
            {VEHICLE.bedLengthFt} ft · {VEHICLE.wheelbaseIn}&quot;
          </dd>
        </div>
        <div>
          <dt className="text-muted">Trim</dt>
          <dd>{VEHICLE.trim}</dd>
        </div>
        <div>
          <dt className="text-muted">Plant</dt>
          <dd>
            {VEHICLE.plant.city}, {VEHICLE.plant.state.slice(0, 2)}
          </dd>
        </div>
      </dl>
    </header>
  );
}
