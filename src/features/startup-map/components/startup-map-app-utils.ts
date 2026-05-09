import {
  normalizeMapHeightScale,
  startupMapHeightMetrics,
  type StartupMapHeightMetric,
} from "../map-visualization";
import { startupMapResponseSchema } from "../schemas";
import type { StartupMapResponse, StartupTimelineEvent } from "../types";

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

const internalMapUrlKeys = [
  "bearing",
  "cliffCellSize",
  "cliffHexRadius",
  "cliffMarkerScale",
  "cliffTowerCount",
  "cliffVerticalDamping",
  "heightMetric",
  "heightScale",
  "lat",
  "lng",
  "pitch",
  "z",
] as const;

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

export function removeInternalMapUrlState() {
  const url = new URL(window.location.href);
  let didRemoveInternalState = false;

  for (const key of internalMapUrlKeys) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      didRemoveInternalState = true;
    }
  }

  if (!didRemoveInternalState) {
    return;
  }

  window.history.replaceState(window.history.state, "", renderRelativeUrl(url));
}

const MAP_CANVAS_SESSION_KEY = "startup-map-canvas-v1";

export type PersistedMapCanvasState = {
  camera: {
    bearing: number;
    lat: number;
    lng: number;
    pitch: number;
    z: number;
  };
  heightMetric: StartupMapHeightMetric;
  heightScale: number;
};

function isHeightMetric(value: unknown): value is StartupMapHeightMetric {
  return (
    typeof value === "string" &&
    (startupMapHeightMetrics as readonly string[]).includes(value)
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadPersistedMapCanvas(): PersistedMapCanvasState | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }

  try {
    const raw = sessionStorage.getItem(MAP_CANVAS_SESSION_KEY);
    if (!raw) {
      return null;
    }

    const data = JSON.parse(raw) as unknown;
    if (!isUnknownRecord(data)) {
      return null;
    }

    const camRaw = data.camera;
    if (!isUnknownRecord(camRaw)) {
      return null;
    }

    if (
      !isFiniteNumber(camRaw.bearing) ||
      !isFiniteNumber(camRaw.lat) ||
      !isFiniteNumber(camRaw.lng) ||
      !isFiniteNumber(camRaw.pitch) ||
      !isFiniteNumber(camRaw.z)
    ) {
      return null;
    }

    if (
      !isHeightMetric(data.heightMetric) ||
      !isFiniteNumber(data.heightScale)
    ) {
      return null;
    }

    return {
      camera: {
        bearing: camRaw.bearing,
        lat: camRaw.lat,
        lng: camRaw.lng,
        pitch: camRaw.pitch,
        z: camRaw.z,
      },
      heightMetric: data.heightMetric,
      heightScale: normalizeMapHeightScale(data.heightScale),
    };
  } catch {
    return null;
  }
}

export function persistMapCanvas(state: PersistedMapCanvasState): void {
  if (typeof sessionStorage === "undefined") {
    return;
  }

  try {
    sessionStorage.setItem(MAP_CANVAS_SESSION_KEY, JSON.stringify(state));
  } catch {
    // Private mode / quota — ignore.
  }
}
