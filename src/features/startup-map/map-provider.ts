import type { MapProviderKind } from "./types";

const DEFAULT_MAPLIBRE_STYLE =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

const DEFAULT_MAPBOX_STYLE = "mapbox://styles/mapbox/dark-v11";

export type MapProviderConfig = {
  provider: MapProviderKind;
  styleUrl: string;
  mapboxAccessToken?: string;
};

export function getMapProviderConfig(): MapProviderConfig {
  const provider =
    process.env.NEXT_PUBLIC_MAP_PROVIDER === "mapbox" ? "mapbox" : "maplibre";
  const styleUrl =
    process.env.NEXT_PUBLIC_MAP_STYLE_URL ??
    (provider === "mapbox" ? DEFAULT_MAPBOX_STYLE : DEFAULT_MAPLIBRE_STYLE);

  const config: MapProviderConfig = {
    provider,
    styleUrl,
  };

  if (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
    config.mapboxAccessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  }

  return config;
}
