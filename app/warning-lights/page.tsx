import { VehicleHeader } from "@/components/vehicle-header";

export default function WarningLightsPage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4">
        <h2 className="text-xl font-semibold">Warning lights</h2>
        <p className="mt-2 text-sm text-muted">
          Symbol grid from the Symbols Glossary (p.30–32) comes next.
        </p>
      </div>
    </main>
  );
}
