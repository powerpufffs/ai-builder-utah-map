"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { memo } from "react";
import { MapHeightControls } from "./map-height-controls";
import type { StartupMapCliffTuning } from "../map-cliff-layer";
import type { StartupMapHeightMetric } from "../map-visualization";
import type { ReactNode } from "react";
import type { StartupMapFilterKey } from "../filter-options";
import type { StartupMapFacet } from "../types";
import type { StartupMapUrlState } from "../url-state";

const filterStateKeys = [
  "county",
  "founded",
  "funding",
  "headcount",
  "lifecycle",
  "revenue",
  "sector",
  "signal",
  "stage",
] as const satisfies readonly StartupMapFilterKey[];

type FilterPanelState = Pick<
  StartupMapUrlState,
  (typeof filterStateKeys)[number]
>;

type FilterPanelProps = {
  facets: {
    counties: StartupMapFacet[];
    founded: StartupMapFacet[];
    funding: StartupMapFacet[];
    headcounts: StartupMapFacet[];
    lifecycles: StartupMapFacet[];
    revenue: StartupMapFacet[];
    sectors: StartupMapFacet[];
    signals: StartupMapFacet[];
    stages: StartupMapFacet[];
  };
  state: FilterPanelState;
  cliffTuning: StartupMapCliffTuning;
  heightMetric: StartupMapHeightMetric;
  heightScale: number;
  showMapHeightControls: boolean;
  totalCompanies: number;
  visibleCompanies: number;
  onClearFilters: () => void;
  onCliffTuningChange: (tuning: Partial<StartupMapCliffTuning>) => void;
  onHeightMetricChange: (metric: StartupMapHeightMetric) => void;
  onHeightScaleChange: (scale: number) => void;
  onToggleArray: (
    key: StartupMapFilterKey,
    value: string,
    activeValues: string[],
  ) => void;
};

function FilterButton({
  active,
  count,
  disabled = false,
  label,
  onClick,
}: {
  active: boolean;
  count: number;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "startup-meta flex min-h-9 items-center justify-between border px-3 py-2 text-left transition",
        "w-full gap-3",
        disabled
          ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-slate-600"
          : active
            ? "border-[#8ecbff] bg-[#8ecbff] text-[#050b12]"
            : "border-white/10 bg-white/[0.035] text-slate-300 hover:border-[#5f95c8]/70 hover:text-white",
      ].join(" ")}
      disabled={disabled}
      type="button"
      onClick={onClick}
    >
      <span className="truncate">{label}</span>
      <span
        className={
          disabled
            ? "text-slate-700"
            : active
              ? "text-[#050b12]/70"
              : "text-slate-500"
        }
      >
        {count}
      </span>
    </button>
  );
}

function FilterSection({
  children,
  kicker,
  title,
}: {
  children: ReactNode;
  kicker?: string;
  title: string;
}) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <p className="startup-section-title text-slate-400">{title}</p>
        {kicker ? (
          <p className="startup-kicker text-slate-600">{kicker}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function FilterNote({ children }: { children: ReactNode }) {
  return (
    <div className="startup-body-compact border border-[#a9bed3]/30 bg-[#a9bed3]/10 px-3 py-2 text-[#d8e8f7]">
      {children}
    </div>
  );
}

function FacetGrid({
  activeValues,
  columns = 2,
  facets,
  keyName,
  onToggleArray,
}: {
  activeValues: string[];
  columns?: 1 | 2;
  facets: StartupMapFacet[];
  keyName: StartupMapFilterKey;
  onToggleArray: FilterPanelProps["onToggleArray"];
}) {
  return (
    <div className={columns === 2 ? "grid grid-cols-2 gap-2" : "space-y-2"}>
      {facets.map((facet) => (
        <FilterButton
          active={activeValues.includes(facet.slug)}
          count={facet.count}
          disabled={facet.count === 0}
          key={facet.slug}
          label={facet.label}
          onClick={() => onToggleArray(keyName, facet.slug, activeValues)}
        />
      ))}
    </div>
  );
}

function MetricFilterSection({
  activeValues,
  facets,
  keyName,
  note,
  onToggleArray,
  title,
}: {
  activeValues: string[];
  facets: StartupMapFacet[];
  keyName: StartupMapFilterKey;
  note: string;
  onToggleArray: FilterPanelProps["onToggleArray"];
  title: string;
}) {
  const hasData = facets.some((facet) => facet.count > 0);

  return (
    <FilterSection kicker={hasData ? "Sourced" : "Pending"} title={title}>
      <FacetGrid
        activeValues={activeValues}
        facets={facets}
        keyName={keyName}
        onToggleArray={onToggleArray}
      />
      {!hasData ? (
        <div className="mt-2">
          <FilterNote>{note}</FilterNote>
        </div>
      ) : null}
    </FilterSection>
  );
}

function areValuesEqual(left: string[], right: string[]) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => value === right[index]);
}

function areFacetsEqual(left: StartupMapFacet[], right: StartupMapFacet[]) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((facet, index) => {
    const other = right[index];

    return (
      other?.count === facet.count &&
      other.label === facet.label &&
      other.slug === facet.slug
    );
  });
}

function FilterPanelComponent({
  cliffTuning,
  facets,
  heightMetric,
  heightScale,
  onClearFilters,
  onCliffTuningChange,
  onHeightMetricChange,
  onHeightScaleChange,
  onToggleArray,
  showMapHeightControls,
  state,
  totalCompanies,
  visibleCompanies,
}: FilterPanelProps) {
  const topCounties = facets.counties.slice(0, 6);
  const activeFilterCount = filterStateKeys.reduce(
    (count, key) => count + state[key].length,
    0,
  );

  return (
    <aside className="flex min-h-0 flex-col border-r border-white/10 bg-[#050b12]/95 max-lg:order-2 max-lg:border-b max-lg:border-r-0">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <p className="startup-kicker text-[#5f95c8]">FILTERS</p>
          <p className="startup-meta mt-1 text-[#8ecbff]">
            {visibleCompanies.toLocaleString()} /{" "}
            {totalCompanies.toLocaleString()}
          </p>
        </div>
        <SlidersHorizontal className="size-4 text-slate-400" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 max-lg:flex-none max-lg:overflow-visible">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 border border-white/10 bg-white/[0.025] px-3 py-2">
            <p className="startup-kicker text-slate-500">
              {activeFilterCount} active
            </p>
            <button
              className="startup-kicker inline-flex items-center gap-2 text-slate-500 transition hover:text-[#8ecbff] disabled:pointer-events-none disabled:opacity-40"
              disabled={activeFilterCount === 0}
              type="button"
              onClick={onClearFilters}
            >
              <RotateCcw className="size-3" />
              Reset
            </button>
          </div>

          {showMapHeightControls ? (
            <MapHeightControls
              cliffTuning={cliffTuning}
              hasFundingData={facets.funding.some((facet) => facet.count > 0)}
              hasRevenueData={facets.revenue.some((facet) => facet.count > 0)}
              metric={heightMetric}
              scale={heightScale}
              onCliffTuningChange={onCliffTuningChange}
              onMetricChange={onHeightMetricChange}
              onScaleChange={onHeightScaleChange}
            />
          ) : null}

          <FilterSection kicker="Investor Fit" title="Signals">
            <FacetGrid
              activeValues={state.signal}
              columns={1}
              facets={facets.signals}
              keyName="signal"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <FilterSection title="Headcount">
            <FacetGrid
              activeValues={state.headcount}
              facets={facets.headcounts}
              keyName="headcount"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <FilterSection title="Sector">
            <FacetGrid
              activeValues={state.sector}
              facets={facets.sectors}
              keyName="sector"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <FilterSection title="Stage">
            <FacetGrid
              activeValues={state.stage}
              facets={facets.stages}
              keyName="stage"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <FilterSection title="Lifecycle">
            <FacetGrid
              activeValues={state.lifecycle}
              facets={facets.lifecycles}
              keyName="lifecycle"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <FilterSection title="Founded">
            <FacetGrid
              activeValues={state.founded}
              facets={facets.founded}
              keyName="founded"
              onToggleArray={onToggleArray}
            />
          </FilterSection>

          <MetricFilterSection
            activeValues={state.revenue}
            facets={facets.revenue}
            keyName="revenue"
            note="Revenue filters are wired, but no sourced revenue observations are loaded yet."
            title="Revenue"
            onToggleArray={onToggleArray}
          />

          <MetricFilterSection
            activeValues={state.funding}
            facets={facets.funding}
            keyName="funding"
            note="Funding filters are wired for investor screening once enrichment data lands."
            title="Funding"
            onToggleArray={onToggleArray}
          />

          <FilterSection title="County">
            <FacetGrid
              activeValues={state.county}
              columns={1}
              facets={topCounties}
              keyName="county"
              onToggleArray={onToggleArray}
            />
          </FilterSection>
        </div>
      </div>
    </aside>
  );
}

export const FilterPanel = memo(FilterPanelComponent, (previous, next) => {
  return (
    previous.onToggleArray === next.onToggleArray &&
    previous.totalCompanies === next.totalCompanies &&
    previous.visibleCompanies === next.visibleCompanies &&
    previous.onClearFilters === next.onClearFilters &&
    previous.heightMetric === next.heightMetric &&
    previous.heightScale === next.heightScale &&
    previous.showMapHeightControls === next.showMapHeightControls &&
    previous.cliffTuning.cellSize === next.cliffTuning.cellSize &&
    previous.cliffTuning.hexRadius === next.cliffTuning.hexRadius &&
    previous.cliffTuning.markerScale === next.cliffTuning.markerScale &&
    previous.cliffTuning.towerCount === next.cliffTuning.towerCount &&
    previous.cliffTuning.verticalDamping === next.cliffTuning.verticalDamping &&
    previous.onCliffTuningChange === next.onCliffTuningChange &&
    previous.onHeightMetricChange === next.onHeightMetricChange &&
    previous.onHeightScaleChange === next.onHeightScaleChange &&
    filterStateKeys.every((key) =>
      areValuesEqual(previous.state[key], next.state[key]),
    ) &&
    areFacetsEqual(previous.facets.counties, next.facets.counties) &&
    areFacetsEqual(previous.facets.founded, next.facets.founded) &&
    areFacetsEqual(previous.facets.funding, next.facets.funding) &&
    areFacetsEqual(previous.facets.headcounts, next.facets.headcounts) &&
    areFacetsEqual(previous.facets.lifecycles, next.facets.lifecycles) &&
    areFacetsEqual(previous.facets.revenue, next.facets.revenue) &&
    areFacetsEqual(previous.facets.sectors, next.facets.sectors) &&
    areFacetsEqual(previous.facets.signals, next.facets.signals) &&
    areFacetsEqual(previous.facets.stages, next.facets.stages)
  );
});
