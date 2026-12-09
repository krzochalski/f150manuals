import { SearchPanel } from "@/components/search-panel";
import { VehicleHeader } from "@/components/vehicle-header";

export default function SearchPage() {
  return (
    <main>
      <VehicleHeader compact />
      <SearchPanel autoFocus />
    </main>
  );
}
