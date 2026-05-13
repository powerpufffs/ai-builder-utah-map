// oxlint-disable max-lines eslint/max-lines
"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  profileSignalRingColor,
  type StartupProfileBadgeTone,
} from "../profile-incentives";
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type TimelineItem = {
  amountLabel: string | null;
  confidenceLabel: string;
  dateLabel: string;
  eventTypeLabel: string;
  id: string;
  sourceLabel: string;
  sourcePreviewLabel: string;
  sources: StartupTimelineEvent["sources"];
  summary: string | null;
  title: string;
};

const profileDateFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const eventDateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
});

export function formatTitleCase(value: string) {
  return value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatUpper(
  value: string | null | undefined,
  fallback = "Unknown",
) {
  if (!value) {
    return fallback;
  }

  return formatTitleCase(value);
}

export function formatProfileDate(value: string | null) {
  if (!value) {
    return "Seed import";
  }

  return profileDateFormatter.format(new Date(value));
}

export function hiringLabel(status: string) {
  if (status === "hiring") {
    return "Yes";
  }

  if (status === "not_hiring") {
    return "No";
  }

  return "Unknown";
}

function formatEventDate(event: StartupTimelineEvent) {
  if (event.eventDate) {
    return eventDateFormatter.format(new Date(`${event.eventDate}T12:00:00`));
  }

  return event.year?.toString() ?? "TBD";
}

function formatAmount(amount: number | null) {
  if (!amount) {
    return null;
  }

  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(1)}B`;
  }

  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }

  return `$${amount.toLocaleString()}`;
}

function confidenceLabel(score: number) {
  if (score >= 70) {
    return "High";
  }

  if (score >= 45) {
    return "Medium";
  }

  return "Low";
}

function confidenceClass(label: string) {
  if (label === "High") {
    return "text-[#8bd17c]";
  }

  if (label === "Medium") {
    return "text-[#8ecbff]";
  }

  return "text-[#a9bed3]";
}

function cleanDisplayText(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const cleaned = value
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || null;
}

function normalizeComparableText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function meaningfulSummary(title: string, summary: string | null) {
  if (!summary) {
    return null;
  }

  const normalizedTitle = normalizeComparableText(title);
  const normalizedSummary = normalizeComparableText(summary);

  if (
    normalizedSummary.length < 24 ||
    normalizedTitle.includes(normalizedSummary) ||
    normalizedSummary.includes(normalizedTitle)
  ) {
    return null;
  }

  return summary;
}

function sourcePreviewLabel(
  sources: StartupTimelineEvent["sources"],
  fallback: string,
) {
  const labels = sources
    .map((source) => {
      const title = cleanDisplayText(source.title);
      const publisher = cleanDisplayText(source.publisher);

      return publisher ?? title ?? cleanDisplayText(source.url);
    })
    .filter((label): label is string => Boolean(label));
  const uniqueLabels = [...new Set(labels)];

  if (uniqueLabels.length === 0) {
    return cleanDisplayText(fallback) ?? "Source attached";
  }

  const preview = uniqueLabels.slice(0, 2).join(", ");

  return uniqueLabels.length > 2
    ? `${preview} +${uniqueLabels.length - 2}`
    : preview;
}

export function buildTimelineItems(
  company: StartupMapCompany,
  timelineEvents: StartupTimelineEvent[],
): TimelineItem[] {
  const companyEvents = timelineEvents
    .filter((event) => event.companySlug === company.slug)
    .slice(0, 6)
    .map((event): TimelineItem => {
      const title = cleanDisplayText(event.title) ?? event.title;
      const summary = meaningfulSummary(title, cleanDisplayText(event.summary));

      return {
        amountLabel: formatAmount(event.amountUsd),
        confidenceLabel: confidenceLabel(event.confidenceScore),
        dateLabel: formatEventDate(event),
        eventTypeLabel: formatTitleCase(event.eventType),
        id: event.id,
        sourceLabel: event.sourceLabel,
        sourcePreviewLabel: sourcePreviewLabel(
          event.sources,
          event.sourceLabel,
        ),
        sources: event.sources,
        summary,
        title,
      };
    });

  if (companyEvents.length > 0) {
    return companyEvents;
  }

  const fallbackItems: TimelineItem[] = [
    {
      amountLabel: null,
      confidenceLabel: "Low",
      dateLabel: "Builder Day",
      eventTypeLabel: "Seed",
      id: "seed-profile",
      sourceLabel: "Seed CSV",
      sourcePreviewLabel: "Seed CSV",
      sources: [],
      summary:
        "Current profile fields are loaded, but dated ecosystem events still need sources.",
      title: "Seed profile imported",
    },
  ];

  if (company.yearFounded) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "Medium",
      dateLabel: company.yearFounded.toString(),
      eventTypeLabel: "Founded",
      id: "founded-field",
      sourceLabel: "Profile field",
      sourcePreviewLabel: "Profile field",
      sources: [],
      summary: null,
      title: "Founded year available",
    });
  }

  if (company.stage) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "Low",
      dateLabel: "Current",
      eventTypeLabel: "Profile",
      id: "stage-field",
      sourceLabel: "Seed CSV",
      sourcePreviewLabel: "Seed CSV",
      sources: [],
      summary: null,
      title: `Stage: ${company.stage.name}`,
    });
  }

  if (company.city) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "Low",
      dateLabel: "Current",
      eventTypeLabel: "Location",
      id: "location-field",
      sourceLabel: `${formatTitleCase(company.coordinatePrecision)} coordinate`,
      sourcePreviewLabel: `${formatTitleCase(company.coordinatePrecision)} coordinate`,
      sources: [],
      summary: null,
      title: `HQ location: ${company.city}`,
    });
  }

  return fallbackItems.slice(0, 6);
}

export function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-r border-white/10 px-3 py-3 last:border-r-0">
      <p className="startup-label text-slate-500">{label}</p>
      <p className="startup-metric-value mt-1.5 truncate text-slate-100">
        {value}
      </p>
    </div>
  );
}

export function StatusBadge({
  children,
  compact = false,
  tone = "cyan",
}: {
  children: ReactNode;
  compact?: boolean | undefined;
  tone?: StartupProfileBadgeTone;
}) {
  const toneClass =
    tone === "yellow"
      ? "border-[#8ecbff]/45 bg-[#8ecbff]/10 text-[#8ecbff]"
      : tone === "gold"
        ? "border-[#f2c96d]/50 bg-[#f2c96d]/10 text-[#f2c96d]"
        : tone === "orange"
          ? "border-[#a9bed3]/45 bg-[#a9bed3]/10 text-[#a9bed3]"
          : tone === "green"
            ? "border-[#8bd17c]/45 bg-[#8bd17c]/10 text-[#8bd17c]"
            : tone === "blue"
              ? "border-[#8ecbff]/45 bg-[#8ecbff]/10 text-[#8ecbff]"
              : tone === "muted"
                ? "border-white/15 bg-white/[0.035] text-slate-400"
                : "border-[#5f95c8]/45 bg-[#5f95c8]/10 text-[#5f95c8]";

  return (
    <span
      className={cn(
        "startup-kicker inline-flex items-center border",
        compact ? "min-h-5 px-2" : "min-h-6 px-2.5",
        toneClass,
      )}
    >
      {children}
    </span>
  );
}

export function ProfileLogo({
  compact = false,
  company,
  logoUrl,
  name,
}: {
  compact?: boolean | undefined;
  company?: StartupMapCompany | null | undefined;
  logoUrl: string | null;
  name: string;
}) {
  const [hasLogoError, setHasLogoError] = useState(false);
  const proxiedLogoUrl = useMemo(() => {
    return logoUrl ? `/api/map/logo?url=${encodeURIComponent(logoUrl)}` : null;
  }, [logoUrl]);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const ringColor = company ? profileSignalRingColor(company) : null;

  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border border-white/15 bg-[#07131f] p-1 shadow-[0_0_28px_rgba(99,210,198,0.14)]",
        compact ? "size-11" : "size-14",
      )}
      style={
        ringColor
          ? {
              borderColor: ringColor,
              boxShadow: `0 0 28px ${ringColor}33`,
            }
          : undefined
      }
    >
      <div
        className={cn(
          "relative grid size-full place-items-center overflow-hidden border border-white/10",
          proxiedLogoUrl && !hasLogoError ? "bg-slate-100" : "bg-[#050b12]",
        )}
      >
        {proxiedLogoUrl && !hasLogoError ? (
          // Sourced logos are nice-to-have enrichment; initials stay as the resilient fallback.
          <Image
            alt={`${name} logo`}
            className="object-contain p-1.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
            fill
            onError={() => {
              setHasLogoError(true);
            }}
            sizes={compact ? "44px" : "64px"}
            src={proxiedLogoUrl}
            unoptimized
          />
        ) : (
          <span
            className={cn(
              "text-[#8ecbff]",
              compact ? "startup-section-title" : "startup-metric-value",
            )}
          >
            {initials || "UT"}
          </span>
        )}
      </div>
    </div>
  );
}

export function ProfileLink({
  children,
  compact = false,
  href,
  label,
}: {
  children: ReactNode;
  compact?: boolean | undefined;
  href: string | null;
  label: string;
}) {
  const className = cn(
    "startup-action-label inline-flex min-w-0 items-center justify-center gap-2 border border-white/15 text-slate-200 transition",
    compact ? "h-9 px-2.5" : "h-10 px-3",
  );

  if (!href) {
    return (
      <span className={cn(className, "cursor-not-allowed opacity-40")}>
        {children}
        {label}
      </span>
    );
  }

  return (
    <a
      className={cn(
        className,
        "hover:border-[#5f95c8]/80 hover:bg-[#5f95c8]/10 hover:text-white",
      )}
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {children}
      {label}
    </a>
  );
}

export function TimelineRow({
  item,
  isLast,
}: {
  item: TimelineItem;
  isLast: boolean;
}) {
  const hasSources = item.sources.length > 0;
  const sourceCountLabel =
    item.sources.length === 1 ? "1 source" : `${item.sources.length} sources`;

  return (
    <div className="grid grid-cols-[1.1rem_minmax(0,1fr)] gap-2.5">
      <div className="relative flex justify-center">
        <span className="relative z-10 mt-1 grid size-4 place-items-center rounded-full border border-[#8ecbff] bg-[#050b12]">
          <span className="size-1.5 rounded-full bg-[#8ecbff]" />
        </span>
        {!isLast ? (
          <span className="absolute bottom-[-1.15rem] top-5 w-px bg-gradient-to-b from-[#8ecbff] to-[#8ecbff]/25" />
        ) : null}
      </div>
      <div className="min-w-0 pb-3">
        <details className="group/event rounded-sm border border-white/10 bg-[#050b12]/45 transition open:border-[#5f95c8]/45 open:bg-[#050b12]/80">
          <summary className="cursor-pointer list-none px-3 py-2.5 transition hover:bg-white/[0.03]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="startup-kicker border border-[#5f95c8]/35 bg-[#5f95c8]/10 px-2 py-1 text-[#5f95c8]">
                {item.eventTypeLabel}
              </span>
              <span className="startup-meta text-slate-400">
                {item.dateLabel}
              </span>
              {item.amountLabel ? (
                <span className="startup-meta font-semibold text-[#8ecbff]">
                  {item.amountLabel}
                </span>
              ) : null}
              <span
                className={cn(
                  "startup-meta font-semibold",
                  confidenceClass(item.confidenceLabel),
                )}
              >
                {item.confidenceLabel}
              </span>
              {hasSources ? (
                <span className="startup-meta ml-auto text-[#5f95c8] max-xl:ml-0">
                  {sourceCountLabel}
                </span>
              ) : null}
              {hasSources ? (
                <ChevronDown className="size-4 shrink-0 text-slate-500 transition group-open/event:rotate-180 group-open/event:text-[#5f95c8]" />
              ) : null}
            </div>
            <p className="startup-body-compact mt-1.5 whitespace-normal break-words font-semibold text-slate-100">
              {item.title}
            </p>
            {item.summary ? (
              <p className="startup-body-compact mt-1.5 whitespace-normal break-words text-slate-400">
                {item.summary}
              </p>
            ) : null}
            <div className="mt-1.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="startup-meta text-slate-500">
                {hasSources ? "Sources" : "Source"}
              </span>
              <span className="startup-body-compact min-w-0 break-words text-slate-400">
                {item.sourcePreviewLabel}
              </span>
              {hasSources ? (
                <span className="startup-meta text-[#5f95c8]">Open source</span>
              ) : null}
            </div>
          </summary>
          {hasSources ? (
            <div className="border-t border-white/10 px-3 py-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="startup-label text-slate-500">Sources</p>
                <p className="startup-meta text-slate-500">
                  {sourceCountLabel}
                </p>
              </div>
              <div className="grid gap-2">
                {item.sources.map((source) => {
                  const sourceTitle = cleanDisplayText(source.title);
                  const label =
                    cleanDisplayText(source.publisher) ??
                    sourceTitle ??
                    source.url ??
                    "Source";

                  return source.url ? (
                    <a
                      className="startup-body-compact block min-w-0 border border-white/10 bg-black/20 px-3 py-2 text-slate-300 transition hover:border-[#5f95c8]/60 hover:text-white"
                      href={source.url}
                      key={source.id}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <span className="block break-words text-slate-200">
                        {label}
                      </span>
                      {sourceTitle && sourceTitle !== label ? (
                        <span className="mt-1 block break-words text-slate-500">
                          {sourceTitle}
                        </span>
                      ) : null}
                    </a>
                  ) : (
                    <span
                      className="startup-body-compact block min-w-0 border border-white/10 bg-black/20 px-3 py-2 text-slate-300"
                      key={source.id}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </details>
      </div>
    </div>
  );
}
