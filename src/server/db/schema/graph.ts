import {
  date,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { companies, sourceDocuments } from "./catalog";
import { relationshipTypeEnum } from "./enums";
import { timestamps } from "./shared";

export const people = pgTable(
  "people",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    fullName: text("full_name").notNull(),
    linkedinUrl: text("linkedin_url"),
    ...timestamps,
  },
  (table) => [uniqueIndex("people_slug_unique").on(table.slug)],
);

export const personCompanyRoles = pgTable(
  "person_company_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    roleTitle: text("role_title"),
    roleType: text("role_type"),
    startDate: date("start_date"),
    endDate: date("end_date"),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [
    index("person_company_roles_person_idx").on(table.personId),
    index("person_company_roles_company_idx").on(table.companyId),
  ],
);

export const companyRelationships = pgTable(
  "company_relationships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fromCompanyId: uuid("from_company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    toCompanyId: uuid("to_company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    relationshipType: relationshipTypeEnum("relationship_type").notNull(),
    confidenceScore: integer("confidence_score").default(50).notNull(),
    sourceDocumentId: uuid("source_document_id").references(
      () => sourceDocuments.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [
    index("company_relationships_from_idx").on(table.fromCompanyId),
    index("company_relationships_to_idx").on(table.toCompanyId),
    index("company_relationships_type_idx").on(table.relationshipType),
  ],
);
