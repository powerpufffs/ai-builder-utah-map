"use client";

import {
  Building2,
  Copy,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { rankResourceResults } from "../resource-ranking";
import {
  type ResourceSelection,
  type ResourceSelectionDimension,
} from "../resource-taxonomy";
import { ResourcesCompanyFocus } from "./resources-company-focus";
import { ResourceFilterSidebar } from "./resources-filter-sidebar";
import { ResourcesJourneyLauncher } from "./resources-journey-launcher";
import { ResourcesMountainBackdrop } from "./resources-mountain-backdrop";
import { ResultCard } from "./resources-view-parts";
import type { StartupMapResponse } from "../types";

type ResourcesViewProps = {
  data: StartupMapResponse;
  selectedCompanySlug: string | null;
  selection: ResourceSelection;
  onApplyJourney: (selection: ResourceSelection) => void;
  onBackToRecommendations: () => void;
  onClearSelection: () => void;
  onOpenAddBusiness: () => void;
  onSelectCompany: (companySlug: string) => void;
  onShare: () => void;
  onToggleSelection: (
    dimension: ResourceSelectionDimension,
    value: string,
    activeValues: string[],
  ) => void;
  onViewCompanyOnMap: (companySlug: string) => void;
};

type MetricProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

function formatNumber(value: number) {
  return value.toLocaleString();
}

function Metric({ icon: Icon, label, value }: MetricProps) {
  return (
    <div className="border border-[var(--app-border)] bg-[var(--app-panel-soft)] px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="startup-kicker text-[var(--app-subtle)]">{label}</p>
        <Icon className="size-4 text-[var(--app-cyan-text)]" />
      </div>
      <p className="mt-2 font-mono text-2xl text-[var(--app-text)]">{value}</p>
    </div>
  );
}

export function ResourcesView({
  data,
  onApplyJourney,
  onBackToRecommendations,
  onClearSelection,
  onOpenAddBusiness,
  onSelectCompany,
  onShare,
  onToggleSelection,
  onViewCompanyOnMap,
  selectedCompanySlug,
  selection,
}: ResourcesViewProps) {
  const [filtersOpen, setFiltersOpen] = useState(true);
  const ranking = useMemo(
    () => rankResourceResults(selection, data.companies, data.resources),
    [data.companies, data.resources, selection],
  );
  const focusedCompany = selectedCompanySlug
    ? (data.companies.find((company) => company.slug === selectedCompanySlug) ??
      null)
    : null;
  if (focusedCompany) {
    return (
      <>
        <ResourcesCompanyFocus
          company={focusedCompany}
          timelineEvents={data.timeline.events}
          onBack={onBackToRecommendations}
          onOpenAddBusiness={onOpenAddBusiness}
          onViewCompanyOnMap={onViewCompanyOnMap}
        />
        <ResourcesJourneyLauncher onApplyJourney={onApplyJourney} />
      </>
    );
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[var(--app-bg)] max-lg:overflow-visible">
      <div className="relative overflow-hidden border-b border-[var(--app-border)] px-6 py-6 max-sm:px-4">
        <ResourcesMountainBackdrop />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-3 border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-3 py-2 text-[var(--app-gold-text)]">
              <Search className="size-4" />
              <span className="startup-kicker">Resources</span>
            </div>
            <h1 className="mt-5 font-heading text-4xl font-semibold tracking-tight text-[var(--app-text)] max-md:text-3xl">
              Find the right Utah resource or company
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--app-muted)]">
              Use the Builder Day resource list alongside the startup map. Tell
              the system what you need, then get ranked programs, workspaces,
              funding paths, workforce support, trade help, peer companies, and
              market signals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
              type="button"
              onClick={onClearSelection}
            >
              <RotateCcw className="size-4" />
              Clear
            </button>
            <button
              className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-gold-border)] px-3 text-[var(--app-gold-text)] transition hover:bg-[var(--app-gold-soft)]"
              type="button"
              onClick={onShare}
            >
              <Copy className="size-4" />
              Share search
            </button>
          </div>
        </div>
      </div>

      <div
        className={[
          "grid gap-6 p-6 max-sm:p-4",
          filtersOpen
            ? "xl:grid-cols-[360px_minmax(0,1fr)]"
            : "xl:grid-cols-[76px_minmax(0,1fr)]",
        ].join(" ")}
      >
        <ResourceFilterSidebar
          open={filtersOpen}
          selection={selection}
          onClearSelection={onClearSelection}
          onOpenChange={setFiltersOpen}
          onToggleSelection={onToggleSelection}
        />

        <div className="min-w-0">
          <div className="grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
            <Metric
              icon={Target}
              label="Ranked matches"
              value={formatNumber(ranking.results.length)}
            />
            <Metric
              icon={Sparkles}
              label="Resource matches"
              value={formatNumber(ranking.stats.resourceResultCount)}
            />
            <Metric
              icon={Building2}
              label="Company matches"
              value={formatNumber(ranking.stats.companyResultCount)}
            />
            <Metric
              icon={ShieldCheck}
              label="Direct contacts"
              value={formatNumber(ranking.stats.directContactResourceCount)}
            />
          </div>

          <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="startup-section-title text-[var(--app-text)]">
                Ranked recommendations
              </p>
              <p className="startup-meta mt-1 text-[var(--app-subtle)]">
                Resources and businesses scored with transparent match reasons.
              </p>
            </div>
            <p className="startup-kicker text-[var(--app-gold-text)]">
              {ranking.stats.resourceResultCount} resources /{" "}
              {ranking.stats.companyResultCount} companies
            </p>
          </div>

          <div className="mt-4 space-y-4">
            {ranking.results.map((result) => (
              <ResultCard
                key={`${result.kind}-${result.id}`}
                result={result}
                selectedCompanySlug={selectedCompanySlug}
                timelineEvents={data.timeline.events}
                onOpenAddBusiness={onOpenAddBusiness}
                onSelectCompany={onSelectCompany}
                onViewCompanyOnMap={onViewCompanyOnMap}
              />
            ))}
          </div>
        </div>
      </div>
      <ResourcesJourneyLauncher onApplyJourney={onApplyJourney} />
    </div>
  );
}
