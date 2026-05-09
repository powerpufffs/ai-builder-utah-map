import type { StartupMapCompany } from "./types";

export const startupMapHeightMetrics = [
  "none",
  "headcount",
  "funding",
  "revenue",
] as const;

export type StartupMapHeightMetric = (typeof startupMapHeightMetrics)[number];

export const startupMapHeightMetricOptions = [
  {
    description: "Keep the investor map flat for dense scanning.",
    label: "Flat",
    value: "none",
  },
  {
    description: "Use employee band estimates as the vertical signal.",
    label: "Headcount",
    value: "headcount",
  },
  {
    description: "Use sourced total funding observations when available.",
    label: "Funding",
    value: "funding",
  },
  {
    description: "Use sourced revenue observations when available.",
    label: "Revenue",
    value: "revenue",
  },
] as const satisfies ReadonlyArray<{
  description: string;
  label: string;
  value: StartupMapHeightMetric;
}>;

export const startupMapHeightScale = {
  defaultValue: 2,
  max: 6,
  min: 1,
};

export const startupMapMinimumVisualElevation = 180;

export function normalizeMapHeightScale(value: number) {
  if (!Number.isFinite(value)) {
    return startupMapHeightScale.defaultValue;
  }

  return Math.min(
    startupMapHeightScale.max,
    Math.max(startupMapHeightScale.min, Math.round(value)),
  );
}

export function hasSourcedHeightData(
  companies: StartupMapCompany[],
  metric: StartupMapHeightMetric,
) {
  if (metric === "headcount") {
    return companies.some(
      (company) => company.employeeCountMin ?? company.employeeCountMax,
    );
  }

  if (metric === "funding") {
    return companies.some((company) => company.fundingTotalUsd !== null);
  }

  if (metric === "revenue") {
    return companies.some((company) => company.revenueUsd !== null);
  }

  return false;
}

export function heightValueForCompany(
  company: StartupMapCompany,
  metric: StartupMapHeightMetric,
) {
  if (metric === "headcount") {
    return company.employeeCountMax ?? company.employeeCountMin ?? 0;
  }

  if (metric === "funding") {
    return company.fundingTotalUsd ?? 0;
  }

  if (metric === "revenue") {
    return company.revenueUsd ?? 0;
  }

  return 0;
}

export function elevationForCompany(
  company: StartupMapCompany,
  metric: StartupMapHeightMetric,
) {
  const value = heightValueForCompany(company, metric);

  if (metric === "none") {
    return 0;
  }

  if (value <= 0) {
    return startupMapMinimumVisualElevation;
  }

  if (metric === "headcount") {
    return Math.min(
      1_650,
      Math.max(startupMapMinimumVisualElevation, 90 + Math.sqrt(value) * 48),
    );
  }

  return Math.min(
    3_000,
    Math.max(startupMapMinimumVisualElevation, Math.log10(value + 1) * 360),
  );
}

export function formatHeightValue(
  company: StartupMapCompany,
  metric: StartupMapHeightMetric,
) {
  const value = heightValueForCompany(company, metric);

  if (metric === "none") {
    return "Flat map";
  }

  if (value <= 0) {
    return "No sourced height value";
  }

  if (metric === "headcount") {
    return `${value.toLocaleString()} employees`;
  }

  const formatter = new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  });

  return formatter.format(value);
}
