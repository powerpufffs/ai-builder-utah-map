"use client";

import type { Layer, PickingInfo } from "@deck.gl/core";
import { ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import { MapboxOverlay, type MapboxOverlayProps } from "@deck.gl/mapbox";
import { useTheme } from "next-themes";
import { memo, useMemo } from "react";
import Map, {
  NavigationControl,
  ScaleControl,
  useControl,
  type ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { getMapProviderConfig } from "../map-provider";
import type { StartupMapCompany } from "../types";

type DeckMapProps = {
  companies: StartupMapCompany[];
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

function DeckMapComponent({
  companies,
  initialCamera,
  selectedSlug,
  onCameraChange,
  onSelectCompany,
}: DeckMapProps) {
  const { resolvedTheme } = useTheme();
  const mapMode = resolvedTheme === "light" ? "light" : "dark";
  const provider = getMapProviderConfig(mapMode);
  const selectedCompany =
    companies.find((company) => company.slug === selectedSlug) ?? null;

  const layers = useMemo<Layer[]>(() => {
    const pointLayer = new ScatterplotLayer<StartupMapCompany>({
      id: "startup-companies",
      data: companies,
      getFillColor: (company) => companyColor(company, selectedSlug),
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
        getFillColor: [selectedSlug],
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

    return [pointLayer, labelLayer];
  }, [companies, mapMode, onSelectCompany, selectedCompany, selectedSlug]);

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
          getTooltip={({ object }: PickingInfo<StartupMapCompany>) =>
            object
              ? {
                  html: `<strong>${object.name}</strong><br/>${object.city ?? "Utah"}${object.stage ? ` · ${object.stage.name}` : ""}`,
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
