import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { companies, sourceDocuments } from "./catalog";
import { eventTypeEnum } from "./enums";
import { timestamps } from "./shared";

export const enrichmentRuns = pgTable(
  "enrichment_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").notNull(),
    provider: text("provider").notNull(),
    status: text("status").default("running").notNull(),
    dryRun: boolean("dry_run").default(false).notNull(),
    companyLimit: integer("company_limit"),
    concurrency: integer("concurrency"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    index("enrichment_runs_kind_idx").on(table.kind),
    index("enrichment_runs_provider_idx").on(table.provider),
    index("enrichment_runs_status_idx").on(table.status),
    index("enrichment_runs_started_at_idx").on(table.startedAt),
  ],
);

export const enrichmentQueries = pgTable(
  "enrichment_queries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => enrichmentRuns.id, { onDelete: "cascade" }),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    query: text("query").notNull(),
    status: text("status").default("pending").notNull(),
    resultCount: integer("result_count").default(0).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    error: text("error"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("enrichment_queries_run_company_query_unique").on(
      table.runId,
      table.companyId,
      table.provider,
      table.query,
    ),
    index("enrichment_queries_run_idx").on(table.runId),
    index("enrichment_queries_company_idx").on(table.companyId),
    index("enrichment_queries_status_idx").on(table.status),
  ],
);

export const enrichmentSourceCandidates = pgTable(
  "enrichment_source_candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => enrichmentRuns.id, { onDelete: "cascade" }),
    queryId: uuid("query_id")
      .notNull()
      .references(() => enrichmentQueries.id, { onDelete: "cascade" }),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    provider: text("provider").notNull(),
    url: text("url").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    title: text("title"),
    publisher: text("publisher"),
    snippet: text("snippet"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    rank: integer("rank").default(0).notNull(),
    score: integer("score").default(0).notNull(),
    reviewStatus: text("review_status").default("candidate").notNull(),
    rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("enrichment_sources_company_url_provider_unique").on(
      table.companyId,
      table.canonicalUrl,
      table.provider,
    ),
    index("enrichment_sources_run_idx").on(table.runId),
    index("enrichment_sources_query_idx").on(table.queryId),
    index("enrichment_sources_company_idx").on(table.companyId),
    index("enrichment_sources_source_document_idx").on(table.sourceDocumentId),
    index("enrichment_sources_review_status_idx").on(table.reviewStatus),
    index("enrichment_sources_published_at_idx").on(table.publishedAt),
  ],
);

export const enrichmentEventCandidates = pgTable(
  "enrichment_event_candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => enrichmentRuns.id, { onDelete: "cascade" }),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    sourceCandidateId: uuid("source_candidate_id")
      .notNull()
      .references(() => enrichmentSourceCandidates.id, {
        onDelete: "cascade",
      }),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    proposedEventType: eventTypeEnum("proposed_event_type").notNull(),
    eventDate: date("event_date"),
    datePrecision: text("date_precision").default("unknown").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    amountUsd: bigint("amount_usd", { mode: "number" }),
    confidenceScore: integer("confidence_score").default(50).notNull(),
    reviewStatus: text("review_status").default("candidate").notNull(),
    dedupeKey: text("dedupe_key").notNull(),
    extractionMethod: text("extraction_method").notNull(),
    extractedAt: timestamp("extracted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    promotedEventId: uuid("promoted_event_id"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("enrichment_event_candidates_dedupe_key_unique").on(
      table.dedupeKey,
    ),
    index("enrichment_event_candidates_run_idx").on(table.runId),
    index("enrichment_event_candidates_company_idx").on(table.companyId),
    index("enrichment_event_candidates_source_candidate_idx").on(
      table.sourceCandidateId,
    ),
    index("enrichment_event_candidates_event_date_idx").on(table.eventDate),
    index("enrichment_event_candidates_event_type_idx").on(
      table.proposedEventType,
    ),
    index("enrichment_event_candidates_review_status_idx").on(
      table.reviewStatus,
    ),
  ],
);
