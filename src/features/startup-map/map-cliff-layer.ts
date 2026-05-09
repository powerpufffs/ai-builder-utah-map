import {
  elevationForCompany,
  heightValueForCompany,
  type StartupMapHeightMetric,
} from "./map-visualization";
import type { StartupMapCompany } from "./types";

export type StartupMapCliffCell = {
  companies: StartupMapCompany[];
  count: number;
  elevation: number;
  id: string;
  latitude: number;
  longitude: number;
  primaryCompany: StartupMapCompany;
  value: number;
};

export type StartupMapCliffColumn = {
  alphaMultiplier: number;
  colorLift: number;
  coverage: number;
  heightFraction: number;
  id: string;
  offset: readonly [number, number];
  radius: number;
};

export type StartupMapCliffTuning = {
  cellSize: number;
  hexRadius: number;
  markerScale: number;
  towerCount: number;
  verticalDamping: number;
};

export const startupMapCliffTuningDefaults = {
  cellSize: 1_700,
  hexRadius: 1,
  markerScale: 1.12,
  towerCount: 9,
  verticalDamping: 0.68,
} satisfies StartupMapCliffTuning;

export const startupMapCliffTuningRanges = {
  cellSize: { max: 3_000, min: 700, step: 100 },
  hexRadius: { max: 2.4, min: 0.1, step: 0.05 },
  markerScale: { max: 1.8, min: 0.65, step: 0.05 },
  towerCount: { max: 9, min: 1, step: 1 },
  verticalDamping: { max: 1.25, min: 0.15, step: 0.05 },
} as const;

const metersPerLatitudeDegree = 111_320;
const utahAnchorLatitude = 40.45;
const metersPerLongitudeDegree =
  Math.cos((utahAnchorLatitude * Math.PI) / 180) * 111_320;

export const startupMapCliffColumns = [
  {
    alphaMultiplier: 0.9,
    colorLift: 0.04,
    coverage: 0.98,
    heightFraction: 0.96,
    id: "back-ridge",
    offset: [0, 1.48],
    radius: 162,
  },
  {
    alphaMultiplier: 0.92,
    colorLift: 0.02,
    coverage: 0.98,
    heightFraction: 0.84,
    id: "back-left",
    offset: [-1.28, 0.72],
    radius: 162,
  },
  {
    alphaMultiplier: 0.92,
    colorLift: 0.03,
    coverage: 0.98,
    heightFraction: 0.78,
    id: "back-right",
    offset: [1.28, 0.72],
    radius: 162,
  },
  {
    alphaMultiplier: 1,
    colorLift: 0.08,
    coverage: 0.98,
    heightFraction: 1,
    id: "center",
    offset: [0, 0],
    radius: 176,
  },
  {
    alphaMultiplier: 0.78,
    colorLift: 0,
    coverage: 0.98,
    heightFraction: 0.58,
    id: "front-left",
    offset: [-1.28, -0.72],
    radius: 162,
  },
  {
    alphaMultiplier: 0.78,
    colorLift: 0,
    coverage: 0.98,
    heightFraction: 0.64,
    id: "front-right",
    offset: [1.28, -0.72],
    radius: 162,
  },
  {
    alphaMultiplier: 0.68,
    colorLift: 0,
    coverage: 0.98,
    heightFraction: 0.42,
    id: "talus-front",
    offset: [0, -1.48],
    radius: 162,
  },
  {
    alphaMultiplier: 0.66,
    colorLift: 0,
    coverage: 0.98,
    heightFraction: 0.48,
    id: "talus-left",
    offset: [-2.56, 0],
    radius: 152,
  },
  {
    alphaMultiplier: 0.66,
    colorLift: 0,
    coverage: 0.98,
    heightFraction: 0.44,
    id: "talus-right",
    offset: [2.56, 0],
    radius: 152,
  },
] as const satisfies readonly StartupMapCliffColumn[];

function columnsById(ids: string[]) {
  const columns: StartupMapCliffColumn[] = [];

  for (const id of ids) {
    const column = startupMapCliffColumns.find((item) => item.id === id);

    if (column) {
      columns.push(column);
    }
  }

  return columns;
}

function getCliffColumnsForCount(towerCount: number) {
  if (towerCount <= 1) {
    return columnsById(["center"]);
  }

  if (towerCount === 2) {
    return columnsById(["talus-left", "talus-right"]);
  }

  if (towerCount === 3) {
    return columnsById(["center", "talus-left", "talus-right"]);
  }

  if (towerCount === 4) {
    return columnsById([
      "back-left",
      "back-right",
      "front-left",
      "front-right",
    ]);
  }

  if (towerCount === 5) {
    return columnsById([
      "center",
      "back-left",
      "back-right",
      "front-left",
      "front-right",
    ]);
  }

  if (towerCount === 6) {
    return columnsById([
      "back-ridge",
      "back-left",
      "back-right",
      "front-left",
      "front-right",
      "talus-front",
    ]);
  }

  if (towerCount === 7) {
    return columnsById([
      "center",
      "back-ridge",
      "back-left",
      "back-right",
      "front-left",
      "front-right",
      "talus-front",
    ]);
  }

  if (towerCount === 8) {
    return columnsById([
      "back-ridge",
      "back-left",
      "back-right",
      "front-left",
      "front-right",
      "talus-front",
      "talus-left",
      "talus-right",
    ]);
  }

  return [...startupMapCliffColumns];
}

export function getCenteredCliffColumns(towerCount: number) {
  const normalizedTowerCount = normalizeTuningValue(
    towerCount,
    startupMapCliffTuningDefaults.towerCount,
    startupMapCliffTuningRanges.towerCount.min,
    startupMapCliffTuningRanges.towerCount.max,
  );
  const columns = getCliffColumnsForCount(normalizedTowerCount);
  const totalRadius = columns.reduce((sum, column) => sum + column.radius, 0);

  if (columns.length === 0 || totalRadius <= 0) {
    return [];
  }

  let centerX = 0;
  let centerY = 0;

  for (const column of columns) {
    centerX += column.offset[0] * column.radius;
    centerY += column.offset[1] * column.radius;
  }

  const centerOffset = {
    x: centerX / totalRadius,
    y: centerY / totalRadius,
  };

  return columns.map((column) => {
    return {
      alphaMultiplier: column.alphaMultiplier,
      colorLift: column.colorLift,
      coverage: column.coverage,
      heightFraction: column.heightFraction,
      id: column.id,
      offset: [
        column.offset[0] - centerOffset.x,
        column.offset[1] - centerOffset.y,
      ] as const,
      radius: column.radius,
    };
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeTuningValue(
  value: number,
  fallback: number,
  min: number,
  max: number,
  precision = 0,
) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  const multiplier = 10 ** precision;

  return Math.round(clamp(value, min, max) * multiplier) / multiplier;
}

export function normalizeCliffTuning(
  tuning: Partial<StartupMapCliffTuning>,
): StartupMapCliffTuning {
  return {
    cellSize: normalizeTuningValue(
      tuning.cellSize ?? startupMapCliffTuningDefaults.cellSize,
      startupMapCliffTuningDefaults.cellSize,
      startupMapCliffTuningRanges.cellSize.min,
      startupMapCliffTuningRanges.cellSize.max,
    ),
    hexRadius: normalizeTuningValue(
      tuning.hexRadius ?? startupMapCliffTuningDefaults.hexRadius,
      startupMapCliffTuningDefaults.hexRadius,
      startupMapCliffTuningRanges.hexRadius.min,
      startupMapCliffTuningRanges.hexRadius.max,
      2,
    ),
    markerScale: normalizeTuningValue(
      tuning.markerScale ?? startupMapCliffTuningDefaults.markerScale,
      startupMapCliffTuningDefaults.markerScale,
      startupMapCliffTuningRanges.markerScale.min,
      startupMapCliffTuningRanges.markerScale.max,
      2,
    ),
    towerCount: normalizeTuningValue(
      tuning.towerCount ?? startupMapCliffTuningDefaults.towerCount,
      startupMapCliffTuningDefaults.towerCount,
      startupMapCliffTuningRanges.towerCount.min,
      startupMapCliffTuningRanges.towerCount.max,
    ),
    verticalDamping: normalizeTuningValue(
      tuning.verticalDamping ?? startupMapCliffTuningDefaults.verticalDamping,
      startupMapCliffTuningDefaults.verticalDamping,
      startupMapCliffTuningRanges.verticalDamping.min,
      startupMapCliffTuningRanges.verticalDamping.max,
      2,
    ),
  };
}

function companyToCliffPoint(company: StartupMapCompany) {
  return {
    x: company.longitude * metersPerLongitudeDegree,
    y: company.latitude * metersPerLatitudeDegree,
  };
}

function cliffColumnJitter(id: string, columnId: string) {
  let hash = 0;
  const key = `${id}:${columnId}`;

  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) % 997;
  }

  return 0.88 + (hash / 997) * 0.18;
}

export function cliffColumnElevation(
  cell: StartupMapCliffCell,
  column: StartupMapCliffColumn,
) {
  return (
    cell.elevation *
    column.heightFraction *
    cliffColumnJitter(cell.id, column.id)
  );
}

export function cliffCellHasSelectedCompany(
  cell: StartupMapCliffCell,
  selectedSlug: string | null,
) {
  return Boolean(
    selectedSlug &&
    cell.companies.some((company) => company.slug === selectedSlug),
  );
}

export function buildCliffCells(
  companies: StartupMapCompany[],
  metric: StartupMapHeightMetric,
  cellSize = startupMapCliffTuningDefaults.cellSize,
): StartupMapCliffCell[] {
  if (metric === "none") {
    return [];
  }

  const cells = new globalThis.Map<
    string,
    {
      companies: StartupMapCompany[];
      elevationSum: number;
      maxElevation: number;
      primaryCompany: StartupMapCompany;
      value: number;
      xSum: number;
      ySum: number;
    }
  >();

  for (const company of companies) {
    const companyElevation = elevationForCompany(company, metric);

    const point = companyToCliffPoint(company);
    const cellX = Math.round(point.x / cellSize);
    const cellY = Math.round(point.y / cellSize);
    const id = `${cellX}:${cellY}`;
    const existing = cells.get(id);

    if (existing) {
      existing.companies.push(company);
      existing.elevationSum += companyElevation;
      existing.value += heightValueForCompany(company, metric);
      existing.xSum += point.x;
      existing.ySum += point.y;

      if (companyElevation > existing.maxElevation) {
        existing.maxElevation = companyElevation;
        existing.primaryCompany = company;
      }

      continue;
    }

    cells.set(id, {
      companies: [company],
      elevationSum: companyElevation,
      maxElevation: companyElevation,
      primaryCompany: company,
      value: heightValueForCompany(company, metric),
      xSum: point.x,
      ySum: point.y,
    });
  }

  return Array.from(cells.entries()).map(([id, cell]) => {
    const densityBoost = Math.log2(cell.companies.length + 1) * 210;
    const shoulderBoost = Math.sqrt(cell.elevationSum) * 4;

    return {
      companies: cell.companies,
      count: cell.companies.length,
      elevation: Math.min(
        3_600,
        cell.maxElevation * 0.88 + densityBoost + shoulderBoost,
      ),
      id,
      latitude: cell.ySum / cell.companies.length / metersPerLatitudeDegree,
      longitude: cell.xSum / cell.companies.length / metersPerLongitudeDegree,
      primaryCompany: cell.primaryCompany,
      value: cell.value,
    };
  });
}

export function formatCliffValue(
  value: number,
  metric: StartupMapHeightMetric,
) {
  if (metric === "none") {
    return "Flat map";
  }

  if (value <= 0) {
    return "No sourced height value";
  }

  if (metric === "headcount") {
    return `${value.toLocaleString()} employees`;
  }

  if (metric === "funding" || metric === "revenue") {
    return new Intl.NumberFormat("en-US", {
      currency: "USD",
      maximumFractionDigits: 1,
      notation: "compact",
      style: "currency",
    }).format(value);
  }

  return "Flat map";
}
