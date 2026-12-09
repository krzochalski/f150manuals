import { VehicleHeader } from "@/components/vehicle-header";
import { VEHICLE } from "@/data/vehicle";

export default function TowingPage() {
  return (
    <main>
      <VehicleHeader compact />
      <div className="px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-xl font-semibold">Towing</h2>
        <p className="mt-2 text-sm text-muted">
          Will highlight guide rows for{" "}
          <strong className="text-foreground">
            {VEHICLE.engine.label}, {VEHICLE.cab} {VEHICLE.drive}, {VEHICLE.bedLengthFt}{" "}
            ft box, {VEHICLE.wheelbaseIn}&quot; WB
          </strong>{" "}
          after towing PDF ingest.
        </p>
      </div>
    </main>
  );
}
