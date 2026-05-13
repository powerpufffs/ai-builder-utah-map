import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  companyLifecycleStatusEnum,
  eventTypeEnum,
  hiringStatusEnum,
  metricTypeEnum,
  sourceTypeEnum,
  verificationStatusEnum,
} from "./enums";
import { timestamps, tsvector } from "./shared";

export const stages = pgTable(
  "stages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("stages_slug_unique").on(table.slug)],
);

export const sectors = pgTable(
  "sectors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("sectors_slug_unique").on(table.slug)],
);

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    legalName: text("legal_name"),
    normalizedWebsiteDomain: text("normalized_website_domain"),
    websiteUrl: text("website_url"),
    linkedinUrl: text("linkedin_url"),
    description: text("description"),
    yearFounded: integer("year_founded"),
    stageId: uuid("stage_id").references(() => stages.id, {
      onDelete: "set null",
    }),
    employeeBand: text("employee_band"),
    employeeCountMin: integer("employee_count_min"),
    employeeCountMax: integer("employee_count_max"),
    lifecycleStatus: companyLifecycleStatusEnum("lifecycle_status")
      .default("active")
      .notNull(),
    hiringStatus: hiringStatusEnum("hiring_status")
      .default("unknown")
      .notNull(),
    hiringVerifiedAt: timestamp("hiring_verified_at", { withTimezone: true }),
    hiringExpiresAt: timestamp("hiring_expires_at", { withTimezone: true }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    lastConfirmedAt: timestamp("last_confirmed_at", { withTimezone: true }),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("unverified")
      .notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    searchText: text("search_text").generatedAlwaysAs(
      sql`coalesce("name", '') || ' ' || coalesce("legal_name", '') || ' ' || coalesce("normalized_website_domain", '') || ' ' || coalesce("website_url", '') || ' ' || coalesce("linkedin_url", '') || ' ' || coalesce("description", '') || ' ' || coalesce("employee_band", '')`,
    ),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce("name", '')), 'A') || setweight(to_tsvector('english', coalesce("legal_name", '')), 'A') || setweight(to_tsvector('english', coalesce("description", '')), 'B') || setweight(to_tsvector('english', coalesce("normalized_website_domain", '') || ' ' || coalesce("website_url", '') || ' ' || coalesce("linkedin_url", '')), 'C') || setweight(to_tsvector('english', coalesce("employee_band", '')), 'D')`,
    ),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("companies_slug_unique").on(table.slug),
    uniqueIndex("companies_normalized_website_domain_unique").on(
      table.normalizedWebsiteDomain,
    ),
    index("companies_name_idx").on(table.name),
    index("companies_stage_idx").on(table.stageId),
    index("companies_lifecycle_status_idx").on(table.lifecycleStatus),
    index("companies_hiring_status_idx").on(table.hiringStatus),
    index("companies_search_vector_idx").using("gin", table.searchVector),
    index("companies_search_text_trgm_idx").using(
      "gin",
      table.searchText.op("gin_trgm_ops"),
    ),
  ],
);

export const companySectors = pgTable(
  "company_sectors",
  {
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    sectorId: uuid("sector_id")
      .notNull()
      .references(() => sectors.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.sectorId] }),
    index("company_sectors_sector_idx").on(table.sectorId),
  ],
);

export const sourceDocuments = pgTable(
  "source_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceType: sourceTypeEnum("source_type").notNull(),
    url: text("url"),
    title: text("title"),
    publisher: text("publisher"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    rawHash: text("raw_hash"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("source_documents_raw_hash_unique").on(table.rawHash),
    index("source_documents_source_type_idx").on(table.sourceType),
    index("source_documents_published_at_idx").on(table.publishedAt),
  ],
);

export const companySourceLinks = pgTable(
  "company_source_links",
  {
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    sourceDocumentId: uuid("source_document_id")
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    relation: text("relation").default("profile_seed").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.sourceDocumentId] }),
    index("company_source_links_source_idx").on(table.sourceDocumentId),
  ],
);

export const companyLocations = pgTable(
  "company_locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    label: text("label"),
    fullAddress: text("full_address"),
    addressLine1: text("address_line_1"),
    city: text("city"),
    county: text("county"),
    state: text("state").default("UT").notNull(),
    postalCode: text("postal_code"),
    country: text("country").default("US").notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    geocodeStatus: text("geocode_status").default("unprocessed").notNull(),
    geocodeProvider: text("geocode_provider"),
    geocodeProviderId: text("geocode_provider_id"),
    geocodePrecision: text("geocode_precision"),
    geocodeScore: integer("geocode_score"),
    geocodeLocator: text("geocode_locator"),
    geocodeMatchAddress: text("geocode_match_address"),
    geocodeInput: text("geocode_input"),
    geocodeSourceUrl: text("geocode_source_url"),
    geocodePayload: jsonb("geocode_payload").$type<Record<string, unknown>>(),
    geocodedAt: timestamp("geocoded_at", { withTimezone: true }),
    isHeadquarters: boolean("is_headquarters").default(true).notNull(),
    validFrom: date("valid_from"),
    validTo: date("valid_to"),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    searchText: text("search_text").generatedAlwaysAs(
      sql`coalesce("label", '') || ' ' || coalesce("full_address", '') || ' ' || coalesce("address_line_1", '') || ' ' || coalesce("city", '') || ' ' || coalesce("county", '') || ' ' || coalesce("state", '') || ' ' || coalesce("postal_code", '') || ' ' || coalesce("country", '')`,
    ),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce("city", '') || ' ' || coalesce("county", '') || ' ' || coalesce("state", '')), 'A') || setweight(to_tsvector('english', coalesce("full_address", '')), 'B') || setweight(to_tsvector('english', coalesce("label", '') || ' ' || coalesce("address_line_1", '') || ' ' || coalesce("postal_code", '') || ' ' || coalesce("country", '')), 'C')`,
    ),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("company_locations_company_full_address_unique").on(
      table.companyId,
      table.fullAddress,
    ),
    index("company_locations_company_idx").on(table.companyId),
    index("company_locations_city_idx").on(table.city),
    index("company_locations_county_idx").on(table.county),
    index("company_locations_geocode_status_idx").on(table.geocodeStatus),
    index("company_locations_coordinates_idx").on(
      table.latitude,
      table.longitude,
    ),
    index("company_locations_search_vector_idx").using(
      "gin",
      table.searchVector,
    ),
    index("company_locations_search_text_trgm_idx").using(
      "gin",
      table.searchText.op("gin_trgm_ops"),
    ),
  ],
);

export const companyEvents = pgTable(
  "company_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    eventType: eventTypeEnum("event_type").notNull(),
    eventDate: date("event_date"),
    announcedAt: timestamp("announced_at", { withTimezone: true }),
    title: text("title").notNull(),
    summary: text("summary"),
    amountUsd: bigint("amount_usd", { mode: "number" }),
    confidenceScore: integer("confidence_score").default(50).notNull(),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("unverified")
      .notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    index("company_events_company_idx").on(table.companyId),
    index("company_events_type_idx").on(table.eventType),
    index("company_events_date_idx").on(table.eventDate),
  ],
);

export const eventSources = pgTable(
  "event_sources",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => companyEvents.id, { onDelete: "cascade" }),
    sourceDocumentId: uuid("source_document_id")
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    quote: text("quote"),
    confidenceScore: integer("confidence_score").default(50).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.sourceDocumentId] }),
    index("event_sources_source_idx").on(table.sourceDocumentId),
  ],
);

export const companyMetricObservations = pgTable(
  "company_metric_observations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    metricType: metricTypeEnum("metric_type").notNull(),
    valueNumeric: bigint("value_numeric", { mode: "number" }),
    valueText: text("value_text"),
    observedAt: date("observed_at"),
    confidenceScore: integer("confidence_score").default(50).notNull(),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [
    index("company_metric_observations_company_idx").on(table.companyId),
    index("company_metric_observations_type_idx").on(table.metricType),
    index("company_metric_observations_observed_at_idx").on(table.observedAt),
  ],
);

export const jobPostings = pgTable(
  "job_postings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url"),
    locationText: text("location_text"),
    isRemote: boolean("is_remote").default(false).notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [
    index("job_postings_company_idx").on(table.companyId),
    index("job_postings_expires_at_idx").on(table.expiresAt),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altText: text("alt_text"),
    assetType: text("asset_type").default("image").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [index("media_assets_company_idx").on(table.companyId)],
);
