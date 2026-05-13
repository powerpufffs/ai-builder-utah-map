// oxlint-disable max-lines eslint/max-lines
import type { Layer, PickingInfo } from "@deck.gl/core";
import { ColumnLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import {
  cliffCellHasSelectedCompany,
  cliffColumnElevation,
  type StartupMapCliffCell,
  type StartupMapCliffColumn,
  type StartupMapCliffTuning,
} from "../map-cliff-layer";
import type { StartupMapHeightMetric } from "../map-visualization";
import type { StartupMapCompany } from "../types";
import {
  clampNumber,
  cliffColumnColor,
  companyHasLogo,
  companyGroundColor,
  companyMarkerFillColor,
  companyMonogram,
  flatCircleSpringScale,
  flatMetricRadiusForCompany,
  focusAlphaForCliffCell,
  focusAlphaForCompany,
  markerCompanyForCliffCell,
  markerElevationForCliffCell,
  markerElevationForCompany,
  MONOGRAM_FONT_FAMILY,
  radiusForCompany,
} from "./deck-map-layer-style";
import {
  companySignalBadgeBackgroundColor,
  companySignalBadgeBorderColor,
  companySignalBadgeText,
  companySignalBadgeTextColor,
  companySignalHaloColor,
  companySignalKind,
  companySignalStrokeColor,
  companySignalStrokeWidthBoost,
} from "./deck-map-signal-style";
import {
  buildFlatLogoIconLayer,
  buildFlatLogoOverlayLayer,
  buildPerspectiveLogoIconLayer,
  buildPerspectiveLogoOverlayLayer,
  buildTowerLogoIconLayer,
  buildTowerLogoOverlayLayer,
} from "./deck-map-logo-layers";
export type StartupMapPickObject = StartupMapCompany | StartupMapCliffCell;

export function isCliffCell(
  object: StartupMapPickObject | null | undefined,
): object is StartupMapCliffCell {
  return Boolean(object && "primaryCompany" in object);
}

function withFocusAlpha(
  color: [number, number, number, number],
  focusAlpha: number,
): [number, number, number, number] {
  return [color[0], color[1], color[2], Math.round(color[3] * focusAlpha)];
}

type BuildDeckMapLayersArgs = {
  cliffCells: StartupMapCliffCell[];
  cliffColumns: StartupMapCliffColumn[];
  cliffVisibility: number;
  companies: StartupMapCompany[];
  flatSnapProgress: number;
  heightMetric: StartupMapHeightMetric;
  isExtruded: boolean;
  isFlat: boolean;
  mapMode: "dark" | "light";
  normalizedCliffTuning: StartupMapCliffTuning;
  normalizedHeightScale: number;
  focusedCompanySlugs: ReadonlySet<string> | null;
  onSelectCompany: (company: StartupMapCompany) => void;
  selectedSlug: string | null;
};

export function buildDeckMapLayers({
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
}: BuildDeckMapLayersArgs): Layer[] {
  const markerFlip = Math.sin(flatSnapProgress * Math.PI);
  const markerFlipScale = 1 - markerFlip * 0.72;
  const markerFlipGlow = Math.round(markerFlip * 92);
  const flatSpringScale = flatCircleSpringScale(flatSnapProgress);
  const flatLogoFlipScale = 1 - markerFlip * 0.28;
  const markerScale = normalizedCliffTuning.markerScale;
  const visibleCliffOpacity = Math.max(0, Math.min(1, cliffVisibility));
  const companiesWithLogos = companies.filter(companyHasLogo);
  const companiesWithoutLogos = companies.filter(
    (company) => !companyHasLogo(company),
  );
  const signalCompanies = companies.filter((company) =>
    companySignalKind(company),
  );
  const cliffLineColor: [number, number, number, number] =
    mapMode === "light"
      ? [9, 22, 36, Math.round(95 * visibleCliffOpacity)]
      : [215, 236, 255, Math.round(128 * visibleCliffOpacity)];
  const visibleCliffCells = visibleCliffOpacity <= 0.01 ? [] : cliffCells;
  const cliffLayers = isExtruded
    ? cliffColumns.map(
        (column) =>
          new ColumnLayer<StartupMapCliffCell>({
            id: `startup-company-cliffs-${column.id}`,
            angle: 30,
            coverage: column.coverage,
            data: visibleCliffCells,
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
                column.alphaMultiplier *
                  visibleCliffOpacity *
                  focusAlphaForCliffCell(
                    cell,
                    selectedSlug,
                    focusedCompanySlugs,
                    mapMode,
                  ),
              ),
            getLineColor: (cell) =>
              withFocusAlpha(
                cliffLineColor,
                focusAlphaForCliffCell(
                  cell,
                  selectedSlug,
                  focusedCompanySlugs,
                  mapMode,
                ),
              ),
            getLineWidth: (cell) =>
              (cliffCellHasSelectedCompany(cell, selectedSlug) ? 42 : 18) *
              visibleCliffOpacity *
              focusAlphaForCliffCell(
                cell,
                selectedSlug,
                focusedCompanySlugs,
                mapMode,
              ),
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
            pickable: !isFlat && visibleCliffOpacity > 0.12,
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
                focusedCompanySlugs,
                mapMode,
                visibleCliffOpacity,
                selectedSlug,
              ],
              getLineColor: [
                focusedCompanySlugs,
                mapMode,
                selectedSlug,
                visibleCliffOpacity,
              ],
              getLineWidth: [
                focusedCompanySlugs,
                mapMode,
                selectedSlug,
                visibleCliffOpacity,
              ],
            },
            wireframe: true,
            onClick: (info: PickingInfo<StartupMapCliffCell>) => {
              if (info.object) {
                onSelectCompany(
                  markerCompanyForCliffCell(info.object, selectedSlug),
                );
              }
            },
          }),
      )
    : [];
  const pointLayerData = isExtruded && !isFlat ? [] : companies;
  const flatSignalHaloLayer = new ScatterplotLayer<StartupMapCompany>({
    id: "startup-company-flat-signal-halos",
    billboard: true,
    data: isFlat ? signalCompanies : [],
    filled: true,
    getFillColor: (company) =>
      withFocusAlpha(
        companySignalHaloColor(company, mapMode) ?? [0, 0, 0, 0],
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineColor: (company) =>
      withFocusAlpha(
        companySignalStrokeColor(company, mapMode) ?? [0, 0, 0, 0],
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineWidth: (company) =>
      (company.slug === selectedSlug ? 3.2 : 2.4) * markerScale,
    getPosition: (company) => [company.longitude, company.latitude, 8],
    getRadius: (company) =>
      clampNumber(
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) *
          flatSpringScale *
          markerScale +
          (company.slug === selectedSlug ? 13 : 10) * markerScale,
        17 * markerScale,
        44 * markerScale,
      ),
    lineWidthUnits: "pixels",
    pickable: false,
    radiusUnits: "pixels",
    stroked: true,
    updateTriggers: {
      getFillColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getLineColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getLineWidth: [markerScale, selectedSlug],
      getRadius: [
        flatSpringScale,
        heightMetric,
        markerScale,
        normalizedHeightScale,
        selectedSlug,
      ],
    },
  });
  const pointLayer = new ScatterplotLayer<StartupMapCompany>({
    id: isExtruded ? "startup-company-ground-points" : "startup-companies",
    data: pointLayerData,
    billboard: !isFlat,
    getFillColor: (company) =>
      withFocusAlpha(
        isFlat
          ? companyMarkerFillColor(company, selectedSlug, mapMode, 0.95)
          : companyGroundColor(company, selectedSlug, isExtruded),
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineColor: (company) =>
      withFocusAlpha(
        companySignalStrokeColor(company, mapMode) ??
          (mapMode === "light" ? [9, 22, 36, 145] : [132, 205, 255, 205]),
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineWidth: (company) =>
      (isFlat
        ? company.slug === selectedSlug
          ? 1.8
          : 1.15
        : company.slug === selectedSlug
          ? 2
          : 0.6) * companySignalStrokeWidthBoost(company),
    getPosition: (company) => [company.longitude, company.latitude],
    getRadius: (company) =>
      isFlat
        ? flatMetricRadiusForCompany(
            company,
            heightMetric,
            normalizedHeightScale,
            selectedSlug,
          ) *
          flatSpringScale *
          markerScale
        : radiusForCompany(company) * markerFlipScale * markerScale,
    lineWidthMaxPixels: 3,
    lineWidthMinPixels: isFlat ? 0.75 : 1,
    pickable: isFlat || !isExtruded,
    radiusMaxPixels: isFlat ? 24 * markerScale : 18 * markerScale,
    radiusMinPixels: isFlat ? 4 * markerScale : 3 * markerScale,
    radiusUnits: isFlat ? "pixels" : "meters",
    stroked: true,
    updateTriggers: {
      getFillColor: [
        focusedCompanySlugs,
        isExtruded,
        isFlat,
        mapMode,
        selectedSlug,
      ],
      getLineColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getLineWidth: [isFlat, selectedSlug],
      getRadius: [
        flatSpringScale,
        heightMetric,
        isFlat,
        markerFlipScale,
        markerScale,
        normalizedHeightScale,
        selectedSlug,
      ],
    },
    onClick: (info: PickingInfo<StartupMapCompany>) => {
      if (info.object) {
        onSelectCompany(info.object);
      }
    },
  });
  const flatSignalChipLayer = new TextLayer<StartupMapCompany>({
    id: "startup-company-flat-signal-chips",
    background: true,
    backgroundBorderRadius: 7,
    backgroundPadding: [6, 3],
    billboard: true,
    characterSet: "auto",
    data: isFlat ? signalCompanies : [],
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    fontSettings: { sdf: true },
    fontWeight: 900,
    getAlignmentBaseline: "center",
    getBackgroundColor: (company) =>
      withFocusAlpha(
        companySignalBadgeBackgroundColor(company, mapMode),
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getBorderColor: (company) =>
      withFocusAlpha(
        companySignalBadgeBorderColor(company, mapMode),
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getBorderWidth: () => (mapMode === "light" ? 1.25 : 1),
    getColor: companySignalBadgeTextColor,
    getPixelOffset: (company) => {
      const markerRadius =
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) *
        flatSpringScale *
        markerScale;

      return [
        0,
        -clampNumber(
          markerRadius +
            (company.slug === selectedSlug ? 19 : 16) * markerScale,
          20 * markerScale,
          42 * markerScale,
        ),
      ];
    },
    getPosition: (company) => [company.longitude, company.latitude, 60],
    getSize: (company) =>
      clampNumber(
        (companySignalBadgeText(company).length > 6 ? 8.2 : 9.4) * markerScale,
        8,
        12.5 * markerScale,
      ),
    getText: companySignalBadgeText,
    getTextAnchor: "middle",
    outlineColor: mapMode === "light" ? [255, 255, 255, 80] : [0, 0, 0, 120],
    outlineWidth: 0.03,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getBackgroundColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getBorderColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getBorderWidth: [mapMode],
      getPixelOffset: [
        flatSpringScale,
        heightMetric,
        markerScale,
        normalizedHeightScale,
        selectedSlug,
      ],
      getSize: [markerScale],
      getText: [signalCompanies],
    },
  });
  const flatLogoIconLayer =
    companiesWithLogos.length > 0
      ? buildFlatLogoIconLayer({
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
        })
      : null;
  const flatLogoOverlayLayer =
    companiesWithLogos.length > 0
      ? buildFlatLogoOverlayLayer({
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
        })
      : null;
  const flatLogoLayer = new TextLayer<StartupMapCompany>({
    id: "startup-company-flat-monograms",
    billboard: true,
    data: isFlat ? companiesWithoutLogos : [],
    fontFamily: MONOGRAM_FONT_FAMILY,
    fontSettings: { sdf: true },
    fontWeight: 700,
    getAlignmentBaseline: "center",
    getColor: (company) =>
      withFocusAlpha(
        mapMode === "light" ? [5, 11, 18, 226] : [235, 247, 255, 232],
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getPixelOffset: [0, 0],
    getPosition: (company) => [company.longitude, company.latitude, 12],
    getSize: (company) =>
      clampNumber(
        flatMetricRadiusForCompany(
          company,
          heightMetric,
          normalizedHeightScale,
          selectedSlug,
        ) * 0.52,
        (company.slug === selectedSlug ? 7.4 : 5.8) * markerScale,
        10.8 * markerScale,
      ) *
      flatSpringScale *
      flatLogoFlipScale,
    getText: companyMonogram,
    getTextAnchor: "middle",
    outlineColor: mapMode === "light" ? [244, 249, 255, 112] : [5, 11, 18, 180],
    outlineWidth: 0.12,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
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
  const towerMarkerData = isExtruded ? visibleCliffCells : [];
  const towerSignalMarkerData = towerMarkerData.filter((cell) =>
    companySignalKind(markerCompanyForCliffCell(cell, selectedSlug)),
  );
  const towerLogoIconData = towerMarkerData.filter((cell) =>
    companyHasLogo(markerCompanyForCliffCell(cell, selectedSlug)),
  );
  const towerMonogramData = towerMarkerData.filter(
    (cell) => !companyHasLogo(markerCompanyForCliffCell(cell, selectedSlug)),
  );
  const towerHaloLayer = new ScatterplotLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-halos",
    billboard: true,
    data: towerMarkerData,
    filled: true,
    getFillColor: (cell) =>
      companySignalHaloColor(
        markerCompanyForCliffCell(cell, selectedSlug),
        mapMode,
        visibleCliffOpacity,
      ) ??
      (cliffCellHasSelectedCompany(cell, selectedSlug)
        ? [
            142,
            203,
            255,
            Math.round((32 + markerFlipGlow * 0.55) * visibleCliffOpacity),
          ]
        : [
            142,
            203,
            255,
            Math.round(
              (12 + Math.round(markerFlipGlow * 0.28)) *
                visibleCliffOpacity *
                focusAlphaForCliffCell(
                  cell,
                  selectedSlug,
                  focusedCompanySlugs,
                  mapMode,
                ),
            ),
          ]),
    getLineColor: (cell) =>
      withFocusAlpha(
        companySignalStrokeColor(
          markerCompanyForCliffCell(cell, selectedSlug),
          mapMode,
          visibleCliffOpacity,
        ) ??
          (mapMode === "light"
            ? [10, 74, 123, Math.round(190 * visibleCliffOpacity)]
            : [215, 236, 255, Math.round(210 * visibleCliffOpacity)]),
        focusAlphaForCliffCell(
          cell,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineWidth: (cell) =>
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 2.5 : 1.5) *
      companySignalStrokeWidthBoost(
        markerCompanyForCliffCell(cell, selectedSlug),
      ),
    getPosition: (cell) => [
      cell.longitude,
      cell.latitude,
      markerElevationForCliffCell(
        cell,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ),
    ],
    getRadius: (cell) =>
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 22 : 16) *
      markerScale *
      markerFlipScale,
    lineWidthUnits: "pixels",
    pickable: false,
    radiusUnits: "pixels",
    stroked: true,
    updateTriggers: {
      getFillColor: [
        focusedCompanySlugs,
        mapMode,
        markerFlipGlow,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getLineColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getLineWidth: [selectedSlug],
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getRadius: [markerFlipScale, markerScale, selectedSlug],
    },
  });
  const towerCoreLayer = new ScatterplotLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-cores",
    billboard: true,
    data: towerMarkerData,
    getFillColor: (cell) =>
      companyMarkerFillColor(
        markerCompanyForCliffCell(cell, selectedSlug),
        selectedSlug,
        mapMode,
        visibleCliffOpacity *
          focusAlphaForCliffCell(
            cell,
            selectedSlug,
            focusedCompanySlugs,
            mapMode,
          ),
      ),
    getLineColor: (cell) =>
      withFocusAlpha(
        companySignalStrokeColor(
          markerCompanyForCliffCell(cell, selectedSlug),
          mapMode,
          visibleCliffOpacity,
        ) ??
          (mapMode === "light"
            ? [8, 28, 48, Math.round(170 * visibleCliffOpacity)]
            : [244, 249, 255, Math.round(215 * visibleCliffOpacity)]),
        focusAlphaForCliffCell(
          cell,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getLineWidth: (cell) =>
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 2.2 : 1.2) *
      companySignalStrokeWidthBoost(
        markerCompanyForCliffCell(cell, selectedSlug),
      ),
    getPosition: (cell) => [
      cell.longitude,
      cell.latitude,
      markerElevationForCliffCell(
        cell,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ),
    ],
    getRadius: (cell) =>
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 14 : 10.5) *
      markerScale *
      markerFlipScale,
    lineWidthUnits: "pixels",
    pickable: !isFlat && visibleCliffOpacity > 0.12,
    radiusUnits: "pixels",
    stroked: true,
    updateTriggers: {
      getFillColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getLineColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getLineWidth: [selectedSlug],
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getRadius: [markerFlipScale, markerScale, selectedSlug],
    },
    onClick: (info: PickingInfo<StartupMapCliffCell>) => {
      if (info.object) {
        onSelectCompany(markerCompanyForCliffCell(info.object, selectedSlug));
      }
    },
  });
  const towerLogoIconLayer =
    towerLogoIconData.length > 0
      ? buildTowerLogoIconLayer({
          markerScale,
          markerFlipScale,
          mapMode,
          normalizedCliffTuning,
          normalizedHeightScale,
          focusedCompanySlugs,
          selectedSlug,
          towerLogoIconData,
          visibleCliffOpacity,
        })
      : null;
  const towerLogoOverlayLayer =
    towerLogoIconData.length > 0
      ? buildTowerLogoOverlayLayer({
          markerScale,
          markerFlipScale,
          mapMode,
          normalizedCliffTuning,
          normalizedHeightScale,
          focusedCompanySlugs,
          selectedSlug,
          towerLogoIconData,
          visibleCliffOpacity,
        })
      : null;
  const towerLogoLayer = new TextLayer<StartupMapCliffCell>({
    id: "startup-company-tower-marker-monograms",
    billboard: true,
    data: towerMonogramData,
    fontFamily: MONOGRAM_FONT_FAMILY,
    fontSettings: { sdf: true },
    fontWeight: 700,
    getAlignmentBaseline: "center",
    getColor: (cell) =>
      withFocusAlpha(
        mapMode === "light"
          ? [5, 11, 18, Math.round(235 * visibleCliffOpacity)]
          : [235, 247, 255, Math.round(238 * visibleCliffOpacity)],
        focusAlphaForCliffCell(
          cell,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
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
      (cliffCellHasSelectedCompany(cell, selectedSlug) ? 10.5 : 8.5) *
      markerScale *
      markerFlipScale,
    getText: (cell) =>
      companyMonogram(markerCompanyForCliffCell(cell, selectedSlug)),
    getTextAnchor: "middle",
    outlineColor:
      mapMode === "light"
        ? [244, 249, 255, Math.round(96 * visibleCliffOpacity)]
        : [5, 11, 18, Math.round(190 * visibleCliffOpacity)],
    outlineWidth: 0.1,
    sizeUnits: "pixels",
    updateTriggers: {
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getSize: [markerFlipScale, markerScale, selectedSlug],
      getText: [selectedSlug],
    },
  });
  const towerSignalChipLayer = new TextLayer<StartupMapCliffCell>({
    id: "startup-company-tower-signal-chips",
    background: true,
    backgroundBorderRadius: 7,
    backgroundPadding: [6, 3],
    billboard: true,
    characterSet: "auto",
    data: towerSignalMarkerData,
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    fontSettings: { sdf: true },
    fontWeight: 900,
    getAlignmentBaseline: "center",
    getBackgroundColor: (cell) =>
      withFocusAlpha(
        companySignalBadgeBackgroundColor(
          markerCompanyForCliffCell(cell, selectedSlug),
          mapMode,
          visibleCliffOpacity,
        ),
        focusAlphaForCliffCell(
          cell,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getBorderColor: (cell) =>
      withFocusAlpha(
        companySignalBadgeBorderColor(
          markerCompanyForCliffCell(cell, selectedSlug),
          mapMode,
          visibleCliffOpacity,
        ),
        focusAlphaForCliffCell(
          cell,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
    getBorderWidth: () => (mapMode === "light" ? 1.25 : 1),
    getColor: (cell) =>
      companySignalBadgeTextColor(
        markerCompanyForCliffCell(cell, selectedSlug),
      ),
    getPixelOffset: (cell) => [
      0,
      -(
        (cliffCellHasSelectedCompany(cell, selectedSlug) ? 26 : 21) *
        markerScale *
        markerFlipScale
      ),
    ],
    getPosition: (cell) => [
      cell.longitude,
      cell.latitude,
      markerElevationForCliffCell(
        cell,
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ) + 28,
    ],
    getSize: (cell) =>
      clampNumber(
        (companySignalBadgeText(markerCompanyForCliffCell(cell, selectedSlug))
          .length > 6
          ? 7.9
          : 9.1) *
          markerScale *
          markerFlipScale,
        7.5,
        12 * markerScale,
      ),
    getText: (cell) =>
      companySignalBadgeText(markerCompanyForCliffCell(cell, selectedSlug)),
    getTextAnchor: "middle",
    outlineColor: mapMode === "light" ? [255, 255, 255, 80] : [0, 0, 0, 120],
    outlineWidth: 0.03,
    pickable: false,
    sizeUnits: "pixels",
    updateTriggers: {
      getBackgroundColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getBorderColor: [
        focusedCompanySlugs,
        mapMode,
        selectedSlug,
        visibleCliffOpacity,
      ],
      getBorderWidth: [mapMode],
      getPixelOffset: [markerFlipScale, markerScale, selectedSlug],
      getPosition: [
        normalizedHeightScale,
        normalizedCliffTuning.verticalDamping,
      ],
      getSize: [markerFlipScale, markerScale, selectedSlug],
      getText: [selectedSlug],
    },
  });
  const perspectiveLogoIconLayer =
    companiesWithLogos.length > 0
      ? buildPerspectiveLogoIconLayer({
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
        })
      : null;
  const perspectiveLogoOverlayLayer =
    companiesWithLogos.length > 0
      ? buildPerspectiveLogoOverlayLayer({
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
        })
      : null;
  const perspectiveFallbackLogoLayer = new TextLayer<StartupMapCompany>({
    id: "startup-company-perspective-ground-monograms",
    billboard: true,
    data: !isFlat && !isExtruded ? companiesWithoutLogos : [],
    fontFamily: MONOGRAM_FONT_FAMILY,
    fontSettings: { sdf: true },
    fontWeight: 700,
    getAlignmentBaseline: "center",
    getColor: (company) =>
      withFocusAlpha(
        mapMode === "light" ? [5, 11, 18, 230] : [235, 247, 255, 235],
        focusAlphaForCompany(
          company,
          selectedSlug,
          focusedCompanySlugs,
          mapMode,
        ),
      ),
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
      (company.slug === selectedSlug ? 10.5 : 8.5) * markerScale,
    getText: companyMonogram,
    getTextAnchor: "middle",
    outlineColor: mapMode === "light" ? [244, 249, 255, 96] : [5, 11, 18, 185],
    outlineWidth: 0.1,
    sizeUnits: "pixels",
    updateTriggers: {
      getColor: [focusedCompanySlugs, mapMode, selectedSlug],
      getSize: [markerScale, selectedSlug],
    },
  });

  return [
    flatSignalHaloLayer,
    pointLayer,
    ...cliffLayers,
    ...(flatLogoIconLayer ? [flatLogoIconLayer] : []),
    ...(flatLogoOverlayLayer ? [flatLogoOverlayLayer] : []),
    flatLogoLayer,
    flatSignalChipLayer,
    towerHaloLayer,
    towerCoreLayer,
    ...(towerLogoIconLayer ? [towerLogoIconLayer] : []),
    ...(towerLogoOverlayLayer ? [towerLogoOverlayLayer] : []),
    towerLogoLayer,
    towerSignalChipLayer,
    ...(perspectiveLogoIconLayer ? [perspectiveLogoIconLayer] : []),
    ...(perspectiveLogoOverlayLayer ? [perspectiveLogoOverlayLayer] : []),
    perspectiveFallbackLogoLayer,
  ];
}
