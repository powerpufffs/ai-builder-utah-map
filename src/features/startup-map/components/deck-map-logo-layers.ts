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
  companyLogoIcon,
  flatMetricRadiusForCompany,
  markerCompanyForCliffCell,
  markerElevationForCliffCell,
  markerElevationForCompany,
} from "./deck-map-layer-style";

type BuildFlatLogoIconLayerArgs = {
  companiesWithLogos: StartupMapCompany[];
  flatLogoFlipScale: number;
  flatSpringScale: number;
  heightMetric: StartupMapHeightMetric;
  isFlat: boolean;
  markerScale: number;
  normalizedHeightScale: number;
  selectedSlug: string | null;
};

type BuildTowerLogoIconLayerArgs = {
  markerScale: number;
  markerFlipScale: number;
  normalizedCliffTuning: StartupMapCliffTuning;
  normalizedHeightScale: number;
  selectedSlug: string | null;
  towerLogoIconData: StartupMapCliffCell[];
  visibleCliffOpacity: number;
};

type BuildPerspectiveLogoIconLayerArgs = {
  companiesWithLogos: StartupMapCompany[];
  heightMetric: StartupMapHeightMetric;
  isExtruded: boolean;
  isFlat: boolean;
  markerScale: number;
  normalizedCliffTuning: StartupMapCliffTuning;
  normalizedHeightScale: number;
  selectedSlug: string | null;
};

export function buildFlatLogoIconLayer({
  companiesWithLogos,
  flatLogoFlipScale,
  flatSpringScale,
  heightMetric,
  isFlat,
  markerScale,
  normalizedHeightScale,
  selectedSlug,
}: BuildFlatLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-flat-logo-icons",
    alphaCutoff: 0.01,
    billboard: true,
    data: isFlat ? companiesWithLogos : [],
    getColor: [255, 255, 255, 255],
    getIcon: companyLogoIcon,
    getPixelOffset: [0, 0],
    getPosition: (company) => [company.longitude, company.latitude, 12],
    getSize: (company) =>
      clampNumber(
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) * 1.5,
        (company.slug === selectedSlug ? 20 : 15.5) * markerScale,
        34 * markerScale,
      ) *
      flatSpringScale *
      flatLogoFlipScale,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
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
  normalizedCliffTuning,
  normalizedHeightScale,
  selectedSlug,
  towerLogoIconData,
  visibleCliffOpacity,
}: BuildTowerLogoIconLayerArgs) {
  return new IconLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-logo-icons",
    alphaCutoff: 0.01,
    billboard: true,
    data: towerLogoIconData,
    getColor: [255, 255, 255, Math.round(255 * visibleCliffOpacity)],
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
      ) + 2,
    ],
    getSize: (cell) =>
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 21 : 16.5) *
      markerScale *
      markerFlipScale,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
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
  markerScale,
  normalizedCliffTuning,
  normalizedHeightScale,
  selectedSlug,
}: BuildPerspectiveLogoIconLayerArgs) {
  return new IconLayer<StartupMapCompany>({
    id: "startup-company-perspective-ground-logo-icons",
    alphaCutoff: 0.01,
    billboard: true,
    data: !isFlat && !isExtruded ? companiesWithLogos : [],
    getColor: [255, 255, 255, 255],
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
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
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
