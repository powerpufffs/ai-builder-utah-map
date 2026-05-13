"use client";

import {
  BriefcaseBusiness,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Newspaper,
  Package,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { AddBusinessDialogMode } from "./add-business-dialog";
import { ProfileLogo } from "./profile-panel-parts";
import { cn } from "@/lib/utils";
import { confidenceLabel, type FeedItem } from "./feed-view-model";
import type { StartupMapCompany } from "../types";

export function FeedMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="pb-1">
      <p className="startup-label text-[var(--app-subtle)]">{label}</p>
      <p className="startup-metric-value mt-2 text-[var(--app-text)]">
        {value}
      </p>
    </div>
  );
}

function FeedActionButton({
  children,
  disabled,
  icon: Icon,
  onClick,
}: {
  children: string;
  disabled?: boolean | undefined;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "startup-action-label inline-flex h-10 items-center justify-center gap-2 border px-3 transition",
        disabled
          ? "cursor-not-allowed border-[var(--app-border)] text-[var(--app-subtle)]"
          : "border-[var(--app-gold-border)] text-[var(--app-gold-text)] hover:bg-[var(--app-gold-soft)]",
      )}
      disabled={disabled}
      type="button"
      onClick={onClick}
    >
      <Icon className="size-4" />
      {children}
    </button>
  );
}

export function FeedComposer({
  selectedCompany,
  submissionFormReady,
  onOpenAddBusiness,
}: {
  selectedCompany: StartupMapCompany | null;
  submissionFormReady: boolean;
  onOpenAddBusiness: (
    company?: StartupMapCompany,
    mode?: AddBusinessDialogMode,
  ) => void;
}) {
  const targetCompany = selectedCompany ?? undefined;
  const mode: AddBusinessDialogMode = targetCompany ? "edit" : "add";

  return (
    <section className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="startup-section-title truncate text-[var(--app-text)]">
            {selectedCompany
              ? `Update ${selectedCompany.name}`
              : "Share a Utah startup update"}
          </h2>
          <p className="startup-body-compact mt-1 text-[var(--app-muted)]">
            Add hiring, funding, or product news with a public source.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <FeedActionButton
            disabled={!submissionFormReady}
            icon={BriefcaseBusiness}
            onClick={() =>
              onOpenAddBusiness(targetCompany, targetCompany ? "hiring" : mode)
            }
          >
            Hiring
          </FeedActionButton>
          <FeedActionButton
            disabled={!submissionFormReady}
            icon={DollarSign}
            onClick={() =>
              onOpenAddBusiness(
                targetCompany,
                targetCompany ? "fundraising" : mode,
              )
            }
          >
            Funding
          </FeedActionButton>
          <FeedActionButton
            disabled={!submissionFormReady}
            icon={Package}
            onClick={() => onOpenAddBusiness(targetCompany, mode)}
          >
            Product
          </FeedActionButton>
        </div>
      </div>
    </section>
  );
}

export function FeedCard({
  item,
  submissionFormReady,
  variant = "standard",
  onOpenAddBusiness,
  onSelectCompany,
}: {
  item: FeedItem;
  submissionFormReady: boolean;
  variant?: "lead" | "promoted" | "standard" | undefined;
  onOpenAddBusiness: (
    company?: StartupMapCompany,
    mode?: AddBusinessDialogMode,
  ) => void;
  onSelectCompany: (companySlug: string) => void;
}) {
  const sourceCountLabel =
    item.sourceCount === 1 ? "1 source" : `${item.sourceCount} sources`;
  const isLead = variant === "lead";
  const isPromoted = variant === "promoted";
  const metaLabel =
    [
      item.company.stage?.name,
      item.company.sectors[0]?.name,
      item.company.city ?? item.company.county,
    ]
      .filter(Boolean)
      .join(" / ") || "Utah startup";

  return (
    <article
      className={cn(
        "group relative border-b border-[var(--app-border)] bg-transparent px-1 py-5 transition hover:bg-[var(--app-panel-soft)]",
        isPromoted ? "bg-[var(--app-orange-soft)]" : null,
      )}
    >
      <div className="flex items-start gap-3 px-3 max-sm:px-1">
        <button
          className="mt-1 shrink-0 opacity-95 transition hover:opacity-100"
          type="button"
          onClick={() => onSelectCompany(item.company.slug)}
        >
          <ProfileLogo
            compact
            company={item.company}
            logoUrl={item.company.logoUrl}
            name={item.company.name}
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            <button
              className="startup-section-title min-w-0 truncate text-left text-[var(--app-text)] transition hover:text-[var(--app-gold-text)]"
              type="button"
              onClick={() => onSelectCompany(item.company.slug)}
            >
              {item.company.name}
            </button>
            <span className="startup-meta text-[var(--app-subtle)]">
              posted {item.typeLabel.toLowerCase()}
            </span>
            <span className="startup-meta text-[var(--app-subtle)]">/</span>
            <span className="startup-meta text-[var(--app-muted)]">
              {item.dateLabel}
            </span>
          </div>
          <p className="startup-meta mt-1 min-w-0 truncate text-[var(--app-subtle)]">
            {metaLabel}
          </p>

          <h3
            className={cn(
              "mt-3 max-w-3xl font-heading font-semibold text-[var(--app-text)]",
              isLead
                ? "text-2xl leading-8 max-sm:text-xl max-sm:leading-7"
                : "text-lg leading-6",
            )}
          >
            {item.title}
          </h3>
          <p
            className={cn(
              "startup-body mt-2 max-w-3xl text-[var(--app-text-soft)]",
              isLead ? null : "line-clamp-3",
            )}
          >
            {item.body}
          </p>

          <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {item.amountLabel ? (
              <span className="startup-meta font-semibold text-[var(--app-gold-text)]">
                {item.amountLabel}
              </span>
            ) : null}
            <span
              className={cn(
                "startup-meta font-semibold",
                item.confidenceScore >= 70
                  ? "text-[#2f7a45] dark:text-[#8bd17c]"
                  : "text-[var(--app-gold-text)]",
              )}
            >
              {confidenceLabel(item.confidenceScore)}
            </span>
            <span className="startup-meta inline-flex min-w-0 max-w-full items-center gap-1 text-[var(--app-muted)]">
              Source:
              <span className="min-w-0 truncate">{item.sourceLabel}</span>
            </span>
            {item.sourceCount > 0 ? (
              <span className="startup-meta text-[var(--app-subtle)]">
                {sourceCountLabel}
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              className="startup-action-label inline-flex h-8 items-center justify-center gap-2 text-[var(--app-muted)] transition hover:text-[var(--app-text)]"
              type="button"
              onClick={() => onSelectCompany(item.company.slug)}
            >
              <Newspaper className="size-4" />
              Profile
            </button>
            <button
              className={cn(
                "startup-action-label inline-flex h-8 items-center justify-center gap-2 transition",
                submissionFormReady
                  ? "text-[var(--app-muted)] hover:text-[var(--app-text)]"
                  : "cursor-not-allowed text-[var(--app-subtle)]",
              )}
              disabled={!submissionFormReady}
              type="button"
              onClick={() => onOpenAddBusiness(item.company, "edit")}
            >
              <CheckCircle2 className="size-4" />
              Update
            </button>
            {item.sourceUrl ? (
              <a
                className="startup-action-label inline-flex h-8 items-center justify-center gap-2 text-[var(--app-muted)] transition hover:text-[var(--app-text)]"
                href={item.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                Source
                <ExternalLink className="size-4" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

export function EmptyFeedState({
  submissionFormReady,
  onOpenAddBusiness,
}: {
  submissionFormReady: boolean;
  onOpenAddBusiness: () => void;
}) {
  return (
    <div className="border border-[var(--app-border)] bg-[var(--app-panel)] p-6">
      <p className="startup-kicker text-[var(--app-orange-text)]">
        No matching updates
      </p>
      <h2 className="mt-3 font-heading text-2xl font-semibold text-[var(--app-text)]">
        This feed lane is waiting for company activity.
      </h2>
      <p className="startup-body mt-3 text-[var(--app-muted)]">
        Funding, hiring, product, and profile updates appear here when they have
        a public source or a verified profile trail.
      </p>
      <button
        className={cn(
          "startup-action-label mt-5 inline-flex h-10 items-center justify-center gap-2 border px-4 transition",
          submissionFormReady
            ? "border-[var(--app-gold-border)] text-[var(--app-gold-text)] hover:bg-[var(--app-gold-soft)]"
            : "cursor-not-allowed border-[var(--app-border)] text-[var(--app-subtle)]",
        )}
        disabled={!submissionFormReady}
        type="button"
        onClick={onOpenAddBusiness}
      >
        <Sparkles className="size-4" />
        Post update
      </button>
    </div>
  );
}
