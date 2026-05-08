import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { companies } from "./catalog";
import {
  changeRequestStatusEnum,
  claimStatusEnum,
  verificationStatusEnum,
} from "./enums";
import { timestamps } from "./shared";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url"),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const userAuthIdentities = pgTable(
  "user_auth_identities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    profile: jsonb("profile").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("user_auth_identities_provider_unique").on(
      table.provider,
      table.providerAccountId,
    ),
    index("user_auth_identities_user_idx").on(table.userId),
  ],
);

export const companyMemberships = pgTable(
  "company_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").default("member").notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("company_memberships_company_user_unique").on(
      table.companyId,
      table.userId,
    ),
    index("company_memberships_user_idx").on(table.userId),
  ],
);

export const companyClaims = pgTable(
  "company_claims",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").references(() => companies.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    claimantName: text("claimant_name").notNull(),
    claimantEmail: text("claimant_email").notNull(),
    claimedCompanyName: text("claimed_company_name"),
    status: claimStatusEnum("status").default("pending").notNull(),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    evidence: jsonb("evidence").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (table) => [
    index("company_claims_company_idx").on(table.companyId),
    index("company_claims_status_idx").on(table.status),
    index("company_claims_email_idx").on(table.claimantEmail),
  ],
);

export const verificationChallenges = pgTable(
  "verification_challenges",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").references(() => companies.id, {
      onDelete: "cascade",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    challengeType: text("challenge_type").notNull(),
    target: text("target").notNull(),
    tokenHash: text("token_hash"),
    status: verificationStatusEnum("status").default("pending").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("verification_challenges_company_idx").on(table.companyId),
    index("verification_challenges_user_idx").on(table.userId),
    index("verification_challenges_status_idx").on(table.status),
  ],
);

export const profileChangeRequests = pgTable(
  "profile_change_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    submittedByUserId: uuid("submitted_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    submittedByEmail: text("submitted_by_email"),
    status: changeRequestStatusEnum("status").default("pending").notNull(),
    patch: jsonb("patch").$type<Record<string, unknown>>().notNull(),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("profile_change_requests_company_idx").on(table.companyId),
    index("profile_change_requests_status_idx").on(table.status),
  ],
);
