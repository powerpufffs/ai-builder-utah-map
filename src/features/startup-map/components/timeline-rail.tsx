"use client";

import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import type { StartupMapResponse } from "../types";

type TimelineRailProps = {
  data: StartupMapResponse | undefined;
  isPlaying: boolean;
  year: number;
  onPlayToggle: () => void;
  onYearChange: (year: number) => void;
};

function stageDistribution(data: StartupMapResponse | undefined) {
  const stages = data?.facets.stages ?? [];
  const maxCount = Math.max(...stages.map((stage) => stage.count), 1);

  return stages.map((stage) => ({
    count: stage.count,
    height: Math.max(16, Math.round((stage.count / maxCount) * 72)),
    label: stage.label,
    slug: stage.slug,
  }));
}

export function TimelineRail({
  data,
  isPlaying,
  onPlayToggle,
  onYearChange,
  year,
}: TimelineRailProps) {
  const bars = stageDistribution(data);

  return (
    <footer className="grid min-h-36 grid-cols-[220px_1fr_220px] border-t border-white/10 bg-[#071015]/95 max-lg:grid-cols-1">
      <div className="flex items-center gap-4 border-r border-white/10 px-6 max-lg:border-b max-lg:border-r-0 max-lg:py-4">
        <button
          aria-label="Jump backward"
          className="grid size-10 place-items-center border border-white/15 text-slate-300 transition hover:border-[#63d2c6] hover:text-white"
          type="button"
          onClick={() => onYearChange(Math.max(1990, year - 5))}
        >
          <SkipBack className="size-4" />
        </button>
        <button
          aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
          className="grid size-14 place-items-center rounded-full border border-[#f7c948] text-[#f7c948] transition hover:bg-[#f7c948] hover:text-[#071015]"
          type="button"
          onClick={onPlayToggle}
        >
          {isPlaying ? (
            <Pause className="size-6" />
          ) : (
            <Play className="size-6" />
          )}
        </button>
        <button
          aria-label="Jump forward"
          className="grid size-10 place-items-center border border-white/15 text-slate-300 transition hover:border-[#63d2c6] hover:text-white"
          type="button"
          onClick={() => onYearChange(Math.min(2026, year + 5))}
        >
          <SkipForward className="size-4" />
        </button>
      </div>

      <div className="min-w-0 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <p className="font-mono text-sm font-medium text-slate-100">
            {year} · {data?.summary.visibleCompanies ?? 0} visible companies
          </p>
          <p className="font-mono text-xs text-slate-500">1990 — 2026</p>
        </div>
        <div className="mt-4 flex h-20 items-end gap-1 border-b border-white/10">
          {bars.map((bar) => (
            <div
              className="min-w-8 flex-1 bg-gradient-to-t from-[#b84a2b] via-[#f7c948] to-[#63d2c6]"
              key={bar.slug}
              style={{ height: bar.height }}
              title={`${bar.label}: ${bar.count}`}
            />
          ))}
        </div>
        <input
          aria-label="Timeline year"
          className="mt-3 h-2 w-full accent-[#f7c948]"
          max={2026}
          min={1990}
          type="range"
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
        />
      </div>

      <div className="grid grid-cols-2 border-l border-white/10 max-lg:border-l-0 max-lg:border-t">
        <div className="px-5 py-5">
          <p className="text-xs text-slate-500">Coverage</p>
          <p className="mt-2 font-mono text-2xl text-[#63d2c6]">
            {data?.summary.totalCompanies ?? 0}
          </p>
        </div>
        <div className="border-l border-white/10 px-5 py-5">
          <p className="text-xs text-slate-500">Locations</p>
          <p className="mt-2 font-mono text-2xl text-[#f7c948]">
            {data?.summary.visibleLocations ?? 0}
          </p>
        </div>
      </div>
    </footer>
  );
}
