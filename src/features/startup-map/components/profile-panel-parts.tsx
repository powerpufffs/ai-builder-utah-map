"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type TimelineItem = {
  amountLabel: string | null;
  confidenceLabel: string;
  dateLabel: string;
  id: string;
  sourceLabel: string;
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
  fallback = "UNKNOWN",
) {
  if (!value) {
    return fallback;
  }

  return formatTitleCase(value).toUpperCase();
}

export function formatProfileDate(value: string | null) {
  if (!value) {
    return "SEED IMPORT";
  }

  return profileDateFormatter.format(new Date(value)).toUpperCase();
}

export function hiringLabel(status: string) {
  if (status === "hiring") {
    return "YES";
  }

  if (status === "not_hiring") {
    return "NO";
  }

  return "UNKNOWN";
}

function formatEventDate(event: StartupTimelineEvent) {
  if (event.eventDate) {
    return eventDateFormatter
      .format(new Date(`${event.eventDate}T12:00:00`))
      .toUpperCase();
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
    return "HIGH";
  }

  if (score >= 45) {
    return "MEDIUM";
  }

  return "LOW";
}

function confidenceClass(label: string) {
  if (label === "HIGH") {
    return "text-[#8bd17c]";
  }

  if (label === "MEDIUM") {
    return "text-[#f7c948]";
  }

  return "text-[#ff8a4c]";
}

export function buildTimelineItems(
  company: StartupMapCompany,
  timelineEvents: StartupTimelineEvent[],
): TimelineItem[] {
  const companyEvents = timelineEvents
    .filter((event) => event.companySlug === company.slug)
    .slice(0, 6)
    .map(
      (event): TimelineItem => ({
        amountLabel: formatAmount(event.amountUsd),
        confidenceLabel: confidenceLabel(event.confidenceScore),
        dateLabel: formatEventDate(event),
        id: event.id,
        sourceLabel: event.sourceLabel,
        summary: event.summary,
        title: event.title,
      }),
    );

  if (companyEvents.length > 0) {
    return companyEvents;
  }

  const fallbackItems: TimelineItem[] = [
    {
      amountLabel: null,
      confidenceLabel: "LOW",
      dateLabel: "BUILDER DAY",
      id: "seed-profile",
      sourceLabel: "Seed CSV",
      summary:
        "Current profile fields are loaded, but dated ecosystem events still need evidence.",
      title: "Seed profile imported",
    },
  ];

  if (company.yearFounded) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "MEDIUM",
      dateLabel: company.yearFounded.toString(),
      id: "founded-field",
      sourceLabel: "Profile field",
      summary: null,
      title: "Founded year available",
    });
  }

  if (company.stage) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "LOW",
      dateLabel: "CURRENT",
      id: "stage-field",
      sourceLabel: "Seed CSV",
      summary: null,
      title: `Stage: ${company.stage.name}`,
    });
  }

  if (company.city) {
    fallbackItems.push({
      amountLabel: null,
      confidenceLabel: "LOW",
      dateLabel: "CURRENT",
      id: "location-field",
      sourceLabel: `${formatTitleCase(company.coordinatePrecision)} coordinate`,
      summary: null,
      title: `HQ location: ${company.city}`,
    });
  }

  return fallbackItems.slice(0, 6);
}

export function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-r border-white/10 px-4 py-4 last:border-r-0 max-xl:px-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 truncate font-mono text-lg font-semibold uppercase text-slate-100 max-xl:text-base">
        {value}
      </p>
    </div>
  );
}

export function StatusBadge({
  children,
  tone = "cyan",
}: {
  children: ReactNode;
  tone?: "cyan" | "muted" | "yellow";
}) {
  const toneClass =
    tone === "yellow"
      ? "border-[#f7c948]/45 bg-[#f7c948]/10 text-[#f7c948]"
      : tone === "muted"
        ? "border-white/15 bg-white/[0.035] text-slate-400"
        : "border-[#63d2c6]/45 bg-[#63d2c6]/10 text-[#63d2c6]";

  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center border px-3 font-mono text-[11px] font-semibold uppercase",
        toneClass,
      )}
    >
      {children}
    </span>
  );
}

export function ProfileLogo({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <div
      className="relative grid size-20 shrink-0 place-items-center border border-white/15 bg-black/30 p-1 shadow-[0_0_34px_rgba(99,210,198,0.16)]"
      style={{
        clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0 50%)",
      }}
    >
      <div
        className="absolute inset-1"
        style={{
          background:
            "conic-gradient(from 35deg, #f7c948, #ff8a4c, #cb5cff, #38a6ff, #63d2c6, #f7c948)",
          clipPath:
            "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0 50%)",
        }}
      />
      <div
        className="absolute inset-[9px] grid place-items-center border border-white/20 bg-[#071015]"
        style={{
          clipPath:
            "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0 50%)",
        }}
      >
        <span className="font-heading text-xl font-semibold text-[#f7c948]">
          {initials || "UT"}
        </span>
      </div>
    </div>
  );
}

export function ProfileLink({
  children,
  href,
  label,
}: {
  children: ReactNode;
  href: string | null;
  label: string;
}) {
  const className =
    "inline-flex h-12 min-w-0 items-center justify-center gap-2 border border-white/15 px-3 font-mono text-xs font-semibold uppercase text-slate-200 transition";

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
        "hover:border-[#63d2c6]/80 hover:bg-[#63d2c6]/10 hover:text-white",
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
  return (
    <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3">
      <div className="relative flex justify-center">
        <span className="relative z-10 mt-1 grid size-4 place-items-center rounded-full border border-[#f7c948] bg-[#071015]">
          <span className="size-1.5 rounded-full bg-[#f7c948]" />
        </span>
        {!isLast ? (
          <span className="absolute bottom-[-1.15rem] top-5 w-px bg-gradient-to-b from-[#f7c948] to-[#f7c948]/25" />
        ) : null}
      </div>
      <div className="min-w-0 pb-4">
        <div className="grid grid-cols-[minmax(0,1fr)_4.75rem_4rem_5.5rem] items-start gap-2 max-xl:grid-cols-[minmax(0,1fr)_4rem]">
          <p className="truncate font-mono text-sm font-semibold text-slate-100">
            {item.title}
          </p>
          <p className="font-mono text-xs text-slate-500 max-xl:text-right">
            {item.dateLabel}
          </p>
          <p
            className={cn(
              "font-mono text-xs font-semibold max-xl:hidden",
              confidenceClass(item.confidenceLabel),
            )}
          >
            {item.confidenceLabel}
          </p>
          <p className="truncate text-right font-mono text-xs text-slate-500 max-xl:hidden">
            {item.sourceLabel}
          </p>
        </div>
        {item.amountLabel ? (
          <p className="mt-1 font-mono text-xs text-[#f7c948]">
            {item.amountLabel}
          </p>
        ) : null}
        {item.summary ? (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {item.summary}
          </p>
        ) : null}
      </div>
    </div>
  );
}
