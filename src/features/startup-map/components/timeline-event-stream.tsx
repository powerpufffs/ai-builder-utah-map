"use client";

import { CircleDot } from "lucide-react";
import type { StartupTimelineEvent, StartupTimelineYearBucket } from "../types";

type EventStreamProps = {
  buckets: StartupTimelineYearBucket[];
  events: StartupTimelineEvent[];
  selectedYear: number;
  onSelectCompany: (companySlug: string) => void;
  onYearChange: (year: number) => void;
};

const yearTicks = [2026, 2023, 2020, 2015, 2010, 2005, 2000, 1995, 1990];

function eventTypeLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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

function eventsByYear(events: StartupTimelineEvent[]) {
  const grouped = new Map<number, StartupTimelineEvent[]>();

  for (const event of events) {
    if (!event.year) {
      continue;
    }

    grouped.set(event.year, [...(grouped.get(event.year) ?? []), event]);
  }

  return grouped;
}

function EventCard({
  event,
  onSelectCompany,
  onYearChange,
}: {
  event: StartupTimelineEvent;
  onSelectCompany: (companySlug: string) => void;
  onYearChange: (year: number) => void;
}) {
  const amount = formatAmount(event.amountUsd);

  return (
    <button
      className="block w-full border border-white/10 bg-white/[0.025] p-3 text-left transition hover:border-[#8ecbff]/70 hover:bg-[#8ecbff]/5"
      type="button"
      onClick={() => {
        if (event.year) {
          onYearChange(event.year);
        }

        onSelectCompany(event.companySlug);
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="startup-section-title truncate text-white">
            {event.companyName}
          </p>
          <p className="startup-meta mt-1 text-[#8ecbff]">{event.title}</p>
        </div>
        <CircleDot className="mt-0.5 size-4 shrink-0 text-[#5f95c8]" />
      </div>
      <div className="startup-kicker mt-2 flex flex-wrap gap-2 text-slate-500">
        <span>{eventTypeLabel(event.eventType)}</span>
        {amount ? <span>{amount}</span> : null}
        <span>{event.sourceLabel}</span>
      </div>
    </button>
  );
}

export function EventStream({
  buckets,
  events,
  selectedYear,
  onSelectCompany,
  onYearChange,
}: EventStreamProps) {
  const bucketByYear = new Map(buckets.map((bucket) => [bucket.year, bucket]));
  const groupedEvents = eventsByYear(events);

  return (
    <aside className="min-h-0 border-r border-white/10 bg-[#07131f]/90 max-lg:border-b max-lg:border-r-0">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <p className="startup-section-title text-white">EVENT STREAM</p>
          <p className="startup-meta mt-1 text-slate-500">
            Evidence-backed milestones
          </p>
        </div>
        <span className="startup-meta text-slate-400">ALL EVENTS</span>
      </div>

      <div className="relative min-h-0 overflow-y-auto px-5 py-5 max-lg:max-h-none max-lg:overflow-visible">
        <div className="absolute bottom-6 left-[5.8rem] top-6 w-px bg-white/15" />
        <div className="space-y-5">
          {yearTicks.map((year) => {
            const bucket = bucketByYear.get(year);
            const yearEvents = groupedEvents.get(year) ?? [];
            const active = selectedYear === year;

            return (
              <div
                className="grid grid-cols-[4.25rem_1.5rem_minmax(0,1fr)] gap-3"
                key={year}
              >
                <button
                  className={[
                    "startup-meta self-start text-left font-semibold transition",
                    active ? "text-[#8ecbff]" : "text-slate-400",
                  ].join(" ")}
                  type="button"
                  onClick={() => onYearChange(year)}
                >
                  {year}
                </button>
                <div className="relative z-10 mt-1 flex justify-center">
                  <span
                    className={[
                      "block h-0.5 w-5 border-t",
                      active ? "border-[#8ecbff]" : "border-slate-500",
                    ].join(" ")}
                  />
                </div>
                <div className="min-w-0">
                  <p className="startup-meta text-slate-500">
                    {bucket?.eventCount ?? 0} events
                  </p>
                  {yearEvents.length > 0 ? (
                    <div className="mt-2 space-y-2">
                      {yearEvents.slice(0, 2).map((event) => (
                        <EventCard
                          event={event}
                          key={event.id}
                          onSelectCompany={onSelectCompany}
                          onYearChange={onYearChange}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {events.length === 0 ? (
          <div className="mt-6 border border-[#a9bed3]/30 bg-[#07131f]/50 p-4">
            <p className="startup-kicker text-[#a9bed3]">
              NO DATED EVENTS LOADED
            </p>
            <p className="startup-body mt-2 text-slate-400">
              The event model is ready, but this seed only contains current
              profile fields.
            </p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
