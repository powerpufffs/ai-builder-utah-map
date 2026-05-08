"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Plus, ShieldCheck, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { AdminWorkspacePanel } from "./admin-workspace-panel";
import {
  createWorkspaceAdmin,
  fetchCompanySubmissions,
  fetchWorkspaceAdmins,
  reviewCompanySubmission,
  statusLabels,
  statusOrder,
  type CompanySubmission,
  type WorkspaceAdmin,
} from "./admin-view-api";
import {
  DetailRow,
  formatAdminDate,
  StatusPill,
  SubmissionQueue,
} from "./admin-view-parts";

type AdminViewProps = {
  onOpenAddBusiness: () => void;
};

const emptySubmissions: CompanySubmission[] = [];
const emptyAdmins: WorkspaceAdmin[] = [];

function EvidenceValue({ submission }: { submission: CompanySubmission }) {
  const sourceUrl = submission.evidence?.sourceUrl;

  return (
    <DetailRow
      label="Evidence"
      value={typeof sourceUrl === "string" ? sourceUrl : "No source URL"}
    />
  );
}

function SubmissionDetail({
  decisionNote,
  isReviewing,
  onDecisionNoteChange,
  onReview,
  onReviewerEmailChange,
  reviewerEmail,
  submission,
}: {
  decisionNote: string;
  isReviewing: boolean;
  reviewerEmail: string;
  submission: CompanySubmission;
  onDecisionNoteChange: (value: string) => void;
  onReview: (
    action: "approve" | "reject" | "needs_info" | "duplicate",
    submissionId: string,
  ) => void;
  onReviewerEmailChange: (value: string) => void;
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
                Reviewer email
              </span>
              <input
                className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 font-mono text-xs text-white outline-none transition focus:border-[#63d2c6]"
                type="email"
                value={reviewerEmail}
                onChange={(event) => onReviewerEmailChange(event.target.value)}
              />
            </label>
            <label className="mt-4 block">
              <span className="font-mono text-[10px] uppercase text-slate-500">
                Decision note
              </span>
              <textarea
                className="mt-2 min-h-24 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition focus:border-[#63d2c6]"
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
      ? "bg-[#f7c948] text-[#071015] hover:bg-[#ffd66e]"
      : tone === "blue"
        ? "border border-[#8ab4ff]/60 text-[#8ab4ff] hover:bg-[#8ab4ff]/10"
        : "border border-[#ff8a4c]/60 text-[#ff8a4c] hover:bg-[#ff8a4c]/10";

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

export function AdminView({ onOpenAddBusiness }: AdminViewProps) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState(
    "demo.admin@startupstate.utah.gov",
  );
  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminRole, setAdminRole] =
    useState<WorkspaceAdmin["role"]>("reviewer");

  const submissionsQuery = useQuery({
    queryFn: fetchCompanySubmissions,
    queryKey: ["admin", "company-submissions"],
  });
  const adminsQuery = useQuery({
    queryFn: fetchWorkspaceAdmins,
    queryKey: ["admin", "workspace-admins"],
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
        reviewerEmail,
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

  const counts = submissionsQuery.data?.counts ?? {
    approved: 0,
    duplicate: 0,
    needs_info: 0,
    pending: 0,
    rejected: 0,
  };

  return (
    <div className="h-full overflow-y-auto bg-[#071015]">
      <div className="border-b border-white/10 px-7 py-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase text-[#63d2c6]">
              Admin workspace
            </p>
            <h1 className="mt-3 font-heading text-4xl font-semibold uppercase text-white max-md:text-3xl">
              Review intake
            </h1>
          </div>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 border border-[#f7c948]/70 px-4 font-mono text-xs font-semibold uppercase text-[#f7c948] transition hover:bg-[#f7c948]/10"
            type="button"
            onClick={onOpenAddBusiness}
          >
            <Plus className="size-4" />
            Add business
          </button>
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
              isReviewing={reviewMutation.isPending}
              reviewerEmail={reviewerEmail}
              submission={selectedSubmission}
              onDecisionNoteChange={setDecisionNote}
              onReview={(action, id) => reviewMutation.mutate({ action, id })}
              onReviewerEmailChange={setReviewerEmail}
            />
          ) : (
            <div className="grid h-full min-h-[620px] place-items-center p-8">
              <div className="max-w-md border border-white/10 bg-white/[0.025] p-6 text-center">
                <ShieldCheck className="mx-auto size-8 text-[#63d2c6]" />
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
          isPending={adminMutation.isPending}
          onAdminEmailChange={setAdminEmail}
          onAdminNameChange={setAdminName}
          onAdminRoleChange={setAdminRole}
          onInviteAdmin={() => adminMutation.mutate()}
        />
      </div>
    </div>
  );
}
