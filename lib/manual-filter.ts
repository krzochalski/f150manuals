import {
  isIrrelevantVariantTitle,
  isMyEngineSection,
  VEHICLE,
} from "@/data/vehicle";

export interface FilterableNode {
  title: string;
  engineFilter?: string | null;
  children?: FilterableNode[];
}

/**
 * Keep sections that apply to VIN 1FTFW1E53PKF20002.
 * - Drop Police Responder / Raptor-only titles by default
 * - Keep only 5.0L engine variants unless showAllEngines
 */
export function filterForMyTruck<T extends FilterableNode>(
  nodes: T[],
  opts: { showAllEngines?: boolean; showSpecialVariants?: boolean } = {},
): T[] {
  const showAllEngines = opts.showAllEngines ?? false;
  const showSpecialVariants = opts.showSpecialVariants ?? false;

  const out: T[] = [];
  for (const node of nodes) {
    if (!showSpecialVariants && isIrrelevantVariantTitle(node.title)) {
      continue;
    }
    if (
      !showAllEngines &&
      node.engineFilter &&
      node.engineFilter !== VEHICLE.engine.filterKey
    ) {
      continue;
    }
    if (
      !showAllEngines &&
      !node.engineFilter &&
      !isMyEngineSection(node.title, node.engineFilter)
    ) {
      // Title-only other-engine pages without a tag
      continue;
    }

    const children = node.children
      ? filterForMyTruck(node.children as T[], opts)
      : undefined;

    out.push({
      ...node,
      ...(children ? { children } : {}),
    });
  }
  return out;
}
