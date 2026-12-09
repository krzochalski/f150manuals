import { VEHICLE } from "@/data/vehicle";

/** VIN-locked quick reference. Values from 2023 Owner's Manual Capacities chapter + 10R80/LPG notes. */
export interface QuickRefItem {
  id: string;
  category: string;
  label: string;
  value: string;
  note?: string;
  sourcePage?: number;
  sourcePath?: string;
}

export const QUICK_REF: QuickRefItem[] = [
  {
    id: "oil",
    category: "Fluids",
    label: "Engine oil",
    value: "7.75 qt (7.33 L) · Motorcraft SAE 5W-30 Synthetic Blend (WSS-M2C961-A1)",
    note: VEHICLE.fuel.lpgNote,
    sourcePage: 604,
    sourcePath:
      "capacities-and-specifications/engine-oil-capacity-and-specification-50l",
  },
  {
    id: "oil-filter",
    category: "Parts",
    label: "Oil filter",
    value: "Motorcraft FL-500-S",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "coolant",
    category: "Fluids",
    label: "Engine coolant",
    value: "Motorcraft Yellow Prediluted Antifreeze/Coolant (WSS-M97B57-A2)",
    note: "Confirm exact volume on Capacities page for 5.0L; change every 5 yr / 100k km.",
    sourcePage: 609,
    sourcePath:
      "capacities-and-specifications/cooling-system-capacity-and-specification-50l",
  },
  {
    id: "trans",
    category: "Fluids",
    label: "Transmission (10R80)",
    value: "Motorcraft MERCON ULV",
    note: `${VEHICLE.transmission.label}. Change every ~60,000 km.`,
    sourcePage: 268,
    sourcePath: "automatic-transmission",
  },
  {
    id: "tcase",
    category: "Fluids",
    label: "Transfer case",
    value: "1.5 qt (1.4 L) · Motorcraft MERCON LV (electronic shift-on-the-fly 4x4)",
    sourcePage: 620,
    sourcePath:
      "capacities-and-specifications/transfer-case-fluid-capacity-and-specification",
  },
  {
    id: "faxle",
    category: "Fluids",
    label: "Front axle",
    value: "1.8 qt (1.7 L) standard · MERCON LV",
    sourcePage: 621,
    sourcePath:
      "capacities-and-specifications/front-axle-fluid-capacity-and-specification",
  },
  {
    id: "raxle",
    category: "Fluids",
    label: "Rear axle",
    value: "Motorcraft SAE 75W-85 Premium Synthetic Hypoid (WSS-M2C942-A)",
    note: "Volume depends on axle size (8.8\" ≈ 2.0–2.1 qt; 9.75\" ≈ 2.2–2.3 qt).",
    sourcePage: 622,
    sourcePath:
      "capacities-and-specifications/rear-axle-fluid-capacity-and-specification",
  },
  {
    id: "brake",
    category: "Fluids",
    label: "Brake fluid",
    value: "DOT 4 LV from a sealed container (Motorcraft)",
    note: "Replace every 2 years.",
    sourcePage: 619,
    sourcePath: "capacities-and-specifications/brake-fluid-specification",
  },
  {
    id: "fuel",
    category: "Fluids",
    label: "Fuel tank",
    value: "Gasoline tank (non-HEV) + aftermarket LPG",
    note: "See fuel chapter for exact gasoline capacity; LPG tank is aftermarket.",
    sourcePage: 611,
    sourcePath:
      "capacities-and-specifications/fuel-tank-capacity-excluding-hybrid-electric-vehicle-hev",
  },
  {
    id: "air-filter",
    category: "Parts",
    label: "Air filter",
    value: "Motorcraft FA-1883",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "cabin-filter",
    category: "Parts",
    label: "Cabin filter",
    value: "Motorcraft FP-92",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "plugs",
    category: "Parts",
    label: "Spark plugs",
    value: "Motorcraft SP-588",
    note: "Replace every 50–60k km.",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "battery",
    category: "Parts",
    label: "Battery",
    value: "BAGM-48H6-760 (standard) / BAGM-94RH7-800 (optional)",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "wipers",
    category: "Parts",
    label: "Wiper blades",
    value: "Motorcraft WW-2208",
    sourcePage: 593,
    sourcePath: "capacities-and-specifications/motorcraft-parts-50l",
  },
  {
    id: "wheels",
    category: "Chassis",
    label: "Wheel nut torque",
    value: "See Wheel Nuts (p.580–581) for torque table",
    sourcePage: 580,
    sourcePath: "changing-a-road-wheel/wheel-nuts",
  },
  {
    id: "tyres",
    category: "Chassis",
    label: "Tyre pressures",
    value: "Use the door-jamb tyre label for this truck’s fitment",
    sourcePage: 554,
    sourcePath: "tire-care/checking-the-tire-pressures",
  },
  {
    id: "fuses",
    category: "Electrical",
    label: "Fuses",
    value: "Under-hood + BCM fuse boxes",
    sourcePage: 492,
    sourcePath: "fuses",
  },
];
