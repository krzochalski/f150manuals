import { VEHICLE } from "@/data/vehicle";

export function VehicleHeader({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <header className="border-b border-border bg-surface px-4 py-3 md:px-8">
        <p className="text-xs tracking-wide text-muted uppercase md:hidden">
          {VEHICLE.shortName}
        </p>
        <h1 className="text-lg font-semibold leading-tight md:text-2xl">
          {VEHICLE.displayName}
        </h1>
        <p className="mt-0.5 font-mono text-xs text-muted md:text-sm">{VEHICLE.vin}</p>
      </header>
    );
  }

  return (
    <header className="relative overflow-hidden border-b border-border bg-surface px-4 pb-5 pt-4 md:px-8 md:pb-8 md:pt-6">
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
      <h1 className="relative mt-2 max-w-3xl text-2xl font-semibold leading-tight tracking-tight md:text-4xl">
        {VEHICLE.displayName}
      </h1>
      <p className="relative mt-1 text-sm text-muted md:text-base">
        {VEHICLE.engine.label} · {VEHICLE.transmission.label}
        {VEHICLE.fuel.aftermarketLpg ? " · LPG" : ""}
      </p>
      <p className="relative mt-3 font-mono text-sm text-foreground/90 md:text-base">
        {VEHICLE.vin}
      </p>
      <dl className="relative mt-4 grid max-w-3xl grid-cols-2 gap-x-3 gap-y-2 text-sm md:grid-cols-4 md:gap-4">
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
