import { sql } from "drizzle-orm";
import {
  boolean,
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
import { sourceDocuments } from "./catalog";
import { verificationStatusEnum } from "./enums";
import { timestamps, tsvector } from "./shared";

export type ResourceFacetType = "audience" | "industry" | "location" | "topic";

export type ResourceMatchDimension =
  | "context"
  | "intent"
  | "location"
  | "sector"
  | "stage";

export const ecosystemResources = pgTable(
  "ecosystem_resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    externalId: text("external_id"),
    title: text("title").notNull(),
    summary: text("summary"),
    category: text("category").notNull(),
    websiteUrl: text("website_url"),
    contactEmail: text("contact_email"),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    sourceLabel: text("source_label").notNull(),
    trustLabel: text("trust_label").notNull(),
    nextStep: text("next_step").notNull(),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("state_reviewed")
      .notNull(),
    isPublic: boolean("is_public").default(true).notNull(),
    lastConfirmedAt: timestamp("last_confirmed_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    searchText: text("search_text").generatedAlwaysAs(
      sql`coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("category", '') || ' ' || coalesce("website_url", '') || ' ' || coalesce("contact_email", '') || ' ' || coalesce("source_label", '') || ' ' || coalesce("trust_label", '') || ' ' || coalesce("next_step", '')`,
    ),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce("title", '')), 'A') || setweight(to_tsvector('english', coalesce("category", '') || ' ' || coalesce("source_label", '') || ' ' || coalesce("trust_label", '')), 'B') || setweight(to_tsvector('english', coalesce("summary", '') || ' ' || coalesce("next_step", '')), 'B') || setweight(to_tsvector('english', coalesce("website_url", '') || ' ' || coalesce("contact_email", '')), 'C')`,
    ),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("ecosystem_resources_slug_unique").on(table.slug),
    uniqueIndex("ecosystem_resources_source_external_unique").on(
      table.sourceDocumentId,
      table.externalId,
    ),
    index("ecosystem_resources_title_idx").on(table.title),
    index("ecosystem_resources_category_idx").on(table.category),
    index("ecosystem_resources_source_idx").on(table.sourceDocumentId),
    index("ecosystem_resources_public_archive_idx").on(
      table.isPublic,
      table.archivedAt,
    ),
    index("ecosystem_resources_search_vector_idx").using(
      "gin",
      table.searchVector,
    ),
    index("ecosystem_resources_search_text_trgm_idx").using(
      "gin",
      table.searchText.op("gin_trgm_ops"),
    ),
  ],
);

export const resourceFacets = pgTable(
  "resource_facets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    facetType: text("facet_type").$type<ResourceFacetType>().notNull(),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    searchText: text("search_text").generatedAlwaysAs(
      sql`coalesce("facet_type", '') || ' ' || coalesce("slug", '') || ' ' || coalesce("label", '')`,
    ),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce("label", '')), 'A') || setweight(to_tsvector('english', coalesce("facet_type", '') || ' ' || coalesce("slug", '')), 'B')`,
    ),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("resource_facets_type_slug_unique").on(
      table.facetType,
      table.slug,
    ),
    index("resource_facets_type_idx").on(table.facetType),
    index("resource_facets_search_vector_idx").using("gin", table.searchVector),
    index("resource_facets_search_text_trgm_idx").using(
      "gin",
      table.searchText.op("gin_trgm_ops"),
    ),
  ],
);

export const ecosystemResourceFacets = pgTable(
  "ecosystem_resource_facets",
  {
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => ecosystemResources.id, { onDelete: "cascade" }),
    facetId: uuid("facet_id")
      .notNull()
      .references(() => resourceFacets.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.resourceId, table.facetId] }),
    index("ecosystem_resource_facets_facet_idx").on(table.facetId),
  ],
);

export const ecosystemResourceMatchTags = pgTable(
  "ecosystem_resource_match_tags",
  {
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => ecosystemResources.id, { onDelete: "cascade" }),
    dimension: text("dimension").$type<ResourceMatchDimension>().notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    searchText: text("search_text").generatedAlwaysAs(
      sql`coalesce("dimension", '') || ' ' || coalesce("slug", '')`,
    ),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce("slug", '')), 'A') || setweight(to_tsvector('english', coalesce("dimension", '')), 'B')`,
    ),
  },
  (table) => [
    primaryKey({ columns: [table.resourceId, table.dimension, table.slug] }),
    index("ecosystem_resource_match_tags_lookup_idx").on(
      table.dimension,
      table.slug,
    ),
    index("ecosystem_resource_match_tags_search_vector_idx").using(
      "gin",
      table.searchVector,
    ),
    index("ecosystem_resource_match_tags_search_text_trgm_idx").using(
      "gin",
      table.searchText.op("gin_trgm_ops"),
    ),
  ],
);
