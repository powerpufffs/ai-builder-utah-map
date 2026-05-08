"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileWarning,
  RadioTower,
} from "lucide-react";
import type { StartupMapResponse } from "../types";

export function MetricCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "cyan" | "default" | "gold" | "warning";
}) {
  const toneClass = {
    cyan: "text-[#63d2c6]",
    default: "text-slate-100",
    gold: "text-[#f7c948]",
    warning: "text-[#ff8a4c]",
  }[tone];

  return (
    <div className="border border-white/10 bg-white/[0.025] px-4 py-3">
      <p className="font-mono text-xs text-slate-500">{label}</p>
      <p className={`mt-2 font-mono text-2xl ${toneClass}`}>{value}</p>
    </div>
  );
}

export function InsufficientDataState({
  coverage,
}: {
  coverage: StartupMapResponse["timeline"]["coverage"];
}) {
  return (
    <section className="border border-[#ff8a4c]/35 bg-[#1a0d0a]/35 p-6">
      <div className="flex items-start gap-4">
        <div className="grid size-11 shrink-0 place-items-center border border-[#ff8a4c]/50 text-[#ff8a4c]">
          <FileWarning className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold text-[#ff8a4c]">
            HISTORICAL COVERAGE GAP
          </p>
          <h2 className="mt-3 font-heading text-2xl font-semibold text-white">
            Timeline data is not sufficiently sourced yet.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
            The seed CSV gives us current profiles, sectors, stages, employee
            bands, and locations. It does not include founding dates, funding
            rounds, acquisitions, closures, valuations, or relocations. This
            view is intentionally not inventing those milestones.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard
          label="Seed profiles"
          tone="gold"
          value={coverage.profileSeedCount.toLocaleString()}
        />
        <MetricCard
          label="Sourced events"
          tone="warning"
          value={coverage.sourcedEventCount.toLocaleString()}
        />
        <MetricCard
          label="Founded years"
          value={coverage.companiesWithYearFounded.toLocaleString()}
        />
        <MetricCard
          label="Coverage"
          tone="warning"
          value={`${Math.round(coverage.coverageRatio * 100)}%`}
        />
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        <div className="border border-white/10 bg-white/[0.025] p-4">
          <Database className="size-5 text-[#63d2c6]" />
          <p className="mt-3 font-heading text-sm font-semibold text-white">
            Show what is known
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            The stage snapshot below is current-state data from the seed, not a
            historical sequence.
          </p>
        </div>
        <div className="border border-white/10 bg-white/[0.025] p-4">
          <RadioTower className="size-5 text-[#f7c948]" />
          <p className="mt-3 font-heading text-sm font-semibold text-white">
            Wait for evidence
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Funding, exit, and shutdown events should come from Form D, SEC,
            company sites, trusted news, or founder-confirmed updates.
          </p>
        </div>
        <div className="border border-white/10 bg-white/[0.025] p-4">
          <CheckCircle2 className="size-5 text-[#7cd395]" />
          <p className="mt-3 font-heading text-sm font-semibold text-white">
            Ready for enrichment
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Once dated events are inserted, this view automatically becomes the
            scrub-able ecosystem history.
          </p>
        </div>
      </div>
    </section>
  );
}

export function ThinCoverageNotice() {
  return (
    <div className="border border-[#f7c948]/35 bg-[#f7c948]/5 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-[#f7c948]" />
        <div>
          <p className="font-heading text-sm font-semibold text-white">
            Timeline coverage is thin.
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            Treat the density chart as directional until more companies have
            founding years and sourced milestone events.
          </p>
        </div>
      </div>
    </div>
  );
}
