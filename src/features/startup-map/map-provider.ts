import type { MapProviderKind } from "./types";

const DEFAULT_MAPLIBRE_STYLE =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const DEFAULT_MAPLIBRE_LIGHT_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

const DEFAULT_MAPBOX_STYLE = "mapbox://styles/mapbox/dark-v11";
const DEFAULT_MAPBOX_LIGHT_STYLE = "mapbox://styles/mapbox/light-v11";

export type MapProviderConfig = {
  provider: MapProviderKind;
  styleUrl: string;
  mapboxAccessToken?: string;
};

export function getMapProviderConfig(
  mode: "dark" | "light" = "dark",
): MapProviderConfig {
  const provider =
    process.env.NEXT_PUBLIC_MAP_PROVIDER === "mapbox" ? "mapbox" : "maplibre";
  const styleUrl =
    process.env.NEXT_PUBLIC_MAP_STYLE_URL ??
    (provider === "mapbox"
      ? mode === "light"
        ? DEFAULT_MAPBOX_LIGHT_STYLE
        : DEFAULT_MAPBOX_STYLE
      : mode === "light"
        ? DEFAULT_MAPLIBRE_LIGHT_STYLE
        : DEFAULT_MAPLIBRE_STYLE);

  const config: MapProviderConfig = {
    provider,
    styleUrl,
  };

  if (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
    config.mapboxAccessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  }

  return config;
}
