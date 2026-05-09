import type { StartupMapCliffCell } from "../map-cliff-layer";
import {
  elevationForCompany,
  heightValueForCompany,
  type StartupMapHeightMetric,
} from "../map-visualization";
import type { StartupMapCompany } from "../types";

export const TOWER_MARKER_CLEARANCE_METERS = 260;
export const MONOGRAM_FONT_FAMILY =
  "ui-monospace, SFMono-Regular, Menlo, monospace";
export const LOGO_ICON_ATLAS_SIZE = 128;

type StartupMapLogoIcon = {
  anchorX: number;
  anchorY: number;
  height: number;
  mask: false;
  url: string;
  width: number;
};

const FLAT_METRIC_RADIUS_MIN_PIXELS = 5.5;
const FLAT_METRIC_RADIUS_MAX_PIXELS = 18;

function companyColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
): [number, number, number, number] {
  if (company.slug === selectedSlug) {
    return [142, 203, 255, 238];
  }

  const primarySector = company.sectors[0]?.slug;

  if (primarySector === "fintech") {
    return [106, 174, 229, 205];
  }

  if (primarySector === "bio-medical-tech") {
    return [191, 222, 247, 205];
  }

  if (primarySector === "energy") {
    return [83, 124, 163, 200];
  }

  if (primarySector === "consumer") {
    return [148, 170, 196, 195];
  }

  return [201, 226, 245, 205];
}

export function companyMarkerFillColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
  mapMode: "dark" | "light",
  alphaMultiplier = 1,
): [number, number, number, number] {
  if (mapMode === "light") {
    return companyColumnColor(company, selectedSlug, 0.26, alphaMultiplier);
  }

  if (company.slug === selectedSlug) {
    return [52, 143, 204, Math.round(238 * alphaMultiplier)];
  }

  const primarySector = company.sectors[0]?.slug;

  if (primarySector === "fintech") {
    return [29, 83, 126, Math.round(224 * alphaMultiplier)];
  }

  if (primarySector === "bio-medical-tech") {
    return [42, 76, 104, Math.round(224 * alphaMultiplier)];
  }

  if (primarySector === "energy") {
    return [32, 67, 92, Math.round(218 * alphaMultiplier)];
  }

  if (primarySector === "consumer") {
    return [42, 62, 88, Math.round(214 * alphaMultiplier)];
  }

  return [35, 78, 108, Math.round(220 * alphaMultiplier)];
}

export function companyColumnColor(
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

export function companyGroundColor(
  company: StartupMapCompany,
  selectedSlug: string | null,
  isExtruded: boolean,
): [number, number, number, number] {
  const [red, green, blue, alpha] = companyColor(company, selectedSlug);

  return isExtruded
    ? [red, green, blue, Math.round(alpha * 0.56)]
    : [red, green, blue, alpha];
}

export function radiusForCompany(company: StartupMapCompany) {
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

export function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function flatCircleSpringScale(progress: number) {
  if (progress >= 1) {
    return 1;
  }

  if (progress <= 0) {
    return 0;
  }

  const spring = 1 - Math.exp(-6 * progress) * Math.cos(progress * Math.PI * 4);

  return clampNumber(spring, 0, 1.14);
}

export function flatMetricRadiusForCompany(
  company: StartupMapCompany,
  metric: StartupMapHeightMetric,
  heightScale: number,
  selectedSlug: string | null,
) {
  const selectedBoost = company.slug === selectedSlug ? 2.4 : 0;

  if (metric === "none") {
    return 6.75 + selectedBoost;
  }

  const value = heightValueForCompany(company, metric);
  const heightScaleBoost = 0.94 + heightScale * 0.04;

  if (value <= 0) {
    return FLAT_METRIC_RADIUS_MIN_PIXELS + selectedBoost;
  }

  if (metric === "headcount") {
    return clampNumber(
      (5.2 + Math.sqrt(value) * 0.38) * heightScaleBoost + selectedBoost,
      FLAT_METRIC_RADIUS_MIN_PIXELS + selectedBoost,
      FLAT_METRIC_RADIUS_MAX_PIXELS + selectedBoost,
    );
  }

  return clampNumber(
    (4.9 + Math.log10(value + 1) * 1.2) * heightScaleBoost + selectedBoost,
    FLAT_METRIC_RADIUS_MIN_PIXELS + selectedBoost,
    FLAT_METRIC_RADIUS_MAX_PIXELS + selectedBoost,
  );
}

export function cliffColumnColor(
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

export function companyMonogram(company: StartupMapCompany) {
  const words = company.name
    .replace(/[^a-z0-9 ]/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  }

  return (words[0] ?? company.name).slice(0, 2).toUpperCase() || "UT";
}

export function companyHasLogo(company: StartupMapCompany) {
  return Boolean(company.logoUrl);
}

export function companyLogoIcon(
  company: StartupMapCompany,
): StartupMapLogoIcon {
  return {
    anchorX: LOGO_ICON_ATLAS_SIZE / 2,
    anchorY: LOGO_ICON_ATLAS_SIZE / 2,
    height: LOGO_ICON_ATLAS_SIZE,
    mask: false,
    url: company.logoUrl
      ? `/api/map/logo?fit=circle&url=${encodeURIComponent(company.logoUrl)}`
      : "",
    width: LOGO_ICON_ATLAS_SIZE,
  };
}

export function markerCompanyForCliffCell(
  cell: StartupMapCliffCell,
  selectedSlug: string | null,
) {
  return (
    cell.companies.find((company) => company.slug === selectedSlug) ??
    cell.primaryCompany
  );
}

export function markerElevationForCompany(
  company: StartupMapCompany,
  metric: StartupMapHeightMetric,
  heightScale: number,
  verticalDamping: number,
) {
  return (
    elevationForCompany(company, metric) * heightScale * verticalDamping +
    TOWER_MARKER_CLEARANCE_METERS
  );
}

export function markerElevationForCliffCell(
  cell: StartupMapCliffCell,
  heightScale: number,
  verticalDamping: number,
) {
  return (
    cell.elevation * heightScale * verticalDamping +
    TOWER_MARKER_CLEARANCE_METERS
  );
}
