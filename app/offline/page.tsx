import { VehicleHeader } from "@/components/vehicle-header";

export default function OfflinePage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4">
        <h2 className="text-xl font-semibold">Offline</h2>
        <p className="mt-2 text-sm text-muted">
          Download progress for full PWA precache (manual JSON, pages, PDFs) lands with
          Serwist.
        </p>
      </div>
    </main>
  );
}
