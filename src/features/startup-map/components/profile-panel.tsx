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
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type ProfilePanelProps = {
  className?: string | undefined;
  company: StartupMapCompany | null;
  fallbackCompany: StartupMapCompany | null;
  timelineEvents?: StartupTimelineEvent[] | undefined;
  onAddBusiness?: () => void;
};

function ProfilePanelComponent({
  className,
  company,
  fallbackCompany,
  onAddBusiness,
  timelineEvents = [],
}: ProfilePanelProps) {
  const selectedCompany = company ?? fallbackCompany;
  const isVerified =
    selectedCompany?.verificationStatus === "founder_confirmed" ||
    selectedCompany?.verificationStatus === "admin_verified";
  const isRecentlyConfirmed = Boolean(selectedCompany?.lastConfirmedAt);
  const timelineItems = selectedCompany
    ? buildTimelineItems(selectedCompany, timelineEvents)
    : [];
  const evidence = selectedCompany
    ? [
        "Seed CSV",
        `${formatTitleCase(selectedCompany.coordinatePrecision)} coordinate`,
        selectedCompany.websiteUrl ? "Company site" : null,
        selectedCompany.linkedinUrl ? "LinkedIn" : null,
        isVerified ? "Founder confirmed" : "Founder claim pending",
      ].filter((item): item is string => Boolean(item))
    : [];

  return (
    <aside
      className={cn(
        "relative flex min-h-0 flex-col overflow-hidden border-l border-white/10 bg-[#071015]/95 max-lg:order-3 max-lg:border-l-0",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(99,210,198,0.14),transparent_34%),linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:auto,24px_24px,24px_24px]" />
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
              <ProfileLogo name={selectedCompany.name} />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-3">
                  <h1 className="truncate font-heading text-4xl font-semibold uppercase text-white max-xl:text-3xl">
                    {selectedCompany.name}
                  </h1>
                  {isVerified ? (
                    <CheckCircle2 className="size-6 shrink-0 fill-[#63d2c6] text-[#071015]" />
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge tone={isVerified ? "cyan" : "muted"}>
                    {isVerified
                      ? "Verified"
                      : formatTitleCase(selectedCompany.verificationStatus)}
                  </StatusBadge>
                  <StatusBadge tone={isRecentlyConfirmed ? "cyan" : "yellow"}>
                    {isRecentlyConfirmed
                      ? "Recently confirmed"
                      : "Seed profile"}
                  </StatusBadge>
                </div>

                <p className="mt-5 font-mono text-sm font-semibold uppercase text-slate-400">
                  {formatUpper(selectedCompany.sectors[0]?.name)}
                </p>
                <p className="mt-3 inline-flex items-center gap-2 font-mono text-sm font-semibold uppercase text-slate-300">
                  <MapPin className="size-4 text-slate-500" />
                  {selectedCompany.city ?? "Utah"}, {selectedCompany.state}, USA
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 border-y border-white/10 bg-[#071015]/55">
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

            <div className="grid grid-cols-2 border-b border-white/10 bg-[#071015]/45 max-sm:grid-cols-1">
              <div className="border-r border-white/10 px-4 py-4 max-sm:border-b max-sm:border-r-0">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Hiring now
                </p>
                <div className="mt-2 inline-flex min-w-32 border border-[#63d2c6]/30 bg-[#63d2c6]/10 px-4 py-1.5">
                  <span className="font-mono text-sm font-semibold text-[#63d2c6]">
                    {hiringLabel(selectedCompany.hiringStatus)}
                  </span>
                </div>
              </div>
              <div className="px-4 py-4">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Last confirmed
                </p>
                <p className="mt-2 inline-flex items-center gap-2 font-mono text-sm font-semibold text-slate-100">
                  {formatProfileDate(selectedCompany.lastConfirmedAt)}
                  {isRecentlyConfirmed ? (
                    <CheckCircle2 className="size-4 text-[#63d2c6]" />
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
          <div className="mb-6 grid grid-cols-4 border-b border-white/10 font-heading text-sm font-semibold uppercase text-slate-500">
            <button
              className="border-b-2 border-[#f7c948] px-2 pb-3 text-left text-[#f7c948]"
              type="button"
            >
              Overview
            </button>
            <button
              className="px-2 pb-3 text-left transition hover:text-white"
              type="button"
            >
              Jobs
              <span className="ml-2 rounded bg-white/10 px-1.5 font-mono text-[10px] text-slate-300">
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
              <p className="font-mono text-xs font-semibold uppercase text-slate-500">
                About
              </p>
              <p className="mt-3 line-clamp-3 text-[15px] leading-7 text-slate-300">
                {selectedCompany.description ??
                  "This seed profile is waiting for a founder-confirmed description."}
              </p>
            </section>

            <section className="border-t border-white/10 pt-5">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-xs font-semibold uppercase text-slate-500">
                  Timeline
                </p>
                {timelineEvents.length === 0 ? (
                  <span className="font-mono text-[10px] font-semibold uppercase text-[#ff8a4c]">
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
              <p className="font-mono text-xs font-semibold uppercase text-slate-500">
                Evidence
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {evidence.map((item) => (
                  <span
                    className="min-w-0 truncate border border-white/15 bg-[#071015]/70 px-3 py-2 text-center font-mono text-[11px] font-semibold text-slate-300"
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="mt-5 font-mono text-[10px] font-semibold uppercase text-slate-500">
                All times Mountain Time (MT)
              </p>
            </section>
          </div>
        </div>
      ) : null}

      <div className="relative border-t border-white/10 p-6">
        <div className="grid gap-3">
          <button
            className="flex h-12 w-full items-center justify-center gap-2 bg-[#f7c948] px-4 font-mono text-sm font-semibold uppercase text-[#071015] transition hover:bg-[#ffd66e]"
            type="button"
          >
            <BriefcaseBusiness className="size-4" />
            Claim / update profile
          </button>
          <button
            className="flex h-12 w-full items-center justify-center gap-2 border border-[#f7c948]/70 px-4 font-mono text-sm font-semibold uppercase text-[#f7c948] transition hover:bg-[#f7c948]/10"
            type="button"
          >
            <ShieldCheck className="size-4" />
            Suggest correction
          </button>
          <button
            className="flex h-12 w-full items-center justify-center gap-2 border border-[#63d2c6]/60 px-4 font-mono text-sm font-semibold uppercase text-[#63d2c6] transition hover:bg-[#63d2c6]/10"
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
