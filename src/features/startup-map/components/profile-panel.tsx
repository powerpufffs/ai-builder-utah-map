"use client";
// oxlint-disable max-lines eslint/max-lines

import {
  Edit3,
  Building2,
  BriefcaseBusiness,
  Camera,
  DollarSign,
  ExternalLink,
  ImagePlus,
  Link2,
  Newspaper,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { memo, useRef, useState } from "react";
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
import type { AddBusinessDialogMode } from "./add-business-dialog";

type ProfilePanelProps = {
  attentionKey?: number | undefined;
  className?: string | undefined;
  company: StartupMapCompany | null;
  compact?: boolean | undefined;
  contentClassName?: string | undefined;
  fallbackCompany: StartupMapCompany | null;
  timelineEvents?: StartupTimelineEvent[] | undefined;
  onAddBusiness?: (
    company?: StartupMapCompany,
    mode?: AddBusinessDialogMode,
  ) => void;
  onClose?: () => void;
  onOpenFocusedProfile?: (companySlug: string) => void;
  /** When false, disables claim/update/add intake (shown before map facets load). */
  submissionFormReady?: boolean | undefined;
};

type CompactDossierFact = {
  label: string;
  tone?: "default" | "muted" | undefined;
  value: string;
};

function formatCompactAddress(company: StartupMapCompany) {
  if (company.fullAddress) {
    return company.fullAddress;
  }

  return [company.city, company.county, company.state]
    .filter(Boolean)
    .join(", ");
}

function formatCompactStage(company: StartupMapCompany) {
  return company.stage?.name ?? "Unknown";
}

function buildCompactDossierFacts(
  company: StartupMapCompany,
): CompactDossierFact[] {
  return [
    { label: "Employees", value: company.employeeBand ?? "Unknown" },
    {
      label: "Year founded",
      value: company.yearFounded?.toString() ?? "Unknown",
      tone: company.yearFounded ? "default" : "muted",
    },
    {
      label: "Stage",
      value: formatCompactStage(company),
      tone: company.stage ? "default" : "muted",
    },
    {
      label: "Hiring",
      value: hiringLabel(company.hiringStatus),
      tone: company.hiringStatus === "unknown" ? "muted" : "default",
    },
  ];
}

function responseErrorMessage(value: unknown) {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return null;
  }

  return typeof value.error === "string" ? value.error : null;
}

function ProfilePanelComponent({
  attentionKey = 0,
  className,
  company,
  compact = false,
  contentClassName,
  fallbackCompany,
  onAddBusiness,
  onClose,
  onOpenFocusedProfile,
  submissionFormReady = true,
  timelineEvents = [],
}: ProfilePanelProps) {
  const queryClient = useQueryClient();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const selectedCompany = company ?? fallbackCompany;
  const intakeDisabled = !submissionFormReady;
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
  const compactDossierFacts =
    compact && selectedCompany ? buildCompactDossierFacts(selectedCompany) : [];
  const galleryPictures = selectedCompany?.pictures ?? [];

  async function uploadPhotos(files: File[]) {
    if (!selectedCompany || files.length === 0) {
      return;
    }

    setIsUploadingPhotos(true);
    setPhotoUploadError(null);

    const formData = new FormData();

    for (const file of files) {
      formData.append("photos", file);
    }

    formData.set("altText", `${selectedCompany.name} company photo`);

    try {
      const response = await fetch(
        `/api/map/companies/${selectedCompany.id}/pictures`,
        {
          body: formData,
          method: "POST",
        },
      );
      const body: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseErrorMessage(body) ?? `Upload failed with ${response.status}`,
        );
      }

      await queryClient.invalidateQueries({ queryKey: ["startup-map"] });
    } catch (error) {
      setPhotoUploadError(
        error instanceof Error ? error.message : "Photo upload failed.",
      );
    } finally {
      setIsUploadingPhotos(false);
    }
  }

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
      <div
        className={cn(
          "relative border-b border-white/10",
          compact ? "px-4 pb-3 pt-4" : "px-4 py-4",
        )}
      >
        {selectedCompany ? (
          <div>
            {onClose ? (
              <button
                aria-label="Close profile"
                className="absolute right-4 top-4 grid size-8 place-items-center text-slate-500 transition hover:text-white"
                type="button"
                onClick={onClose}
              >
                <X className="size-5" />
              </button>
            ) : null}

            <div
              className={cn(
                "flex items-start pr-7",
                compact ? "gap-3" : "gap-4",
              )}
            >
              <ProfileLogo
                compact={compact}
                company={selectedCompany}
                logoUrl={selectedCompany.logoUrl}
                name={selectedCompany.name}
              />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-3">
                  <h1
                    className={cn(
                      "line-clamp-2 min-w-0 flex-1 text-white",
                      compact
                        ? "startup-profile-title-compact"
                        : "startup-profile-title",
                    )}
                  >
                    {selectedCompany.name}
                  </h1>
                  {isVerified ? (
                    <span className="startup-meta shrink-0 text-[var(--app-muted)]">
                      Verified
                    </span>
                  ) : null}
                </div>

                <div
                  className={cn(
                    "flex flex-wrap",
                    compact ? "mt-1.5 gap-1" : "mt-2 gap-1.5",
                  )}
                >
                  {profileBadges.slice(0, compact ? 2 : 5).map((badge) => (
                    <StatusBadge
                      compact={compact}
                      key={badge.label}
                      tone={badge.tone}
                    >
                      {badge.label}
                    </StatusBadge>
                  ))}
                  {!compact ? (
                    <StatusBadge tone="yellow">
                      {selectedCompany.profileCompleteness.score}%
                    </StatusBadge>
                  ) : null}
                </div>

                <div
                  className={cn(
                    "flex flex-wrap items-center gap-x-2 gap-y-1",
                    compact ? "mt-2" : "mt-3",
                  )}
                >
                  <p className="startup-label min-w-0 truncate text-slate-400">
                    {formatUpper(selectedCompany.sectors[0]?.name)}
                  </p>
                  <span
                    aria-hidden="true"
                    className="size-1 bg-slate-600 max-[360px]:hidden"
                  />
                  <p className="startup-label inline-flex min-w-0 items-center gap-1.5 text-slate-300">
                    <MapPin className="size-3.5 shrink-0 text-slate-500" />
                    <span className="truncate">
                      {selectedCompany.city ?? "Utah"}, {selectedCompany.state}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {!compact ? (
              <div className="mt-4 grid grid-cols-3 border-y border-white/10 bg-[#050b12]/55">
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
            ) : (
              <div className="mt-3">
                <p className="startup-body-compact line-clamp-3 text-slate-300">
                  {selectedCompany.description ??
                    "This seed profile is waiting for a founder-confirmed description."}
                </p>
                <div className="mt-3 grid grid-cols-2 overflow-hidden border border-white/10 bg-[#050b12]/45">
                  {compactDossierFacts.map((fact, index) => (
                    <div
                      className={cn(
                        "min-w-0 px-3 py-2.5",
                        index % 2 === 0 && "border-r border-white/10",
                        index < 2 && "border-b border-white/10",
                      )}
                      key={fact.label}
                    >
                      <p className="startup-label text-slate-600">
                        {fact.label}
                      </p>
                      <p
                        className={cn(
                          "startup-section-title mt-0.5 truncate",
                          fact.tone === "muted"
                            ? "text-slate-500"
                            : "text-slate-100",
                        )}
                      >
                        {fact.value}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 flex min-w-0 items-center justify-between gap-3 border border-white/10 bg-white/[0.035] px-3 py-2">
                  <span className="startup-kicker min-w-0 truncate text-[#8ecbff]">
                    {
                      profileCompletenessLevelLabels[
                        selectedCompany.profileCompleteness.level
                      ]
                    }
                  </span>
                  <span className="startup-kicker shrink-0 text-slate-500">
                    {selectedCompany.profileCompleteness.score}% complete
                  </span>
                </div>
                <p className="startup-kicker mt-2.5 min-w-0 truncate text-slate-500">
                  {formatCompactAddress(selectedCompany) || "Utah"}
                </p>
              </div>
            )}

            {!compact ? (
              <div className="border-b border-white/10 bg-[#050b12]/55 px-3.5 py-3">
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
                <div className="mt-2.5 h-1.5 overflow-hidden bg-white/[0.06]">
                  <div
                    className="h-full bg-gradient-to-r from-[#a9bed3] via-[#8ecbff] to-[#5f95c8]"
                    style={{
                      width: `${selectedCompany.profileCompleteness.score}%`,
                    }}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                <p className="startup-body-compact mt-2.5 text-slate-400">
                  {selectedCompany.profileCompleteness.nextAction}
                </p>
              </div>
            ) : null}

            {!compact ? (
              <div className="grid grid-cols-3 border-b border-white/10 bg-[#050b12]/45 max-sm:grid-cols-1">
                <div className="border-r border-white/10 px-3.5 py-3 max-sm:border-b max-sm:border-r-0">
                  <p className="startup-label text-slate-500">Hiring now</p>
                  <div className="mt-1.5 inline-flex min-w-24 border border-[#8bd17c]/30 bg-[#8bd17c]/10 px-2.5 py-1">
                    <span className="startup-metric-value text-[#8bd17c]">
                      {hiringLabel(selectedCompany.hiringStatus)}
                    </span>
                  </div>
                </div>
                <div className="border-r border-white/10 px-3.5 py-3 max-sm:border-b max-sm:border-r-0">
                  <p className="startup-label text-slate-500">Raising</p>
                  <div className="mt-1.5 inline-flex min-w-24 border border-[#f2c96d]/35 bg-[#f2c96d]/10 px-2.5 py-1">
                    <span className="startup-metric-value text-[#f2c96d]">
                      {selectedCompany.fundraisingStatus === "raising"
                        ? (selectedCompany.fundraisingDesiredRound ?? "Yes")
                        : selectedCompany.fundraisingStatus === "not_raising"
                          ? "No"
                          : "Unknown"}
                    </span>
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <p className="startup-label text-slate-500">Last confirmed</p>
                  <p className="startup-metric-value mt-1.5 inline-flex items-center gap-1.5 text-slate-100">
                    {formatProfileDate(selectedCompany.lastConfirmedAt)}
                    {hasRecentConfirmation ? (
                      <span
                        aria-label="recently confirmed"
                        className="size-1.5 rounded-full bg-[var(--app-muted)]"
                      />
                    ) : null}
                  </p>
                </div>
              </div>
            ) : null}

            <div
              className={cn(
                "grid grid-cols-2",
                compact
                  ? "gap-2 border-t border-white/10 px-3 py-3"
                  : "border-b border-white/10",
              )}
            >
              <ProfileLink
                compact={compact}
                href={selectedCompany.websiteUrl}
                label="Website"
              >
                <ExternalLink className="size-4" />
              </ProfileLink>
              <ProfileLink
                compact={compact}
                href={selectedCompany.linkedinUrl}
                label="LinkedIn"
              >
                <Link2 className="size-4" />
              </ProfileLink>
            </div>
            {!compact ? (
              <div className="grid grid-cols-2 border-b border-white/10">
                <ProfileLink
                  href={
                    selectedCompany.hiringStatus === "hiring"
                      ? selectedCompany.hiringPageUrl
                      : null
                  }
                  label="Jobs"
                >
                  <Newspaper className="size-4" />
                </ProfileLink>
                <ProfileLink
                  href={
                    selectedCompany.fundraisingStatus === "raising"
                      ? selectedCompany.fundraisingUrl
                      : null
                  }
                  label="Raise"
                >
                  <DollarSign className="size-4" />
                </ProfileLink>
              </div>
            ) : null}
            {compact ? (
              <div className="grid grid-cols-2 gap-2 px-3 pb-3">
                <ProfileLink
                  compact
                  href={
                    selectedCompany.hiringStatus === "hiring"
                      ? selectedCompany.hiringPageUrl
                      : null
                  }
                  label="Jobs"
                >
                  <Newspaper className="size-4" />
                </ProfileLink>
                <ProfileLink
                  compact
                  href={
                    selectedCompany.fundraisingStatus === "raising"
                      ? selectedCompany.fundraisingUrl
                      : null
                  }
                  label="Raise"
                >
                  <DollarSign className="size-4" />
                </ProfileLink>
              </div>
            ) : null}
            {onOpenFocusedProfile ? (
              <div className={compact ? "px-3 pb-3 pt-0" : "px-3.5 py-2.5"}>
                <button
                  className={cn(
                    "startup-action-label inline-flex w-full items-center justify-center gap-2 border border-[#8ecbff]/60 bg-[#8ecbff]/10 px-3 text-[#8ecbff] transition hover:bg-[#8ecbff]/15",
                    compact ? "h-9" : "h-10",
                  )}
                  type="button"
                  onClick={() => onOpenFocusedProfile?.(selectedCompany.slug)}
                >
                  {compact ? "Full profile" : "Open full profile"}
                  <ShieldCheck className="size-4" />
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="border border-white/10 bg-white/[0.035] p-4 text-sm text-slate-400">
            No profile selected.
          </div>
        )}
      </div>

      {selectedCompany && !compact ? (
        <div
          className={cn(
            "relative min-h-0 flex-1 overflow-y-auto px-5 py-5 max-lg:flex-none max-lg:overflow-visible",
            contentClassName,
          )}
        >
          <div className="startup-tab-label mb-4 grid grid-cols-4 border-b border-white/10 text-slate-500">
            <button
              className="border-b-2 border-[#8ecbff] px-2 pb-2.5 text-left text-[#8ecbff]"
              type="button"
            >
              Overview
            </button>
            <button
              className="px-2 pb-2.5 text-left transition hover:text-white"
              type="button"
            >
              Jobs
              <span className="startup-kicker ml-2 rounded bg-white/10 px-1.5 text-slate-300">
                {selectedCompany.hiringStatus === "hiring" ? "1" : "0"}
              </span>
            </button>
            <button
              className="px-2 pb-2.5 text-left transition hover:text-white"
              type="button"
            >
              Team
            </button>
            <button
              className="px-2 pb-2.5 text-left transition hover:text-white"
              type="button"
            >
              Relations
            </button>
          </div>

          <div className="space-y-4">
            <section>
              <p className="startup-label text-slate-500">About</p>
              <p className="startup-body mt-2 line-clamp-3 text-slate-300">
                {selectedCompany.description ??
                  "This seed profile is waiting for a founder-confirmed description."}
              </p>
            </section>

            <section className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="startup-label text-slate-500">Photos</p>
                  <p className="startup-kicker mt-1 text-[#8ecbff]">
                    {galleryPictures.length} uploaded
                  </p>
                </div>
                <input
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  multiple
                  ref={photoInputRef}
                  type="file"
                  onChange={(event) => {
                    const input = event.currentTarget;
                    const files = Array.from(input.files ?? []);

                    input.value = "";
                    void uploadPhotos(files);
                  }}
                />
                <button
                  className={cn(
                    "startup-action-label inline-flex h-9 shrink-0 items-center justify-center gap-2 border border-[#5f95c8]/60 px-3 text-[#5f95c8] transition hover:bg-[#5f95c8]/10",
                    isUploadingPhotos &&
                      "cursor-wait opacity-60 hover:bg-transparent",
                  )}
                  disabled={isUploadingPhotos}
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <ImagePlus className="size-4" />
                  {isUploadingPhotos ? "Uploading" : "Upload"}
                </button>
              </div>
              {galleryPictures.length > 0 ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {galleryPictures.map((picture) => (
                    <a
                      className="group relative aspect-square overflow-hidden border border-white/10 bg-white/[0.035]"
                      href={picture.imageUrl}
                      key={picture.id}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Image
                        alt={picture.altText ?? `${selectedCompany.name} photo`}
                        className="size-full object-cover transition duration-200 group-hover:scale-105"
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 30vw, 140px"
                        src={picture.imageUrl}
                        unoptimized
                      />
                      {picture.caption ? (
                        <span className="startup-body-compact absolute inset-x-0 bottom-0 line-clamp-2 bg-black/65 px-2 py-1.5 text-slate-200">
                          {picture.caption}
                        </span>
                      ) : null}
                    </a>
                  ))}
                </div>
              ) : (
                <div className="mt-3 grid min-h-28 place-items-center border border-white/10 bg-white/[0.025] px-4 text-center">
                  <div>
                    <Camera className="mx-auto size-5 text-slate-600" />
                    <p className="startup-body-compact mt-2 text-slate-500">
                      No company photos uploaded yet.
                    </p>
                  </div>
                </div>
              )}
              {photoUploadError ? (
                <p className="startup-body-compact mt-2 border border-[#d6687a]/40 bg-[#d6687a]/10 px-3 py-2 text-[#d6687a]">
                  {photoUploadError}
                </p>
              ) : null}
            </section>

            <section className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-4">
                <p className="startup-label text-slate-500">Timeline</p>
                {timelineEvents.length === 0 ? (
                  <span className="startup-kicker text-[#a9bed3]">
                    No sourced events loaded
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                {timelineItems.map((item, index) => (
                  <TimelineRow
                    isLast={index === timelineItems.length - 1}
                    item={item}
                    key={item.id}
                  />
                ))}
              </div>
            </section>

            <section className="border-t border-white/10 pt-4">
              <p className="startup-label text-slate-500">Sources</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {evidence.map((item) => (
                  <span
                    className="startup-kicker min-w-0 truncate border border-white/15 bg-[#050b12]/70 px-2.5 py-1.5 text-center text-slate-300"
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="startup-kicker mt-4 text-slate-500">
                All times Mountain Time (MT)
              </p>
            </section>
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "relative border-t border-white/10",
          compact ? "p-3" : "p-4",
        )}
      >
        <div className={cn("grid gap-2.5", compact ? "grid-cols-2" : "")}>
          <button
            className={cn(
              "startup-action-label flex h-10 w-full items-center justify-center gap-2 bg-[#8ecbff] px-4 text-[#050b12] transition hover:bg-[#b9e1ff]",
              intakeDisabled &&
                "cursor-not-allowed opacity-50 hover:bg-[#8ecbff]",
            )}
            disabled={intakeDisabled}
            title={
              intakeDisabled
                ? "Wait until map data finishes loading before submitting."
                : undefined
            }
            type="button"
            onClick={() =>
              selectedCompany
                ? onAddBusiness?.(selectedCompany, "claim")
                : undefined
            }
          >
            <BriefcaseBusiness className="size-4" />
            {compact ? "Claim" : "Claim / update profile"}
          </button>
          {compact ? (
            <button
              className={cn(
                "startup-action-label flex h-10 w-full items-center justify-center gap-2 border border-[#8ecbff]/70 px-3 text-[#8ecbff] transition hover:bg-[#8ecbff]/10",
                intakeDisabled &&
                  "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent",
              )}
              disabled={intakeDisabled}
              title={
                intakeDisabled
                  ? "Wait until map data finishes loading before submitting."
                  : undefined
              }
              type="button"
              onClick={() =>
                selectedCompany
                  ? onAddBusiness?.(selectedCompany, "edit")
                  : undefined
              }
            >
              <Edit3 className="size-4" />
              Edit info
            </button>
          ) : null}
          {!compact ? (
            <>
              <button
                className={cn(
                  "startup-action-label flex h-10 w-full items-center justify-center gap-2 border border-[#8bd17c]/60 px-4 text-[#8bd17c] transition hover:bg-[#8bd17c]/10",
                  intakeDisabled &&
                    "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent",
                )}
                disabled={intakeDisabled}
                title={
                  intakeDisabled
                    ? "Wait until map data finishes loading before submitting."
                    : undefined
                }
                type="button"
                onClick={() =>
                  selectedCompany
                    ? onAddBusiness?.(selectedCompany, "hiring")
                    : undefined
                }
              >
                <BriefcaseBusiness className="size-4" />
                Hiring signal
              </button>
              <button
                className={cn(
                  "startup-action-label flex h-10 w-full items-center justify-center gap-2 border border-[#f2c96d]/65 px-4 text-[#f2c96d] transition hover:bg-[#f2c96d]/10",
                  intakeDisabled &&
                    "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent",
                )}
                disabled={intakeDisabled}
                title={
                  intakeDisabled
                    ? "Wait until map data finishes loading before submitting."
                    : undefined
                }
                type="button"
                onClick={() =>
                  selectedCompany
                    ? onAddBusiness?.(selectedCompany, "fundraising")
                    : undefined
                }
              >
                <DollarSign className="size-4" />
                Raising signal
              </button>
              <button
                className={cn(
                  "startup-action-label flex h-10 w-full items-center justify-center gap-2 border border-[#8ecbff]/70 px-4 text-[#8ecbff] transition hover:bg-[#8ecbff]/10",
                  intakeDisabled &&
                    "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent",
                )}
                disabled={intakeDisabled}
                title={
                  intakeDisabled
                    ? "Wait until map data finishes loading before submitting."
                    : undefined
                }
                type="button"
                onClick={() =>
                  selectedCompany
                    ? onAddBusiness?.(selectedCompany, "edit")
                    : undefined
                }
              >
                <Edit3 className="size-4" />
                Suggest correction
              </button>
              <button
                className={cn(
                  "startup-action-label flex h-10 w-full items-center justify-center gap-2 border border-[#5f95c8]/60 px-4 text-[#5f95c8] transition hover:bg-[#5f95c8]/10",
                  intakeDisabled &&
                    "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent",
                )}
                disabled={intakeDisabled}
                title={
                  intakeDisabled
                    ? "Wait until map data finishes loading before submitting."
                    : undefined
                }
                type="button"
                onClick={() => onAddBusiness?.()}
              >
                <Building2 className="size-4" />
                Add missing business
              </button>
            </>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

export const ProfilePanel = memo(ProfilePanelComponent);
