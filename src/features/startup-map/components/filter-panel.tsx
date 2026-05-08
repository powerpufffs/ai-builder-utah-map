"use client";

import { SlidersHorizontal } from "lucide-react";
import { memo } from "react";
import type { StartupMapFacet } from "../types";
import type { StartupMapUrlState } from "../url-state";

type FilterPanelState = Pick<StartupMapUrlState, "county" | "sector" | "stage">;

type FilterPanelProps = {
  facets: {
    counties: StartupMapFacet[];
    sectors: StartupMapFacet[];
    stages: StartupMapFacet[];
  };
  state: FilterPanelState;
  totalCompanies: number;
  visibleCompanies: number;
  onToggleArray: (
    key: "sector" | "stage" | "county",
    value: string,
    activeValues: string[],
  ) => void;
};

function FilterButton({
  active,
  count,
  label,
  onClick,
}: {
  active: boolean;
  count: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "flex min-h-9 items-center justify-between border px-3 py-2 text-left text-xs font-medium transition",
        "w-full gap-3",
        active
          ? "border-[#f7c948] bg-[#f7c948] text-[#071015]"
          : "border-white/10 bg-white/[0.035] text-slate-300 hover:border-[#63d2c6]/70 hover:text-white",
      ].join(" ")}
      type="button"
      onClick={onClick}
    >
      <span className="truncate">{label}</span>
      <span className={active ? "text-[#071015]/70" : "text-slate-500"}>
        {count}
      </span>
    </button>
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
  facets,
  onToggleArray,
  state,
  totalCompanies,
  visibleCompanies,
}: FilterPanelProps) {
  const topCounties = facets.counties.slice(0, 6);

  return (
    <aside className="flex min-h-0 flex-col border-r border-white/10 bg-[#071015]/95 max-lg:order-2 max-lg:border-b max-lg:border-r-0">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <p className="font-mono text-xs font-semibold text-[#63d2c6]">
            FILTERS
          </p>
          <p className="mt-1 font-mono text-sm text-[#f7c948]">
            {visibleCompanies.toLocaleString()} /{" "}
            {totalCompanies.toLocaleString()}
          </p>
        </div>
        <SlidersHorizontal className="size-4 text-slate-400" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 max-lg:flex-none max-lg:overflow-visible">
        <div className="space-y-7">
          <section>
            <p className="mb-3 font-heading text-sm font-semibold text-slate-400">
              Sector
            </p>
            <div className="grid grid-cols-2 gap-2">
              {facets.sectors.map((sector) => (
                <FilterButton
                  active={state.sector.includes(sector.slug)}
                  count={sector.count}
                  key={sector.slug}
                  label={sector.label}
                  onClick={() =>
                    onToggleArray("sector", sector.slug, state.sector)
                  }
                />
              ))}
            </div>
          </section>

          <section>
            <p className="mb-3 font-heading text-sm font-semibold text-slate-400">
              Stage
            </p>
            <div className="grid grid-cols-2 gap-2">
              {facets.stages.map((stage) => (
                <FilterButton
                  active={state.stage.includes(stage.slug)}
                  count={stage.count}
                  key={stage.slug}
                  label={stage.label}
                  onClick={() =>
                    onToggleArray("stage", stage.slug, state.stage)
                  }
                />
              ))}
            </div>
          </section>

          <section>
            <p className="mb-3 font-heading text-sm font-semibold text-slate-400">
              County
            </p>
            <div className="space-y-2">
              {topCounties.map((county) => (
                <FilterButton
                  active={state.county.includes(county.slug)}
                  count={county.count}
                  key={county.slug}
                  label={county.label}
                  onClick={() =>
                    onToggleArray("county", county.slug, state.county)
                  }
                />
              ))}
            </div>
          </section>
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
    areValuesEqual(previous.state.county, next.state.county) &&
    areValuesEqual(previous.state.sector, next.state.sector) &&
    areValuesEqual(previous.state.stage, next.state.stage) &&
    areFacetsEqual(previous.facets.counties, next.facets.counties) &&
    areFacetsEqual(previous.facets.sectors, next.facets.sectors) &&
    areFacetsEqual(previous.facets.stages, next.facets.stages)
  );
});
