"use client";

import {
  Building2,
  BriefcaseBusiness,
  CheckCircle2,
  ExternalLink,
  Link2,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { memo } from "react";
import {
  buildTimelineItems,
  DetailStat,
  formatProfileDate,
  formatTitleCase,
  formatUpper,
  hiringLabel,
  ProfileLink,
  ProfileLogo,
  StatusBadge,
  TimelineRow,
} from "./profile-panel-parts";
import { cn } from "@/lib/utils";
import {
  buildProfileBadges,
  hasTrustedFreshness,
  profileCompletenessLevelLabels,
} from "../profile-incentives";
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type ProfilePanelProps = {
  attentionKey?: number | undefined;
  className?: string | undefined;
  company: StartupMapCompany | null;
  fallbackCompany: StartupMapCompany | null;
  timelineEvents?: StartupTimelineEvent[] | undefined;
  onAddBusiness?: () => void;
};

function ProfilePanelComponent({
  attentionKey = 0,
  className,
  company,
  fallbackCompany,
  onAddBusiness,
  timelineEvents = [],
}: ProfilePanelProps) {
  const selectedCompany = company ?? fallbackCompany;
  const isVerified =
    selectedCompany?.verificationStatus === "domain_verified" ||
    selectedCompany?.verificationStatus === "founder_confirmed" ||
    selectedCompany?.verificationStatus === "state_reviewed";
  const hasRecentConfirmation = selectedCompany
    ? hasTrustedFreshness(selectedCompany)
    : false;
  const profileBadges = selectedCompany
    ? buildProfileBadges(selectedCompany)
    : [];
  const timelineItems = selectedCompany
    ? buildTimelineItems(selectedCompany, timelineEvents)
    : [];
  const evidence = selectedCompany
    ? [
        "Seed CSV",
        `${formatTitleCase(selectedCompany.coordinatePrecision)} coordinate`,
        selectedCompany.websiteUrl ? "Company site" : null,
        selectedCompany.linkedinUrl ? "LinkedIn" : null,
        isVerified ? "Verified profile" : "Founder claim pending",
      ].filter((item): item is string => Boolean(item))
    : [];

  return (
    <aside
      className={cn(
        "relative flex min-h-0 flex-col overflow-hidden border-l border-white/10 bg-[#050b12]/95 max-lg:order-3 max-lg:border-l-0",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(99,210,198,0.14),transparent_34%),linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:auto,24px_24px,24px_24px]" />
      {attentionKey > 0 ? (
        <div
          aria-hidden="true"
          className="startup-profile-selection-pulse"
          key={attentionKey}
        />
      ) : null}
      <div className="relative border-b border-white/10 px-6 py-6">
        {selectedCompany ? (
          <div>
            <button
              aria-label="Close profile"
              className="absolute right-5 top-5 grid size-8 place-items-center text-slate-500 transition hover:text-white"
              type="button"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-start gap-5 pr-7">
              <ProfileLogo
                logoUrl={selectedCompany.logoUrl}
                name={selectedCompany.name}
              />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-3">
                  <h1 className="startup-profile-title line-clamp-2 min-w-0 flex-1 text-white">
                    {selectedCompany.name}
                  </h1>
                  {isVerified ? (
                    <CheckCircle2 className="size-5 shrink-0 fill-[#5f95c8] text-[#050b12]" />
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {profileBadges.slice(0, 5).map((badge) => (
                    <StatusBadge key={badge.label} tone={badge.tone}>
                      {badge.label}
                    </StatusBadge>
                  ))}
                  <StatusBadge tone="yellow">
                    {selectedCompany.profileCompleteness.score}%
                  </StatusBadge>
                </div>

                <p className="startup-label mt-5 text-slate-400">
                  {formatUpper(selectedCompany.sectors[0]?.name)}
                </p>
                <p className="startup-label mt-3 inline-flex items-center gap-2 text-slate-300">
                  <MapPin className="size-4 text-slate-500" />
                  {selectedCompany.city ?? "Utah"}, {selectedCompany.state}, USA
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 border-y border-white/10 bg-[#050b12]/55">
              <DetailStat
                label="Founded"
                value={selectedCompany.yearFounded?.toString() ?? "TBD"}
              />
              <DetailStat
                label="Employees"
                value={selectedCompany.employeeBand ?? "Unknown"}
              />
              <DetailStat
                label="Stage"
                value={selectedCompany.stage?.name ?? "Unknown"}
              />
            </div>

            <div className="border-b border-white/10 bg-[#050b12]/55 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="startup-label text-slate-500">
                    Profile completeness
                  </p>
                  <p className="startup-kicker mt-1 text-[#8ecbff]">
                    {
                      profileCompletenessLevelLabels[
                        selectedCompany.profileCompleteness.level
                      ]
                    }
                  </p>
                </div>
                <p className="startup-metric-value text-white">
                  {selectedCompany.profileCompleteness.score}%
                </p>
              </div>
              <div className="mt-3 h-2 overflow-hidden bg-white/[0.06]">
                <div
                  className="h-full bg-gradient-to-r from-[#a9bed3] via-[#8ecbff] to-[#5f95c8]"
                  style={{
                    width: `${selectedCompany.profileCompleteness.score}%`,
                  }}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedCompany.profileCompleteness.missing
                  .slice(0, 2)
                  .map((item) => (
                    <span
                      className="startup-kicker border border-white/10 bg-white/[0.035] px-2 py-1 text-slate-400"
                      key={item.key}
                    >
                      Missing {item.label}
                    </span>
                  ))}
                {selectedCompany.profileCompleteness.stale
                  .slice(0, 1)
                  .map((item) => (
                    <span
                      className="startup-kicker border border-[#8ecbff]/30 bg-[#8ecbff]/10 px-2 py-1 text-[#8ecbff]"
                      key={item.key}
                    >
                      Refresh {item.label}
                    </span>
                  ))}
              </div>
              <p className="startup-body-compact mt-3 text-slate-400">
                {selectedCompany.profileCompleteness.nextAction}
              </p>
            </div>

            <div className="grid grid-cols-2 border-b border-white/10 bg-[#050b12]/45 max-sm:grid-cols-1">
              <div className="border-r border-white/10 px-4 py-4 max-sm:border-b max-sm:border-r-0">
                <p className="startup-label text-slate-500">Hiring now</p>
                <div className="mt-2 inline-flex min-w-28 border border-[#5f95c8]/30 bg-[#5f95c8]/10 px-3 py-1.5">
                  <span className="startup-metric-value text-[#5f95c8]">
                    {hiringLabel(selectedCompany.hiringStatus)}
                  </span>
                </div>
              </div>
              <div className="px-4 py-4">
                <p className="startup-label text-slate-500">Last confirmed</p>
                <p className="startup-metric-value mt-2 inline-flex items-center gap-2 text-slate-100">
                  {formatProfileDate(selectedCompany.lastConfirmedAt)}
                  {hasRecentConfirmation ? (
                    <CheckCircle2 className="size-4 text-[#5f95c8]" />
                  ) : null}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2">
              <ProfileLink href={selectedCompany.websiteUrl} label="Website">
                <ExternalLink className="size-4" />
              </ProfileLink>
              <ProfileLink href={selectedCompany.linkedinUrl} label="LinkedIn">
                <Link2 className="size-4" />
              </ProfileLink>
            </div>
          </div>
        ) : (
          <div className="border border-white/10 bg-white/[0.035] p-5 text-sm text-slate-400">
            No profile selected.
          </div>
        )}
      </div>

      {selectedCompany ? (
        <div className="relative min-h-0 flex-1 overflow-y-auto px-6 py-6 max-lg:flex-none max-lg:overflow-visible">
          <div className="startup-tab-label mb-6 grid grid-cols-4 border-b border-white/10 text-slate-500">
            <button
              className="border-b-2 border-[#8ecbff] px-2 pb-3 text-left text-[#8ecbff]"
              type="button"
            >
              Overview
            </button>
            <button
              className="px-2 pb-3 text-left transition hover:text-white"
              type="button"
            >
              Jobs
              <span className="startup-kicker ml-2 rounded bg-white/10 px-1.5 text-slate-300">
                {selectedCompany.hiringStatus === "hiring" ? "1" : "0"}
              </span>
            </button>
            <button
              className="px-2 pb-3 text-left transition hover:text-white"
              type="button"
            >
              Team
            </button>
            <button
              className="px-2 pb-3 text-left transition hover:text-white"
              type="button"
            >
              Relations
            </button>
          </div>

          <div className="space-y-5">
            <section>
              <p className="startup-label text-slate-500">About</p>
              <p className="startup-body mt-3 line-clamp-3 text-slate-300">
                {selectedCompany.description ??
                  "This seed profile is waiting for a founder-confirmed description."}
              </p>
            </section>

            <section className="border-t border-white/10 pt-5">
              <div className="flex items-center justify-between gap-4">
                <p className="startup-label text-slate-500">Timeline</p>
                {timelineEvents.length === 0 ? (
                  <span className="startup-kicker text-[#a9bed3]">
                    No sourced events loaded
                  </span>
                ) : null}
              </div>
              <div className="mt-5">
                {timelineItems.map((item, index) => (
                  <TimelineRow
                    isLast={index === timelineItems.length - 1}
                    item={item}
                    key={item.id}
                  />
                ))}
              </div>
            </section>

            <section className="border-t border-white/10 pt-5">
              <p className="startup-label text-slate-500">Evidence</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {evidence.map((item) => (
                  <span
                    className="startup-kicker min-w-0 truncate border border-white/15 bg-[#050b12]/70 px-3 py-2 text-center text-slate-300"
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="startup-kicker mt-5 text-slate-500">
                All times Mountain Time (MT)
              </p>
            </section>
          </div>
        </div>
      ) : null}

      <div className="relative border-t border-white/10 p-6">
        <div className="grid gap-3">
          <button
            className="startup-action-label flex h-11 w-full items-center justify-center gap-2 bg-[#8ecbff] px-4 text-[#050b12] transition hover:bg-[#b9e1ff]"
            type="button"
          >
            <BriefcaseBusiness className="size-4" />
            Claim / update profile
          </button>
          <button
            className="startup-action-label flex h-11 w-full items-center justify-center gap-2 border border-[#8ecbff]/70 px-4 text-[#8ecbff] transition hover:bg-[#8ecbff]/10"
            type="button"
          >
            <ShieldCheck className="size-4" />
            Suggest correction
          </button>
          <button
            className="startup-action-label flex h-11 w-full items-center justify-center gap-2 border border-[#5f95c8]/60 px-4 text-[#5f95c8] transition hover:bg-[#5f95c8]/10"
            type="button"
            onClick={onAddBusiness}
          >
            <Building2 className="size-4" />
            Add missing business
          </button>
        </div>
      </div>
    </aside>
  );
}

export const ProfilePanel = memo(ProfilePanelComponent);
