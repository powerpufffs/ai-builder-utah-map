import { asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyEvents,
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
  StartupTimelineEvent,
  StartupTimelineEventType,
  StartupTimelineYearBucket,
} from "../types";

type CompanyRow = Awaited<ReturnType<typeof loadCompanyRows>>[number];
type EventRow = Awaited<ReturnType<typeof loadEventRows>>[number];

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
        yearFounded: row.yearFounded,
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

function toDateOnly(value: Date | string | null) {
  if (!value) {
    return null;
  }

  return typeof value === "string" ? value : value.toISOString().slice(0, 10);
}

function toYear(value: Date | string | null) {
  const dateOnly = toDateOnly(value);

  if (!dateOnly) {
    return null;
  }

  const year = Number(dateOnly.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

function classifyEventBucket(eventType: StartupTimelineEventType) {
  if (eventType === "founded" || eventType === "incorporated") {
    return "formationCount";
  }

  if (eventType === "funding" || eventType === "valuation") {
    return "fundingCount";
  }

  if (eventType === "acquisition" || eventType === "ipo") {
    return "exitCount";
  }

  if (eventType === "shutdown") {
    return "closureCount";
  }

  if (eventType === "relocation" || eventType === "expansion") {
    return "relocationCount";
  }

  return "otherCount";
}

function createEmptyYearBuckets() {
  const buckets = new Map<number, StartupTimelineYearBucket>();

  for (let year = 1990; year <= 2026; year += 1) {
    buckets.set(year, {
      closureCount: 0,
      eventCount: 0,
      exitCount: 0,
      formationCount: 0,
      fundingCount: 0,
      otherCount: 0,
      relocationCount: 0,
      year,
    });
  }

  return buckets;
}

function parseEventRows(rows: EventRow[]): StartupTimelineEvent[] {
  return rows.map((row) => {
    const eventDate = toDateOnly(row.eventDate ?? row.announcedAt);

    return {
      amountUsd: row.amountUsd,
      companyId: row.companyId,
      companyName: row.companyName,
      companySlug: row.companySlug,
      confidenceScore: row.confidenceScore,
      eventDate,
      eventType: row.eventType,
      id: row.id,
      sourceKind: "company_event",
      sourceLabel: "Company event",
      summary: row.summary,
      title: row.title,
      verificationStatus: row.verificationStatus,
      year: toYear(eventDate),
    };
  });
}

function buildStructuredFoundingEvents(startupCompanies: StartupMapCompany[]) {
  return startupCompanies
    .filter((company) => company.yearFounded)
    .map(
      (company): StartupTimelineEvent => ({
        amountUsd: null,
        companyId: company.id,
        companyName: company.name,
        companySlug: company.slug,
        confidenceScore: 55,
        eventDate: `${company.yearFounded}-01-01`,
        eventType: "founded",
        id: `year-founded-${company.id}`,
        sourceKind: "profile_field",
        sourceLabel: "Profile year founded",
        summary: "Structured year founded field from the company profile.",
        title: "Founded",
        verificationStatus: company.verificationStatus,
        year: company.yearFounded,
      }),
    );
}

function buildTimeline(
  startupCompanies: StartupMapCompany[],
  eventRows: EventRow[],
): StartupMapResponse["timeline"] {
  const parsedEvents = parseEventRows(eventRows);
  const structuredFoundingEvents =
    buildStructuredFoundingEvents(startupCompanies);
  const events = [...parsedEvents, ...structuredFoundingEvents].toSorted(
    (a, b) => {
      const yearDelta = (b.year ?? 0) - (a.year ?? 0);

      if (yearDelta !== 0) {
        return yearDelta;
      }

      return a.companyName.localeCompare(b.companyName);
    },
  );
  const buckets = createEmptyYearBuckets();
  const companiesWithTimelineData = new Set<string>();
  const companiesWithYearFounded = new Set(
    startupCompanies
      .filter((company) => company.yearFounded)
      .map((company) => company.id),
  );

  for (const event of events) {
    companiesWithTimelineData.add(event.companyId);

    if (!event.year) {
      continue;
    }

    const bucket = buckets.get(event.year);

    if (!bucket) {
      continue;
    }

    const bucketKey = classifyEventBucket(event.eventType);
    bucket.eventCount += 1;
    bucket[bucketKey] += 1;
  }

  const datedEventCount = events.filter((event) => event.year).length;
  const coverageRatio =
    startupCompanies.length === 0
      ? 0
      : companiesWithTimelineData.size / startupCompanies.length;
  const level =
    datedEventCount === 0
      ? "none"
      : coverageRatio < 0.2 || datedEventCount < 10
        ? "thin"
        : "usable";

  return {
    coverage: {
      companiesWithTimelineData: companiesWithTimelineData.size,
      companiesWithYearFounded: companiesWithYearFounded.size,
      coverageRatio: Number(coverageRatio.toFixed(3)),
      datedEventCount,
      level,
      profileSeedCount: startupCompanies.length,
      sourcedEventCount: parsedEvents.length,
      structuredFoundingEventCount: structuredFoundingEvents.length,
      undatedEventCount: events.length - datedEventCount,
    },
    events,
    yearBuckets: [...buckets.values()],
  };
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
      yearFounded: companies.yearFounded,
    })
    .from(companies)
    .leftJoin(stages, eq(companies.stageId, stages.id))
    .leftJoin(companySectors, eq(companies.id, companySectors.companyId))
    .leftJoin(sectors, eq(companySectors.sectorId, sectors.id))
    .leftJoin(companyLocations, eq(companies.id, companyLocations.companyId))
    .orderBy(asc(companies.name));
}

async function loadEventRows(companyIds: string[]) {
  if (companyIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      amountUsd: companyEvents.amountUsd,
      announcedAt: companyEvents.announcedAt,
      companyId: companyEvents.companyId,
      companyName: companies.name,
      companySlug: companies.slug,
      confidenceScore: companyEvents.confidenceScore,
      eventDate: companyEvents.eventDate,
      eventType: companyEvents.eventType,
      id: companyEvents.id,
      summary: companyEvents.summary,
      title: companyEvents.title,
      verificationStatus: companyEvents.verificationStatus,
    })
    .from(companyEvents)
    .innerJoin(companies, eq(companyEvents.companyId, companies.id))
    .where(inArray(companyEvents.companyId, companyIds))
    .orderBy(desc(companyEvents.eventDate), desc(companyEvents.announcedAt));
}

export async function getStartupMapData(
  filters: MapQueryFilters,
): Promise<StartupMapResponse> {
  const startupCompanies = parseCompanyRows(await loadCompanyRows());
  const filteredCompanies = applyFilters(startupCompanies, filters);
  const eventRows = await loadEventRows(
    filteredCompanies.map((company) => company.id),
  );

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
    timeline: buildTimeline(filteredCompanies, eventRows),
  };
}
