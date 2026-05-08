"use client";

import { useQuery } from "@tanstack/react-query";
import { throttle, useQueryStates } from "nuqs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AddBusinessDialog } from "./add-business-dialog";
import { AdminView } from "./admin-view";
import { DeckMap, type CameraState } from "./deck-map";
import { FilterPanel } from "./filter-panel";
import { MapHeader } from "./map-header";
import { ProfilePanel } from "./profile-panel";
import { TimelineRail } from "./timeline-rail";
import { TimelineView } from "./timeline-view";
import { startupMapResponseSchema } from "../schemas";
import { startupMapUrlParsers } from "../url-state";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupMapView,
  StartupTimelineEvent,
} from "../types";

const EMPTY_COMPANIES: StartupMapCompany[] = [];
const EMPTY_TIMELINE_EVENTS: StartupTimelineEvent[] = [];
const EMPTY_FACETS: StartupMapResponse["facets"] = {
  counties: [],
  sectors: [],
  stages: [],
};

const cameraUrlKeys = ["bearing", "lat", "lng", "pitch", "z"] as const;

function buildMapDataUrl(state: {
  county: string[];
  q: string;
  sector: string[];
  stage: string[];
}) {
  const params = new URLSearchParams();

  if (state.q) {
    params.set("q", state.q);
  }

  for (const sector of state.sector) {
    params.append("sector", sector);
  }

  for (const stage of state.stage) {
    params.append("stage", stage);
  }

  for (const county of state.county) {
    params.append("county", county);
  }

  return `/api/map/companies?${params.toString()}`;
}

async function fetchMapData(url: string) {
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Map data request failed with ${response.status}`);
  }

  return startupMapResponseSchema.parse(await response.json());
}

function toggleValue(activeValues: string[], value: string) {
  if (activeValues.includes(value)) {
    return activeValues.filter((activeValue) => activeValue !== value);
  }

  return [...activeValues, value];
}

function renderRelativeUrl(url: URL) {
  const search = url.searchParams.toString().replaceAll("%2C", ",");

  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}

function replaceCameraUrl(camera: CameraState) {
  const url = new URL(window.location.href);

  for (const key of cameraUrlKeys) {
    url.searchParams.set(key, camera[key].toString());
  }

  // Map panning is high-frequency UI state. Bypass Next/nuqs history patches so
  // the address bar stays shareable without forcing the whole app to reconcile.
  window.History.prototype.replaceState.call(
    window.history,
    window.history.state,
    "",
    renderRelativeUrl(url),
  );
}

export function StartupMapApp() {
  const [urlState, setUrlState] = useQueryStates(startupMapUrlParsers, {
    history: "replace",
    limitUrlUpdates: throttle(180),
    scroll: false,
    shallow: true,
  });
  const { bearing, county, lat, lng, pitch, q, sector, stage, z } = urlState;
  const [copied, setCopied] = useState(false);
  const [isAddBusinessOpen, setIsAddBusinessOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const apiUrl = useMemo(
    () => buildMapDataUrl({ county, q, sector, stage }),
    [county, q, sector, stage],
  );
  const mapQuery = useQuery({
    queryFn: () => fetchMapData(apiUrl),
    queryKey: ["startup-map", apiUrl],
    notifyOnChangeProps: ["data", "error", "isError", "isPending"],
    placeholderData: (previousData) => previousData,
  });
  const companies = mapQuery.data?.companies ?? EMPTY_COMPANIES;
  const selectedCompany =
    companies.find((company) => company.slug === urlState.company) ?? null;
  const filterState = useMemo(
    () => ({
      county,
      sector,
      stage,
    }),
    [county, sector, stage],
  );
  const cameraFromUrl = useMemo(
    (): CameraState => ({
      bearing,
      lat,
      lng,
      pitch,
      z,
    }),
    [bearing, lat, lng, pitch, z],
  );

  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      void setUrlState((current) => ({
        year: current.year >= 2026 ? 1990 : current.year + 1,
      }));
    }, 700);

    return () => window.clearInterval(interval);
  }, [isPlaying, setUrlState]);

  const handleToggleArray = useCallback(
    (
      key: "sector" | "stage" | "county",
      value: string,
      activeValues: string[],
    ) => {
      void setUrlState({
        [key]: toggleValue(activeValues, value),
        company: null,
      });
    },
    [setUrlState],
  );

  const handleCameraChange = useCallback((camera: CameraState) => {
    replaceCameraUrl(camera);
  }, []);

  const handleSelectCompany = useCallback(
    (companySlug: string) =>
      void setUrlState({ company: companySlug }, { history: "push" }),
    [setUrlState],
  );
  const handleSelectMapCompany = useCallback(
    (company: (typeof companies)[number]) => handleSelectCompany(company.slug),
    [handleSelectCompany],
  );

  const handleYearChange = useCallback(
    (year: number) => void setUrlState({ year }),
    [setUrlState],
  );
  const handleViewChange = useCallback(
    (view: StartupMapView) => void setUrlState({ view }),
    [setUrlState],
  );
  const handleSearchChange = useCallback(
    (query: string) => void setUrlState({ company: null, q: query }),
    [setUrlState],
  );
  const handleOpenAdmin = useCallback(
    () => void setUrlState({ view: "admin" }),
    [setUrlState],
  );

  const handlePlayToggle = useCallback(
    () => setIsPlaying((value) => !value),
    [],
  );
  const handleOpenAddBusiness = useCallback(
    () => setIsAddBusinessOpen(true),
    [],
  );
  const handleCloseAddBusiness = useCallback(
    () => setIsAddBusinessOpen(false),
    [],
  );

  const handleShare = useCallback(() => {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      return undefined;
    });
  }, []);

  function renderWorkspace() {
    if (urlState.view === "admin") {
      return <AdminView onOpenAddBusiness={handleOpenAddBusiness} />;
    }

    if (mapQuery.isError) {
      return (
        <div className="grid h-full place-items-center bg-[#071015] p-8">
          <div className="max-w-md border border-[#b84a2b]/50 bg-[#1a0d0a] p-6 text-sm text-[#ffd6c8]">
            Map data is unavailable.
          </div>
        </div>
      );
    }

    if (!mapQuery.data) {
      return <div className="h-full bg-[#071015]" />;
    }

    if (urlState.view === "timeline") {
      return (
        <TimelineView
          data={mapQuery.data}
          selectedCompany={selectedCompany ?? companies[0] ?? null}
          selectedYear={urlState.year}
          onSelectCompany={handleSelectCompany}
          onYearChange={handleYearChange}
        />
      );
    }

    return (
      <DeckMap
        companies={companies}
        initialCamera={cameraFromUrl}
        selectedSlug={urlState.company}
        onCameraChange={handleCameraChange}
        onSelectCompany={handleSelectMapCompany}
      />
    );
  }

  const showMapChrome = urlState.view !== "admin";
  const showTimelineRail = urlState.view !== "admin";

  return (
    <main className="startup-state-shell flex h-screen w-screen min-h-[760px] flex-col overflow-hidden bg-[#071015] text-slate-100 max-lg:h-auto max-lg:min-h-screen max-lg:overflow-y-auto">
      <MapHeader
        copied={copied}
        q={urlState.q}
        view={urlState.view}
        onOpenAdmin={handleOpenAdmin}
        onSearchChange={handleSearchChange}
        onShare={handleShare}
        onViewChange={handleViewChange}
      />

      <section
        className={[
          "grid min-h-0 flex-1 max-lg:flex-none max-lg:grid-cols-1",
          urlState.view === "admin"
            ? "grid-cols-1"
            : urlState.view === "timeline"
              ? "grid-cols-[320px_minmax(0,1fr)_420px] max-2xl:grid-cols-[260px_minmax(0,1fr)]"
              : "grid-cols-[320px_minmax(0,1fr)_420px] max-xl:grid-cols-[260px_minmax(0,1fr)_400px]",
        ].join(" ")}
      >
        {showMapChrome && mapQuery.data ? (
          <FilterPanel
            facets={mapQuery.data.facets}
            state={filterState}
            totalCompanies={mapQuery.data.summary.totalCompanies}
            visibleCompanies={mapQuery.data.summary.visibleCompanies}
            onToggleArray={handleToggleArray}
          />
        ) : showMapChrome ? (
          <div className="border-r border-white/10 bg-[#071015]" />
        ) : null}

        <div
          className={[
            "relative min-h-0 max-lg:order-1",
            urlState.view === "admin"
              ? "max-lg:h-auto"
              : urlState.view === "timeline"
                ? "max-lg:h-auto"
                : "max-lg:h-[520px] max-sm:h-[440px]",
          ].join(" ")}
        >
          {renderWorkspace()}
          {showMapChrome && mapQuery.isPending ? (
            <div className="absolute inset-0 grid place-items-center bg-[#071015]/80">
              <div className="border border-white/10 bg-[#071015] px-5 py-3 font-mono text-sm text-[#f7c948]">
                Loading map data
              </div>
            </div>
          ) : null}
        </div>

        {showMapChrome ? (
          <ProfilePanel
            className={
              urlState.view === "timeline" ? "max-2xl:hidden" : undefined
            }
            company={selectedCompany}
            fallbackCompany={companies[0] ?? null}
            timelineEvents={
              mapQuery.data?.timeline.events ?? EMPTY_TIMELINE_EVENTS
            }
            onAddBusiness={handleOpenAddBusiness}
          />
        ) : null}
      </section>

      {showTimelineRail ? (
        <TimelineRail
          data={mapQuery.data}
          isPlaying={isPlaying}
          year={urlState.year}
          onPlayToggle={handlePlayToggle}
          onYearChange={handleYearChange}
        />
      ) : null}
      <AddBusinessDialog
        facets={mapQuery.data?.facets ?? EMPTY_FACETS}
        open={isAddBusinessOpen}
        onClose={handleCloseAddBusiness}
      />
    </main>
  );
}
