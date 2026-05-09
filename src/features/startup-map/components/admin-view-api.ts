import { z } from "zod";

export const submissionStatusSchema = z.enum([
  "pending",
  "needs_info",
  "approved",
  "rejected",
  "duplicate",
]);

export type SubmissionStatus = z.infer<typeof submissionStatusSchema>;

export const statusOrder: SubmissionStatus[] = [
  "pending",
  "needs_info",
  "approved",
  "duplicate",
  "rejected",
];

export const statusLabels: Record<SubmissionStatus, string> = {
  approved: "Approved",
  duplicate: "Duplicate",
  needs_info: "Needs info",
  pending: "Pending",
  rejected: "Rejected",
};

const companySubmissionSchema = z.object({
  approvedCompanyId: z.string().nullable(),
  city: z.string().nullable(),
  companyName: z.string(),
  county: z.string().nullable(),
  createdAt: z.string().nullable(),
  decisionNote: z.string().nullable(),
  description: z.string().nullable(),
  duplicateCompanyId: z.string().nullable(),
  employeeBand: z.string().nullable(),
  evidence: z.record(z.string(), z.unknown()).nullable(),
  id: z.string(),
  legalName: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  reviewedByEmail: z.string().nullable(),
  sectorSlugs: z.array(z.string()),
  stageSlug: z.string().nullable(),
  state: z.string(),
  status: submissionStatusSchema,
  submittedByEmail: z.string(),
  submittedByName: z.string().nullable(),
  submitterTitle: z.string().nullable(),
  updatedAt: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  yearFounded: z.number().nullable(),
});

export type CompanySubmission = z.infer<typeof companySubmissionSchema>;

const companySubmissionResponseSchema = z.object({
  counts: z.object({
    approved: z.number(),
    duplicate: z.number(),
    needs_info: z.number(),
    pending: z.number(),
    rejected: z.number(),
  }),
  submissions: z.array(companySubmissionSchema),
});

const workspaceAdminSchema = z.object({
  acceptedAt: z.string().nullable(),
  email: z.string(),
  id: z.string(),
  invitedAt: z.string().nullable(),
  invitedByEmail: z.string().nullable(),
  name: z.string().nullable(),
  revokedAt: z.string().nullable(),
  role: z.enum(["owner", "admin", "reviewer"]),
});

export type WorkspaceAdmin = z.infer<typeof workspaceAdminSchema>;

const companyOwnershipSchema = z.object({
  companyId: z.string(),
  companyName: z.string(),
  companySlug: z.string(),
  createdAt: z.string().nullable(),
  email: z.string().nullable(),
  id: z.string(),
  name: z.string().nullable(),
  role: z.string(),
  updatedAt: z.string().nullable(),
  userId: z.string(),
  verifiedAt: z.string().nullable(),
});

export type CompanyOwnership = z.infer<typeof companyOwnershipSchema>;

const adminMeResponseSchema = z.discriminatedUnion("isAdmin", [
  z.object({
    isAdmin: z.literal(true),
    canManageWorkspace: z.boolean(),
    role: z.enum(["owner", "admin", "reviewer"]),
    source: z.enum(["env", "workspace"]),
    user: z.object({
      email: z.string(),
      id: z.string(),
      name: z.string().nullable(),
    }),
  }),
  z.object({
    isAdmin: z.literal(false),
    reason: z.enum(["not_authenticated", "not_authorized"]),
    user: z
      .object({
        email: z.string(),
        id: z.string(),
        name: z.string().nullable(),
      })
      .nullable(),
  }),
]);

export type AdminMe = z.infer<typeof adminMeResponseSchema>;

const workspaceAdminsResponseSchema = z.object({
  admins: z.array(workspaceAdminSchema),
});

const companyOwnershipsResponseSchema = z.object({
  ownerships: z.array(companyOwnershipSchema),
});

const reviewSubmissionResponseSchema = z.object({
  company: z
    .object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
    })
    .nullable(),
  submission: companySubmissionSchema,
});

const createWorkspaceAdminResponseSchema = z.object({
  admin: workspaceAdminSchema,
});

const ownershipOverrideResponseSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assign"),
    company: z.object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
    }),
    membership: z.unknown(),
    owner: z.object({
      email: z.string(),
      id: z.string(),
      name: z.string().nullable(),
    }),
  }),
  z.object({
    action: z.literal("remove"),
    company: z.object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
    }),
    owner: z.object({
      email: z.string(),
      id: z.string(),
      name: z.string().nullable(),
    }),
  }),
]);

async function parseJson<T>(
  response: Response,
  schema: z.ZodType<T>,
): Promise<T> {
  const json: unknown = await response.json();
  return schema.parse(json);
}

async function requestJson<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
) {
  const response = await fetch(url, {
    cache: "no-store",
    ...init,
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  return parseJson(response, schema);
}

export function fetchCompanySubmissions() {
  return requestJson(
    "/api/admin/company-submissions",
    companySubmissionResponseSchema,
  );
}

export function fetchAdminMe() {
  return requestJson("/api/admin/me", adminMeResponseSchema);
}

export function reviewCompanySubmission(input: {
  action: "approve" | "reject" | "needs_info" | "duplicate";
  decisionNote: string;
  id: string;
}) {
  return requestJson(
    `/api/admin/company-submissions/${input.id}`,
    reviewSubmissionResponseSchema,
    {
      body: JSON.stringify({
        action: input.action,
        decisionNote: input.decisionNote,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "PATCH",
    },
  );
}

export function fetchWorkspaceAdmins() {
  return requestJson(
    "/api/admin/workspace-admins",
    workspaceAdminsResponseSchema,
  );
}

export function fetchCompanyOwnerships() {
  return requestJson(
    "/api/admin/company-ownerships",
    companyOwnershipsResponseSchema,
  );
}

export function createWorkspaceAdmin(input: {
  email: string;
  invitedByEmail: string;
  name: string;
  role: WorkspaceAdmin["role"];
}) {
  return requestJson(
    "/api/admin/workspace-admins",
    createWorkspaceAdminResponseSchema,
    {
      body: JSON.stringify(input),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    },
  );
}

export function overrideCompanyOwnership(input: {
  action: "assign" | "remove";
  companySlug: string;
  email: string;
  name: string;
}) {
  return requestJson(
    "/api/admin/company-ownerships",
    ownershipOverrideResponseSchema,
    {
      body: JSON.stringify(input),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    },
  );
}
