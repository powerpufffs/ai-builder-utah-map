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

const cliffCellSizeMeters = 1_700;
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
      x: number;
      y: number;
    }
  >();

  for (const company of companies) {
    const companyElevation = elevationForCompany(company, metric);

    if (companyElevation <= 0) {
      continue;
    }

    const point = companyToCliffPoint(company);
    const cellX = Math.round(point.x / cliffCellSizeMeters);
    const cellY = Math.round(point.y / cliffCellSizeMeters);
    const id = `${cellX}:${cellY}`;
    const centerX = cellX * cliffCellSizeMeters;
    const centerY = cellY * cliffCellSizeMeters;
    const existing = cells.get(id);

    if (existing) {
      existing.companies.push(company);
      existing.elevationSum += companyElevation;
      existing.value += heightValueForCompany(company, metric);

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
      x: centerX,
      y: centerY,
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
      latitude: cell.y / metersPerLatitudeDegree,
      longitude: cell.x / metersPerLongitudeDegree,
      primaryCompany: cell.primaryCompany,
      value: cell.value,
    };
  });
}

export function formatCliffValue(
  value: number,
  metric: StartupMapHeightMetric,
) {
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
