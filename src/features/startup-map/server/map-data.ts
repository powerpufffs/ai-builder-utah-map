import { asc, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyLocations,
  companySectors,
  sectors,
  stages,
} from "@/server/db/schema";
import { resolveCompanyCoordinate } from "../geo";
import type {
  StartupMapCompany,
  StartupMapFacet,
  StartupMapResponse,
} from "../types";

type CompanyRow = Awaited<ReturnType<typeof loadCompanyRows>>[number];

type MapQueryFilters = {
  q: string;
  sectors: string[];
  stages: string[];
  counties: string[];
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

function parseCompanyRows(rows: CompanyRow[]) {
  const companiesById = new Map<string, StartupMapCompany>();

  for (const row of rows) {
    const existing = companiesById.get(row.id);
    const coordinate = resolveCompanyCoordinate({
      city: row.city,
      county: row.county,
      latitude: row.latitude,
      longitude: row.longitude,
      slug: row.slug,
    });
    const company =
      existing ??
      ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        websiteUrl: row.websiteUrl,
        linkedinUrl: row.linkedinUrl,
        stage:
          row.stageSlug && row.stageName
            ? { slug: row.stageSlug, name: row.stageName }
            : null,
        sectors: [],
        employeeBand: row.employeeBand,
        employeeCountMin: row.employeeCountMin,
        employeeCountMax: row.employeeCountMax,
        lifecycleStatus: row.lifecycleStatus,
        hiringStatus: row.hiringStatus,
        verificationStatus: row.verificationStatus,
        lastConfirmedAt: row.lastConfirmedAt?.toISOString() ?? null,
        city: row.city,
        county: row.county,
        state: row.state ?? "UT",
        fullAddress: row.fullAddress,
        ...coordinate,
      } satisfies StartupMapCompany);

    if (row.sectorSlug && row.sectorName) {
      const hasSector = company.sectors.some(
        (sector) => sector.slug === row.sectorSlug,
      );

      if (!hasSector) {
        company.sectors.push({ slug: row.sectorSlug, name: row.sectorName });
      }
    }

    companiesById.set(row.id, company);
  }

  return [...companiesById.values()].toSorted((a, b) =>
    a.name.localeCompare(b.name),
  );
}

function applyFilters(
  startupCompanies: StartupMapCompany[],
  filters: MapQueryFilters,
) {
  return startupCompanies.filter((company) => {
    const sectorSlugs = company.sectors.map((sector) => sector.slug);
    const sectorMatches =
      filters.sectors.length === 0 ||
      sectorSlugs.some((slug) => filters.sectors.includes(slug));

    return (
      sectorMatches &&
      hasMatch(filters.stages, company.stage?.slug) &&
      hasMatch(filters.counties, company.county) &&
      matchesSearch(company, filters.q)
    );
  });
}

async function loadCompanyRows() {
  const db = getDb();

  return db
    .select({
      city: companyLocations.city,
      county: companyLocations.county,
      description: companies.description,
      employeeBand: companies.employeeBand,
      employeeCountMax: companies.employeeCountMax,
      employeeCountMin: companies.employeeCountMin,
      fullAddress: companyLocations.fullAddress,
      hiringStatus: companies.hiringStatus,
      id: companies.id,
      lastConfirmedAt: companies.lastConfirmedAt,
      latitude: companyLocations.latitude,
      lifecycleStatus: companies.lifecycleStatus,
      linkedinUrl: companies.linkedinUrl,
      longitude: companyLocations.longitude,
      name: companies.name,
      sectorName: sectors.name,
      sectorSlug: sectors.slug,
      slug: companies.slug,
      stageName: stages.name,
      stageSlug: stages.slug,
      state: companyLocations.state,
      verificationStatus: companies.verificationStatus,
      websiteUrl: companies.websiteUrl,
    })
    .from(companies)
    .leftJoin(stages, eq(companies.stageId, stages.id))
    .leftJoin(companySectors, eq(companies.id, companySectors.companyId))
    .leftJoin(sectors, eq(companySectors.sectorId, sectors.id))
    .leftJoin(companyLocations, eq(companies.id, companyLocations.companyId))
    .orderBy(asc(companies.name));
}

export async function getStartupMapData(
  filters: MapQueryFilters,
): Promise<StartupMapResponse> {
  const startupCompanies = parseCompanyRows(await loadCompanyRows());
  const filteredCompanies = applyFilters(startupCompanies, filters);

  return {
    companies: filteredCompanies,
    facets: {
      counties: buildFacet(startupCompanies, (company) =>
        company.county
          ? [{ label: company.county, slug: slugifyFacet(company.county) }]
          : [],
      ),
      sectors: buildFacet(startupCompanies, (company) =>
        company.sectors.map((sector) => ({
          label: sector.name,
          slug: sector.slug,
        })),
      ),
      stages: buildFacet(startupCompanies, (company) =>
        company.stage
          ? [{ label: company.stage.name, slug: company.stage.slug }]
          : [],
      ),
    },
    summary: {
      generatedAt: new Date().toISOString(),
      totalCompanies: startupCompanies.length,
      visibleCompanies: filteredCompanies.length,
      visibleLocations: new Set(
        filteredCompanies.map((company) => company.fullAddress).filter(Boolean),
      ).size,
    },
  };
}
