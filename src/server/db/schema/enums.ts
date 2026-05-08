import { pgEnum } from "drizzle-orm/pg-core";

export const companyLifecycleStatusEnum = pgEnum("company_lifecycle_status", [
  "unknown",
  "active",
  "acquired",
  "ipo",
  "inactive",
  "closed",
]);

export const hiringStatusEnum = pgEnum("hiring_status", [
  "unknown",
  "hiring",
  "not_hiring",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "unverified",
  "pending",
  "domain_verified",
  "founder_confirmed",
  "state_reviewed",
]);

export const claimStatusEnum = pgEnum("claim_status", [
  "pending",
  "approved",
  "rejected",
  "revoked",
]);

export const changeRequestStatusEnum = pgEnum("change_request_status", [
  "pending",
  "approved",
  "rejected",
  "superseded",
]);

export const companySubmissionStatusEnum = pgEnum("company_submission_status", [
  "pending",
  "needs_info",
  "approved",
  "rejected",
  "duplicate",
]);

export const workspaceRoleEnum = pgEnum("workspace_role", [
  "owner",
  "admin",
  "reviewer",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "founded",
  "incorporated",
  "funding",
  "valuation",
  "product_launch",
  "acquisition",
  "ipo",
  "shutdown",
  "relocation",
  "expansion",
  "hiring_update",
  "award",
  "patent",
  "other",
]);

export const sourceTypeEnum = pgEnum("source_type", [
  "seed_csv",
  "company_site",
  "linkedin",
  "sec",
  "form_d",
  "sbir",
  "usaspending",
  "uspto",
  "news",
  "founder_submission",
  "admin",
  "ai_research",
  "other",
]);

export const metricTypeEnum = pgEnum("metric_type", [
  "valuation_usd",
  "employees",
  "funding_total_usd",
  "revenue_usd",
  "users",
  "jobs_open",
  "other",
]);

export const relationshipTypeEnum = pgEnum("relationship_type", [
  "spinout",
  "founder_alumni",
  "investor",
  "acquirer",
  "acquired_company",
  "partner",
  "other",
]);
