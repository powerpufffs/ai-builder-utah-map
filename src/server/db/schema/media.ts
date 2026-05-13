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
import { companies, sourceDocuments } from "./catalog";
import { verificationStatusEnum } from "./enums";
import { timestamps } from "./shared";
import { users } from "./self-service";

export const pictures = pgTable(
  "pictures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storageProvider: text("storage_provider").default("r2").notNull(),
    bucket: text("bucket").notNull(),
    objectKey: text("object_key").notNull(),
    originalFilename: text("original_filename"),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    width: integer("width"),
    height: integer("height"),
    uploadedByUserId: uuid("uploaded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    uploadedByEmail: text("uploaded_by_email"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("pictures_storage_object_unique").on(
      table.storageProvider,
      table.bucket,
      table.objectKey,
    ),
    index("pictures_uploaded_by_user_idx").on(table.uploadedByUserId),
    index("pictures_created_at_idx").on(table.createdAt),
  ],
);

export const companyPictures = pgTable(
  "company_pictures",
  {
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    pictureId: uuid("picture_id")
      .notNull()
      .references(() => pictures.id, { onDelete: "cascade" }),
    altText: text("alt_text"),
    caption: text("caption"),
    sortOrder: integer("sort_order").default(0).notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("unverified")
      .notNull(),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.pictureId] }),
    index("company_pictures_company_idx").on(table.companyId),
    index("company_pictures_picture_idx").on(table.pictureId),
    index("company_pictures_sort_idx").on(table.companyId, table.sortOrder),
    index("company_pictures_verification_status_idx").on(
      table.verificationStatus,
    ),
  ],
);
