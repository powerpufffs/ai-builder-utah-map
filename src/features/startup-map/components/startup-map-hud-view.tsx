"use client";

import { ChevronDown, ChevronUp, History } from "lucide-react";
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
  copied: boolean;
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
  onShare: () => void;
  onToggleArray: (
    key: StartupMapFilterKey,
    value: string,
    activeValues: string[],
  ) => void;
  onViewChange: (view: StartupMapView) => void;
  onYearChange: (year: number) => void;
};

export function StartupMapHudView({
  children,
  addBusinessDisabled = false,
  copied,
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
  onShare,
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
  const [timelineOpen, setTimelineOpen] = useState(false);
  const handleFiltersCollapsedChange = useCallback((collapsed: boolean) => {
    setFiltersOpen(!collapsed);
  }, []);

  return (
    <main className="startup-state-shell flex h-dvh min-h-[560px] w-screen flex-col overflow-hidden bg-[#050b12] text-slate-100">
      <MapHeader
        addBusinessDisabled={addBusinessDisabled}
        className="pointer-events-auto relative z-30 shrink-0 overflow-hidden bg-[#03070d]/88 shadow-[0_8px_28px_rgb(0_0_0/18%)] backdrop-blur-xl"
        copied={copied}
        q={q}
        view={view}
        onOpenAddBusiness={onOpenAddBusiness}
        onOpenCommand={onOpenCommand}
        onOpenAdmin={onOpenAdmin}
        onShare={onShare}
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
                : timelineOpen
                  ? isFilterFocusActive
                    ? "bottom-[23rem] max-lg:h-[38dvh]"
                    : "bottom-52 max-lg:h-[38dvh]"
                  : isFilterFocusActive
                    ? "bottom-[13.5rem] max-lg:h-[38dvh]"
                    : "bottom-4 max-lg:h-[38dvh]",
            )}
          >
            <FilterPanel
              className="pointer-events-auto h-full overflow-hidden rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_12px_40px_rgb(0_0_0/22%)] backdrop-blur-xl"
              collapsed={!filtersOpen}
              collapsible
              contentClassName="max-lg:flex-1 max-lg:overflow-y-auto"
              facets={data.facets}
              state={filterState}
              totalCompanies={data.summary.totalCompanies}
              visibleCompanies={data.summary.visibleCompanies}
              onClearFilters={onClearFilters}
              onCollapsedChange={handleFiltersCollapsedChange}
              onToggleArray={onToggleArray}
            />
          </div>
        ) : null}

        {data && isFilterFocusActive ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 lg:hidden">
            <FilterResultsIsland
              companies={filteredCompanies}
              selectedSlug={selectedCompany?.slug ?? null}
              totalCompanies={data.summary.totalCompanies}
              onSelectCompany={onSelectFilterResult}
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
              isFilterFocusActive ? "max-lg:bottom-[15rem]" : "max-lg:bottom-3",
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

        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 hidden max-h-[min(42dvh,calc(100dvh-10rem))] flex-col justify-end gap-2 lg:flex">
          {data && isFilterFocusActive ? (
            <FilterResultsIsland
              className="max-h-[min(15.5rem,32dvh)] shrink-0"
              companies={filteredCompanies}
              selectedSlug={selectedCompany?.slug ?? null}
              totalCompanies={data.summary.totalCompanies}
              onSelectCompany={onSelectFilterResult}
            />
          ) : null}

          <div className="relative shrink-0">
            <button
              aria-expanded={timelineOpen}
              aria-label={timelineOpen ? "Hide timeline" : "Show timeline"}
              className={cn(
                "pointer-events-auto absolute right-0 z-10 inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#050b12]/90 px-3 text-slate-300 shadow-[0_14px_45px_rgb(0_0_0/35%)] backdrop-blur-xl transition hover:border-[#5f95c8]/70 hover:text-[#8ecbff]",
                timelineOpen ? "-top-12" : "bottom-0",
              )}
              type="button"
              onClick={() => setTimelineOpen((open) => !open)}
            >
              <History className="size-4" />
              <span className="startup-kicker">
                {timelineOpen ? "Hide timeline" : "Timeline"}
              </span>
              {timelineOpen ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronUp className="size-4" />
              )}
            </button>

            {timelineOpen ? (
              <TimelineRail
                className="pointer-events-auto overflow-hidden rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_24px_90px_rgb(0_0_0/42%)] backdrop-blur-xl"
                data={data}
                isPlaying={isPlaying}
                year={year}
                onPlayToggle={onPlayToggle}
                onYearChange={onYearChange}
              />
            ) : null}
          </div>
        </div>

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
