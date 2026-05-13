// oxlint-disable max-lines eslint/max-lines
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  or,
  sql,
  type AnyColumn,
  type SQLWrapper,
} from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyEvents,
  companyLocations,
  companyMetricObservations,
  companyPictures,
  companySectors,
  ecosystemResourceFacets,
  ecosystemResourceMatchTags,
  ecosystemResources,
  eventSources,
  mediaAssets,
  pictures,
  resourceFacets,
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
import type { CuratedResource } from "../resource-taxonomy";

type CompanyRow = Awaited<ReturnType<typeof loadCompanyRows>>[number];
type EventRow = Awaited<ReturnType<typeof loadEventRows>>[number];
type PictureRow = Awaited<ReturnType<typeof loadPictureRows>>[number];
type ResourceRow = Awaited<ReturnType<typeof loadResourceRows>>[number];
type ResourceFacetRow = Awaited<
  ReturnType<typeof loadResourceFacetRows>
>[number];
type ResourceMatchTagRow = Awaited<
  ReturnType<typeof loadResourceMatchTagRows>
>[number];
type ProfileSignalRow = {
  announcedAt: Date | string | null;
  companyId: string;
  createdAt: Date | string;
  eventDate: Date | string | null;
  eventType: StartupTimelineEventType;
  payload: Record<string, unknown> | null;
};
type StartupMapCompanyDraft = Omit<StartupMapCompany, "profileCompleteness">;
type ResourceSelectionDimension = keyof CuratedResource["tags"];
type ProfileSignalState = Partial<
  Pick<
    StartupMapCompany,
    | "fundraisingDesiredRound"
    | "fundraisingExpiresAt"
    | "fundraisingStatus"
    | "fundraisingUpdatedAt"
    | "fundraisingUrl"
    | "hiringExpiresAt"
    | "hiringPageUrl"
    | "hiringStatus"
    | "hiringVerifiedAt"
  >
>;

const resourceSelectionDimensions = [
  "context",
  "intent",
  "location",
  "sector",
  "stage",
] as const satisfies readonly ResourceSelectionDimension[];
const fuzzySearchThreshold = 0.35;

type SearchDocument = AnyColumn | SQLWrapper;

function normalizeSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function searchDocumentMatches({
  query,
  searchText,
  searchVector,
}: {
  query: string;
  searchText: SearchDocument;
  searchVector: SearchDocument;
}) {
  const likePattern = `%${query}%`;

  return sql`(
    coalesce(${searchVector}, ''::tsvector) @@ websearch_to_tsquery('english', ${query})
    or coalesce(${searchText}, '') % ${query}
    or word_similarity(${query}, coalesce(${searchText}, '')) > ${fuzzySearchThreshold}
    or coalesce(${searchText}, '') ilike ${likePattern}
  )`;
}

function searchDocumentRank({
  query,
  searchText,
  searchVector,
}: {
  query: string;
  searchText: SearchDocument;
  searchVector: SearchDocument;
}) {
  return sql<number>`(
    ts_rank_cd(
      coalesce(${searchVector}, ''::tsvector),
      websearch_to_tsquery('english', ${query})
    )
    + greatest(
      similarity(coalesce(${searchText}, ''), ${query}),
      word_similarity(${query}, coalesce(${searchText}, ''))
    )
  )`;
}

function textSearchVector(searchText: SearchDocument) {
  return sql`to_tsvector('english', coalesce(${searchText}, ''))`;
}

function companyTaxonomySearchText() {
  return sql`concat_ws(' ', ${stages.name}, ${stages.slug}, ${sectors.name}, ${sectors.slug})`;
}

function companySearchCondition(query: string) {
  const taxonomySearchText = companyTaxonomySearchText();

  return or(
    searchDocumentMatches({
      query,
      searchText: companies.searchText,
      searchVector: companies.searchVector,
    }),
    searchDocumentMatches({
      query,
      searchText: companyLocations.searchText,
      searchVector: companyLocations.searchVector,
    }),
    searchDocumentMatches({
      query,
      searchText: taxonomySearchText,
      searchVector: textSearchVector(taxonomySearchText),
    }),
  );
}

function companySearchRank(query: string) {
  const taxonomySearchText = companyTaxonomySearchText();

  return sql<number>`greatest(
    ${searchDocumentRank({
      query,
      searchText: companies.searchText,
      searchVector: companies.searchVector,
    })},
    ${searchDocumentRank({
      query,
      searchText: companyLocations.searchText,
      searchVector: companyLocations.searchVector,
    })},
    ${searchDocumentRank({
      query,
      searchText: taxonomySearchText,
      searchVector: textSearchVector(taxonomySearchText),
    })}
  )`;
}

function resourceFacetSearchCondition(query: string) {
  const facetMatch = searchDocumentMatches({
    query,
    searchText: resourceFacets.searchText,
    searchVector: resourceFacets.searchVector,
  });

  return sql`exists (
    select 1
    from ${ecosystemResourceFacets}
    inner join ${resourceFacets}
      on ${ecosystemResourceFacets.facetId} = ${resourceFacets.id}
    where ${ecosystemResourceFacets.resourceId} = ${ecosystemResources.id}
      and ${facetMatch}
  )`;
}

function resourceMatchTagSearchCondition(query: string) {
  const tagMatch = searchDocumentMatches({
    query,
    searchText: ecosystemResourceMatchTags.searchText,
    searchVector: ecosystemResourceMatchTags.searchVector,
  });

  return sql`exists (
    select 1
    from ${ecosystemResourceMatchTags}
    where ${ecosystemResourceMatchTags.resourceId} = ${ecosystemResources.id}
      and ${tagMatch}
  )`;
}

function resourceSearchCondition(query: string) {
  return or(
    searchDocumentMatches({
      query,
      searchText: ecosystemResources.searchText,
      searchVector: ecosystemResources.searchVector,
    }),
    resourceFacetSearchCondition(query),
    resourceMatchTagSearchCondition(query),
  );
}

function resourceSearchRank(query: string) {
  return searchDocumentRank({
    query,
    searchText: ecosystemResources.searchText,
    searchVector: ecosystemResources.searchVector,
  });
}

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
        pictures: [],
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
        fundraisingDesiredRound: null,
        fundraisingExpiresAt: null,
        fundraisingStatus: "unknown",
        fundraisingUpdatedAt: null,
        fundraisingUrl: null,
        hiringExpiresAt: toIso(row.hiringExpiresAt),
        hiringPageUrl: null,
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

function emptyResourceTags(): CuratedResource["tags"] {
  return {
    context: [],
    intent: [],
    location: [],
    sector: [],
    stage: [],
  };
}

function attachResourceFacet(resource: CuratedResource, row: ResourceFacetRow) {
  switch (row.facetType) {
    case "audience":
      resource.audience.push(row.label);
      return;
    case "industry":
      resource.industries.push(row.label);
      return;
    case "location":
      resource.locations.push(row.label);
      return;
    case "topic":
      resource.topics.push(row.label);
      return;
    default:
      return;
  }
}

function parseResourceRows({
  facetRows,
  matchTagRows,
  rows,
}: {
  facetRows: ResourceFacetRow[];
  matchTagRows: ResourceMatchTagRow[];
  rows: ResourceRow[];
}) {
  const resourcesById = new Map<string, CuratedResource>();

  for (const row of rows) {
    resourcesById.set(row.id, {
      audience: [],
      category: row.category,
      email: row.contactEmail,
      id: row.id,
      industries: [],
      locations: [],
      nextStep: row.nextStep,
      sourceLabel: row.sourceLabel,
      summary: row.summary ?? "No description has been added yet.",
      tags: emptyResourceTags(),
      title: row.title,
      topics: [],
      trustLabel: row.trustLabel,
      url: row.websiteUrl,
    });
  }

  for (const row of facetRows) {
    const resource = resourcesById.get(row.resourceId);

    if (!resource) {
      continue;
    }

    attachResourceFacet(resource, row);
  }

  for (const row of matchTagRows) {
    const resource = resourcesById.get(row.resourceId);

    if (!resource || !resourceSelectionDimensions.includes(row.dimension)) {
      continue;
    }

    const tags = resource.tags[row.dimension];

    if (!tags.includes(row.slug)) {
      tags.push(row.slug);
    }
  }

  return [...resourcesById.values()].toSorted((a, b) =>
    a.title.localeCompare(b.title),
  );
}

function attachPictures(
  startupCompanies: StartupMapCompany[],
  pictureRows: PictureRow[],
) {
  const picturesByCompany = new Map<string, StartupMapCompany["pictures"]>();

  for (const row of pictureRows) {
    const galleryPictures = picturesByCompany.get(row.companyId) ?? [];

    galleryPictures.push({
      altText: row.altText,
      byteSize: row.byteSize,
      caption: row.caption,
      contentType: row.contentType,
      id: row.pictureId,
      imageUrl: `/api/map/pictures/${row.pictureId}`,
      sortOrder: row.sortOrder,
      uploadedAt: new Date(row.createdAt).toISOString(),
      verificationStatus: row.verificationStatus,
    });
    picturesByCompany.set(row.companyId, galleryPictures);
  }

  return startupCompanies.map((company) => ({
    ...company,
    pictures: picturesByCompany.get(company.id) ?? [],
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function payloadString(payload: Record<string, unknown> | null, key: string) {
  const value = payload?.[key];

  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function payloadIso(payload: Record<string, unknown> | null, key: string) {
  const value = payloadString(payload, key);

  return value ? toIso(value) : null;
}

function rowUpdatedAt(row: ProfileSignalRow) {
  return toIso(row.announcedAt ?? row.createdAt ?? row.eventDate);
}

function attachProfileSignals(
  startupCompanies: StartupMapCompany[],
  signalRows: ProfileSignalRow[],
) {
  const signalStateByCompany = new Map<string, ProfileSignalState>();

  for (const row of signalRows) {
    const payload = isRecord(row.payload) ? row.payload : null;
    const updateKind = payloadString(payload, "updateKind");
    const existing = signalStateByCompany.get(row.companyId) ?? {};

    if (
      row.eventType === "hiring_update" &&
      updateKind === "hiring_signal" &&
      !("hiringPageUrl" in existing)
    ) {
      const hiringStatus = payloadString(payload, "hiringStatus");
      const signalState: ProfileSignalState = {
        ...existing,
        hiringExpiresAt: payloadIso(payload, "expiresAt"),
        hiringPageUrl: payloadString(payload, "hiringPageUrl"),
        hiringVerifiedAt: rowUpdatedAt(row),
      };

      if (hiringStatus === "hiring" || hiringStatus === "not_hiring") {
        signalState.hiringStatus = hiringStatus;
      }

      signalStateByCompany.set(row.companyId, signalState);
      continue;
    }

    if (
      row.eventType === "funding" &&
      updateKind === "fundraising_signal" &&
      !("fundraisingStatus" in existing)
    ) {
      const fundraisingStatus = payloadString(payload, "fundraisingStatus");

      signalStateByCompany.set(row.companyId, {
        ...existing,
        fundraisingDesiredRound: payloadString(payload, "desiredRound"),
        fundraisingExpiresAt: payloadIso(payload, "expiresAt"),
        fundraisingStatus:
          fundraisingStatus === "raising" || fundraisingStatus === "not_raising"
            ? fundraisingStatus
            : "unknown",
        fundraisingUpdatedAt: rowUpdatedAt(row),
        fundraisingUrl: payloadString(payload, "fundraisingUrl"),
      });
    }
  }

  return startupCompanies.map((company) => {
    const signalState = signalStateByCompany.get(company.id);

    if (!signalState) {
      return company;
    }

    const nextCompany = {
      ...company,
      ...signalState,
      hiringStatus: signalState.hiringStatus ?? company.hiringStatus,
    };

    return {
      ...nextCompany,
      profileCompleteness: buildProfileCompleteness(nextCompany),
    };
  });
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

async function loadCompanyRows(searchQuery = "") {
  const db = getDb();
  const normalizedSearchQuery = normalizeSearchQuery(searchQuery);

  const query = db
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
    );

  if (normalizedSearchQuery) {
    return query
      .where(companySearchCondition(normalizedSearchQuery))
      .orderBy(
        desc(companySearchRank(normalizedSearchQuery)),
        asc(companies.name),
      );
  }

  return query.orderBy(asc(companies.name));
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

async function loadProfileSignalRows(companyIds: string[]) {
  if (companyIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      announcedAt: companyEvents.announcedAt,
      companyId: companyEvents.companyId,
      createdAt: companyEvents.createdAt,
      eventDate: companyEvents.eventDate,
      eventType: companyEvents.eventType,
      payload: companyEvents.payload,
    })
    .from(companyEvents)
    .where(
      and(
        inArray(companyEvents.companyId, companyIds),
        inArray(companyEvents.eventType, ["hiring_update", "funding"]),
      ),
    )
    .orderBy(desc(companyEvents.announcedAt), desc(companyEvents.createdAt));
}

async function loadPictureRows(companyIds: string[]) {
  if (companyIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      altText: companyPictures.altText,
      byteSize: pictures.byteSize,
      caption: companyPictures.caption,
      companyId: companyPictures.companyId,
      contentType: pictures.contentType,
      createdAt: companyPictures.createdAt,
      pictureId: pictures.id,
      sortOrder: companyPictures.sortOrder,
      verificationStatus: companyPictures.verificationStatus,
    })
    .from(companyPictures)
    .innerJoin(pictures, eq(companyPictures.pictureId, pictures.id))
    .where(inArray(companyPictures.companyId, companyIds))
    .orderBy(asc(companyPictures.sortOrder), asc(companyPictures.createdAt));
}

async function loadResourceRows(searchQuery = "") {
  const db = getDb();
  const normalizedSearchQuery = normalizeSearchQuery(searchQuery);
  const publicResourceWhere = and(
    eq(ecosystemResources.isPublic, true),
    isNull(ecosystemResources.archivedAt),
  );
  const resourceWhere = normalizedSearchQuery
    ? and(publicResourceWhere, resourceSearchCondition(normalizedSearchQuery))
    : publicResourceWhere;

  const query = db
    .select({
      category: ecosystemResources.category,
      contactEmail: ecosystemResources.contactEmail,
      id: ecosystemResources.id,
      nextStep: ecosystemResources.nextStep,
      sourceLabel: ecosystemResources.sourceLabel,
      summary: ecosystemResources.summary,
      title: ecosystemResources.title,
      trustLabel: ecosystemResources.trustLabel,
      websiteUrl: ecosystemResources.websiteUrl,
    })
    .from(ecosystemResources)
    .where(resourceWhere);

  if (normalizedSearchQuery) {
    return query.orderBy(
      desc(resourceSearchRank(normalizedSearchQuery)),
      asc(ecosystemResources.title),
    );
  }

  return query.orderBy(asc(ecosystemResources.title));
}

async function loadResourceFacetRows(resourceIds: string[]) {
  if (resourceIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      facetType: resourceFacets.facetType,
      label: resourceFacets.label,
      resourceId: ecosystemResourceFacets.resourceId,
      sortOrder: resourceFacets.sortOrder,
    })
    .from(ecosystemResourceFacets)
    .innerJoin(
      resourceFacets,
      eq(ecosystemResourceFacets.facetId, resourceFacets.id),
    )
    .where(inArray(ecosystemResourceFacets.resourceId, resourceIds))
    .orderBy(asc(resourceFacets.sortOrder), asc(resourceFacets.label));
}

async function loadResourceMatchTagRows(resourceIds: string[]) {
  if (resourceIds.length === 0) {
    return [];
  }

  const db = getDb();

  return db
    .select({
      dimension: ecosystemResourceMatchTags.dimension,
      resourceId: ecosystemResourceMatchTags.resourceId,
      slug: ecosystemResourceMatchTags.slug,
    })
    .from(ecosystemResourceMatchTags)
    .where(inArray(ecosystemResourceMatchTags.resourceId, resourceIds))
    .orderBy(
      asc(ecosystemResourceMatchTags.dimension),
      asc(ecosystemResourceMatchTags.slug),
    );
}

async function loadResources(searchQuery = "") {
  try {
    const rows = await loadResourceRows(searchQuery);
    const resourceIds = rows.map((row) => row.id);

    return parseResourceRows({
      facetRows: await loadResourceFacetRows(resourceIds),
      matchTagRows: await loadResourceMatchTagRows(resourceIds),
      rows,
    });
  } catch {
    // Resources are additive; keep the core map available if a resource
    // migration or seed lags behind the company dataset.
    return [];
  }
}

export async function getStartupMapData(
  filters: MapQueryFilters,
): Promise<StartupMapResponse> {
  const searchQuery = normalizeSearchQuery(filters.q);
  const resources = await loadResources(searchQuery);
  const companyRows = parseCompanyRows(await loadCompanyRows(searchQuery));
  const companiesWithPictures = attachPictures(
    companyRows,
    await loadPictureRows(companyRows.map((company) => company.id)),
  );
  const startupCompanies = attachMetricObservations(
    companiesWithPictures,
    await loadMetricRows(companiesWithPictures.map((company) => company.id)),
  );
  const companiesWithSignals = attachProfileSignals(
    startupCompanies,
    await loadProfileSignalRows(startupCompanies.map((company) => company.id)),
  );
  const filteredCompanies = applyFilters(companiesWithSignals, {
    ...filters,
    q: searchQuery ? "" : filters.q,
  });
  const eventRows = await loadEventRows(
    filteredCompanies.map((company) => company.id),
  );

  return {
    companies: filteredCompanies,
    resources,
    facets: buildMapFacets(companiesWithSignals),
    summary: {
      generatedAt: new Date().toISOString(),
      totalCompanies: companiesWithSignals.length,
      visibleCompanies: filteredCompanies.length,
      visibleLocations: new Set(
        filteredCompanies.map((company) => company.fullAddress).filter(Boolean),
      ).size,
    },
    timeline: buildTimeline(filteredCompanies, eventRows),
  };
}
