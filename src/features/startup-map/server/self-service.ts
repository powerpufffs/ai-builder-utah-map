// oxlint-disable max-lines eslint/max-lines
import { and, desc, eq, inArray, isNull, like, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyClaims,
  companyEvents,
  companyLocations,
  companyMemberships,
  companySectors,
  companySubmissions,
  eventSources,
  sectors,
  sourceDocuments,
  stages,
  users,
  workspaceAdmins,
} from "@/server/db/schema";

const currentYear = new Date().getFullYear();
const selfServiceClaimLimit = 2;

/** Utah county labels (no "County" suffix), aligned with map location data. */
const utahCountyLabels = new Set([
  "Beaver",
  "Box Elder",
  "Cache",
  "Carbon",
  "Daggett",
  "Davis",
  "Duchesne",
  "Emery",
  "Garfield",
  "Grand",
  "Iron",
  "Juab",
  "Kane",
  "Millard",
  "Morgan",
  "Piute",
  "Rich",
  "Salt Lake",
  "San Juan",
  "Sanpete",
  "Sevier",
  "Summit",
  "Tooele",
  "Uintah",
  "Utah",
  "Wasatch",
  "Washington",
  "Wayne",
  "Weber",
]);

const employeeBandValues = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1K",
  "1K+",
] as const;

const hiringStatusValues = ["unknown", "hiring", "not_hiring"] as const;
const fundraisingStatusValues = ["unknown", "raising", "not_raising"] as const;
const hiringSignalTtlDays = 30;
const fundraisingSignalTtlDays = 90;

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

function normalizeHttpUrlString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const withScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withScheme);
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((value, context) => {
    if (!value) {
      return null;
    }

    const normalized = normalizeHttpUrlString(value);
    if (!normalized) {
      context.addIssue({
        code: "custom",
        message: "Must be a valid URL.",
      });
      return z.NEVER;
    }

    const parsed = z.string().url().safeParse(normalized);
    if (!parsed.success) {
      context.addIssue({
        code: "custom",
        message: "Must be a valid URL.",
      });
      return z.NEVER;
    }

    return parsed.data;
  });

const requiredHttpUrl = (emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .transform((value, context) => {
      const normalized = normalizeHttpUrlString(value);
      if (!normalized) {
        context.addIssue({
          code: "custom",
          message: "Must be a valid URL.",
        });
        return z.NEVER;
      }

      const parsed = z.string().url().safeParse(normalized);
      if (!parsed.success) {
        context.addIssue({
          code: "custom",
          message: "Must be a valid URL.",
        });
        return z.NEVER;
      }

      return parsed.data;
    });

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export const companySubmissionInputSchema = z
  .object({
    authorizedToSubmit: z
      .boolean()
      .refine((value) => value, "Submitter authorization is required."),
    city: optionalText,
    companyName: z.string().trim().min(2).max(160),
    county: z
      .string()
      .trim()
      .min(1, "County is required.")
      .refine((value) => utahCountyLabels.has(value), "Select a Utah county."),
    description: optionalText,
    employeeBand: z.enum(employeeBandValues, {
      message: "Employee band is required.",
    }),
    evidenceNote: optionalText,
    evidenceUrl: optionalUrl,
    existingCompanyId: z.string().uuid().optional().nullable(),
    fundraisingDesiredRound: optionalText,
    fundraisingStatus: z.enum(fundraisingStatusValues).default("unknown"),
    fundraisingUrl: optionalUrl,
    hiringPageUrl: optionalUrl,
    hiringStatus: z.enum(hiringStatusValues).default("unknown"),
    legalName: optionalText,
    linkedinUrl: requiredHttpUrl("LinkedIn URL is required."),
    sectorSlugs: z.array(z.string().trim().min(1)).max(4).default([]),
    stageSlug: z.string().trim().min(1, "Stage is required."),
    state: z.string().trim().min(2).max(32).default("UT"),
    submittedByEmail: z.string().trim().email().transform(normalizeEmail),
    submittedByName: optionalText,
    submissionIntent: z.enum(["add", "claim", "edit"]).default("add"),
    submitterRelationship: z
      .enum([
        "founder",
        "owner",
        "executive",
        "employee",
        "investor",
        "advisor",
      ])
      .default("founder"),
    submitterTitle: optionalText,
    verificationMethod: z
      .enum(["verified_email", "domain_email", "public_evidence", "linkedin"])
      .default("verified_email"),
    websiteUrl: requiredHttpUrl("Website URL is required."),
    yearFounded: z.preprocess(
      (val) => {
        if (val === "" || val === null || val === undefined) {
          return undefined;
        }

        const n = typeof val === "number" ? val : Number(val);
        return Number.isFinite(n) ? n : val;
      },
      z
        .number({ error: "Founded year is required." })
        .int()
        .min(1800, `Founded year must be between 1800 and ${currentYear}.`)
        .max(
          currentYear,
          `Founded year must be between 1800 and ${currentYear}.`,
        ),
    ),
  })
  .superRefine((input, context) => {
    if (input.hiringStatus === "hiring" && !input.hiringPageUrl) {
      context.addIssue({
        code: "custom",
        message: "Hiring profiles need a jobs or careers URL.",
        path: ["hiringPageUrl"],
      });
    }

    if (
      input.fundraisingStatus === "raising" &&
      !input.fundraisingDesiredRound
    ) {
      context.addIssue({
        code: "custom",
        message: "Raising profiles need a desired round.",
        path: ["fundraisingDesiredRound"],
      });
    }
  });

export const workspaceAdminInputSchema = z.object({
  email: z.string().trim().email().transform(normalizeEmail),
  invitedByEmail: z
    .string()
    .trim()
    .email()
    .transform(normalizeEmail)
    .optional()
    .nullable(),
  name: optionalText,
  role: z.enum(["owner", "admin", "reviewer"]).default("reviewer"),
});

export const ownershipOverrideInputSchema = z.object({
  action: z.enum(["assign", "remove"]).default("assign"),
  companySlug: z.string().trim().min(1).max(160),
  email: z.string().trim().email().transform(normalizeEmail),
  name: optionalText,
});

export const reviewSubmissionInputSchema = z.object({
  action: z.enum(["approve", "reject", "needs_info", "duplicate"]),
  decisionNote: optionalText,
  duplicateCompanyId: z.string().uuid().optional().nullable(),
});

export type CompanySubmissionStatus =
  | "pending"
  | "needs_info"
  | "approved"
  | "rejected"
  | "duplicate";

export type CompanySubmissionInput = z.infer<
  typeof companySubmissionInputSchema
>;

export type ReviewActor = {
  email: string;
  userId: string;
};

export class SelfServiceError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "SelfServiceError";
    this.status = status;
  }
}

type Db = ReturnType<typeof getDb>;
type DbTransaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

function toIso(value: Date | null) {
  return value?.toISOString() ?? null;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function normalizeDomain(url: string | null) {
  if (!url) {
    return null;
  }

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function normalizeEmailDomain(email: string) {
  return email.split("@")[1]?.toLowerCase() ?? null;
}

function buildLightVerificationEvidence(input: CompanySubmissionInput) {
  const websiteDomain = normalizeDomain(input.websiteUrl);
  const emailDomain = normalizeEmailDomain(input.submittedByEmail);
  const domainMatchesWebsite = Boolean(
    websiteDomain &&
    emailDomain &&
    (emailDomain === websiteDomain ||
      emailDomain.endsWith(`.${websiteDomain}`)),
  );

  return {
    authorizedToSubmit: input.authorizedToSubmit,
    domainMatchesWebsite,
    emailDomain,
    fundraisingDesiredRound: input.fundraisingDesiredRound,
    fundraisingStatus: input.fundraisingStatus,
    fundraisingUrl: input.fundraisingUrl,
    hiringPageUrl: input.hiringPageUrl,
    hiringStatus: input.hiringStatus,
    lightVerificationStatus: domainMatchesWebsite
      ? "domain_match"
      : "verified_email",
    method: input.verificationMethod,
    note: input.evidenceNote,
    relationship: input.submitterRelationship,
    sourceUrl: input.evidenceUrl,
    targetCompanyId: input.existingCompanyId ?? null,
    trustModel: "magic_link_verified_shared_sheet",
    submissionIntent: input.submissionIntent,
    websiteDomain,
  };
}

function formatSubmission(row: typeof companySubmissions.$inferSelect) {
  return {
    approvedCompanyId: row.approvedCompanyId,
    city: row.city,
    companyName: row.companyName,
    county: row.county,
    createdAt: toIso(row.createdAt),
    decisionNote: row.decisionNote,
    description: row.description,
    duplicateCompanyId: row.duplicateCompanyId,
    employeeBand: row.employeeBand,
    evidence: row.evidence,
    id: row.id,
    legalName: row.legalName,
    linkedinUrl: row.linkedinUrl,
    reviewedAt: toIso(row.reviewedAt),
    reviewedByEmail: row.reviewedByEmail,
    sectorSlugs: row.sectorSlugs,
    stageSlug: row.stageSlug,
    state: row.state,
    status: row.status,
    submittedByEmail: row.submittedByEmail,
    submittedByName: row.submittedByName,
    submitterTitle: row.submitterTitle,
    updatedAt: toIso(row.updatedAt),
    websiteUrl: row.websiteUrl,
    yearFounded: row.yearFounded,
  };
}

function formatWorkspaceAdmin(row: typeof workspaceAdmins.$inferSelect) {
  return {
    acceptedAt: toIso(row.acceptedAt),
    createdAt: toIso(row.createdAt),
    email: row.email,
    id: row.id,
    invitedAt: toIso(row.invitedAt),
    invitedByEmail: row.invitedByEmail,
    name: row.name,
    revokedAt: toIso(row.revokedAt),
    role: row.role,
    updatedAt: toIso(row.updatedAt),
  };
}

function formatOwnership(row: {
  companyId: string;
  companyName: string;
  companySlug: string;
  createdAt: Date | null;
  email: string | null;
  id: string;
  name: string | null;
  role: string;
  updatedAt: Date | null;
  userId: string;
  verifiedAt: Date | null;
}) {
  return {
    companyId: row.companyId,
    companyName: row.companyName,
    companySlug: row.companySlug,
    createdAt: toIso(row.createdAt),
    email: row.email,
    id: row.id,
    name: row.name,
    role: row.role,
    updatedAt: toIso(row.updatedAt),
    userId: row.userId,
    verifiedAt: toIso(row.verifiedAt),
  };
}

async function createUniqueCompanySlug(tx: DbTransaction, companyName: string) {
  const baseSlug = slugify(companyName) || "company";
  let companySlug = baseSlug;
  const existingSlugs = await tx
    .select({ slug: companies.slug })
    .from(companies)
    .where(
      or(eq(companies.slug, baseSlug), like(companies.slug, `${baseSlug}-%`)),
    );
  const takenSlugs = new Set(existingSlugs.map((row) => row.slug));

  for (let index = 2; takenSlugs.has(companySlug); index += 1) {
    companySlug = `${baseSlug}-${index}`;
  }

  return companySlug;
}

async function resolveStageId(tx: DbTransaction, stageSlug: string | null) {
  if (!stageSlug) {
    return null;
  }

  const [stage] = await tx
    .select({ id: stages.id })
    .from(stages)
    .where(eq(stages.slug, stageSlug))
    .limit(1);

  return stage?.id ?? null;
}

async function assertWebsiteDomainAvailable(
  tx: DbTransaction,
  websiteUrl: string | null,
  existingCompanyId?: string,
) {
  const normalizedWebsiteDomain = normalizeDomain(websiteUrl);

  if (!normalizedWebsiteDomain) {
    return normalizedWebsiteDomain;
  }

  const [existingCompany] = await tx
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(eq(companies.normalizedWebsiteDomain, normalizedWebsiteDomain))
    .limit(1);

  if (existingCompany && existingCompany.id !== existingCompanyId) {
    throw new SelfServiceError(
      `${existingCompany.name} already uses ${normalizedWebsiteDomain}. Open that profile and claim or update it instead.`,
      409,
    );
  }

  return normalizedWebsiteDomain;
}

async function replaceCompanySectors(
  tx: DbTransaction,
  companyId: string,
  sectorSlugs: string[],
) {
  await tx
    .delete(companySectors)
    .where(eq(companySectors.companyId, companyId));

  if (sectorSlugs.length === 0) {
    return;
  }

  const sectorRows = await tx
    .select({ id: sectors.id, slug: sectors.slug })
    .from(sectors)
    .where(inArray(sectors.slug, sectorSlugs));
  const sectorsBySlug = new Map(
    sectorRows.map((sector) => [sector.slug, sector]),
  );
  const values = sectorSlugs
    .map((slug, index) => {
      const sector = sectorsBySlug.get(slug);

      return sector
        ? {
            companyId,
            isPrimary: index === 0,
            sectorId: sector.id,
          }
        : null;
    })
    .filter((value): value is NonNullable<typeof value> => Boolean(value));

  if (values.length > 0) {
    await tx.insert(companySectors).values(values);
  }
}

async function upsertHeadquarters(
  tx: DbTransaction,
  companyId: string,
  input: CompanySubmissionInput,
  now: Date,
) {
  const [existingLocation] = await tx
    .select({ id: companyLocations.id })
    .from(companyLocations)
    .where(
      and(
        eq(companyLocations.companyId, companyId),
        eq(companyLocations.isHeadquarters, true),
      ),
    )
    .limit(1);

  const values = {
    city: input.city,
    county: input.county,
    isHeadquarters: true,
    label: "Headquarters",
    state: input.state,
    updatedAt: now,
  };

  if (existingLocation) {
    await tx
      .update(companyLocations)
      .set(values)
      .where(eq(companyLocations.id, existingLocation.id));
    return;
  }

  await tx.insert(companyLocations).values({
    ...values,
    companyId,
  });
}

async function assertCanClaimCompany(
  tx: DbTransaction,
  actor: ReviewActor,
  companyId?: string,
) {
  const existingMemberships = await tx
    .select({ companyId: companyMemberships.companyId })
    .from(companyMemberships)
    .where(eq(companyMemberships.userId, actor.userId));

  if (
    companyId &&
    existingMemberships.some((membership) => membership.companyId === companyId)
  ) {
    return;
  }

  if (existingMemberships.length >= selfServiceClaimLimit) {
    throw new SelfServiceError(
      `This verified email already owns ${selfServiceClaimLimit} business profiles. An admin can transfer ownership from the workspace.`,
      409,
    );
  }
}

async function createApprovedClaim(
  tx: DbTransaction,
  companyId: string,
  input: CompanySubmissionInput,
  actor: ReviewActor,
  now: Date,
) {
  await assertCanClaimCompany(tx, actor, companyId);

  await tx
    .insert(companyMemberships)
    .values({
      companyId,
      role: "owner",
      userId: actor.userId,
      verifiedAt: now,
    })
    .onConflictDoUpdate({
      set: {
        role: "owner",
        updatedAt: now,
        verifiedAt: now,
      },
      target: [companyMemberships.companyId, companyMemberships.userId],
    });

  await tx.insert(companyClaims).values({
    claimantEmail: actor.email,
    claimantName: input.submittedByName ?? actor.email,
    claimedCompanyName: input.companyName,
    companyId,
    evidence: buildLightVerificationEvidence(input),
    reviewedAt: now,
    status: "approved",
    userId: actor.userId,
  });

  await tx
    .update(companies)
    .set({
      claimedAt: now,
      lastConfirmedAt: now,
      updatedAt: now,
      verificationStatus: "founder_confirmed",
    })
    .where(eq(companies.id, companyId));
}

async function createApprovedSubmissionRecord(
  tx: DbTransaction,
  input: CompanySubmissionInput,
  actor: ReviewActor,
  now: Date,
  approvedCompanyId: string,
  decisionNote: string,
) {
  const [created] = await tx
    .insert(companySubmissions)
    .values({
      approvedCompanyId,
      city: input.city,
      companyName: input.companyName,
      county: input.county,
      decisionNote,
      description: input.description,
      employeeBand: input.employeeBand,
      evidence: buildLightVerificationEvidence(input),
      legalName: input.legalName,
      linkedinUrl: input.linkedinUrl,
      reviewedAt: now,
      reviewedByEmail: actor.email,
      reviewedByUserId: actor.userId,
      sectorSlugs: input.sectorSlugs,
      stageSlug: input.stageSlug,
      state: input.state,
      status: "approved",
      submittedByEmail: actor.email,
      submittedByName: input.submittedByName,
      submittedByUserId: actor.userId,
      submitterTitle: input.submitterTitle,
      websiteUrl: input.websiteUrl,
      yearFounded: input.yearFounded,
    })
    .returning();

  if (!created) {
    throw new Error("Company submission insert failed.");
  }

  return formatSubmission(created);
}

function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

function dateOnly(value: Date) {
  return value.toISOString().slice(0, 10);
}

async function attachEventSource(
  tx: DbTransaction,
  eventId: string,
  input: {
    publisher: string;
    quote: string;
    sourceType: "company_site" | "founder_submission";
    title: string;
    url: string | null;
  },
) {
  if (!input.url) {
    return;
  }

  const [source] = await tx
    .insert(sourceDocuments)
    .values({
      publisher: input.publisher,
      sourceType: input.sourceType,
      title: input.title,
      url: input.url,
    })
    .returning({ id: sourceDocuments.id });

  if (!source) {
    return;
  }

  await tx.insert(eventSources).values({
    confidenceScore: 80,
    eventId,
    quote: input.quote,
    sourceDocumentId: source.id,
  });
}

async function insertCompanySignalEvent(
  tx: DbTransaction,
  values: typeof companyEvents.$inferInsert,
  source: Parameters<typeof attachEventSource>[2],
) {
  const [event] = await tx
    .insert(companyEvents)
    .values(values)
    .returning({ id: companyEvents.id });

  if (!event) {
    throw new Error("Company signal event insert failed.");
  }

  await attachEventSource(tx, event.id, source);
}

async function recordProfileSignalEvents(
  tx: DbTransaction,
  company: { id: string; name: string },
  input: CompanySubmissionInput,
  actor: ReviewActor,
  now: Date,
) {
  const eventDate = dateOnly(now);

  if (input.hiringStatus !== "unknown") {
    const expiresAt = addDays(now, hiringSignalTtlDays);
    const isHiring = input.hiringStatus === "hiring";
    const title = isHiring ? "Hiring signal updated" : "Hiring paused";
    const summary = isHiring
      ? `${company.name} confirmed an active hiring signal.`
      : `${company.name} confirmed it is not actively hiring.`;

    await insertCompanySignalEvent(
      tx,
      {
        announcedAt: now,
        companyId: company.id,
        confidenceScore: 80,
        eventDate,
        eventType: "hiring_update",
        payload: {
          expiresAt: expiresAt.toISOString(),
          hiringPageUrl: input.hiringPageUrl,
          hiringStatus: input.hiringStatus,
          submittedByEmail: actor.email,
          submissionIntent: input.submissionIntent,
          updateKind: "hiring_signal",
        },
        summary,
        title,
        verificationStatus: "founder_confirmed",
      },
      {
        publisher: company.name,
        quote: summary,
        sourceType: "company_site",
        title: "Hiring page",
        url: input.hiringPageUrl,
      },
    );
  }

  if (input.fundraisingStatus !== "unknown") {
    const expiresAt = addDays(now, fundraisingSignalTtlDays);
    const isRaising = input.fundraisingStatus === "raising";
    const desiredRound = input.fundraisingDesiredRound ?? "the next round";
    const title = isRaising ? `Raising ${desiredRound}` : "Fundraising paused";
    const summary = isRaising
      ? `${company.name} confirmed it is raising ${desiredRound}.`
      : `${company.name} confirmed it is not actively fundraising.`;

    await insertCompanySignalEvent(
      tx,
      {
        announcedAt: now,
        companyId: company.id,
        confidenceScore: 75,
        eventDate,
        eventType: "funding",
        payload: {
          desiredRound,
          expiresAt: expiresAt.toISOString(),
          fundraisingStatus: input.fundraisingStatus,
          fundraisingUrl: input.fundraisingUrl,
          submittedByEmail: actor.email,
          submissionIntent: input.submissionIntent,
          updateKind: "fundraising_signal",
        },
        summary,
        title,
        verificationStatus: "founder_confirmed",
      },
      {
        publisher: company.name,
        quote: summary,
        sourceType: "founder_submission",
        title: "Fundraising context",
        url: input.fundraisingUrl,
      },
    );
  }
}

async function publishNewCompanyFromSubmission(
  tx: DbTransaction,
  input: CompanySubmissionInput,
  actor: ReviewActor,
  now: Date,
) {
  await assertCanClaimCompany(tx, actor);
  const normalizedWebsiteDomain = await assertWebsiteDomainAvailable(
    tx,
    input.websiteUrl,
  );
  const stageId = await resolveStageId(tx, input.stageSlug);
  if (!stageId) {
    throw new SelfServiceError("Select a valid growth stage.", 400);
  }
  const companySlug = await createUniqueCompanySlug(tx, input.companyName);
  const [createdCompany] = await tx
    .insert(companies)
    .values({
      claimedAt: now,
      description: input.description,
      employeeBand: input.employeeBand,
      hiringExpiresAt:
        input.hiringStatus === "unknown"
          ? null
          : addDays(now, hiringSignalTtlDays),
      hiringStatus: input.hiringStatus,
      hiringVerifiedAt: input.hiringStatus === "unknown" ? null : now,
      lastConfirmedAt: now,
      legalName: input.legalName,
      linkedinUrl: input.linkedinUrl,
      name: input.companyName,
      normalizedWebsiteDomain,
      slug: companySlug,
      stageId,
      verificationStatus: "founder_confirmed",
      websiteUrl: input.websiteUrl,
      yearFounded: input.yearFounded,
    })
    .returning({
      id: companies.id,
      name: companies.name,
      slug: companies.slug,
    });

  if (!createdCompany) {
    throw new Error("Company auto-publish insert failed.");
  }

  await upsertHeadquarters(tx, createdCompany.id, input, now);
  await replaceCompanySectors(tx, createdCompany.id, input.sectorSlugs);
  await createApprovedClaim(tx, createdCompany.id, input, actor, now);
  await recordProfileSignalEvents(tx, createdCompany, input, actor, now);

  return createdCompany;
}

async function updateExistingCompanyFromSubmission(
  tx: DbTransaction,
  input: CompanySubmissionInput,
  actor: ReviewActor,
  now: Date,
) {
  if (!input.existingCompanyId) {
    throw new SelfServiceError("Select an existing company to update.", 400);
  }

  const normalizedWebsiteDomain = await assertWebsiteDomainAvailable(
    tx,
    input.websiteUrl,
    input.existingCompanyId,
  );
  const stageId = await resolveStageId(tx, input.stageSlug);
  if (!stageId) {
    throw new SelfServiceError("Select a valid growth stage.", 400);
  }
  const [updatedCompany] = await tx
    .update(companies)
    .set({
      description: input.description,
      employeeBand: input.employeeBand,
      hiringExpiresAt:
        input.hiringStatus === "unknown"
          ? null
          : addDays(now, hiringSignalTtlDays),
      hiringStatus: input.hiringStatus,
      hiringVerifiedAt: input.hiringStatus === "unknown" ? null : now,
      lastConfirmedAt: now,
      legalName: input.legalName,
      linkedinUrl: input.linkedinUrl,
      name: input.companyName,
      normalizedWebsiteDomain,
      stageId,
      updatedAt: now,
      verificationStatus: "founder_confirmed",
      websiteUrl: input.websiteUrl,
      yearFounded: input.yearFounded,
    })
    .where(eq(companies.id, input.existingCompanyId))
    .returning({
      id: companies.id,
      name: companies.name,
      slug: companies.slug,
    });

  if (!updatedCompany) {
    throw new SelfServiceError("Company profile not found.", 404);
  }

  await upsertHeadquarters(tx, updatedCompany.id, input, now);
  await replaceCompanySectors(tx, updatedCompany.id, input.sectorSlugs);
  await recordProfileSignalEvents(tx, updatedCompany, input, actor, now);

  return updatedCompany;
}

export async function createCompanySubmission(
  input: CompanySubmissionInput,
  submitter?: ReviewActor,
) {
  // #region agent log
  fetch("http://127.0.0.1:7534/ingest/244975af-00a0-4e56-a980-0e7f07cd401d", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "a5326b",
    },
    body: JSON.stringify({
      sessionId: "a5326b",
      runId: "pre-fix",
      hypothesisId: "H2-H3",
      location: "self-service.ts:createCompanySubmission",
      message: "enter",
      data: {
        intent: input.submissionIntent,
        hasSubmitter: Boolean(submitter),
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  if (!submitter) {
    throw new SelfServiceError(
      "Sign in with a magic link before publishing or claiming a business.",
      401,
    );
  }

  const db = getDb();
  const now = new Date();
  const verifiedInput = {
    ...input,
    submittedByEmail: submitter.email,
  };

  return db.transaction(async (tx) => {
    if (verifiedInput.submissionIntent === "add") {
      const company = await publishNewCompanyFromSubmission(
        tx,
        verifiedInput,
        submitter,
        now,
      );

      return createApprovedSubmissionRecord(
        tx,
        verifiedInput,
        submitter,
        now,
        company.id,
        "Auto-published after magic-link email verification.",
      );
    }

    const company = await updateExistingCompanyFromSubmission(
      tx,
      verifiedInput,
      submitter,
      now,
    );

    if (verifiedInput.submissionIntent === "claim") {
      await createApprovedClaim(tx, company.id, verifiedInput, submitter, now);
    }

    return createApprovedSubmissionRecord(
      tx,
      verifiedInput,
      submitter,
      now,
      company.id,
      verifiedInput.submissionIntent === "claim"
        ? "Auto-approved claim after magic-link email verification."
        : "Auto-applied correction after magic-link email verification.",
    );
  });
}

export async function listCompanySubmissions(status?: CompanySubmissionStatus) {
  const db = getDb();
  const rows = await db
    .select()
    .from(companySubmissions)
    .where(status ? eq(companySubmissions.status, status) : undefined)
    .orderBy(desc(companySubmissions.createdAt));

  const counts: Record<CompanySubmissionStatus, number> = {
    approved: 0,
    duplicate: 0,
    needs_info: 0,
    pending: 0,
    rejected: 0,
  };

  for (const row of rows) {
    counts[row.status] += 1;
  }

  return {
    counts,
    submissions: rows.map(formatSubmission),
  };
}

export async function listWorkspaceAdmins() {
  const db = getDb();
  const rows = await db
    .select()
    .from(workspaceAdmins)
    .orderBy(desc(workspaceAdmins.invitedAt));

  return rows.map(formatWorkspaceAdmin);
}

export async function createWorkspaceAdmin(
  input: z.infer<typeof workspaceAdminInputSchema>,
  inviter?: ReviewActor,
) {
  const db = getDb();
  const [created] = await db
    .insert(workspaceAdmins)
    .values({
      email: input.email,
      invitedByEmail: inviter?.email ?? input.invitedByEmail ?? null,
      invitedByUserId: inviter?.userId ?? null,
      name: input.name,
      role: input.role,
    })
    .onConflictDoUpdate({
      set: {
        invitedByEmail: inviter?.email ?? input.invitedByEmail ?? null,
        invitedByUserId: inviter?.userId ?? null,
        name: input.name,
        revokedAt: null,
        role: input.role,
        updatedAt: new Date(),
      },
      target: workspaceAdmins.email,
    })
    .returning();

  if (!created) {
    throw new Error("Workspace admin insert failed.");
  }

  return formatWorkspaceAdmin(created);
}

export async function listCompanyOwnerships() {
  const db = getDb();
  const rows = await db
    .select({
      companyId: companies.id,
      companyName: companies.name,
      companySlug: companies.slug,
      createdAt: companyMemberships.createdAt,
      email: users.email,
      id: companyMemberships.id,
      name: users.name,
      role: companyMemberships.role,
      updatedAt: companyMemberships.updatedAt,
      userId: companyMemberships.userId,
      verifiedAt: companyMemberships.verifiedAt,
    })
    .from(companyMemberships)
    .innerJoin(companies, eq(companyMemberships.companyId, companies.id))
    .leftJoin(users, eq(companyMemberships.userId, users.id))
    .orderBy(desc(companyMemberships.updatedAt));

  return rows.map(formatOwnership);
}

export async function overrideCompanyOwnership(
  input: z.infer<typeof ownershipOverrideInputSchema>,
  admin: ReviewActor,
) {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [company] = await tx
      .select({
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
      })
      .from(companies)
      .where(eq(companies.slug, slugify(input.companySlug)))
      .limit(1);

    if (!company) {
      throw new SelfServiceError("Company profile not found.", 404);
    }

    if (input.action === "remove") {
      const [owner] = await tx
        .select({
          email: users.email,
          id: users.id,
          name: users.name,
        })
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (!owner) {
        throw new SelfServiceError("Owner email not found.", 404);
      }

      await tx
        .delete(companyMemberships)
        .where(
          and(
            eq(companyMemberships.companyId, company.id),
            eq(companyMemberships.userId, owner.id),
          ),
        );

      const remainingOwners = await tx
        .select({ id: companyMemberships.id })
        .from(companyMemberships)
        .where(eq(companyMemberships.companyId, company.id))
        .limit(1);

      if (remainingOwners.length === 0) {
        await tx
          .update(companies)
          .set({
            claimedAt: null,
            updatedAt: now,
          })
          .where(eq(companies.id, company.id));
      }

      return {
        action: "remove" as const,
        company,
        owner,
      };
    }

    const [owner] = await tx
      .insert(users)
      .values({
        email: input.email,
        emailVerified: true,
        name: input.name,
      })
      .onConflictDoUpdate({
        set: {
          emailVerified: true,
          name: input.name,
          updatedAt: now,
        },
        target: users.email,
      })
      .returning({
        email: users.email,
        id: users.id,
        name: users.name,
      });

    if (!owner) {
      throw new Error("Owner user upsert failed.");
    }

    const [membership] = await tx
      .insert(companyMemberships)
      .values({
        companyId: company.id,
        role: "owner",
        userId: owner.id,
        verifiedAt: now,
      })
      .onConflictDoUpdate({
        set: {
          role: "owner",
          updatedAt: now,
          verifiedAt: now,
        },
        target: [companyMemberships.companyId, companyMemberships.userId],
      })
      .returning();

    await tx
      .update(companies)
      .set({
        claimedAt: now,
        updatedAt: now,
      })
      .where(eq(companies.id, company.id));

    await tx.insert(companyClaims).values({
      claimantEmail: owner.email,
      claimantName: owner.name ?? owner.email,
      claimedCompanyName: company.name,
      companyId: company.id,
      evidence: {
        adminOverride: true,
        assignedByEmail: admin.email,
        trustModel: "admin_ownership_override",
      },
      reviewedAt: now,
      reviewedByUserId: admin.userId,
      status: "approved",
      userId: owner.id,
    });

    return {
      action: "assign" as const,
      company,
      membership,
      owner,
    };
  });
}

export async function reviewCompanySubmission(
  submissionId: string,
  input: z.infer<typeof reviewSubmissionInputSchema>,
  reviewer: ReviewActor,
) {
  const db = getDb();
  const reviewedAt = new Date();

  return db.transaction(async (tx) => {
    const [submission] = await tx
      .select()
      .from(companySubmissions)
      .where(eq(companySubmissions.id, submissionId))
      .limit(1);

    if (!submission) {
      return null;
    }

    if (input.action === "approve" && submission.approvedCompanyId) {
      return {
        company: null,
        submission: formatSubmission(submission),
      };
    }

    if (input.action !== "approve") {
      const status = input.action === "reject" ? "rejected" : input.action;
      const [updated] = await tx
        .update(companySubmissions)
        .set({
          decisionNote: input.decisionNote,
          duplicateCompanyId: input.duplicateCompanyId ?? null,
          reviewedAt,
          reviewedByEmail: reviewer.email,
          reviewedByUserId: reviewer.userId,
          status,
          updatedAt: reviewedAt,
        })
        .where(eq(companySubmissions.id, submissionId))
        .returning();

      return updated
        ? { company: null, submission: formatSubmission(updated) }
        : null;
    }

    const baseSlug = slugify(submission.companyName) || "company";
    let companySlug = baseSlug;
    const existingSlugs = await tx
      .select({ slug: companies.slug })
      .from(companies)
      .where(
        or(eq(companies.slug, baseSlug), like(companies.slug, `${baseSlug}-%`)),
      );
    const takenSlugs = new Set(existingSlugs.map((row) => row.slug));

    for (let index = 2; takenSlugs.has(companySlug); index += 1) {
      companySlug = `${baseSlug}-${index}`;
    }

    const [stage] = submission.stageSlug
      ? await tx
          .select({ id: stages.id })
          .from(stages)
          .where(eq(stages.slug, submission.stageSlug))
          .limit(1)
      : [];
    const [createdCompany] = await tx
      .insert(companies)
      .values({
        description: submission.description,
        employeeBand: submission.employeeBand,
        lastConfirmedAt: reviewedAt,
        legalName: submission.legalName,
        linkedinUrl: submission.linkedinUrl,
        name: submission.companyName,
        normalizedWebsiteDomain: normalizeDomain(submission.websiteUrl),
        slug: companySlug,
        stageId: stage?.id ?? null,
        verificationStatus: "state_reviewed",
        websiteUrl: submission.websiteUrl,
        yearFounded: submission.yearFounded,
      })
      .returning({
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
      });

    if (!createdCompany) {
      throw new Error("Company approval insert failed.");
    }

    await tx.insert(companyLocations).values({
      city: submission.city,
      companyId: createdCompany.id,
      county: submission.county,
      isHeadquarters: true,
      label: "Headquarters",
      state: submission.state,
    });

    if (submission.sectorSlugs.length > 0) {
      const sectorRows = await tx
        .select({ id: sectors.id, slug: sectors.slug })
        .from(sectors)
        .where(inArray(sectors.slug, submission.sectorSlugs));

      if (sectorRows.length > 0) {
        await tx.insert(companySectors).values(
          sectorRows.map((sector, index) => ({
            companyId: createdCompany.id,
            isPrimary: index === 0,
            sectorId: sector.id,
          })),
        );
      }
    }

    const [updatedSubmission] = await tx
      .update(companySubmissions)
      .set({
        approvedCompanyId: createdCompany.id,
        decisionNote: input.decisionNote,
        reviewedAt,
        reviewedByEmail: reviewer.email,
        reviewedByUserId: reviewer.userId,
        status: "approved",
        updatedAt: reviewedAt,
      })
      .where(
        and(
          eq(companySubmissions.id, submissionId),
          isNull(companySubmissions.approvedCompanyId),
        ),
      )
      .returning();

    return updatedSubmission
      ? {
          company: createdCompany,
          submission: formatSubmission(updatedSubmission),
        }
      : null;
  });
}
