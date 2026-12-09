import { VehicleHeader } from "@/components/vehicle-header";

export default function SearchPage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4">
        <h2 className="text-xl font-semibold">Search</h2>
        <p className="mt-2 text-sm text-muted">
          Full-text search across your VIN-filtered manual (Cmd/Ctrl-K on desktop)
          lands next.
        </p>
      </div>
    </main>
  );
}
