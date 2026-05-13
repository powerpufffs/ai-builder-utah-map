"use client";
// oxlint-disable max-lines eslint/max-lines

import { ChevronDown, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { memo } from "react";
import { cn } from "@/lib/utils";
import {
  clampTimelineYear,
  getTimelineFundingUsd,
  getTimelineVisibleCompanies,
  TIMELINE_END_YEAR,
  TIMELINE_START_YEAR,
} from "../timeline-scope";
import type { StartupMapResponse, StartupTimelineYearBucket } from "../types";

type TimelineRailProps = {
  className?: string | undefined;
  data: StartupMapResponse | undefined;
  isPlaying: boolean;
  variant?: "dock" | "footer";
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

const yearTicks = [1990, 1995, 2000, 2005, 2010, 2015, 2025];
const categories: TimelineCategory[] = [
  {
    color: "bg-[#8ecbff]",
    key: "formationCount",
    label: "Formations",
    textColor: "text-[#8ecbff]",
  },
  {
    color: "bg-[#5f95c8]",
    key: "fundingCount",
    label: "Funding",
    textColor: "text-[#5f95c8]",
  },
  {
    color: "bg-[#a9bed3]",
    key: "exitCount",
    label: "Exits",
    textColor: "text-[#a9bed3]",
  },
  {
    color: "bg-[#d6687a]",
    key: "closureCount",
    label: "Closures",
    textColor: "text-[#d6687a]",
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
  return Array.from(
    { length: TIMELINE_END_YEAR - TIMELINE_START_YEAR + 1 },
    (_, index) => ({
      closureCount: 0,
      eventCount: 0,
      exitCount: 0,
      formationCount: 0,
      fundingCount: 0,
      otherCount: 0,
      relocationCount: 0,
      year: TIMELINE_START_YEAR + index,
    }),
  );
}

function ghostHeight(index: number, count: number) {
  const center = (count - 1) / 2;
  const distance = Math.abs(index - center) / Math.max(center, 1);
  const dome = Math.max(0, 1 - distance ** 2);
  const wave = (Math.sin(index * 1.7) + 1) * 0.11;

  return Math.round(8 + (dome + wave) * 56);
}

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function summarize(data: StartupMapResponse | undefined, year: number) {
  const buckets = data?.timeline.yearBuckets ?? emptyBuckets();
  const maxEventCount = Math.max(
    ...buckets.map((bucket) => bucket.eventCount),
    0,
  );
  const hasDatedEvents = maxEventCount > 0;
  const events = data?.timeline.events ?? [];
  const activeCompanyCount = getTimelineVisibleCompanies(
    data?.companies ?? [],
    events,
    year,
  ).length;
  const cumulativeFundingUsd = getTimelineFundingUsd(
    events,
    year,
    "cumulative",
  );
  const selectedYearFundingUsd = getTimelineFundingUsd(
    events,
    year,
    "selected-year",
  );

  return {
    activeCompanyCount,
    buckets,
    cumulativeFundingUsd,
    hasDatedEvents,
    maxEventCount,
    selectedYearFundingUsd,
  };
}

function LegendItem({
  color,
  label,
  metric,
  textColor,
  value,
}: {
  color: string;
  label: string;
  metric?: string | undefined;
  textColor: string;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)_4.75rem] items-center gap-3">
      <span className={`size-2.5 ${color}`} />
      <div className="min-w-0">
        <span className={`startup-action-label block truncate ${textColor}`}>
          {label}
        </span>
        {metric ? (
          <span className="startup-kicker block truncate text-slate-600">
            {metric}
          </span>
        ) : null}
      </div>
      <span className="startup-meta text-right font-semibold text-slate-500">
        {value}
      </span>
    </div>
  );
}

function TimelineBar({
  bucket,
  maxBarHeight,
  hasDatedEvents,
  index,
  maxEventCount,
  onYearChange,
  totalBuckets,
}: {
  bucket: StartupTimelineYearBucket;
  maxBarHeight: number;
  hasDatedEvents: boolean;
  index: number;
  maxEventCount: number;
  onYearChange: (year: number) => void;
  totalBuckets: number;
}) {
  const barHeight = hasDatedEvents
    ? Math.max(
        4,
        Math.round((bucket.eventCount / maxEventCount) * maxBarHeight),
      )
    : Math.min(maxBarHeight, ghostHeight(index, totalBuckets));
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
        className="flex w-full flex-col-reverse overflow-hidden border border-[#050b12]/50 group-hover:border-white/35"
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
  className,
  data,
  isPlaying,
  onPlayToggle,
  onYearChange,
  variant = "footer",
  year,
}: TimelineRailProps) {
  const {
    activeCompanyCount,
    buckets,
    cumulativeFundingUsd,
    hasDatedEvents,
    maxEventCount,
    selectedYearFundingUsd,
  } = summarize(data, year);
  const selectedYear = clampTimelineYear(year);
  const selectedProgress =
    ((selectedYear - TIMELINE_START_YEAR) /
      (TIMELINE_END_YEAR - TIMELINE_START_YEAR)) *
    100;
  const selectedBucket = buckets.find((bucket) => bucket.year === selectedYear);
  const dock = variant === "dock";
  const maxBarHeight = dock ? 42 : 72;

  return (
    <footer
      className={cn(
        dock
          ? "grid min-h-[132px] grid-cols-[116px_minmax(390px,1fr)_188px] items-stretch bg-[#050b12]/95 max-xl:grid-cols-[108px_minmax(340px,1fr)_176px] max-lg:grid-cols-1"
          : "grid min-h-[168px] grid-cols-[220px_minmax(420px,1fr)_240px] items-stretch border-t border-white/10 bg-[#050b12]/95 max-xl:grid-cols-[200px_minmax(360px,1fr)_220px] max-lg:grid-cols-1",
        className,
      )}
    >
      <div
        className={classNames(
          "border-r border-white/10 max-lg:border-b max-lg:border-r-0",
          dock
            ? "grid items-center justify-items-center gap-2 px-4 py-4"
            : "grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-4 px-6 py-5",
        )}
      >
        <button
          aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
          className={classNames(
            "grid place-items-center rounded-full border-2 border-[#8ecbff] text-[#8ecbff] transition hover:bg-[#8ecbff] hover:text-[#050b12]",
            dock ? "size-14" : "size-20 max-xl:size-16",
          )}
          type="button"
          onClick={onPlayToggle}
        >
          {isPlaying ? (
            <Pause
              className={classNames(
                "fill-current",
                dock ? "size-7" : "size-10 max-xl:size-8",
              )}
            />
          ) : (
            <Play
              className={classNames(
                "fill-current",
                dock ? "size-7" : "size-10 max-xl:size-8",
              )}
            />
          )}
        </button>

        <div
          className={classNames(
            "grid min-w-0",
            dock ? "w-full grid-cols-[1fr_1fr] gap-1.5" : "gap-3",
          )}
        >
          <button
            className={classNames(
              "startup-action-label flex items-center justify-center border border-white/15 bg-white/[0.035] text-slate-300",
              dock ? "col-span-2 h-7 gap-2 text-[10px]" : "h-11 w-full gap-3",
            )}
            type="button"
          >
            1x
            <ChevronDown
              className={classNames(
                "text-slate-500",
                dock ? "size-3" : "size-4",
              )}
            />
          </button>
          <button
            aria-label="Jump backward"
            className={classNames(
              "grid min-w-0 place-items-center border border-white/10 text-slate-400 transition hover:border-[#5f95c8] hover:text-white",
              dock ? "h-8" : "h-10",
            )}
            type="button"
            onClick={() =>
              onYearChange(Math.max(TIMELINE_START_YEAR, selectedYear - 5))
            }
          >
            <SkipBack className={dock ? "size-3.5" : "size-4"} />
          </button>
          <button
            aria-label="Jump forward"
            className={classNames(
              "grid min-w-0 place-items-center border border-white/10 text-slate-400 transition hover:border-[#5f95c8] hover:text-white",
              dock ? "h-8" : "h-10",
            )}
            type="button"
            onClick={() =>
              onYearChange(Math.min(TIMELINE_END_YEAR, selectedYear + 5))
            }
          >
            <SkipForward className={dock ? "size-3.5" : "size-4"} />
          </button>
        </div>
      </div>

      <div
        className={classNames(
          "min-w-0",
          dock ? "px-5 py-4" : "px-8 py-5 max-xl:px-6",
        )}
      >
        <div
          className={classNames(
            "startup-action-label flex min-w-0 items-center overflow-hidden text-slate-200",
            dock ? "gap-3 text-[11px]" : "gap-5",
          )}
        >
          <span className="shrink-0">CY {selectedYear}</span>
          <span className="shrink-0 text-slate-500">·</span>
          <span className="shrink-0">
            {activeCompanyCount} active companies
          </span>
          <span className="shrink-0 text-slate-500">·</span>
          <span className="truncate">
            {formatMoney(cumulativeFundingUsd)} announced funding
          </span>
          {!hasDatedEvents ? (
            <>
              <span className="ml-auto shrink-0 text-slate-500 max-2xl:hidden">
                ·
              </span>
              <span className="shrink-0 text-[#a9bed3] max-2xl:hidden">
                Needs enrichment
              </span>
            </>
          ) : null}
        </div>

        <div
          className={classNames(
            "relative px-7",
            dock ? "mt-1 h-[76px]" : "mt-3 h-[104px]",
          )}
        >
          <div
            className={classNames(
              "absolute inset-x-7 border-b border-white/15",
              dock ? "top-6 h-[42px]" : "top-8 h-[52px]",
            )}
          >
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:100%_25%]" />
            <div className="relative z-10 flex h-full items-end gap-0.5">
              {buckets.map((bucket, index) => (
                <TimelineBar
                  bucket={bucket}
                  hasDatedEvents={hasDatedEvents}
                  index={index}
                  key={bucket.year}
                  maxBarHeight={maxBarHeight}
                  maxEventCount={maxEventCount}
                  totalBuckets={buckets.length}
                  onYearChange={onYearChange}
                />
              ))}
            </div>
            <div
              className={classNames(
                "pointer-events-none absolute bottom-[-1.05rem] z-20",
                dock ? "top-[-1.55rem]" : "top-[-1.95rem]",
              )}
              style={{ left: `${selectedProgress}%` }}
            >
              <span
                className={classNames(
                  "startup-action-label absolute left-1/2 top-0 -translate-x-1/2 rounded border border-[#8ecbff]/70 bg-[#8ecbff] text-[#050b12]",
                  dock ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1",
                )}
              >
                {selectedYear}
              </span>
              <span
                className={classNames(
                  "absolute bottom-0 w-0.5 -translate-x-1/2 bg-[#8ecbff]",
                  dock ? "top-5" : "top-7",
                )}
              />
              <span
                className={classNames(
                  "absolute bottom-[-0.2rem] left-1/2 grid -translate-x-1/2 place-items-center rounded-full border-2 border-[#8ecbff] bg-[#050b12]",
                  dock ? "size-5" : "size-6",
                )}
              >
                <span
                  className={
                    dock
                      ? "size-2.5 rounded-full bg-[#8ecbff]"
                      : "size-3 rounded-full bg-[#8ecbff]"
                  }
                />
              </span>
            </div>
            <input
              aria-label="Timeline year"
              className="absolute inset-0 z-30 cursor-ew-resize opacity-0"
              max={TIMELINE_END_YEAR}
              min={TIMELINE_START_YEAR}
              type="range"
              value={selectedYear}
              onChange={(event) => onYearChange(Number(event.target.value))}
            />
          </div>

          <div
            className={classNames(
              "startup-meta absolute inset-x-7 bottom-0 flex justify-between font-semibold text-slate-500",
              dock && "text-[10px]",
            )}
          >
            {yearTicks.map((tick) => (
              <button
                className="relative pt-4 transition hover:text-[#8ecbff]"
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

        <p
          className={classNames(
            "startup-kicker text-slate-600",
            dock ? "mt-0 text-[10px]" : "mt-1",
          )}
        >
          {selectedBucket?.eventCount ?? 0} dated events in selected year
        </p>
      </div>

      <div
        className={classNames(
          "grid content-center border-l border-white/10 max-lg:border-l-0 max-lg:border-t",
          dock ? "gap-2 px-4 py-4" : "gap-3 px-6 py-5",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="startup-kicker text-slate-600">Year ledger</span>
          <span className="startup-meta font-semibold text-[#8ecbff]">
            CY {selectedYear}
          </span>
        </div>
        {categories.map((item) => (
          <LegendItem
            color={item.color}
            key={item.key}
            label={item.label}
            metric={item.key === "fundingCount" ? "announced" : undefined}
            textColor={item.textColor}
            value={
              item.key === "fundingCount"
                ? formatMoney(selectedYearFundingUsd)
                : formatCompactNumber(selectedBucket?.[item.key] ?? 0)
            }
          />
        ))}
      </div>
    </footer>
  );
}

export const TimelineRail = memo(TimelineRailComponent);
