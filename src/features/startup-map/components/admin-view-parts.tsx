import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  statusLabels,
  type CompanySubmission,
  type SubmissionStatus,
} from "./admin-view-api";

type SubmissionQueueProps = {
  isLoading: boolean;
  selectedId: string | null;
  submissions: CompanySubmission[];
  onRefresh: () => void;
  onSelect: (submissionId: string) => void;
};

export function formatAdminDate(value: string | null) {
  if (!value) {
    return "Pending";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function StatusPill({ status }: { status: SubmissionStatus }) {
  const className =
    status === "approved"
      ? "border-[#63d2c6]/50 bg-[#63d2c6]/10 text-[#63d2c6]"
      : status === "pending"
        ? "border-[#f7c948]/50 bg-[#f7c948]/10 text-[#f7c948]"
        : status === "needs_info"
          ? "border-[#8ab4ff]/50 bg-[#8ab4ff]/10 text-[#8ab4ff]"
          : "border-[#ff8a4c]/50 bg-[#ff8a4c]/10 text-[#ff8a4c]";

  return (
    <span className={cn("border px-2 py-1 font-mono text-[10px]", className)}>
      {statusLabels[status].toUpperCase()}
    </span>
  );
}

export function DetailRow({
  label,
  value,
}: {
  label: string;
  value: number | string | null;
}) {
  return (
    <div className="border-b border-white/10 px-4 py-3 last:border-b-0">
      <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
        {label}
      </p>
      <p className="mt-1 break-words text-sm text-slate-200">
        {value || "Unknown"}
      </p>
    </div>
  );
}

export function SubmissionQueue({
  isLoading,
  onRefresh,
  onSelect,
  selectedId,
  submissions,
}: SubmissionQueueProps) {
  return (
    <aside className="border-r border-white/10 max-xl:border-b max-xl:border-r-0">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <p className="font-heading text-sm font-semibold uppercase text-white">
          Company submissions
        </p>
        <button
          aria-label="Refresh submissions"
          className="grid size-8 place-items-center text-slate-400 transition hover:text-white"
          type="button"
          onClick={onRefresh}
        >
          <RefreshCw className="size-4" />
        </button>
      </div>

      <div className="max-h-[620px] overflow-y-auto">
        {isLoading ? (
          <div className="p-5 font-mono text-xs text-slate-500">
            Loading queue
          </div>
        ) : null}

        {submissions.length === 0 && !isLoading ? (
          <div className="p-5 text-sm leading-6 text-slate-400">
            No submitted businesses are waiting for review.
          </div>
        ) : null}

        {submissions.map((submission) => {
          const active = selectedId === submission.id;

          return (
            <button
              className={cn(
                "block w-full border-b border-white/10 px-5 py-4 text-left transition",
                active ? "bg-[#f7c948]/10" : "hover:bg-white/[0.035]",
              )}
              key={submission.id}
              type="button"
              onClick={() => onSelect(submission.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold uppercase text-white">
                    {submission.companyName}
                  </p>
                  <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                    {submission.city ?? "Utah"} / {submission.submittedByEmail}
                  </p>
                </div>
                <StatusPill status={submission.status} />
              </div>
              <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-400">
                {submission.description ?? "No description supplied."}
              </p>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
