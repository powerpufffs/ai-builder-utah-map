import {
  foundedFilterOptions,
  fundingFilterOptions,
  headcountFilterOptions,
  lifecycleFilterOptions,
  revenueFilterOptions,
  signalFilterOptions,
  valueInRange,
  type RangeFilterOption,
} from "../filter-options";
import {
  isActiveHiringSignal,
  isActiveRaisingSignal,
} from "../profile-incentives";
import type {
  StartupMapCompany,
  StartupMapFacet,
  StartupMapResponse,
} from "../types";

export type MapQueryFilters = {
  counties: string[];
  founded: string[];
  funding: string[];
  headcounts: string[];
  lifecycles: string[];
  q: string;
  revenue: string[];
  sectors: string[];
  signals: string[];
  stages: string[];
};

export type MapMetricObservationRow = {
  companyId: string;
  createdAt: Date | string;
  metricType: string;
  observedAt: Date | string | null;
  valueNumeric: number | null;
};

function normalizeToken(value: string) {
  return value.trim().toLowerCase();
}

function slugifyFacet(value: string) {
  return normalizeToken(value)
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hasMatch(values: string[], target: string | null | undefined) {
  if (values.length === 0) {
    return true;
  }

  return target ? values.includes(slugifyFacet(target)) : false;
}

function matchesSearch(company: StartupMapCompany, query: string) {
  const normalizedQuery = normalizeToken(query);

  if (!normalizedQuery) {
    return true;
  }

  return [
    company.name,
    company.description,
    company.city,
    company.county,
    company.stage?.name,
    ...company.sectors.map((sector) => sector.name),
  ]
    .flatMap((value) => (value ? [value] : []))
    .some((value) => value.toLowerCase().includes(normalizedQuery));
}

function buildFacet(
  startupCompanies: StartupMapCompany[],
  getValue: (company: StartupMapCompany) => { label: string; slug: string }[],
) {
  const facetCounts = new Map<string, StartupMapFacet>();

  for (const company of startupCompanies) {
    for (const value of getValue(company)) {
      const existing = facetCounts.get(value.slug);
      facetCounts.set(value.slug, {
        ...value,
        count: (existing?.count ?? 0) + 1,
      });
    }
  }

  return [...facetCounts.values()].toSorted((a, b) => b.count - a.count);
}

function buildStaticFacet(
  startupCompanies: StartupMapCompany[],
  options: { label: string; slug: string }[],
  matches: (company: StartupMapCompany, slug: string) => boolean,
) {
  return options.map((option) => ({
    count: startupCompanies.filter((company) => matches(company, option.slug))
      .length,
    label: option.label,
    slug: option.slug,
  }));
}

function buildRangeFacet(
  startupCompanies: StartupMapCompany[],
  options: RangeFilterOption[],
  getValue: (company: StartupMapCompany) => number | null,
) {
  return buildStaticFacet(startupCompanies, options, (company, slug) => {
    const option = options.find((candidate) => candidate.slug === slug);

    return option ? valueInRange(getValue(company), option) : false;
  });
}

function rangeOverlapsCompany(
  min: number | null,
  max: number | null,
  option: RangeFilterOption,
) {
  const companyMin = min ?? max;
  const companyMax = max ?? min;

  if (companyMin === null || companyMax === null) {
    return false;
  }

  const belowOptionMax = option.max === null || companyMin <= option.max;
  const aboveOptionMin = option.min === null || companyMax >= option.min;

  return belowOptionMax && aboveOptionMin;
}

function selectedRangeOptions(
  selectedSlugs: string[],
  options: RangeFilterOption[],
) {
  return options.filter((option) => selectedSlugs.includes(option.slug));
}

function matchesSignal(company: StartupMapCompany, signal: string) {
  if (signal === "investor-ready") {
    return company.profileCompleteness.level === "investor_ready";
  }

  if (signal === "verified") {
    return company.verificationStatus !== "unverified";
  }

  if (signal === "hiring") {
    return isActiveHiringSignal(company);
  }

  if (signal === "raising") {
    return isActiveRaisingSignal(company);
  }

  if (signal === "recently-confirmed") {
    if (!company.lastConfirmedAt) {
      return false;
    }

    const hasTrustedConfirmation =
      Boolean(company.claimedAt) ||
      company.verificationStatus === "domain_verified" ||
      company.verificationStatus === "founder_confirmed" ||
      company.verificationStatus === "state_reviewed";
    const confirmedAt = new Date(company.lastConfirmedAt).getTime();
    const daysSinceConfirmed = (Date.now() - confirmedAt) / 86_400_000;

    return hasTrustedConfirmation && daysSinceConfirmed <= 365;
  }

  if (signal === "needs-update") {
    return (
      company.profileCompleteness.level === "seed" ||
      company.profileCompleteness.level === "needs_update" ||
      company.profileCompleteness.stale.length > 0
    );
  }

  if (signal === "unclaimed") {
    return !company.claimedAt;
  }

  if (signal === "has-website") {
    return Boolean(company.websiteUrl);
  }

  return false;
}

function metricTimestamp(row: MapMetricObservationRow) {
  return new Date(row.observedAt ?? row.createdAt).getTime();
}

export function attachMetricObservations(
  startupCompanies: StartupMapCompany[],
  metricRows: MapMetricObservationRow[],
) {
  const metricsByCompany = new Map<
    string,
    {
      fundingObservedAt: number;
      fundingTotalUsd: number | null;
      revenueObservedAt: number;
      revenueUsd: number | null;
    }
  >();

  for (const row of metricRows) {
    if (
      row.valueNumeric === null ||
      (row.metricType !== "funding_total_usd" &&
        row.metricType !== "revenue_usd")
    ) {
      continue;
    }

    const existing = metricsByCompany.get(row.companyId) ?? {
      fundingObservedAt: 0,
      fundingTotalUsd: null,
      revenueObservedAt: 0,
      revenueUsd: null,
    };
    const observedAt = metricTimestamp(row);

    if (
      row.metricType === "funding_total_usd" &&
      observedAt >= existing.fundingObservedAt
    ) {
      existing.fundingObservedAt = observedAt;
      existing.fundingTotalUsd = row.valueNumeric;
    }

    if (
      row.metricType === "revenue_usd" &&
      observedAt >= existing.revenueObservedAt
    ) {
      existing.revenueObservedAt = observedAt;
      existing.revenueUsd = row.valueNumeric;
    }

    metricsByCompany.set(row.companyId, existing);
  }

  return startupCompanies.map((company) => {
    const metrics = metricsByCompany.get(company.id);

    return {
      ...company,
      fundingTotalUsd: metrics?.fundingTotalUsd ?? null,
      revenueUsd: metrics?.revenueUsd ?? null,
    };
  });
}

export function applyFilters(
  startupCompanies: StartupMapCompany[],
  filters: MapQueryFilters,
) {
  const foundedOptions = selectedRangeOptions(
    filters.founded,
    foundedFilterOptions,
  );
  const fundingOptions = selectedRangeOptions(
    filters.funding,
    fundingFilterOptions,
  );
  const headcountOptions = selectedRangeOptions(
    filters.headcounts,
    headcountFilterOptions,
  );
  const revenueOptions = selectedRangeOptions(
    filters.revenue,
    revenueFilterOptions,
  );

  return startupCompanies.filter((company) => {
    const sectorSlugs = company.sectors.map((sector) => sector.slug);
    const sectorMatches =
      filters.sectors.length === 0 ||
      sectorSlugs.some((slug) => filters.sectors.includes(slug));
    const foundedMatches =
      foundedOptions.length === 0 ||
      foundedOptions.some((option) =>
        valueInRange(company.yearFounded, option),
      );
    const fundingMatches =
      fundingOptions.length === 0 ||
      fundingOptions.some((option) =>
        valueInRange(company.fundingTotalUsd, option),
      );
    const headcountMatches =
      headcountOptions.length === 0 ||
      headcountOptions.some((option) =>
        rangeOverlapsCompany(
          company.employeeCountMin,
          company.employeeCountMax,
          option,
        ),
      );
    const lifecycleMatches =
      filters.lifecycles.length === 0 ||
      filters.lifecycles.includes(company.lifecycleStatus);
    const revenueMatches =
      revenueOptions.length === 0 ||
      revenueOptions.some((option) => valueInRange(company.revenueUsd, option));
    const signalMatches =
      filters.signals.length === 0 ||
      filters.signals.some((signal) => matchesSignal(company, signal));

    return (
      sectorMatches &&
      hasMatch(filters.stages, company.stage?.slug) &&
      hasMatch(filters.counties, company.county) &&
      foundedMatches &&
      fundingMatches &&
      headcountMatches &&
      lifecycleMatches &&
      revenueMatches &&
      signalMatches &&
      matchesSearch(company, filters.q)
    );
  });
}

export function buildMapFacets(
  startupCompanies: StartupMapCompany[],
): StartupMapResponse["facets"] {
  return {
    counties: buildFacet(startupCompanies, (company) =>
      company.county
        ? [{ label: company.county, slug: slugifyFacet(company.county) }]
        : [],
    ),
    founded: buildRangeFacet(
      startupCompanies,
      foundedFilterOptions,
      (company) => company.yearFounded,
    ),
    funding: buildRangeFacet(
      startupCompanies,
      fundingFilterOptions,
      (company) => company.fundingTotalUsd,
    ),
    headcounts: buildStaticFacet(
      startupCompanies,
      headcountFilterOptions,
      (company, slug) => {
        const option = headcountFilterOptions.find(
          (candidate) => candidate.slug === slug,
        );

        return option
          ? rangeOverlapsCompany(
              company.employeeCountMin,
              company.employeeCountMax,
              option,
            )
          : false;
      },
    ),
    lifecycles: buildStaticFacet(
      startupCompanies,
      lifecycleFilterOptions,
      (company, slug) => company.lifecycleStatus === slug,
    ),
    revenue: buildRangeFacet(
      startupCompanies,
      revenueFilterOptions,
      (company) => company.revenueUsd,
    ),
    sectors: buildFacet(startupCompanies, (company) =>
      company.sectors.map((sector) => ({
        label: sector.name,
        slug: sector.slug,
      })),
    ),
    signals: buildStaticFacet(
      startupCompanies,
      signalFilterOptions,
      matchesSignal,
    ),
    stages: buildFacet(startupCompanies, (company) =>
      company.stage
        ? [{ label: company.stage.name, slug: company.stage.slug }]
        : [],
    ),
  };
}
