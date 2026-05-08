"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  Copy,
  FileText,
  Search,
  SunMedium,
  UserRound,
} from "lucide-react";
import { throttle, useQueryStates } from "nuqs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AddBusinessDialog } from "./add-business-dialog";
import { AdminView } from "./admin-view";
import { DeckMap, type CameraState } from "./deck-map";
import { FilterPanel } from "./filter-panel";
import { ProfilePanel } from "./profile-panel";
import { TimelineRail } from "./timeline-rail";
import { TimelineView } from "./timeline-view";
import { startupMapResponseSchema } from "../schemas";
import { startupMapUrlParsers } from "../url-state";
import type { StartupMapView } from "../types";

const viewOptions: {
  label: string;
  value: StartupMapView;
}[] = [
  { label: "Map", value: "map" },
  { label: "Timeline", value: "timeline" },
  { label: "Graph", value: "graph" },
  { label: "Profiles", value: "profiles" },
];

function ActiveNavCorners() {
  return (
    <>
      <span className="absolute left-0 top-0 size-2 border-l border-t border-[#f7c948]" />
      <span className="absolute right-0 top-0 size-2 border-r border-t border-[#f7c948]" />
      <span className="absolute bottom-0 left-0 size-2 border-b border-l border-[#f7c948]" />
      <span className="absolute bottom-0 right-0 size-2 border-b border-r border-[#f7c948]" />
    </>
  );
}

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
  });
  const companies = mapQuery.data?.companies ?? [];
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
  const initialCamera = useMemo(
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

  const handleCameraChange = useCallback(
    (camera: CameraState) => {
      void setUrlState({
        bearing: camera.bearing,
        lat: camera.lat,
        lng: camera.lng,
        pitch: camera.pitch,
        z: camera.z,
      });
    },
    [setUrlState],
  );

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

  function handleShare() {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      return undefined;
    });
  }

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
        initialCamera={initialCamera}
        selectedSlug={urlState.company}
        onCameraChange={handleCameraChange}
        onSelectCompany={handleSelectMapCompany}
      />
    );
  }

  const showMapChrome = urlState.view !== "admin";
  const showTimelineRail = urlState.view !== "admin";

  return (
    <main className="flex h-screen w-screen min-h-[760px] flex-col overflow-hidden bg-[#071015] text-slate-100 max-lg:h-auto max-lg:min-h-screen max-lg:overflow-y-auto">
      <header className="flex h-16 shrink-0 items-stretch border-b border-white/10 bg-[#050b10] max-lg:h-auto max-lg:flex-col">
        <div className="flex w-[320px] shrink-0 items-center gap-4 border-r border-white/10 px-5 max-xl:w-[260px] max-lg:w-full max-lg:border-b max-lg:border-r-0 max-lg:py-4">
          <div className="relative grid size-9 place-items-center text-[#f7c948]">
            <span className="absolute inset-0 border border-[#f7c948]/80" />
            <span className="absolute right-[-3px] top-[-3px] size-3 border-r border-t border-[#f7c948]/80" />
            <FileText className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-semibold text-white">
              STARTUP STATE
              <span className="ml-2 align-middle font-mono text-xs text-[#f7c948]">
                MAP
              </span>
            </p>
          </div>
        </div>

        <nav className="flex min-w-0 flex-1 items-center justify-center gap-3 px-5 max-lg:justify-start max-lg:overflow-x-auto max-lg:border-b max-lg:border-white/10 max-lg:py-3">
          {viewOptions.map((option) => {
            const active = urlState.view === option.value;

            return (
              <button
                className={[
                  "relative inline-flex h-11 min-w-28 items-center justify-center px-4 font-heading text-sm font-semibold uppercase transition",
                  active ? "text-[#f7c948]" : "text-slate-400 hover:text-white",
                ].join(" ")}
                key={option.value}
                type="button"
                onClick={() => void setUrlState({ view: option.value })}
              >
                {active ? <ActiveNavCorners /> : null}
                {option.label}
              </button>
            );
          })}
        </nav>

        <div className="flex w-[610px] shrink-0 items-center justify-end gap-3 px-5 max-2xl:w-[540px] max-xl:w-[440px] max-lg:w-full max-lg:justify-start max-lg:py-3">
          <label className="relative min-w-0 flex-1 max-lg:w-[calc(100%-104px)] max-lg:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input
              className="h-10 w-full border border-white/10 bg-white/[0.04] pl-10 pr-16 text-sm font-medium text-white outline-none transition placeholder:text-slate-500 focus:border-[#63d2c6]"
              placeholder="Search companies, founders, sectors"
              value={urlState.q}
              onChange={(event) =>
                void setUrlState({ company: null, q: event.target.value })
              }
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-500">
              CMD K
            </span>
          </label>
          <button
            aria-label="Theme"
            className="grid size-10 shrink-0 place-items-center border border-white/10 text-[#f7c948] transition hover:border-[#f7c948]/70 hover:bg-[#f7c948]/10 max-lg:hidden"
            title="Theme"
            type="button"
          >
            <SunMedium className="size-4" />
          </button>
          <button
            aria-label="Copy share link"
            className="grid size-10 shrink-0 place-items-center border border-white/10 text-slate-300 transition hover:border-[#63d2c6] hover:text-white"
            title={copied ? "Copied" : "Copy share link"}
            type="button"
            onClick={handleShare}
          >
            <Copy className="size-4" />
          </button>
          <button
            aria-label="Admin menu"
            className={[
              "inline-flex h-10 shrink-0 items-center justify-center gap-2 border px-3 font-mono text-xs font-semibold transition max-xl:px-2 max-lg:hidden",
              urlState.view === "admin"
                ? "border-[#f7c948]/80 text-[#f7c948]"
                : "border-white/10 text-slate-300 hover:border-white/20 hover:text-white",
            ].join(" ")}
            title="Admin menu"
            type="button"
            onClick={() => void setUrlState({ view: "admin" })}
          >
            <UserRound className="size-4" />
            <span className="max-xl:hidden">ADMIN</span>
            <ChevronDown className="size-4 text-slate-500" />
          </button>
        </div>
      </header>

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
          {showMapChrome && mapQuery.isLoading ? (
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
            timelineEvents={mapQuery.data?.timeline.events ?? []}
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
        facets={
          mapQuery.data?.facets ?? {
            counties: [],
            sectors: [],
            stages: [],
          }
        }
        open={isAddBusinessOpen}
        onClose={handleCloseAddBusiness}
      />
    </main>
  );
}
