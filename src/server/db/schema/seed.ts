import {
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
import { ecosystemResources } from "./resources";

export const seedImportBatches = pgTable(
  "seed_import_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    sourceFileName: text("source_file_name").notNull(),
    sourceFileHash: text("source_file_hash").notNull(),
    rowCount: integer("row_count").default(0).notNull(),
    importedAt: timestamp("imported_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  },
  (table) => [
    uniqueIndex("seed_import_batches_file_hash_unique").on(
      table.sourceFileHash,
    ),
  ],
);

export const seedImportRows = pgTable(
  "seed_import_rows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => seedImportBatches.id, { onDelete: "cascade" }),
    rowNumber: integer("row_number").notNull(),
    companyId: uuid("company_id").references(() => companies.id, {
      onDelete: "set null",
    }),
    resourceId: uuid("resource_id").references(() => ecosystemResources.id, {
      onDelete: "set null",
    }),
    rawRow: jsonb("raw_row").$type<Record<string, unknown>>().notNull(),
    normalizedRow: jsonb("normalized_row")
      .$type<Record<string, unknown>>()
      .notNull(),
    rowHash: text("row_hash").notNull(),
    importedAt: timestamp("imported_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("seed_import_rows_batch_row_unique").on(
      table.batchId,
      table.rowNumber,
    ),
    index("seed_import_rows_batch_hash_idx").on(table.batchId, table.rowHash),
    index("seed_import_rows_company_idx").on(table.companyId),
    index("seed_import_rows_resource_idx").on(table.resourceId),
  ],
);
