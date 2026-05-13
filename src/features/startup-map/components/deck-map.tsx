"use client";

import type { PickingInfo } from "@deck.gl/core";
import { MapboxOverlay, type MapboxOverlayProps } from "@deck.gl/mapbox";
import { useTheme } from "next-themes";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Map, {
  NavigationControl,
  ScaleControl,
  useControl,
  type MapRef,
  type ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import {
  buildCliffCells,
  formatCliffValue,
  getCenteredCliffColumns,
  normalizeCliffTuning,
  type StartupMapCliffTuning,
} from "../map-cliff-layer";
import { getMapProviderConfig } from "../map-provider";
import {
  formatHeightValue,
  normalizeMapHeightScale,
  type StartupMapHeightMetric,
} from "../map-visualization";
import type { StartupMapCompany } from "../types";
import {
  buildDeckMapLayers,
  isCliffCell,
  type StartupMapPickObject,
} from "./deck-map-layers";
import { useOptionCameraDrag } from "./deck-map-camera-gesture";

type DeckMapProps = {
  companies: StartupMapCompany[];
  cliffTuning: StartupMapCliffTuning;
  flyToRequest: CompanyFlyToRequest | null;
  heightMetric: StartupMapHeightMetric;
  heightScale: number;
  initialCamera: CameraState;
  resetCameraTarget?: CameraState;
  focusedCompanySlugs: ReadonlySet<string> | null;
  resetCameraRequest: number;
  selectedSlug: string | null;
  onCameraChange: (viewState: CameraState) => void;
  onSelectCompany: (company: StartupMapCompany) => void;
};

export type CompanyFlyToRequest = {
  sequence: number;
  slug: string;
};

export type CameraState = {
  bearing: number;
  lat: number;
  lng: number;
  pitch: number;
  z: number;
};

type ViewState = {
  bearing: number;
  latitude: number;
  longitude: number;
  pitch: number;
  zoom: number;
};

const MAX_MAP_PITCH = 72;
const FLAT_SNAP_PITCH_THRESHOLD = 8;
const FLAT_CAMERA_EPSILON = 0.35;
const FLAT_SNAP_DURATION_MS = 520;
const FLAT_CLIFF_FADE_DURATION_MS = 340;

function DeckOverlay(props: MapboxOverlayProps) {
  const overlay = useControl(() => new MapboxOverlay(props));
  overlay.setProps(props);
  return null;
}

function toViewState(camera: CameraState): ViewState {
  return {
    bearing: camera.bearing,
    latitude: camera.lat,
    longitude: camera.lng,
    pitch: camera.pitch,
    zoom: camera.z,
  };
}

function cameraFromViewState(viewState: ViewState): CameraState {
  return {
    bearing: Number(viewState.bearing.toFixed(2)),
    lat: Number(viewState.latitude.toFixed(5)),
    lng: Number(viewState.longitude.toFixed(5)),
    pitch: Number(viewState.pitch.toFixed(2)),
    z: Number(viewState.zoom.toFixed(3)),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeBearing(bearing: number) {
  return ((((bearing + 180) % 360) + 360) % 360) - 180;
}

function isFlatCamera(camera: CameraState) {
  return (
    camera.pitch <= FLAT_CAMERA_EPSILON &&
    Math.abs(normalizeBearing(camera.bearing)) <= FLAT_CAMERA_EPSILON
  );
}

function shouldSnapCameraToFlat(camera: CameraState) {
  return camera.pitch <= FLAT_SNAP_PITCH_THRESHOLD && !isFlatCamera(camera);
}

function cameraFromMap(map: MapRef): CameraState {
  const center = map.getCenter();

  return {
    bearing: Number(map.getBearing().toFixed(2)),
    lat: Number(center.lat.toFixed(5)),
    lng: Number(center.lng.toFixed(5)),
    pitch: Number(map.getPitch().toFixed(2)),
    z: Number(map.getZoom().toFixed(3)),
  };
}

function escapeTooltip(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatCompanyCount(count: number) {
  return `${count.toLocaleString()} ${count === 1 ? "company" : "companies"}`;
}

function DeckMapComponent({
  cliffTuning,
  companies,
  flyToRequest,
  heightMetric,
  heightScale,
  initialCamera,
  resetCameraTarget = initialCamera,
  focusedCompanySlugs,
  resetCameraRequest,
  selectedSlug,
  onCameraChange,
  onSelectCompany,
}: DeckMapProps) {
  const { resolvedTheme } = useTheme();
  const mapRef = useRef<MapRef | null>(null);
  const handledFlySequenceRef = useRef<number | null>(null);
  const isOptionCameraDraggingRef = useRef(false);
  const isSnappingFlatRef = useRef(false);
  const flatSnapAnimationRef = useRef<number | null>(null);
  const flatSnapFallbackTimeoutRef = useRef<number | null>(null);
  const initialCliffVisibility = isFlatCamera(initialCamera) ? 0 : 1;
  const cliffVisibilityRef = useRef(initialCliffVisibility);
  const cliffVisibilityAnimationRef = useRef<number | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [currentCamera, setCurrentCamera] = useState(initialCamera);
  const [isFlatSnapActive, setIsFlatSnapActive] = useState(false);
  const [cliffVisibility, setCliffVisibility] = useState(
    initialCliffVisibility,
  );
  const [flatSnapProgress, setFlatSnapProgress] = useState(1);
  const mapMode = resolvedTheme === "light" ? "light" : "dark";
  const provider = getMapProviderConfig(mapMode);
  const normalizedCliffTuning = normalizeCliffTuning(cliffTuning);
  const normalizedHeightScale = normalizeMapHeightScale(heightScale);
  const isExtruded = heightMetric !== "none";
  const cliffCells = useMemo(
    () =>
      buildCliffCells(companies, heightMetric, normalizedCliffTuning.cellSize),
    [companies, heightMetric, normalizedCliffTuning.cellSize],
  );
  const cliffColumns = useMemo(
    () => getCenteredCliffColumns(normalizedCliffTuning.towerCount),
    [normalizedCliffTuning.towerCount],
  );
  const isFlat = isFlatSnapActive || isFlatCamera(currentCamera);

  const startFlatSnapFlip = useCallback(() => {
    if (flatSnapAnimationRef.current !== null) {
      cancelAnimationFrame(flatSnapAnimationRef.current);
      flatSnapAnimationRef.current = null;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFlatSnapProgress(1);
      return;
    }

    const startedAt = performance.now();
    setFlatSnapProgress(0);

    function tick(now: number) {
      const progress = clamp((now - startedAt) / FLAT_SNAP_DURATION_MS, 0, 1);

      setFlatSnapProgress(progress);

      if (progress < 1) {
        flatSnapAnimationRef.current = requestAnimationFrame(tick);
        return;
      }

      flatSnapAnimationRef.current = null;
    }

    flatSnapAnimationRef.current = requestAnimationFrame(tick);
  }, []);

  const snapCameraToFlat = useCallback(
    (map: MapRef) => {
      if (isSnappingFlatRef.current) {
        return;
      }

      isSnappingFlatRef.current = true;
      setIsFlatSnapActive(true);
      startFlatSnapFlip();
      let didFinish = false;
      const rawMap = map.getMap();

      function finishFlatSnap() {
        if (didFinish) {
          return;
        }

        didFinish = true;
        rawMap.off("moveend", finishFlatSnap);

        if (flatSnapFallbackTimeoutRef.current !== null) {
          window.clearTimeout(flatSnapFallbackTimeoutRef.current);
          flatSnapFallbackTimeoutRef.current = null;
        }

        if (!isFlatCamera(cameraFromMap(map))) {
          map.jumpTo({ bearing: 0, pitch: 0 });
        }

        const flatCamera = cameraFromMap(map);
        isSnappingFlatRef.current = false;
        setCurrentCamera(flatCamera);
        setIsFlatSnapActive(false);
        onCameraChange(flatCamera);
      }

      void rawMap.once("moveend", finishFlatSnap);
      flatSnapFallbackTimeoutRef.current = window.setTimeout(
        finishFlatSnap,
        FLAT_SNAP_DURATION_MS + 120,
      );
      map.easeTo({
        bearing: 0,
        duration: FLAT_SNAP_DURATION_MS,
        easing: (time) => 1 - (1 - time) ** 3,
        pitch: 0,
      });
    },
    [onCameraChange, startFlatSnapFlip],
  );

  useEffect(() => {
    return () => {
      if (flatSnapAnimationRef.current !== null) {
        cancelAnimationFrame(flatSnapAnimationRef.current);
      }

      if (flatSnapFallbackTimeoutRef.current !== null) {
        window.clearTimeout(flatSnapFallbackTimeoutRef.current);
      }

      if (cliffVisibilityAnimationRef.current !== null) {
        cancelAnimationFrame(cliffVisibilityAnimationRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const targetVisibility = isFlat ? 0 : 1;
    const startVisibility = cliffVisibilityRef.current;

    if (cliffVisibilityAnimationRef.current !== null) {
      cancelAnimationFrame(cliffVisibilityAnimationRef.current);
      cliffVisibilityAnimationRef.current = null;
    }

    if (Math.abs(startVisibility - targetVisibility) < 0.01) {
      cliffVisibilityRef.current = targetVisibility;
      cliffVisibilityAnimationRef.current = requestAnimationFrame(() => {
        setCliffVisibility(targetVisibility);
        cliffVisibilityAnimationRef.current = null;
      });
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cliffVisibilityRef.current = targetVisibility;
      cliffVisibilityAnimationRef.current = requestAnimationFrame(() => {
        setCliffVisibility(targetVisibility);
        cliffVisibilityAnimationRef.current = null;
      });
      return;
    }

    const startedAt = performance.now();

    function tick(now: number) {
      const progress = clamp(
        (now - startedAt) / FLAT_CLIFF_FADE_DURATION_MS,
        0,
        1,
      );
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextVisibility =
        startVisibility + (targetVisibility - startVisibility) * easedProgress;

      cliffVisibilityRef.current = nextVisibility;
      setCliffVisibility(nextVisibility);

      if (progress < 1) {
        cliffVisibilityAnimationRef.current = requestAnimationFrame(tick);
        return;
      }

      cliffVisibilityRef.current = targetVisibility;
      setCliffVisibility(targetVisibility);
      cliffVisibilityAnimationRef.current = null;
    }

    cliffVisibilityAnimationRef.current = requestAnimationFrame(tick);
  }, [isFlat]);

  useEffect(() => {
    if (
      !flyToRequest ||
      handledFlySequenceRef.current === flyToRequest.sequence ||
      !isMapLoaded
    ) {
      return;
    }

    const company = companies.find(
      (candidate) => candidate.slug === flyToRequest.slug,
    );
    const map = mapRef.current;

    if (!company || !map) {
      return;
    }

    handledFlySequenceRef.current = flyToRequest.sequence;
    const stayFlatBev = isFlatCamera(cameraFromMap(map));
    map.flyTo({
      bearing: map.getBearing(),
      center: [company.longitude, company.latitude],
      curve: 1.25,
      duration: 1150,
      pitch: stayFlatBev ? 0 : Math.max(map.getPitch(), 50),
      zoom: Math.max(map.getZoom(), 12.15),
    });
  }, [companies, flyToRequest, isMapLoaded]);

  useEffect(() => {
    if (!isMapLoaded || resetCameraRequest === 0 || !mapRef.current) {
      return;
    }

    mapRef.current.easeTo({
      bearing: resetCameraTarget.bearing,
      center: [resetCameraTarget.lng, resetCameraTarget.lat],
      duration: 520,
      pitch: resetCameraTarget.pitch,
      zoom: resetCameraTarget.z,
    });
  }, [isMapLoaded, resetCameraRequest, resetCameraTarget]);

  useOptionCameraDrag({
    cameraFromMap,
    isMapLoaded,
    isOptionCameraDraggingRef,
    mapRef,
    onCameraChange,
    setCurrentCamera,
    shouldSnapCameraToFlat,
    snapCameraToFlat,
  });

  const layers = useMemo(
    () =>
      buildDeckMapLayers({
        cliffCells,
        cliffColumns,
        cliffVisibility,
        companies,
        flatSnapProgress,
        heightMetric,
        isExtruded,
        isFlat,
        mapMode,
        normalizedCliffTuning,
        normalizedHeightScale,
        focusedCompanySlugs,
        onSelectCompany,
        selectedSlug,
      }),
    [
      cliffCells,
      cliffColumns,
      cliffVisibility,
      companies,
      flatSnapProgress,
      heightMetric,
      isExtruded,
      isFlat,
      mapMode,
      normalizedCliffTuning,
      normalizedHeightScale,
      focusedCompanySlugs,
      onSelectCompany,
      selectedSlug,
    ],
  );

  function handleMove(event: ViewStateChangeEvent) {
    setCurrentCamera(cameraFromViewState(event.viewState));
  }

  function handleMoveEnd(event: ViewStateChangeEvent) {
    const nextCamera = cameraFromViewState(event.viewState);
    setCurrentCamera(nextCamera);

    if (isOptionCameraDraggingRef.current) {
      return;
    }

    if (isSnappingFlatRef.current) {
      return;
    }

    if (shouldSnapCameraToFlat(nextCamera) && mapRef.current) {
      snapCameraToFlat(mapRef.current);
      return;
    }

    onCameraChange(nextCamera);
  }

  return (
    <div
      className="relative h-full overflow-hidden bg-[#050b12]"
      data-map-mode={mapMode}
      data-map-style-url={provider.styleUrl}
    >
      <Map
        ref={mapRef}
        initialViewState={toViewState(initialCamera)}
        mapStyle={provider.styleUrl}
        maxPitch={MAX_MAP_PITCH}
        minZoom={5.5}
        reuseMaps
        onLoad={() => {
          if (mapRef.current) {
            mapRef.current.jumpTo({
              bearing: initialCamera.bearing,
              center: [initialCamera.lng, initialCamera.lat],
              pitch: initialCamera.pitch,
              zoom: initialCamera.z,
            });

            const loadedCamera = cameraFromMap(mapRef.current);
            setCurrentCamera(loadedCamera);

            if (shouldSnapCameraToFlat(loadedCamera)) {
              snapCameraToFlat(mapRef.current);
            }
          }

          setIsMapLoaded(true);
        }}
        onMove={handleMove}
        onMoveEnd={handleMoveEnd}
      >
        {isMapLoaded ? (
          <DeckOverlay
            getTooltip={({ object }: PickingInfo<StartupMapPickObject>) =>
              object
                ? {
                    html: isCliffCell(object)
                      ? [
                          `<strong>${escapeTooltip(object.primaryCompany.city ?? "Utah")}</strong>`,
                          formatCompanyCount(object.count),
                          `Height: ${escapeTooltip(formatCliffValue(object.value, heightMetric))}`,
                        ].join("<br/>")
                      : [
                          `<strong>${escapeTooltip(object.name)}</strong>`,
                          escapeTooltip(object.city ?? "Utah") +
                            (object.stage
                              ? ` · ${escapeTooltip(object.stage.name)}`
                              : ""),
                          `Height: ${escapeTooltip(formatHeightValue(object, heightMetric))}`,
                        ].join("<br/>"),
                  }
                : null
            }
            interleaved={false}
            layers={layers}
          />
        ) : null}
        <NavigationControl position="top-right" visualizePitch />
        <ScaleControl position="bottom-left" unit="imperial" />
      </Map>
      <div className="startup-map-grid-overlay pointer-events-none absolute inset-0" />
      <div className="startup-map-vignette pointer-events-none absolute inset-0" />
    </div>
  );
}

export const DeckMap = memo(DeckMapComponent);
