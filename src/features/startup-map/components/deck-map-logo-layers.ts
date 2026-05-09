import { IconLayer } from "@deck.gl/layers";
import {
  cliffCellHasSelectedCompany,
  type StartupMapCliffCell,
  type StartupMapCliffTuning,
} from "../map-cliff-layer";
import type { StartupMapHeightMetric } from "../map-visualization";
import type { StartupMapCompany } from "../types";
import {
  clampNumber,
  companyBadgeIcon,
  companyHasRemoteLogo,
  companyLogoIcon,
  flatMetricRadiusForCompany,
  logoBadgeTextureSizeForCircleDiameter,
  markerCompanyForCliffCell,
  markerElevationForCliffCell,
  markerElevationForCompany,
  focusAlphaForCliffCell,
  focusAlphaForCompany,
} from "./deck-map-layer-style";

/** Inner disk minus Scatterplot stroke (flat markers use ~1px edge strokes). */
const FLAT_BADGE_DIAMETER_INSET = 0.92;
const TOWER_BADGE_DIAMETER_INSET = 0.92;
const LOGO_ICON_LOAD_OPTIONS = {
  image: {
    decode: true,
    type: "image" as const,
  },
};
type BuildFlatLogoIconLayerArgs = {
  companiesWithLogos: StartupMapCompany[];
  flatLogoFlipScale: number;
  flatSpringScale: number;
  heightMetric: StartupMapHeightMetric;
  isFlat: boolean;
  mapMode: "dark" | "light";
  markerScale: number;
  normalizedHeightScale: number;
  focusedCompanySlugs: ReadonlySet<string> | null;
  selectedSlug: string | null;
};

type BuildTowerLogoIconLayerArgs = {
  markerScale: number;
  markerFlipScale: number;
  mapMode: "dark" | "light";
  normalizedCliffTuning: StartupMapCliffTuning;
  normalizedHeightScale: number;
  focusedCompanySlugs: ReadonlySet<string> | null;
  selectedSlug: string | null;
  towerLogoIconData: StartupMapCliffCell[];
  visibleCliffOpacity: number;
};

type BuildPerspectiveLogoIconLayerArgs = {
  companiesWithLogos: StartupMapCompany[];
  heightMetric: StartupMapHeightMetric;
  isExtruded: boolean;
  isFlat: boolean;
  mapMode: "dark" | "light";
  markerScale: number;
  normalizedCliffTuning: StartupMapCliffTuning;
  normalizedHeightScale: number;
  focusedCompanySlugs: ReadonlySet<string> | null;
  selectedSlug: string | null;
};

export function buildFlatLogoIconLayer({
  companiesWithLogos,
  flatLogoFlipScale,
  flatSpringScale,
  heightMetric,
  isFlat,
  mapMode,
  markerScale,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
}: BuildFlatLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-flat-generated-badges",
    alphaCutoff: 0.01,
    billboard: true,
    data: isFlat ? companiesWithLogos : [],
    getColor: (company) => [
      255,
      255,
      255,
      Math.round(
        255 *
          focusAlphaForCompany(
            company,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: companyBadgeIcon,
    getPixelOffset: [0, 0],
    getPosition: (company) => [company.longitude, company.latitude, 12],
    getSize: (company) => {
      const pixelRadius =
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) *
        markerScale *
        flatSpringScale;
      const targetBadgeDiameter =
        pixelRadius * 2 * FLAT_BADGE_DIAMETER_INSET * flatLogoFlipScale;
      return clampNumber(
        logoBadgeTextureSizeForCircleDiameter(targetBadgeDiameter),
        14 * markerScale,
        52 * markerScale,
      );
    },
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getIcon: [companiesWithLogos],
      getSize: [
        flatLogoFlipScale,
        flatSpringScale,
        heightMetric,
        markerScale,
        normalizedHeightScale,
        selectedSlug,
      ],
    },
  });
}

export function buildFlatLogoOverlayLayer({
  companiesWithLogos,
  flatLogoFlipScale,
  flatSpringScale,
  heightMetric,
  isFlat,
  mapMode,
  markerScale,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
}: BuildFlatLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-flat-logo-overlays",
    alphaCutoff: 0.01,
    billboard: true,
    data: isFlat ? companiesWithLogos.filter(companyHasRemoteLogo) : [],
    getColor: (company) => [
      255,
      255,
      255,
      Math.round(
        238 *
          focusAlphaForCompany(
            company,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: companyLogoIcon,
    getPixelOffset: [0, 0],
    getPosition: (company) => [company.longitude, company.latitude, 13],
    getSize: (company) => {
      const pixelRadius =
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) *
        markerScale *
        flatSpringScale;
      const targetBadgeDiameter =
        pixelRadius * 2 * FLAT_BADGE_DIAMETER_INSET * flatLogoFlipScale;

      return (
        clampNumber(
          logoBadgeTextureSizeForCircleDiameter(targetBadgeDiameter),
          14 * markerScale,
          52 * markerScale,
        ) * 0.62
      );
    },
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getIcon: [companiesWithLogos],
      getSize: [
        flatLogoFlipScale,
        flatSpringScale,
        heightMetric,
        markerScale,
        normalizedHeightScale,
        selectedSlug,
      ],
    },
  });
}

export function buildTowerLogoIconLayer({
  markerScale,
  markerFlipScale,
  mapMode,
  normalizedCliffTuning,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
  towerLogoIconData,
  visibleCliffOpacity,
}: BuildTowerLogoIconLayerArgs) {
  return new IconLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-generated-badges",
    alphaCutoff: 0.01,
    billboard: true,
    data: towerLogoIconData,
    getColor: (cell) => [
      255,
      255,
      255,
      Math.round(
        255 *
          visibleCliffOpacity *
          focusAlphaForCliffCell(
            cell,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: (cell) =>
      companyBadgeIcon(markerCompanyForCliffCell(cell, selectedSlug)),
    getPixelOffset: [0, 0],
    getPosition: (cell) => [
      cell.longitude,
      cell.latitude,
      markerElevationForCliffCell(
        cell,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ) + 2,
    ],
    getSize: (cell) => {
      const coreRadiusPx =
        (cliffCellHasSelectedCompany(cell, selectedSlug) ? 14 : 10.5) *
        markerScale *
        markerFlipScale;
      return logoBadgeTextureSizeForCircleDiameter(
        coreRadiusPx * 2 * TOWER_BADGE_DIAMETER_INSET,
      );
    },
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getIcon: [selectedSlug],
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getSize: [markerFlipScale, markerScale, selectedSlug],
    },
  });
}

export function buildTowerLogoOverlayLayer({
  markerScale,
  markerFlipScale,
  mapMode,
  normalizedCliffTuning,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
  towerLogoIconData,
  visibleCliffOpacity,
}: BuildTowerLogoIconLayerArgs) {
  return new IconLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-logo-overlays",
    alphaCutoff: 0.01,
    billboard: true,
    data: towerLogoIconData.filter((cell) =>
      companyHasRemoteLogo(markerCompanyForCliffCell(cell, selectedSlug)),
    ),
    getColor: (cell) => [
      255,
      255,
      255,
      Math.round(
        238 *
          visibleCliffOpacity *
          focusAlphaForCliffCell(
            cell,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: (cell) =>
      companyLogoIcon(markerCompanyForCliffCell(cell, selectedSlug)),
    getPixelOffset: [0, 0],
    getPosition: (cell) => [
      cell.longitude,
      cell.latitude,
      markerElevationForCliffCell(
        cell,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ) + 3,
    ],
    getSize: (cell) => {
      const coreRadiusPx =
        (cliffCellHasSelectedCompany(cell, selectedSlug) ? 14 : 10.5) *
        markerScale *
        markerFlipScale;
      return clampNumber(
        coreRadiusPx * 2 * TOWER_BADGE_DIAMETER_INSET * 0.74,
        10 * markerScale,
        30 * markerScale,
      );
    },
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeBasis: "width",
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getIcon: [selectedSlug],
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getSize: [markerFlipScale, markerScale, selectedSlug],
    },
  });
}

export function buildPerspectiveLogoIconLayer({
  companiesWithLogos,
  heightMetric,
  isExtruded,
  isFlat,
  mapMode,
  markerScale,
  normalizedCliffTuning,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
}: BuildPerspectiveLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-perspective-ground-generated-badges",
    alphaCutoff: 0.01,
    billboard: true,
    data: !isFlat && !isExtruded ? companiesWithLogos : [],
    getColor: (company) => [
      255,
      255,
      255,
      Math.round(
        255 *
          focusAlphaForCompany(
            company,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: companyLogoIcon,
    getPixelOffset: [0, 0],
    getPosition: (company) => [
      company.longitude,
      company.latitude,
      markerElevationForCompany(
        company,
        heightMetric,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ),
    ],
    getSize: (company) =>
      (company.slug === selectedSlug ? 21 : 16.5) * markerScale,
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getIcon: [companiesWithLogos],
      getPosition: [
        heightMetric,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getSize: [markerScale, selectedSlug],
    },
  });
}

export function buildPerspectiveLogoOverlayLayer({
  companiesWithLogos,
  heightMetric,
  isExtruded,
  isFlat,
  mapMode,
  markerScale,
  normalizedCliffTuning,
  normalizedHeightScale,
  focusedCompanySlugs,
  selectedSlug,
}: BuildPerspectiveLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-perspective-ground-logo-overlays",
    alphaCutoff: 0.01,
    billboard: true,
    data:
      !isFlat && !isExtruded
        ? companiesWithLogos.filter(companyHasRemoteLogo)
        : [],
    getColor: (company) => [
      255,
      255,
      255,
      Math.round(
        238 *
          focusAlphaForCompany(
            company,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    ],
    getIcon: companyLogoIcon,
    getPixelOffset: [0, 0],
    getPosition: (company) => [
      company.longitude,
      company.latitude,
      markerElevationForCompany(
        company,
        heightMetric,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ) + 1,
    ],
    getSize: (company) =>
      (company.slug === selectedSlug ? 13 : 10.5) * markerScale,
    loadOptions: LOGO_ICON_LOAD_OPTIONS,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getIcon: [companiesWithLogos],
      getPosition: [
        heightMetric,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getSize: [markerScale, selectedSlug],
    },
  });
}
