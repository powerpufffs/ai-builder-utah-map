"use client";

import { CalendarClock, Gauge } from "lucide-react";
import {
  InsufficientDataState,
  MetricCard,
  ThinCoverageNotice,
} from "./timeline-data-states";
import { EventStream } from "./timeline-event-stream";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupTimelineEvent,
  StartupTimelineYearBucket,
} from "../types";

type TimelineViewProps = {
  data: StartupMapResponse;
  selectedCompany: StartupMapCompany | null;
  selectedYear: number;
  onSelectCompany: (companySlug: string) => void;
  onYearChange: (year: number) => void;
};

function buildStageSnapshot(companies: StartupMapCompany[]) {
  const counts = new Map<
    string,
    { count: number; label: string; slug: string }
  >();

  for (const company of companies) {
    const label = company.stage?.name ?? "Unknown";
    const slug = company.stage?.slug ?? "unknown";
    const existing = counts.get(slug);
    counts.set(slug, {
      count: (existing?.count ?? 0) + 1,
      label,
      slug,
    });
  }

  return [...counts.values()].toSorted((a, b) => b.count - a.count);
}

function CoverageBadge({
  level,
}: {
  level: StartupMapResponse["timeline"]["coverage"]["level"];
}) {
  const label =
    level === "usable" ? "Usable" : level === "thin" ? "Thin" : "Insufficient";
  const className =
    level === "usable"
      ? "border-[#63d2c6]/60 text-[#63d2c6]"
      : level === "thin"
        ? "border-[#f7c948]/60 text-[#f7c948]"
        : "border-[#ff8a4c]/60 text-[#ff8a4c]";

  return (
    <span className={`border px-2 py-1 font-mono text-[10px] ${className}`}>
      {label.toUpperCase()}
    </span>
  );
}

function EmptyFilterState() {
  return (
    <div className="grid h-full place-items-center bg-[#071015] p-8">
      <div className="max-w-xl border border-white/10 bg-white/[0.025] p-6">
        <p className="font-mono text-xs font-semibold text-[#ff8a4c]">
          NO MATCHING PROFILES
        </p>
        <h2 className="mt-4 font-heading text-2xl font-semibold text-white">
          The current filters produce an empty timeline.
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Clear a sector, county, stage, or search query to bring companies back
          into the event stream.
        </p>
      </div>
    </div>
  );
}

function TimelineHistogram({
  buckets,
  selectedYear,
  onYearChange,
}: {
  buckets: StartupTimelineYearBucket[];
  selectedYear: number;
  onYearChange: (year: number) => void;
}) {
  const maxCount = Math.max(...buckets.map((bucket) => bucket.eventCount), 1);
  const hasEvents = buckets.some((bucket) => bucket.eventCount > 0);

  return (
    <section className="border border-white/10 bg-white/[0.025] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-heading text-sm font-semibold text-white">
            Historical Density
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500">1990 - 2026</p>
        </div>
        <span className="font-mono text-xs text-[#f7c948]">{selectedYear}</span>
      </div>

      <div className="relative mt-5 h-56 border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:100%_25%]" />
        <div className="relative z-10 flex h-full items-end gap-1">
          {buckets.map((bucket) => {
            const active = selectedYear === bucket.year;
            const height =
              bucket.eventCount === 0
                ? 2
                : Math.max(
                    10,
                    Math.round((bucket.eventCount / maxCount) * 100),
                  );

            return (
              <button
                aria-label={`${bucket.year}: ${bucket.eventCount} events`}
                className={[
                  "min-w-2 flex-1 transition",
                  active
                    ? "bg-[#f7c948]"
                    : "bg-gradient-to-t from-[#b84a2b] via-[#f7c948] to-[#63d2c6] opacity-75 hover:opacity-100",
                ].join(" ")}
                key={bucket.year}
                style={{ height: `${height}%` }}
                title={`${bucket.year}: ${bucket.eventCount} events`}
                type="button"
                onClick={() => onYearChange(bucket.year)}
              />
            );
          })}
        </div>
        {!hasEvents ? (
          <div className="absolute inset-0 z-20 grid place-items-center">
            <div className="border border-white/10 bg-[#071015]/90 px-4 py-3 font-mono text-xs text-slate-400">
              No dated historical events yet
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function StageSnapshot({ companies }: { companies: StartupMapCompany[] }) {
  const stages = buildStageSnapshot(companies);
  const maxCount = Math.max(...stages.map((stage) => stage.count), 1);

  return (
    <section className="border border-white/10 bg-white/[0.025] p-5">
      <p className="font-heading text-sm font-semibold text-white">
        Current Seed Snapshot
      </p>
      <p className="mt-1 font-mono text-xs text-slate-500">
        Stage distribution from visible profiles
      </p>
      <div className="mt-5 space-y-3">
        {stages.map((stage) => (
          <div key={stage.slug}>
            <div className="flex items-center justify-between gap-4 font-mono text-xs">
              <span className="text-slate-300">{stage.label}</span>
              <span className="text-slate-500">{stage.count}</span>
            </div>
            <div className="mt-2 h-2 bg-white/[0.05]">
              <div
                className="h-full bg-gradient-to-r from-[#f7c948] to-[#63d2c6]"
                style={{
                  width: `${Math.max(4, (stage.count / maxCount) * 100)}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CompanyTimelineState({
  events,
  selectedCompany,
}: {
  events: StartupTimelineEvent[];
  selectedCompany: StartupMapCompany | null;
}) {
  if (!selectedCompany) {
    return (
      <section className="border border-white/10 bg-white/[0.025] p-5">
        <p className="font-heading text-sm font-semibold text-white">
          Company Timeline
        </p>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          Select a company or event to inspect its dated milestones.
        </p>
      </section>
    );
  }

  const companyEvents = events.filter(
    (event) => event.companySlug === selectedCompany.slug,
  );

  return (
    <section className="border border-white/10 bg-white/[0.025] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-heading text-sm font-semibold text-white">
            Company Timeline
          </p>
          <p className="mt-1 font-mono text-xs text-[#f7c948]">
            {selectedCompany.name}
          </p>
        </div>
        <CalendarClock className="size-5 text-slate-500" />
      </div>

      {companyEvents.length > 0 ? (
        <div className="mt-5 space-y-3">
          {companyEvents.slice(0, 6).map((event) => (
            <div
              className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3 border-l border-[#f7c948]/60 pl-4"
              key={event.id}
            >
              <p className="font-mono text-xs text-slate-500">
                {event.year ?? "TBD"}
              </p>
              <div>
                <p className="font-mono text-xs text-slate-200">
                  {event.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {event.sourceLabel} / confidence {event.confidenceScore}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 border border-white/10 bg-[#071015]/70 p-4">
          <p className="font-mono text-xs font-semibold text-[#ff8a4c]">
            NO DATED EVENTS
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            This profile has current seed data, but no sourced founding,
            funding, exit, closure, or relocation events yet.
          </p>
          <div className="mt-4 grid grid-cols-3 border border-white/10 max-sm:grid-cols-1">
            <div className="border-r border-white/10 px-3 py-3 last:border-r-0 max-sm:border-b max-sm:border-r-0">
              <p className="font-mono text-[10px] text-slate-500">Stage</p>
              <p className="mt-1 truncate font-mono text-xs text-white">
                {selectedCompany.stage?.name ?? "Unknown"}
              </p>
            </div>
            <div className="border-r border-white/10 px-3 py-3 last:border-r-0 max-sm:border-b max-sm:border-r-0">
              <p className="font-mono text-[10px] text-slate-500">Employees</p>
              <p className="mt-1 truncate font-mono text-xs text-white">
                {selectedCompany.employeeBand ?? "Unknown"}
              </p>
            </div>
            <div className="px-3 py-3">
              <p className="font-mono text-[10px] text-slate-500">Founded</p>
              <p className="mt-1 truncate font-mono text-xs text-white">
                {selectedCompany.yearFounded ?? "Unknown"}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function TimelineView({
  data,
  onSelectCompany,
  onYearChange,
  selectedCompany,
  selectedYear,
}: TimelineViewProps) {
  const { coverage, events, yearBuckets } = data.timeline;

  if (data.summary.visibleCompanies === 0) {
    return <EmptyFilterState />;
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[320px_minmax(0,1fr)] bg-[#071015] max-xl:grid-cols-[280px_minmax(0,1fr)] max-lg:grid-cols-1">
      <EventStream
        buckets={yearBuckets}
        events={events}
        selectedYear={selectedYear}
        onSelectCompany={onSelectCompany}
        onYearChange={onYearChange}
      />

      <div className="min-h-0 overflow-y-auto p-6 max-lg:overflow-visible max-sm:p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <p className="font-mono text-xs font-semibold text-[#63d2c6]">
                TIMELINE VIEW
              </p>
              <CoverageBadge level={coverage.level} />
            </div>
            <h1 className="mt-3 font-heading text-3xl font-semibold text-white">
              Utah startup history
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Scrub ecosystem milestones over time. The UI is wired to the event
              table now; the current seed mostly exposes coverage gaps.
            </p>
          </div>
          <div className="hidden border border-white/10 px-4 py-3 text-right lg:block">
            <p className="font-mono text-[10px] text-slate-500">
              SELECTED YEAR
            </p>
            <p className="mt-1 font-mono text-2xl text-[#f7c948]">
              {selectedYear}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
          <MetricCard
            label="Visible profiles"
            tone="gold"
            value={data.summary.visibleCompanies.toLocaleString()}
          />
          <MetricCard
            label="Dated events"
            tone={coverage.datedEventCount > 0 ? "cyan" : "warning"}
            value={coverage.datedEventCount.toLocaleString()}
          />
          <MetricCard
            label="Companies covered"
            value={coverage.companiesWithTimelineData.toLocaleString()}
          />
          <MetricCard
            label="Undated queue"
            value={coverage.undatedEventCount.toLocaleString()}
          />
        </div>

        <div className="mt-6 space-y-6">
          {coverage.level === "none" ? (
            <InsufficientDataState coverage={coverage} />
          ) : (
            <>
              {coverage.level === "thin" ? <ThinCoverageNotice /> : null}
              <TimelineHistogram
                buckets={yearBuckets}
                selectedYear={selectedYear}
                onYearChange={onYearChange}
              />
            </>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            <StageSnapshot companies={data.companies} />
            <CompanyTimelineState
              events={events}
              selectedCompany={selectedCompany}
            />
          </div>

          <section className="border border-white/10 bg-white/[0.025] p-5">
            <div className="flex items-start gap-3">
              <Gauge className="mt-0.5 size-5 shrink-0 text-[#63d2c6]" />
              <div>
                <p className="font-heading text-sm font-semibold text-white">
                  Data contract
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Timeline density only counts dated `company_events` and
                  structured `year_founded` profile fields. Current stage,
                  sector, and employee data is shown separately so we do not
                  confuse present-day coverage with historical evidence.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
