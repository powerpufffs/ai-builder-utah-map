"use client";

import {
  BriefcaseBusiness,
  ChevronDown,
  ChevronUp,
  DollarSign,
  History,
} from "lucide-react";
import { FilterPanel } from "./filter-panel";
import { FilterResultsIsland } from "./filter-results-island";
import { MapHeader } from "./map-header";
import { ProfilePanel } from "./profile-panel";
import { TimelineRail } from "./timeline-rail";
import { cn } from "@/lib/utils";
import type { AddBusinessDialogMode } from "./add-business-dialog";
import type { StartupMapFilterKey } from "../filter-options";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupTimelineEvent,
  StartupMapView,
} from "../types";
import type { StartupMapUrlState } from "../url-state";
import type { ReactNode } from "react";
import { useCallback, useState } from "react";

type StartupMapHudViewProps = {
  children: ReactNode;
  addBusinessDisabled?: boolean | undefined;
  mapHeightChrome?: ReactNode;
  data: StartupMapResponse | undefined;
  filterState: Pick<StartupMapUrlState, StartupMapFilterKey>;
  filteredCompanies: StartupMapCompany[];
  isFilterFocusActive: boolean;
  isPending: boolean;
  isPlaying: boolean;
  profileAttentionKey: number;
  q: string;
  selectedCompany: StartupMapCompany | null;
  timelineEvents: StartupTimelineEvent[];
  view: StartupMapView;
  year: number;
  onClearFilters: () => void;
  onCloseProfile: () => void;
  onOpenAddBusiness: (
    company?: StartupMapCompany,
    mode?: AddBusinessDialogMode,
  ) => void;
  onOpenAdmin: () => void;
  onOpenCommand: () => void;
  onOpenFocusedProfile: (companySlug: string) => void;
  onPlayToggle: () => void;
  onSelectFilterResult: (companySlug: string) => void;
  onToggleArray: (
    key: StartupMapFilterKey,
    value: string,
    activeValues: string[],
  ) => void;
  onViewChange: (view: StartupMapView) => void;
  onYearChange: (year: number) => void;
};

function MapSignalLegend() {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#050b12]/90 px-3 py-2 shadow-[0_14px_45px_rgb(0_0_0/35%)] backdrop-blur-xl">
      <span className="startup-kicker text-slate-400">Signals</span>
      <span className="flex items-center gap-1.5 rounded-full border border-[#00d884]/45 bg-[#00d884]/18 px-2 py-1 text-[0.64rem] font-black uppercase tracking-[0.08em] text-[#8cffc9]">
        <BriefcaseBusiness aria-hidden className="size-3" />
        Hiring
      </span>
      <span className="flex items-center gap-1.5 rounded-full border border-[#ffb31a]/55 bg-[#ffb31a]/18 px-2 py-1 text-[0.64rem] font-black uppercase tracking-[0.08em] text-[#ffd177]">
        <DollarSign aria-hidden className="size-3" />
        Raising
      </span>
    </div>
  );
}

export function StartupMapHudView({
  children,
  addBusinessDisabled = false,
  data,
  mapHeightChrome,
  filterState,
  filteredCompanies,
  isFilterFocusActive,
  isPending,
  isPlaying,
  onClearFilters,
  onCloseProfile,
  onOpenAddBusiness,
  onOpenAdmin,
  onOpenCommand,
  onOpenFocusedProfile,
  onPlayToggle,
  onSelectFilterResult,
  onToggleArray,
  onViewChange,
  onYearChange,
  profileAttentionKey,
  q,
  selectedCompany,
  timelineEvents,
  view,
  year,
}: StartupMapHudViewProps) {
  const [filtersOpen, setFiltersOpen] = useState(true);
  const timelineMode = view === "timeline";
  const handleFiltersCollapsedChange = useCallback((collapsed: boolean) => {
    setFiltersOpen(!collapsed);
  }, []);

  return (
    <main className="startup-state-shell flex h-dvh min-h-[560px] w-screen flex-col overflow-hidden bg-[#050b12] text-slate-100">
      <MapHeader
        addBusinessDisabled={addBusinessDisabled}
        className="pointer-events-auto relative z-30 shrink-0 overflow-hidden bg-[#03070d]/88 shadow-[0_8px_28px_rgb(0_0_0/18%)] backdrop-blur-xl"
        q={q}
        view={view}
        onOpenAddBusiness={onOpenAddBusiness}
        onOpenCommand={onOpenCommand}
        onOpenAdmin={onOpenAdmin}
        onViewChange={onViewChange}
      />

      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0">{children}</div>

        {data ? (
          <div
            className={cn(
              "pointer-events-none absolute left-4 top-4 z-20 w-[340px] transition-[height,width,bottom] duration-200 max-xl:w-[300px] max-lg:inset-x-3 max-lg:bottom-auto max-lg:top-4 max-lg:w-auto max-lg:max-w-none",
              !filtersOpen
                ? "h-auto w-[230px] max-xl:w-[220px] max-lg:h-auto"
                : "bottom-4 max-lg:h-[38dvh]",
            )}
          >
            <FilterPanel
              className="pointer-events-auto h-full overflow-hidden rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_12px_40px_rgb(0_0_0/22%)] backdrop-blur-xl"
              collapsed={!filtersOpen}
              collapsible
              contentClassName="max-lg:flex-1 max-lg:overflow-y-auto"
              facets={data.facets}
              footer={
                isFilterFocusActive ? (
                  <FilterResultsIsland
                    className="h-full"
                    companies={filteredCompanies}
                    selectedSlug={selectedCompany?.slug ?? null}
                    totalCompanies={data.summary.totalCompanies}
                    onSelectCompany={onSelectFilterResult}
                  />
                ) : null
              }
              state={filterState}
              totalCompanies={data.summary.totalCompanies}
              visibleCompanies={data.summary.visibleCompanies}
              onClearFilters={onClearFilters}
              onCollapsedChange={handleFiltersCollapsedChange}
              onToggleArray={onToggleArray}
            />
          </div>
        ) : null}

        {data && mapHeightChrome ? (
          <div
            className={cn(
              "pointer-events-none absolute top-12 z-[21] w-[300px] max-h-[min(520px,calc(100dvh-8rem))] overflow-y-auto max-xl:top-11 max-xl:w-[280px] max-lg:right-3 max-lg:top-4 max-lg:w-[min(280px,calc(100vw-1.5rem))]",
              selectedCompany
                ? "right-[calc(1rem+360px+0.75rem)] max-xl:right-[calc(1rem+340px+0.75rem)] max-lg:right-3"
                : "right-4 max-xl:right-3",
            )}
          >
            <div className="pointer-events-auto rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_24px_80px_rgb(0_0_0_/_42%)] backdrop-blur-xl">
              {mapHeightChrome}
            </div>
          </div>
        ) : null}

        {selectedCompany ? (
          <div
            className={cn(
              "pointer-events-none absolute right-4 top-4 z-20 w-[360px] max-xl:w-[340px] max-lg:inset-x-3 max-lg:top-auto max-lg:w-auto",
              "max-lg:bottom-3",
            )}
          >
            <ProfilePanel
              className="pointer-events-auto rounded-lg border border-white/15 bg-[#050b12]/90 shadow-[0_24px_80px_rgb(0_0_0_/_44%)] backdrop-blur-xl"
              company={selectedCompany}
              compact
              contentClassName="max-lg:flex-1 max-lg:overflow-y-auto"
              fallbackCompany={null}
              submissionFormReady={!addBusinessDisabled}
              attentionKey={profileAttentionKey}
              timelineEvents={timelineEvents}
              onAddBusiness={onOpenAddBusiness}
              onClose={onCloseProfile}
              onOpenFocusedProfile={onOpenFocusedProfile}
            />
          </div>
        ) : null}

        {data && timelineMode ? (
          <div
            className={cn(
              "pointer-events-none absolute bottom-16 left-[calc(1rem+340px+0.75rem)] z-20 hidden max-h-[min(42dvh,calc(100dvh-10rem))] max-xl:left-[calc(0.75rem+300px+0.75rem)] lg:block",
              selectedCompany
                ? "right-[calc(1rem+360px+0.75rem)] max-xl:right-[calc(0.75rem+340px+0.75rem)]"
                : "right-4 max-xl:right-3",
            )}
          >
            <TimelineRail
              className="pointer-events-auto overflow-hidden rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_24px_90px_rgb(0_0_0/42%)] backdrop-blur-xl"
              data={data}
              isPlaying={isPlaying}
              variant="dock"
              year={year}
              onPlayToggle={onPlayToggle}
              onYearChange={onYearChange}
            />
          </div>
        ) : null}

        {data ? (
          <div className="pointer-events-auto absolute bottom-4 left-[calc(1rem+340px+0.75rem)] z-30 hidden max-xl:left-[calc(0.75rem+300px+0.75rem)] lg:block">
            <MapSignalLegend />
          </div>
        ) : null}

        <button
          aria-expanded={timelineMode}
          aria-label={timelineMode ? "Exit timeline" : "Show timeline"}
          className="pointer-events-auto absolute bottom-4 right-4 z-30 hidden h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#050b12]/90 px-3 text-slate-300 shadow-[0_14px_45px_rgb(0_0_0/35%)] backdrop-blur-xl transition hover:border-[#5f95c8]/70 hover:text-[#8ecbff] lg:inline-flex"
          type="button"
          onClick={() => onViewChange(timelineMode ? "map" : "timeline")}
        >
          <History className="size-4" />
          <span className="startup-kicker">
            {timelineMode ? "Exit timeline" : "Timeline"}
          </span>
          {timelineMode ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronUp className="size-4" />
          )}
        </button>

        {isPending ? (
          <div className="absolute inset-0 z-10 grid place-items-center bg-[#050b12]/50">
            <div className="border border-white/10 bg-[#050b12] px-5 py-3 font-mono text-sm text-[#8ecbff]">
              Loading map data
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
