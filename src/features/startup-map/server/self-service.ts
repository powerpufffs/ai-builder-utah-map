import { and, desc, eq, inArray, isNull, like, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyLocations,
  companySectors,
  companySubmissions,
  sectors,
  stages,
  workspaceAdmins,
} from "@/server/db/schema";

const currentYear = new Date().getFullYear();

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((value, context) => {
    if (!value) {
      return null;
    }

    const parsed = z.string().url().safeParse(value);

    if (!parsed.success) {
      context.addIssue({
        code: "custom",
        message: "Must be a valid URL.",
      });
      return z.NEVER;
    }

    return parsed.data;
  });

const optionalYear = z
  .union([z.coerce.number().int().min(1800).max(currentYear), z.literal("")])
  .optional()
  .transform((value) => (typeof value === "number" ? value : null));

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export const companySubmissionInputSchema = z.object({
  city: optionalText,
  companyName: z.string().trim().min(2).max(160),
  county: optionalText,
  description: optionalText,
  employeeBand: optionalText,
  evidenceNote: optionalText,
  evidenceUrl: optionalUrl,
  legalName: optionalText,
  linkedinUrl: optionalUrl,
  sectorSlugs: z.array(z.string().trim().min(1)).max(4).default([]),
  stageSlug: optionalText,
  state: z.string().trim().min(2).max(32).default("UT"),
  submittedByEmail: z.string().trim().email().transform(normalizeEmail),
  submittedByName: optionalText,
  submitterTitle: optionalText,
  websiteUrl: optionalUrl,
  yearFounded: optionalYear,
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

export async function createCompanySubmission(
  input: CompanySubmissionInput,
  submitter?: ReviewActor,
) {
  const db = getDb();
  const [created] = await db
    .insert(companySubmissions)
    .values({
      city: input.city,
      companyName: input.companyName,
      county: input.county,
      description: input.description,
      employeeBand: input.employeeBand,
      evidence: {
        note: input.evidenceNote,
        sourceUrl: input.evidenceUrl,
      },
      legalName: input.legalName,
      linkedinUrl: input.linkedinUrl,
      sectorSlugs: input.sectorSlugs,
      stageSlug: input.stageSlug,
      state: input.state,
      submittedByEmail: submitter?.email ?? input.submittedByEmail,
      submittedByName: input.submittedByName,
      submittedByUserId: submitter?.userId,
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

export type ReviewActor = {
  email: string;
  userId: string;
};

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
