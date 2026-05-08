"use client";

import {
  Check,
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { memo } from "react";
import type { StartupMapResponse, StartupTimelineYearBucket } from "../types";

type TimelineRailProps = {
  data: StartupMapResponse | undefined;
  isPlaying: boolean;
  year: number;
  onPlayToggle: () => void;
  onYearChange: (year: number) => void;
};

type TimelineCategory = {
  color: string;
  key: keyof Pick<
    StartupTimelineYearBucket,
    "closureCount" | "exitCount" | "formationCount" | "fundingCount"
  >;
  label: string;
  textColor: string;
};

const START_YEAR = 1990;
const END_YEAR = 2026;
const yearTicks = [1990, 1995, 2000, 2005, 2010, 2015, 2025];
const categories: TimelineCategory[] = [
  {
    color: "bg-[#f7c948]",
    key: "formationCount",
    label: "Formations",
    textColor: "text-[#f7c948]",
  },
  {
    color: "bg-[#63d2c6]",
    key: "fundingCount",
    label: "Funding",
    textColor: "text-[#63d2c6]",
  },
  {
    color: "bg-[#ff8a4c]",
    key: "exitCount",
    label: "Exits",
    textColor: "text-[#ff8a4c]",
  },
  {
    color: "bg-[#ff4f45]",
    key: "closureCount",
    label: "Closures",
    textColor: "text-[#ff4f45]",
  },
];

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 1,
    notation: "compact",
  })
    .format(value)
    .toUpperCase();
}

function formatMoney(value: number) {
  if (value <= 0) {
    return "$0";
  }

  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(1)}B`;
  }

  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }

  return `$${formatCompactNumber(value)}`;
}

function emptyBuckets(): StartupTimelineYearBucket[] {
  return Array.from({ length: END_YEAR - START_YEAR + 1 }, (_, index) => ({
    closureCount: 0,
    eventCount: 0,
    exitCount: 0,
    formationCount: 0,
    fundingCount: 0,
    otherCount: 0,
    relocationCount: 0,
    year: START_YEAR + index,
  }));
}

function ghostHeight(index: number, count: number) {
  const center = (count - 1) / 2;
  const distance = Math.abs(index - center) / Math.max(center, 1);
  const dome = Math.max(0, 1 - distance ** 2);
  const wave = (Math.sin(index * 1.7) + 1) * 0.11;

  return Math.round(8 + (dome + wave) * 56);
}

function summarize(data: StartupMapResponse | undefined) {
  const buckets = data?.timeline.yearBuckets ?? emptyBuckets();
  const maxEventCount = Math.max(
    ...buckets.map((bucket) => bucket.eventCount),
    0,
  );
  const hasDatedEvents = maxEventCount > 0;
  let fundingUsd = 0;

  for (const event of data?.timeline.events ?? []) {
    if (event.eventType !== "funding" && event.eventType !== "valuation") {
      continue;
    }

    fundingUsd += event.amountUsd ?? 0;
  }

  return {
    buckets,
    fundingUsd,
    hasDatedEvents,
    maxEventCount,
    totals: categories.map((category) => {
      let value = 0;

      for (const bucket of buckets) {
        value += bucket[category.key];
      }

      return {
        ...category,
        value,
      };
    }),
  };
}

function LegendItem({
  color,
  label,
  textColor,
  value,
}: {
  color: string;
  label: string;
  textColor: string;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_4rem] items-center gap-3">
      <span className={`grid size-5 place-items-center ${color}`}>
        <Check className="size-3 text-[#071015]" />
      </span>
      <span
        className={`truncate font-mono text-xs font-semibold uppercase ${textColor}`}
      >
        {label}
      </span>
      <span className="text-right font-mono text-xs font-semibold text-slate-500">
        {value}
      </span>
    </div>
  );
}

function TimelineBar({
  bucket,
  hasDatedEvents,
  index,
  maxEventCount,
  onYearChange,
  totalBuckets,
}: {
  bucket: StartupTimelineYearBucket;
  hasDatedEvents: boolean;
  index: number;
  maxEventCount: number;
  onYearChange: (year: number) => void;
  totalBuckets: number;
}) {
  const barHeight = hasDatedEvents
    ? Math.max(4, Math.round((bucket.eventCount / maxEventCount) * 72))
    : ghostHeight(index, totalBuckets);
  const ghostSegments = [0.42, 0.32, 0.16, 0.1] as const;

  return (
    <button
      aria-label={`${bucket.year}: ${bucket.eventCount} events`}
      className={[
        "group flex min-w-2 flex-1 items-end transition hover:opacity-100",
        hasDatedEvents ? "opacity-90" : "opacity-35",
      ].join(" ")}
      title={`${bucket.year}: ${bucket.eventCount} dated events`}
      type="button"
      onClick={() => onYearChange(bucket.year)}
    >
      <span
        className="flex w-full flex-col-reverse overflow-hidden border border-[#071015]/50 group-hover:border-white/35"
        style={{ height: barHeight }}
      >
        {categories.map((category, segmentIndex) => {
          const count = bucket[category.key];
          const segmentHeight =
            hasDatedEvents && bucket.eventCount > 0
              ? `${Math.max(8, (count / bucket.eventCount) * 100)}%`
              : `${(ghostSegments[segmentIndex] ?? 0) * 100}%`;

          return (
            <span
              className={category.color}
              key={category.key}
              style={{
                height: count > 0 || !hasDatedEvents ? segmentHeight : 0,
              }}
            />
          );
        })}
      </span>
    </button>
  );
}

function TimelineRailComponent({
  data,
  isPlaying,
  onPlayToggle,
  onYearChange,
  year,
}: TimelineRailProps) {
  const { buckets, fundingUsd, hasDatedEvents, maxEventCount, totals } =
    summarize(data);
  const selectedProgress =
    ((Math.min(END_YEAR, Math.max(START_YEAR, year)) - START_YEAR) /
      (END_YEAR - START_YEAR)) *
    100;
  const selectedBucket = buckets.find((bucket) => bucket.year === year);

  return (
    <footer className="grid min-h-44 grid-cols-[260px_minmax(0,1fr)_260px] border-t border-white/10 bg-[#071015]/95 max-lg:grid-cols-1">
      <div className="flex items-center gap-5 border-r border-white/10 px-7 max-lg:border-b max-lg:border-r-0 max-lg:py-5">
        <button
          aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
          className="grid size-20 shrink-0 place-items-center rounded-full border-2 border-[#f7c948] text-[#f7c948] transition hover:bg-[#f7c948] hover:text-[#071015]"
          type="button"
          onClick={onPlayToggle}
        >
          {isPlaying ? (
            <Pause className="size-10 fill-current" />
          ) : (
            <Play className="size-10 fill-current" />
          )}
        </button>

        <div className="grid gap-3">
          <button
            className="flex h-12 w-24 items-center justify-center gap-3 border border-white/15 bg-white/[0.035] font-mono text-sm font-semibold text-slate-300"
            type="button"
          >
            1x
            <ChevronDown className="size-4 text-slate-500" />
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              aria-label="Jump backward"
              className="grid size-10 place-items-center border border-white/10 text-slate-400 transition hover:border-[#63d2c6] hover:text-white"
              type="button"
              onClick={() => onYearChange(Math.max(START_YEAR, year - 5))}
            >
              <SkipBack className="size-4" />
            </button>
            <button
              aria-label="Jump forward"
              className="grid size-10 place-items-center border border-white/10 text-slate-400 transition hover:border-[#63d2c6] hover:text-white"
              type="button"
              onClick={() => onYearChange(Math.min(END_YEAR, year + 5))}
            >
              <SkipForward className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="min-w-0 px-8 py-5">
        <div className="flex min-w-0 items-center gap-5 overflow-hidden font-mono text-xs font-semibold uppercase text-slate-200 2xl:text-sm">
          <span className="shrink-0">CY {year}</span>
          <span className="shrink-0 text-slate-500">·</span>
          <span className="shrink-0">
            {data?.summary.visibleCompanies ?? 0} active companies
          </span>
          <span className="shrink-0 text-slate-500">·</span>
          <span className="truncate">
            {formatMoney(fundingUsd)} announced funding
          </span>
          {!hasDatedEvents ? (
            <>
              <span className="ml-auto shrink-0 text-slate-500 max-2xl:hidden">
                ·
              </span>
              <span className="shrink-0 text-[#ff8a4c] max-2xl:hidden">
                Needs enrichment
              </span>
            </>
          ) : null}
        </div>

        <div className="relative mt-4 h-28">
          <div className="absolute inset-x-8 top-0 h-20 border-b border-white/15">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:100%_25%]" />
            <div className="relative z-10 flex h-full items-end gap-0.5">
              {buckets.map((bucket, index) => (
                <TimelineBar
                  bucket={bucket}
                  hasDatedEvents={hasDatedEvents}
                  index={index}
                  key={bucket.year}
                  maxEventCount={maxEventCount}
                  totalBuckets={buckets.length}
                  onYearChange={onYearChange}
                />
              ))}
            </div>
            <div
              className="pointer-events-none absolute bottom-[-1.35rem] top-[-2.2rem] z-20"
              style={{ left: `${selectedProgress}%` }}
            >
              <span className="absolute left-1/2 top-0 -translate-x-1/2 rounded border border-[#f7c948]/70 bg-[#f7c948] px-2 py-1 font-mono text-sm font-semibold text-[#071015]">
                {year}
              </span>
              <span className="absolute bottom-0 top-7 w-0.5 -translate-x-1/2 bg-[#f7c948]" />
              <span className="absolute bottom-[-0.25rem] left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full border-2 border-[#f7c948] bg-[#071015]">
                <span className="size-3 rounded-full bg-[#f7c948]" />
              </span>
            </div>
            <input
              aria-label="Timeline year"
              className="absolute inset-0 z-30 cursor-ew-resize opacity-0"
              max={END_YEAR}
              min={START_YEAR}
              type="range"
              value={year}
              onChange={(event) => onYearChange(Number(event.target.value))}
            />
          </div>

          <div className="absolute inset-x-8 bottom-0 flex justify-between font-mono text-xs font-semibold text-slate-500">
            {yearTicks.map((tick) => (
              <button
                className="relative pt-4 transition hover:text-[#f7c948]"
                key={tick}
                type="button"
                onClick={() => onYearChange(tick)}
              >
                <span className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-white/20" />
                {tick}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-1 font-mono text-[10px] uppercase text-slate-600">
          {selectedBucket?.eventCount ?? 0} dated events in selected year
        </p>
      </div>

      <div className="grid content-center gap-4 border-l border-white/10 px-7 py-5 max-lg:border-l-0 max-lg:border-t">
        {totals.map((item) => (
          <LegendItem
            color={item.color}
            key={item.key}
            label={item.label}
            textColor={item.textColor}
            value={
              item.key === "fundingCount"
                ? formatMoney(fundingUsd)
                : formatCompactNumber(item.value)
            }
          />
        ))}
      </div>
    </footer>
  );
}

export const TimelineRail = memo(TimelineRailComponent);
