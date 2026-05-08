"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Copy,
  Database,
  GitBranch,
  MapIcon,
  Network,
  Search,
  SunMedium,
} from "lucide-react";
import { throttle, useQueryStates } from "nuqs";
import { useEffect, useMemo, useState } from "react";
import { DeckMap, type CameraState } from "./deck-map";
import { FilterPanel } from "./filter-panel";
import { ProfilePanel } from "./profile-panel";
import { TimelineRail } from "./timeline-rail";
import { startupMapResponseSchema } from "../schemas";
import { startupMapUrlParsers } from "../url-state";
import type { StartupMapView } from "../types";

const viewOptions: {
  icon: typeof MapIcon;
  label: string;
  value: StartupMapView;
}[] = [
  { icon: MapIcon, label: "Map", value: "map" },
  { icon: GitBranch, label: "Timeline", value: "timeline" },
  { icon: Network, label: "Graph", value: "graph" },
];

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
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const apiUrl = useMemo(() => buildMapDataUrl(urlState), [urlState]);
  const mapQuery = useQuery({
    queryFn: () => fetchMapData(apiUrl),
    queryKey: ["startup-map", apiUrl],
  });
  const companies = mapQuery.data?.companies ?? [];
  const selectedCompany =
    companies.find((company) => company.slug === urlState.company) ?? null;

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

  function handleToggleArray(
    key: "sector" | "stage" | "county",
    value: string,
    activeValues: string[],
  ) {
    void setUrlState({
      [key]: toggleValue(activeValues, value),
      company: null,
    });
  }

  function handleCameraChange(camera: CameraState) {
    void setUrlState({
      bearing: camera.bearing,
      lat: camera.lat,
      lng: camera.lng,
      pitch: camera.pitch,
      z: camera.z,
    });
  }

  function handleShare() {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      return undefined;
    });
  }

  return (
    <main className="flex h-screen min-h-[760px] flex-col overflow-hidden bg-[#071015] text-slate-100 max-lg:h-auto max-lg:min-h-screen max-lg:overflow-y-auto">
      <header className="grid h-16 shrink-0 grid-cols-[320px_1fr_420px] border-b border-white/10 bg-[#050b10] max-xl:grid-cols-[260px_1fr_320px] max-lg:grid-cols-1 max-lg:h-auto">
        <div className="flex items-center gap-4 border-r border-white/10 px-5 max-lg:border-b max-lg:border-r-0 max-lg:py-4">
          <div className="grid size-9 place-items-center border border-[#f7c948] text-[#f7c948]">
            <Database className="size-5" />
          </div>
          <div>
            <p className="font-heading text-lg font-semibold text-white">
              STARTUP STATE
            </p>
            <p className="font-mono text-xs text-[#f7c948]">UTAH MAP</p>
          </div>
        </div>

        <nav className="flex items-center justify-center gap-2 px-5 max-lg:justify-start max-lg:overflow-x-auto max-lg:border-b max-lg:border-white/10 max-lg:py-3">
          {viewOptions.map((option) => {
            const Icon = option.icon;
            const active = urlState.view === option.value;

            return (
              <button
                className={[
                  "inline-flex h-10 min-w-28 items-center justify-center gap-2 border px-4 font-heading text-sm font-semibold transition",
                  active
                    ? "border-[#f7c948] text-[#f7c948]"
                    : "border-transparent text-slate-400 hover:border-white/15 hover:text-white",
                ].join(" ")}
                key={option.value}
                type="button"
                onClick={() => void setUrlState({ view: option.value })}
              >
                <Icon className="size-4" />
                {option.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 px-5 max-lg:py-3">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input
              className="h-10 w-full border border-white/10 bg-white/[0.04] pl-10 pr-3 text-sm font-medium text-white outline-none transition placeholder:text-slate-500 focus:border-[#63d2c6]"
              placeholder="Search companies, sectors, cities"
              value={urlState.q}
              onChange={(event) =>
                void setUrlState({ company: null, q: event.target.value })
              }
            />
          </label>
          <button
            aria-label="Copy share link"
            className="grid size-10 place-items-center border border-white/10 text-slate-300 transition hover:border-[#63d2c6] hover:text-white"
            title={copied ? "Copied" : "Copy share link"}
            type="button"
            onClick={handleShare}
          >
            <Copy className="size-4" />
          </button>
          <button
            aria-label="Theme"
            className="grid size-10 place-items-center border border-[#f7c948]/50 text-[#f7c948]"
            title="Theme"
            type="button"
          >
            <SunMedium className="size-4" />
          </button>
        </div>
      </header>

      <section className="grid min-h-0 flex-1 grid-cols-[320px_minmax(0,1fr)_420px] max-xl:grid-cols-[260px_minmax(0,1fr)_340px] max-lg:flex-none max-lg:grid-cols-1">
        {mapQuery.data ? (
          <FilterPanel
            facets={mapQuery.data.facets}
            state={urlState}
            totalCompanies={mapQuery.data.summary.totalCompanies}
            visibleCompanies={mapQuery.data.summary.visibleCompanies}
            onToggleArray={handleToggleArray}
          />
        ) : (
          <div className="border-r border-white/10 bg-[#071015]" />
        )}

        <div className="relative min-h-0 max-lg:order-1 max-lg:h-[520px] max-sm:h-[440px]">
          {mapQuery.isError ? (
            <div className="grid h-full place-items-center bg-[#071015] p-8">
              <div className="max-w-md border border-[#b84a2b]/50 bg-[#1a0d0a] p-6 text-sm text-[#ffd6c8]">
                Map data is unavailable.
              </div>
            </div>
          ) : (
            <DeckMap
              companies={companies}
              selectedSlug={urlState.company}
              urlState={urlState}
              onCameraChange={handleCameraChange}
              onSelectCompany={(company) =>
                void setUrlState({ company: company.slug }, { history: "push" })
              }
            />
          )}
          {mapQuery.isLoading ? (
            <div className="absolute inset-0 grid place-items-center bg-[#071015]/80">
              <div className="border border-white/10 bg-[#071015] px-5 py-3 font-mono text-sm text-[#f7c948]">
                Loading map data
              </div>
            </div>
          ) : null}
        </div>

        <ProfilePanel
          company={selectedCompany}
          fallbackCompany={companies[0] ?? null}
        />
      </section>

      <TimelineRail
        data={mapQuery.data}
        isPlaying={isPlaying}
        year={urlState.year}
        onPlayToggle={() => setIsPlaying((value) => !value)}
        onYearChange={(year) => void setUrlState({ year })}
      />
    </main>
  );
}
