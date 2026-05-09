import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyEvents,
  companyLocations,
  companyMetricObservations,
  companySectors,
  eventSources,
  mediaAssets,
  sectors,
  sourceDocuments,
  stages,
} from "@/server/db/schema";
import { resolveCompanyCoordinate } from "../geo";
import {
  applyFilters,
  attachMetricObservations,
  buildMapFacets,
  type MapQueryFilters,
} from "./map-filters";
import { buildProfileCompleteness } from "./profile-completeness";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupTimelineEvent,
  StartupTimelineEventType,
  StartupTimelineYearBucket,
} from "../types";

type CompanyRow = Awaited<ReturnType<typeof loadCompanyRows>>[number];
type EventRow = Awaited<ReturnType<typeof loadEventRows>>[number];
type StartupMapCompanyDraft = Omit<StartupMapCompany, "profileCompleteness">;

function toIso(value: Date | string | null) {
  return value ? new Date(value).toISOString() : null;
}

function parseCompanyRows(rows: CompanyRow[]) {
  const companiesById = new Map<string, StartupMapCompanyDraft>();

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
        claimedAt: toIso(row.claimedAt),
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        websiteUrl: row.websiteUrl,
        linkedinUrl: row.linkedinUrl,
        logoUrl: row.logoUrl,
        yearFounded: row.yearFounded,
        stage:
          row.stageSlug && row.stageName
            ? { slug: row.stageSlug, name: row.stageName }
            : null,
        sectors: [],
        employeeBand: row.employeeBand,
        employeeCountMin: row.employeeCountMin,
        employeeCountMax: row.employeeCountMax,
        fundingTotalUsd: null,
        lifecycleStatus: row.lifecycleStatus,
        hiringExpiresAt: toIso(row.hiringExpiresAt),
        hiringStatus: row.hiringStatus,
        hiringVerifiedAt: toIso(row.hiringVerifiedAt),
        verificationStatus: row.verificationStatus,
        lastConfirmedAt: toIso(row.lastConfirmedAt),
        revenueUsd: null,
        city: row.city,
        county: row.county,
        state: row.state ?? "UT",
        fullAddress: row.fullAddress,
        ...coordinate,
      } satisfies StartupMapCompanyDraft);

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

  const parsedCompanies: StartupMapCompany[] = [];

  for (const company of companiesById.values()) {
    parsedCompanies.push(
      Object.assign(company, {
        profileCompleteness: buildProfileCompleteness(company),
      }),
    );
  }

  return parsedCompanies.toSorted((a, b) => a.name.localeCompare(b.name));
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
  const sourcesByEventId = new Map<string, StartupTimelineEvent["sources"]>();

  for (const row of rows) {
    if (!row.sourceDocumentId) {
      continue;
    }

    const sources = sourcesByEventId.get(row.id) ?? [];

    if (
      !sources.some((source) => source.id === row.sourceDocumentId) &&
      row.sourceDocumentId
    ) {
      sources.push({
        confidenceScore: row.sourceConfidenceScore ?? row.confidenceScore,
        id: row.sourceDocumentId,
        publishedAt: row.sourcePublishedAt?.toISOString() ?? null,
        publisher: row.sourcePublisher,
        quote: row.sourceQuote,
        title: row.sourceTitle,
        url: row.sourceUrl,
      });
    }

    sourcesByEventId.set(row.id, sources);
  }

  const eventsById = new Map<string, StartupTimelineEvent>();

  for (const row of rows) {
    if (eventsById.has(row.id)) {
      continue;
    }

    const eventDate = toDateOnly(row.eventDate ?? row.announcedAt);
    const sources = sourcesByEventId.get(row.id) ?? [];

    eventsById.set(row.id, {
      amountUsd: row.amountUsd,
      companyId: row.companyId,
      companyName: row.companyName,
      companySlug: row.companySlug,
      confidenceScore: row.confidenceScore,
      eventDate,
      eventType: row.eventType,
      id: row.id,
      sourceKind: "company_event",
      sourceLabel:
        sources.length > 1
          ? `${sources.length} sources`
          : (sources[0]?.publisher ?? "Company event"),
      sources,
      summary: row.summary,
      title: row.title,
      verificationStatus: row.verificationStatus,
      year: toYear(eventDate),
    });
  }

  return [...eventsById.values()];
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
        sources: [],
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

async function loadCompanyRows() {
  const db = getDb();

  return db
    .select({
      claimedAt: companies.claimedAt,
      city: companyLocations.city,
      county: companyLocations.county,
      description: companies.description,
      employeeBand: companies.employeeBand,
      employeeCountMax: companies.employeeCountMax,
      employeeCountMin: companies.employeeCountMin,
      fullAddress: companyLocations.fullAddress,
      hiringExpiresAt: companies.hiringExpiresAt,
      hiringStatus: companies.hiringStatus,
      hiringVerifiedAt: companies.hiringVerifiedAt,
      id: companies.id,
      lastConfirmedAt: companies.lastConfirmedAt,
      latitude: companyLocations.latitude,
      lifecycleStatus: companies.lifecycleStatus,
      linkedinUrl: companies.linkedinUrl,
      longitude: companyLocations.longitude,
      logoUrl: mediaAssets.url,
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
    .leftJoin(
      mediaAssets,
      and(
        eq(companies.id, mediaAssets.companyId),
        eq(mediaAssets.assetType, "logo"),
      ),
    )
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
      sourceConfidenceScore: eventSources.confidenceScore,
      sourceDocumentId: sourceDocuments.id,
      sourcePublishedAt: sourceDocuments.publishedAt,
      sourcePublisher: sourceDocuments.publisher,
      sourceQuote: eventSources.quote,
      sourceTitle: sourceDocuments.title,
      sourceUrl: sourceDocuments.url,
    })
    .from(companyEvents)
    .innerJoin(companies, eq(companyEvents.companyId, companies.id))
    .leftJoin(eventSources, eq(companyEvents.id, eventSources.eventId))
    .leftJoin(
      sourceDocuments,
      eq(eventSources.sourceDocumentId, sourceDocuments.id),
    )
    .where(inArray(companyEvents.companyId, companyIds))
    .orderBy(desc(companyEvents.eventDate), desc(companyEvents.announcedAt));
}

async function loadMetricRows(companyIds: string[]) {
  if (companyIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      companyId: companyMetricObservations.companyId,
      createdAt: companyMetricObservations.createdAt,
      metricType: companyMetricObservations.metricType,
      observedAt: companyMetricObservations.observedAt,
      valueNumeric: companyMetricObservations.valueNumeric,
    })
    .from(companyMetricObservations)
    .where(inArray(companyMetricObservations.companyId, companyIds))
    .orderBy(desc(companyMetricObservations.observedAt));
}

export async function getStartupMapData(
  filters: MapQueryFilters,
): Promise<StartupMapResponse> {
  const companyRows = parseCompanyRows(await loadCompanyRows());
  const startupCompanies = attachMetricObservations(
    companyRows,
    await loadMetricRows(companyRows.map((company) => company.id)),
  );
  const filteredCompanies = applyFilters(startupCompanies, filters);
  const eventRows = await loadEventRows(
    filteredCompanies.map((company) => company.id),
  );

  return {
    companies: filteredCompanies,
    facets: buildMapFacets(startupCompanies),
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
