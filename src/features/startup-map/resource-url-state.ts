import type { StartupMapUrlState } from "./url-state";
import type {
  ResourceSelection,
  ResourceSelectionDimension,
} from "./resource-taxonomy";

type ResourceUrlStatePatch = Pick<
  StartupMapUrlState,
  | "resourceContext"
  | "resourceIntent"
  | "resourceLocation"
  | "resourceSector"
  | "resourceStage"
>;

function toggleResourceValue(activeValues: string[], value: string) {
  if (activeValues.includes(value)) {
    return activeValues.filter((activeValue) => activeValue !== value);
  }

  return [...activeValues, value];
}

export function buildResourceSelection(
  state: ResourceUrlStatePatch,
): ResourceSelection {
  return {
    context: state.resourceContext,
    intent: state.resourceIntent,
    location: state.resourceLocation,
    sector: state.resourceSector,
    stage: state.resourceStage,
  };
}

export const clearResourceSelectionPatch: ResourceUrlStatePatch = {
  resourceContext: [],
  resourceIntent: [],
  resourceLocation: [],
  resourceSector: [],
  resourceStage: [],
};

export function buildResourceSelectionPatch(
  dimension: ResourceSelectionDimension,
  value: string,
  activeValues: string[],
): Partial<StartupMapUrlState> {
  const nextValues = toggleResourceValue(activeValues, value);

  switch (dimension) {
    case "context":
      return { resourceContext: nextValues };
    case "intent":
      return { resourceIntent: nextValues };
    case "location":
      return { resourceLocation: nextValues };
    case "sector":
      return { resourceSector: nextValues };
    case "stage":
      return { resourceStage: nextValues };
    default:
      return {};
  }
}

export function buildFocusedResourceProfilePatch(
  companySlug: string,
): Partial<StartupMapUrlState> {
  return {
    company: companySlug,
  };
}

export function buildMapCompanyViewPatch(
  companySlug: string,
): Partial<StartupMapUrlState> {
  return {
    company: companySlug,
  };
}
