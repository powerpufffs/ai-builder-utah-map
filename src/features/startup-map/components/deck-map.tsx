"use client";

import type { Layer, PickingInfo } from "@deck.gl/core";
import { ColumnLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import { MapboxOverlay, type MapboxOverlayProps } from "@deck.gl/mapbox";
import { useTheme } from "next-themes";
import { memo, useMemo } from "react";
import Map, {
  NavigationControl,
  ScaleControl,
  useControl,
  type ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import {
  buildCliffCells,
  cliffCellHasSelectedCompany,
  cliffColumnElevation,
  formatCliffValue,
  getCenteredCliffColumns,
  normalizeCliffTuning,
  type StartupMapCliffTuning,
  type StartupMapCliffCell,
} from "../map-cliff-layer";
import { getMapProviderConfig } from "../map-provider";
import {
  formatHeightValue,
  normalizeMapHeightScale,
  type StartupMapHeightMetric,
} from "../map-visualization";
import type { StartupMapCompany } from "../types";

type DeckMapProps = {
  companies: StartupMapCompany[];
  cliffTuning: StartupMapCliffTuning;
  heightMetric: StartupMapHeightMetric;
  heightScale: number;
  initialCamera: CameraState;
  selectedSlug: string | null;
  onCameraChange: (viewState: CameraState) => void;
  onSelectCompany: (company: StartupMapCompany) => void;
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

type StartupMapPickObject = StartupMapCompany | StartupMapCliffCell;

function DeckOverlay(props: MapboxOverlayProps) {
  const overlay = useControl(() => new MapboxOverlay(props));
  overlay.setProps(props);
  return null;
}

function companyColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
): [number, number, number, number] {
  if (company.slug === selectedSlug) {
    return [255, 202, 57, 235];
  }

  const primarySector = company.sectors[0]?.slug;

  if (primarySector === "fintech") {
    return [41, 210, 198, 200];
  }

  if (primarySector === "bio-medical-tech") {
    return [124, 211, 149, 205];
  }

  if (primarySector === "energy") {
    return [255, 124, 77, 200];
  }

  if (primarySector === "consumer") {
    return [196, 181, 253, 195];
  }

  return [246, 190, 64, 205];
}

function companyColumnColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
  colorLift = 0,
  alphaMultiplier = 1,
): [number, number, number, number] {
  const [red, green, blue, alpha] = companyColor(company, selectedSlug);

  return [
    Math.min(255, Math.round(red + (255 - red) * colorLift)),
    Math.min(255, Math.round(green + (255 - green) * colorLift)),
    Math.min(255, Math.round(blue + (255 - blue) * colorLift)),
    Math.min(245, Math.round((alpha + 18) * alphaMultiplier)),
  ];
}

function companyGroundColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
  isExtruded: boolean,
): [number, number, number, number] {
  const [red, green, blue, alpha] = companyColor(company, selectedSlug);

  return isExtruded
    ? [red, green, blue, Math.round(alpha * 0.56)]
    : [red, green, blue, alpha];
}

function radiusForCompany(company: StartupMapCompany) {
  const maxEmployees = company.employeeCountMax ?? 10;

  if (maxEmployees >= 1000) {
    return 560;
  }

  if (maxEmployees >= 500) {
    return 420;
  }

  if (maxEmployees >= 200) {
    return 300;
  }

  if (maxEmployees >= 50) {
    return 220;
  }

  return 150;
}

function cliffColumnColor(
  cell: StartupMapCliffCell,
  selectedSlug: string | null,
  colorLift: number,
  alphaMultiplier: number,
) {
  const selectedCompany =
    cell.companies.find((company) => company.slug === selectedSlug) ?? null;

  return companyColumnColor(
    selectedCompany ?? cell.primaryCompany,
    selectedSlug,
    colorLift,
    alphaMultiplier,
  );
}

function isCliffCell(
  object: StartupMapPickObject | null | undefined,
): object is StartupMapCliffCell {
  return Boolean(object && "primaryCompany" in object);
}

function mapLabel(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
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

function escapeTooltip(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function DeckMapComponent({
  cliffTuning,
  companies,
  heightMetric,
  heightScale,
  initialCamera,
  selectedSlug,
  onCameraChange,
  onSelectCompany,
}: DeckMapProps) {
  const { resolvedTheme } = useTheme();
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
  const selectedCompany =
    companies.find((company) => company.slug === selectedSlug) ?? null;

  const layers = useMemo<Layer[]>(() => {
    const cliffLayers = isExtruded
      ? cliffColumns.map(
          (column) =>
            new ColumnLayer<StartupMapCliffCell>({
              id: `startup-company-cliffs-${column.id}`,
              angle: 30,
              coverage: column.coverage,
              data: cliffCells,
              diskResolution: 6,
              elevationScale: 1,
              extruded: true,
              flatShading: true,
              getElevation: (cell) =>
                cliffColumnElevation(cell, column) *
                normalizedHeightScale *
                normalizedCliffTuning.verticalDamping,
              getFillColor: (cell) =>
                cliffColumnColor(
                  cell,
                  selectedSlug,
                  column.colorLift,
                  column.alphaMultiplier,
                ),
              getLineColor:
                mapMode === "light" ? [15, 23, 42, 90] : [255, 250, 235, 130],
              getLineWidth: (cell) =>
                cliffCellHasSelectedCompany(cell, selectedSlug) ? 42 : 18,
              getPosition: (cell) => [cell.longitude, cell.latitude],
              lineWidthMaxPixels: 1.5,
              lineWidthMinPixels: 0.5,
              lineWidthUnits: "meters",
              material: {
                ambient: 0.42,
                diffuse: 0.58,
                shininess: 24,
                specularColor: [255, 255, 255],
              },
              offset: column.offset,
              pickable: true,
              radius: column.radius * normalizedCliffTuning.hexRadius,
              radiusUnits: "meters",
              updateTriggers: {
                getElevation: [
                  cliffCells,
                  normalizedHeightScale,
                  column.heightFraction,
                  normalizedCliffTuning.verticalDamping,
                ],
                getFillColor: [
                  selectedSlug,
                  column.alphaMultiplier,
                  column.colorLift,
                ],
                getLineWidth: [selectedSlug],
              },
              wireframe: true,
              onClick: (info: PickingInfo<StartupMapCliffCell>) => {
                if (info.object) {
                  onSelectCompany(info.object.primaryCompany);
                }
              },
            }),
        )
      : [];
    const pointLayer = new ScatterplotLayer<StartupMapCompany>({
      id: isExtruded ? "startup-company-ground-points" : "startup-companies",
      data: companies,
      getFillColor: (company) =>
        companyGroundColor(company, selectedSlug, isExtruded),
      getLineColor: [255, 250, 235, 180],
      getLineWidth: (company) => (company.slug === selectedSlug ? 2 : 0.6),
      getPosition: (company) => [company.longitude, company.latitude],
      getRadius: radiusForCompany,
      lineWidthMaxPixels: 3,
      lineWidthMinPixels: 1,
      pickable: true,
      radiusMaxPixels: 18,
      radiusMinPixels: 3,
      radiusUnits: "meters",
      stroked: true,
      updateTriggers: {
        getFillColor: [isExtruded, selectedSlug],
        getLineWidth: [selectedSlug],
      },
      onClick: (info: PickingInfo<StartupMapCompany>) => {
        if (info.object) {
          onSelectCompany(info.object);
        }
      },
    });
    const labelLayer = new TextLayer<StartupMapCompany>({
      id: "startup-labels",
      data: selectedCompany ? [selectedCompany] : companies.slice(0, 18),
      getAlignmentBaseline: "bottom",
      getColor: mapMode === "light" ? [25, 33, 43, 225] : [241, 245, 249, 220],
      getPixelOffset: [0, -10],
      getPosition: (company) => [company.longitude, company.latitude],
      getSize: (company) => (company.slug === selectedSlug ? 13 : 10),
      getText: (company) => mapLabel(company.name),
      sizeUnits: "pixels",
    });

    return cliffLayers.length > 0
      ? [pointLayer, ...cliffLayers, labelLayer]
      : [pointLayer, labelLayer];
  }, [
    cliffCells,
    cliffColumns,
    companies,
    isExtruded,
    mapMode,
    normalizedCliffTuning.hexRadius,
    normalizedCliffTuning.verticalDamping,
    normalizedHeightScale,
    onSelectCompany,
    selectedCompany,
    selectedSlug,
  ]);

  function handleMoveEnd(event: ViewStateChangeEvent) {
    onCameraChange({
      bearing: Number(event.viewState.bearing.toFixed(2)),
      lat: Number(event.viewState.latitude.toFixed(5)),
      lng: Number(event.viewState.longitude.toFixed(5)),
      pitch: Number(event.viewState.pitch.toFixed(2)),
      z: Number(event.viewState.zoom.toFixed(3)),
    });
  }

  return (
    <div
      className="relative h-full overflow-hidden bg-[#071015]"
      data-map-mode={mapMode}
      data-map-style-url={provider.styleUrl}
    >
      <Map
        initialViewState={toViewState(initialCamera)}
        mapStyle={provider.styleUrl}
        maxPitch={72}
        minZoom={5.5}
        reuseMaps
        onMoveEnd={handleMoveEnd}
      >
        <DeckOverlay
          getTooltip={({ object }: PickingInfo<StartupMapPickObject>) =>
            object
              ? {
                  html: isCliffCell(object)
                    ? [
                        `<strong>${escapeTooltip(object.primaryCompany.city ?? "Utah")} cliff cell</strong>`,
                        `${object.count.toLocaleString()} companies`,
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
        <NavigationControl position="top-right" visualizePitch />
        <ScaleControl position="bottom-left" unit="imperial" />
      </Map>
      <div className="startup-map-grid-overlay pointer-events-none absolute inset-0" />
      <div className="startup-map-vignette pointer-events-none absolute inset-0" />
    </div>
  );
}

export const DeckMap = memo(DeckMapComponent);
