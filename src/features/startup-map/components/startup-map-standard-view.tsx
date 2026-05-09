"use client";

import { FilterPanel } from "./filter-panel";
import { MapHeader } from "./map-header";
import { ProfilePanel } from "./profile-panel";
import { TimelineRail } from "./timeline-rail";
import type { AddBusinessDialogMode } from "./add-business-dialog";
import type { StartupMapFilterKey } from "../filter-options";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupMapView,
  StartupTimelineEvent,
} from "../types";
import type { StartupMapUrlState } from "../url-state";
import type { ReactNode } from "react";

type StartupMapStandardViewProps = {
  children: ReactNode;
  addBusinessDisabled?: boolean | undefined;
  copied: boolean;
  data: StartupMapResponse | undefined;
  filterState: Pick<StartupMapUrlState, StartupMapFilterKey>;
  isPending: boolean;
  isPlaying: boolean;
  profileAttentionKey: number;
  q: string;
  selectedCompany: StartupMapCompany | null;
  showFilterChrome: boolean;
  showProfileChrome: boolean;
  showTimelineRail: boolean;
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
  onShare: () => void;
  onToggleArray: (
    key: StartupMapFilterKey,
    value: string,
    activeValues: string[],
  ) => void;
  onViewChange: (view: StartupMapView) => void;
  onYearChange: (year: number) => void;
};

export function StartupMapStandardView({
  children,
  addBusinessDisabled = false,
  copied,
  data,
  filterState,
  isPending,
  isPlaying,
  onClearFilters,
  onCloseProfile,
  onOpenAddBusiness,
  onOpenAdmin,
  onOpenCommand,
  onOpenFocusedProfile,
  onPlayToggle,
  onShare,
  onToggleArray,
  onViewChange,
  onYearChange,
  profileAttentionKey,
  q,
  selectedCompany,
  showFilterChrome,
  showProfileChrome,
  showTimelineRail,
  timelineEvents,
  view,
  year,
}: StartupMapStandardViewProps) {
  return (
    <main className="startup-state-shell flex h-screen w-screen min-h-[760px] flex-col overflow-hidden bg-[#050b12] text-slate-100 max-lg:h-auto max-lg:min-h-screen max-lg:overflow-y-auto">
      <MapHeader
        addBusinessDisabled={addBusinessDisabled}
        copied={copied}
        q={q}
        view={view}
        onOpenAddBusiness={onOpenAddBusiness}
        onOpenCommand={onOpenCommand}
        onOpenAdmin={onOpenAdmin}
        onShare={onShare}
        onViewChange={onViewChange}
      />
      <section
        className={[
          "grid min-h-0 flex-1 max-lg:flex-none max-lg:grid-cols-1",
          view === "admin"
            ? "grid-cols-1"
            : view === "resources"
              ? "grid-cols-1"
              : view === "timeline"
                ? "grid-cols-[320px_minmax(0,1fr)_420px] max-2xl:grid-cols-[260px_minmax(0,1fr)]"
                : "grid-cols-[320px_minmax(0,1fr)_420px] max-xl:grid-cols-[260px_minmax(0,1fr)_400px]",
        ].join(" ")}
      >
        {showFilterChrome && data ? (
          <FilterPanel
            facets={data.facets}
            state={filterState}
            totalCompanies={data.summary.totalCompanies}
            visibleCompanies={data.summary.visibleCompanies}
            onClearFilters={onClearFilters}
            onToggleArray={onToggleArray}
          />
        ) : showFilterChrome ? (
          <div className="border-r border-white/10 bg-[#050b12]" />
        ) : null}
        <div
          className={[
            "relative min-h-0 max-lg:order-1",
            view === "admin"
              ? "max-lg:h-auto"
              : view === "timeline"
                ? "max-lg:h-auto"
                : "max-lg:h-[520px] max-sm:h-[440px]",
          ].join(" ")}
        >
          {children}
          {showProfileChrome && isPending ? (
            <div className="absolute inset-0 grid place-items-center bg-[#050b12]/80">
              <div className="border border-white/10 bg-[#050b12] px-5 py-3 font-mono text-sm text-[#8ecbff]">
                Loading map data
              </div>
            </div>
          ) : null}
        </div>
        {showProfileChrome ? (
          <ProfilePanel
            className={view === "timeline" ? "max-2xl:hidden" : undefined}
            company={selectedCompany}
            fallbackCompany={data?.companies[0] ?? null}
            attentionKey={profileAttentionKey}
            submissionFormReady={!addBusinessDisabled}
            timelineEvents={timelineEvents}
            onAddBusiness={onOpenAddBusiness}
            onClose={onCloseProfile}
            onOpenFocusedProfile={onOpenFocusedProfile}
          />
        ) : null}
      </section>
      {showTimelineRail ? (
        <TimelineRail
          data={data}
          isPlaying={isPlaying}
          year={year}
          onPlayToggle={onPlayToggle}
          onYearChange={onYearChange}
        />
      ) : null}
    </main>
  );
}
