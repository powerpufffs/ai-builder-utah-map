import {
  boolean,
  index,
  integer,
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
  companySubmissionStatusEnum,
  verificationStatusEnum,
  workspaceRoleEnum,
} from "./enums";
import { timestamps } from "./shared";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url"),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_unique").on(table.token),
    index("auth_sessions_user_idx").on(table.userId),
    index("auth_sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("auth_accounts_user_idx").on(table.userId),
    index("auth_accounts_provider_account_idx").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

export const authVerifications = pgTable(
  "auth_verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("auth_verifications_identifier_idx").on(table.identifier),
    index("auth_verifications_expires_at_idx").on(table.expiresAt),
  ],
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

export const companySubmissions = pgTable(
  "company_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    submittedByUserId: uuid("submitted_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    submittedByName: text("submitted_by_name"),
    submittedByEmail: text("submitted_by_email").notNull(),
    submitterTitle: text("submitter_title"),
    companyName: text("company_name").notNull(),
    legalName: text("legal_name"),
    websiteUrl: text("website_url"),
    linkedinUrl: text("linkedin_url"),
    description: text("description"),
    yearFounded: integer("year_founded"),
    stageSlug: text("stage_slug"),
    employeeBand: text("employee_band"),
    city: text("city"),
    county: text("county"),
    state: text("state").default("UT").notNull(),
    sectorSlugs: jsonb("sector_slugs").$type<string[]>().default([]).notNull(),
    evidence: jsonb("evidence").$type<Record<string, unknown>>(),
    status: companySubmissionStatusEnum("status").default("pending").notNull(),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedByEmail: text("reviewed_by_email"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    approvedCompanyId: uuid("approved_company_id").references(
      () => companies.id,
      { onDelete: "set null" },
    ),
    duplicateCompanyId: uuid("duplicate_company_id").references(
      () => companies.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (table) => [
    index("company_submissions_status_idx").on(table.status),
    index("company_submissions_email_idx").on(table.submittedByEmail),
    index("company_submissions_company_name_idx").on(table.companyName),
    index("company_submissions_reviewed_at_idx").on(table.reviewedAt),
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

export const workspaceAdmins = pgTable(
  "workspace_admins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    name: text("name"),
    role: workspaceRoleEnum("role").default("reviewer").notNull(),
    invitedByUserId: uuid("invited_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    invitedByEmail: text("invited_by_email"),
    invitedAt: timestamp("invited_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("workspace_admins_email_unique").on(table.email),
    index("workspace_admins_role_idx").on(table.role),
    index("workspace_admins_revoked_at_idx").on(table.revokedAt),
  ],
);
