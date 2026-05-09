import { startupMapResponseSchema } from "../schemas";
import type { StartupMapResponse, StartupTimelineEvent } from "../types";
import type { CameraState } from "./deck-map";

type MapDataUrlState = {
  county: string[];
  founded: string[];
  funding: string[];
  headcount: string[];
  lifecycle: string[];
  q: string;
  revenue: string[];
  sector: string[];
  signal: string[];
  stage: string[];
};

export const EMPTY_COMPANIES: StartupMapResponse["companies"] = [];
export const EMPTY_TIMELINE_EVENTS: StartupTimelineEvent[] = [];
export const EMPTY_FACETS: StartupMapResponse["facets"] = {
  counties: [],
  founded: [],
  funding: [],
  headcounts: [],
  lifecycles: [],
  revenue: [],
  sectors: [],
  signals: [],
  stages: [],
};

const cameraUrlKeys = ["bearing", "lat", "lng", "pitch", "z"] as const;

export function buildMapDataUrl(state: MapDataUrlState) {
  const params = new URLSearchParams();

  if (state.q) {
    params.set("q", state.q);
  }

  for (const sector of state.sector) {
    params.append("sector", sector);
  }

  for (const stage of state.stage) {
    params.append("stage", stage);
  }

  for (const county of state.county) {
    params.append("county", county);
  }

  for (const headcount of state.headcount) {
    params.append("headcount", headcount);
  }

  for (const founded of state.founded) {
    params.append("founded", founded);
  }

  for (const lifecycle of state.lifecycle) {
    params.append("lifecycle", lifecycle);
  }

  for (const signal of state.signal) {
    params.append("signal", signal);
  }

  for (const revenue of state.revenue) {
    params.append("revenue", revenue);
  }

  for (const funding of state.funding) {
    params.append("funding", funding);
  }

  return `/api/map/companies?${params.toString()}`;
}

export async function fetchMapData(url: string) {
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Map data request failed with ${response.status}`);
  }

  return startupMapResponseSchema.parse(await response.json());
}

export function toggleValue(activeValues: string[], value: string) {
  if (activeValues.includes(value)) {
    return activeValues.filter((activeValue) => activeValue !== value);
  }

  return [...activeValues, value];
}

function renderRelativeUrl(url: URL) {
  const search = url.searchParams.toString().replaceAll("%2C", ",");

  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}

export function replaceCameraUrl(camera: CameraState) {
  const url = new URL(window.location.href);

  for (const key of cameraUrlKeys) {
    url.searchParams.set(key, camera[key].toString());
  }

  // Map panning is high-frequency UI state. Bypass Next/nuqs history patches so
  // the address bar stays shareable without forcing the whole app to reconcile.
  window.History.prototype.replaceState.call(
    window.history,
    window.history.state,
    "",
    renderRelativeUrl(url),
  );
}
