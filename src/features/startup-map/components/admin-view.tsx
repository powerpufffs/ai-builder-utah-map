"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock3,
  LogOut,
  Plus,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { AdminSignInPanel } from "./admin-sign-in-panel";
import { AdminWorkspacePanel } from "./admin-workspace-panel";
import {
  createWorkspaceAdmin,
  fetchAdminMe,
  fetchCompanyOwnerships,
  fetchCompanySubmissions,
  fetchWorkspaceAdmins,
  overrideCompanyOwnership,
  reviewCompanySubmission,
  statusLabels,
  statusOrder,
  type CompanySubmission,
  type CompanyOwnership,
  type WorkspaceAdmin,
} from "./admin-view-api";
import {
  DetailRow,
  formatAdminDate,
  StatusPill,
  SubmissionQueue,
} from "./admin-view-parts";

type AdminViewProps = {
  addBusinessDisabled?: boolean | undefined;
  onOpenAddBusiness: () => void;
};

const emptySubmissions: CompanySubmission[] = [];
const emptyAdmins: WorkspaceAdmin[] = [];
const emptyOwnerships: CompanyOwnership[] = [];

function EvidenceValue({ submission }: { submission: CompanySubmission }) {
  const evidence = submission.evidence;
  const sourceUrl = evidence?.sourceUrl;
  const status = evidence?.lightVerificationStatus;
  const method = evidence?.method;
  const domainMatches = evidence?.domainMatchesWebsite;
  const note = evidence?.note;
  const summary = [
    typeof status === "string" ? `Status: ${status}` : null,
    typeof method === "string" ? `Method: ${method}` : null,
    domainMatches === true ? "Domain email matches website" : null,
    typeof sourceUrl === "string" ? sourceUrl : null,
    typeof note === "string" ? note : null,
  ]
    .filter(Boolean)
    .join(" / ");

  return (
    <DetailRow label="Evidence" value={summary || "No evidence supplied"} />
  );
}

function SubmissionDetail({
  decisionNote,
  adminEmail,
  isReviewing,
  onDecisionNoteChange,
  onReview,
  submission,
}: {
  decisionNote: string;
  adminEmail: string;
  isReviewing: boolean;
  submission: CompanySubmission;
  onDecisionNoteChange: (value: string) => void;
  onReview: (
    action: "approve" | "reject" | "needs_info" | "duplicate",
    submissionId: string,
  ) => void;
}) {
  const location = [submission.city, submission.county, submission.state]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <StatusPill status={submission.status} />
          <h2 className="mt-4 font-heading text-4xl font-semibold uppercase text-white max-md:text-3xl">
            {submission.companyName}
          </h2>
          <p className="mt-3 font-mono text-xs uppercase text-slate-500">
            Submitted {formatAdminDate(submission.createdAt)}
          </p>
        </div>
        <div className="grid grid-cols-3 border border-white/10">
          <DetailMetric
            label="Stage"
            value={submission.stageSlug ?? "Unknown"}
          />
          <DetailMetric
            label="Founded"
            value={submission.yearFounded ?? "TBD"}
          />
          <DetailMetric label="Team" value={submission.employeeBand ?? "TBD"} />
        </div>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <section className="border border-white/10 bg-white/[0.025] p-5">
            <p className="font-mono text-xs font-semibold uppercase text-slate-500">
              Description
            </p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">
              {submission.description ?? "No description supplied."}
            </p>
          </section>

          <section className="mt-5 border border-white/10 bg-white/[0.025] p-5">
            <p className="font-mono text-xs font-semibold uppercase text-slate-500">
              Reviewer decision
            </p>
            <label className="mt-4 block">
              <span className="font-mono text-[10px] uppercase text-slate-500">
                Reviewer
              </span>
              <div className="mt-2 h-10 border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
                {adminEmail}
              </div>
            </label>
            <label className="mt-4 block">
              <span className="font-mono text-[10px] uppercase text-slate-500">
                Decision note
              </span>
              <textarea
                className="mt-2 min-h-24 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                placeholder="Evidence checked, duplicate reason, or info needed."
                value={decisionNote}
                onChange={(event) => onDecisionNoteChange(event.target.value)}
              />
            </label>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <ReviewButton
                disabled={isReviewing}
                label="Needs info"
                tone="blue"
                onClick={() => onReview("needs_info", submission.id)}
              >
                <Clock3 className="size-4" />
              </ReviewButton>
              <ReviewButton
                disabled={isReviewing}
                label="Reject"
                tone="orange"
                onClick={() => onReview("reject", submission.id)}
              >
                <XCircle className="size-4" />
              </ReviewButton>
              <ReviewButton
                disabled={isReviewing}
                label="Approve"
                tone="yellow"
                onClick={() => onReview("approve", submission.id)}
              >
                <CheckCircle2 className="size-4" />
              </ReviewButton>
            </div>
          </section>
        </div>

        <div className="border border-white/10 bg-white/[0.025]">
          <DetailRow
            label="Submitter"
            value={
              submission.submittedByName
                ? `${submission.submittedByName} / ${submission.submittedByEmail}`
                : submission.submittedByEmail
            }
          />
          <DetailRow label="Title" value={submission.submitterTitle} />
          <DetailRow label="Location" value={location || null} />
          <DetailRow
            label="Sectors"
            value={submission.sectorSlugs.join(", ")}
          />
          <DetailRow label="Website" value={submission.websiteUrl} />
          <DetailRow label="LinkedIn" value={submission.linkedinUrl} />
          <EvidenceValue submission={submission} />
          <DetailRow
            label="Last reviewed"
            value={formatAdminDate(submission.reviewedAt)}
          />
        </div>
      </div>
    </div>
  );
}

function DetailMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="border-r border-white/10 px-4 py-3 last:border-r-0">
      <p className="font-mono text-[10px] uppercase text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-sm text-white">{value}</p>
    </div>
  );
}

function ReviewButton({
  children,
  disabled,
  label,
  onClick,
  tone,
}: {
  children: ReactNode;
  disabled: boolean;
  label: string;
  tone: "blue" | "orange" | "yellow";
  onClick: () => void;
}) {
  const className =
    tone === "yellow"
      ? "bg-[#8ecbff] text-[#050b12] hover:bg-[#b9e1ff]"
      : tone === "blue"
        ? "border border-[#8ecbff]/60 text-[#8ecbff] hover:bg-[#8ecbff]/10"
        : "border border-[#a9bed3]/60 text-[#a9bed3] hover:bg-[#a9bed3]/10";

  return (
    <button
      className={`inline-flex h-11 items-center justify-center gap-2 px-3 font-mono text-xs font-semibold uppercase transition disabled:opacity-50 ${className}`}
      disabled={disabled}
      type="button"
      onClick={onClick}
    >
      {children}
      {label}
    </button>
  );
}

export function AdminView({
  addBusinessDisabled = false,
  onOpenAddBusiness,
}: AdminViewProps) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminRole, setAdminRole] =
    useState<WorkspaceAdmin["role"]>("reviewer");
  const [ownershipCompanySlug, setOwnershipCompanySlug] = useState("");
  const [ownershipEmail, setOwnershipEmail] = useState("");
  const [ownershipName, setOwnershipName] = useState("");
  const adminMeQuery = useQuery({
    queryFn: fetchAdminMe,
    queryKey: ["admin", "me"],
  });
  const adminMe = adminMeQuery.data ?? null;
  const isAdmin = adminMe?.isAdmin === true;
  const reviewerEmail = isAdmin ? adminMe.user.email : "";
  const canManageWorkspace = isAdmin ? adminMe.canManageWorkspace : false;

  const submissionsQuery = useQuery({
    enabled: isAdmin,
    queryFn: fetchCompanySubmissions,
    queryKey: ["admin", "company-submissions"],
  });
  const adminsQuery = useQuery({
    enabled: isAdmin,
    queryFn: fetchWorkspaceAdmins,
    queryKey: ["admin", "workspace-admins"],
  });
  const ownershipsQuery = useQuery({
    enabled: isAdmin,
    queryFn: fetchCompanyOwnerships,
    queryKey: ["admin", "company-ownerships"],
  });

  const submissions = submissionsQuery.data?.submissions ?? emptySubmissions;
  const selectedSubmission = useMemo(
    () =>
      submissions.find((submission) => submission.id === selectedId) ??
      submissions[0] ??
      null,
    [selectedId, submissions],
  );

  const reviewMutation = useMutation({
    mutationFn: ({
      action,
      id,
    }: {
      action: "approve" | "reject" | "needs_info" | "duplicate";
      id: string;
    }) =>
      reviewCompanySubmission({
        action,
        decisionNote,
        id,
      }),
    onSuccess: async () => {
      setDecisionNote("");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin", "company-submissions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["startup-map"],
        }),
      ]);
    },
  });

  const adminMutation = useMutation({
    mutationFn: () =>
      createWorkspaceAdmin({
        email: adminEmail,
        invitedByEmail: reviewerEmail,
        name: adminName,
        role: adminRole,
      }),
    onSuccess: async () => {
      setAdminEmail("");
      setAdminName("");
      setAdminRole("reviewer");
      await queryClient.invalidateQueries({
        queryKey: ["admin", "workspace-admins"],
      });
    },
  });

  const ownershipMutation = useMutation({
    mutationFn: (action: "assign" | "remove") =>
      overrideCompanyOwnership({
        action,
        companySlug: ownershipCompanySlug,
        email: ownershipEmail,
        name: ownershipName,
      }),
    onSuccess: async () => {
      setOwnershipCompanySlug("");
      setOwnershipEmail("");
      setOwnershipName("");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin", "company-ownerships"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["startup-map"],
        }),
      ]);
    },
  });

  const counts = submissionsQuery.data?.counts ?? {
    approved: 0,
    duplicate: 0,
    needs_info: 0,
    pending: 0,
    rejected: 0,
  };

  if (adminMeQuery.isPending) {
    return (
      <div className="grid h-full min-h-[720px] place-items-center bg-[#050b12]">
        <div className="border border-white/10 bg-white/[0.035] px-5 py-3 font-mono text-sm text-[#8ecbff]">
          Checking admin session
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <AdminSignInPanel
        isSignedIn={adminMe?.isAdmin === false && Boolean(adminMe.user)}
        userEmail={adminMe?.isAdmin === false ? adminMe.user?.email : undefined}
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#050b12]">
      <div className="border-b border-white/10 px-7 py-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase text-[#5f95c8]">
              Admin workspace
            </p>
            <h1 className="mt-3 font-heading text-4xl font-semibold uppercase text-white max-md:text-3xl">
              Review intake
            </h1>
            <p className="mt-3 font-mono text-xs uppercase text-slate-500">
              Signed in as {reviewerEmail} / {adminMe.role}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 border px-4 font-mono text-xs font-semibold uppercase transition",
                addBusinessDisabled
                  ? "cursor-not-allowed border-white/10 text-slate-600"
                  : "border-[#8ecbff]/70 text-[#8ecbff] hover:bg-[#8ecbff]/10",
              )}
              disabled={addBusinessDisabled}
              title={
                addBusinessDisabled
                  ? "Wait until map facet data finishes loading."
                  : undefined
              }
              type="button"
              onClick={() => onOpenAddBusiness()}
            >
              <Plus className="size-4" />
              Add business
            </button>
            <button
              className="inline-flex h-11 items-center justify-center gap-2 border border-white/10 px-4 font-mono text-xs font-semibold uppercase text-slate-400 transition hover:border-[#a9bed3]/60 hover:text-[#a9bed3]"
              type="button"
              onClick={() => {
                void authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => window.location.reload(),
                  },
                });
              }}
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-5">
          {statusOrder.map((status) => (
            <div
              className="border border-white/10 bg-white/[0.025] px-4 py-3"
              key={status}
            >
              <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                {statusLabels[status]}
              </p>
              <p className="mt-2 font-mono text-2xl text-white">
                {counts[status]}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid min-h-[620px] grid-cols-[340px_minmax(0,1fr)_360px] max-lg:grid-cols-1">
        <SubmissionQueue
          isLoading={submissionsQuery.isLoading}
          selectedId={selectedSubmission?.id ?? null}
          submissions={submissions}
          onRefresh={() => void submissionsQuery.refetch()}
          onSelect={setSelectedId}
        />

        <section className="min-w-0 border-r border-white/10 max-lg:border-r-0">
          {selectedSubmission ? (
            <SubmissionDetail
              decisionNote={decisionNote}
              adminEmail={reviewerEmail}
              isReviewing={reviewMutation.isPending}
              submission={selectedSubmission}
              onDecisionNoteChange={setDecisionNote}
              onReview={(action, id) => reviewMutation.mutate({ action, id })}
            />
          ) : (
            <div className="grid h-full min-h-[620px] place-items-center p-8">
              <div className="max-w-md border border-white/10 bg-white/[0.025] p-6 text-center">
                <ShieldCheck className="mx-auto size-8 text-[#5f95c8]" />
                <h2 className="mt-4 font-heading text-xl font-semibold uppercase text-white">
                  No review item selected
                </h2>
              </div>
            </div>
          )}
        </section>

        <AdminWorkspacePanel
          adminEmail={adminEmail}
          adminName={adminName}
          adminRole={adminRole}
          admins={adminsQuery.data?.admins ?? emptyAdmins}
          canManageWorkspace={canManageWorkspace}
          isPending={adminMutation.isPending}
          isOwnershipPending={ownershipMutation.isPending}
          ownershipCompanySlug={ownershipCompanySlug}
          ownershipEmail={ownershipEmail}
          ownershipName={ownershipName}
          ownerships={ownershipsQuery.data?.ownerships ?? emptyOwnerships}
          onAdminEmailChange={setAdminEmail}
          onAdminNameChange={setAdminName}
          onAdminRoleChange={setAdminRole}
          onInviteAdmin={() => adminMutation.mutate()}
          onOwnershipCompanySlugChange={setOwnershipCompanySlug}
          onOwnershipEmailChange={setOwnershipEmail}
          onOwnershipNameChange={setOwnershipName}
          onOverrideOwnership={(action) => ownershipMutation.mutate(action)}
        />
      </div>
    </div>
  );
}
