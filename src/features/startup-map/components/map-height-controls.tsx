"use client";

import { BarChart3, Box, Layers3 } from "lucide-react";
import {
  normalizeMapHeightScale,
  startupMapHeightMetricOptions,
  startupMapHeightScale,
  type StartupMapHeightMetric,
} from "../map-visualization";

type MapHeightControlsProps = {
  hasFundingData: boolean;
  hasRevenueData: boolean;
  metric: StartupMapHeightMetric;
  scale: number;
  onMetricChange: (metric: StartupMapHeightMetric) => void;
  onScaleChange: (scale: number) => void;
};

function metricIsPending(
  metric: StartupMapHeightMetric,
  hasFundingData: boolean,
  hasRevenueData: boolean,
) {
  return (
    (metric === "funding" && !hasFundingData) ||
    (metric === "revenue" && !hasRevenueData)
  );
}

export function MapHeightControls({
  hasFundingData,
  hasRevenueData,
  metric,
  onMetricChange,
  onScaleChange,
  scale,
}: MapHeightControlsProps) {
  const normalizedScale = normalizeMapHeightScale(scale);
  const pendingMetric = metricIsPending(metric, hasFundingData, hasRevenueData);

  return (
    <section className="border border-white/10 bg-white/[0.025] p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="startup-section-title text-slate-400">Map height</p>
          <p className="startup-body-compact mt-1 text-slate-500">
            2D scan or basalt cliff investor signals.
          </p>
        </div>
        {metric === "none" ? (
          <Box className="size-4 text-slate-500" />
        ) : (
          <Layers3 className="size-4 text-[#63d2c6]" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {startupMapHeightMetricOptions.map((option) => {
          const active = metric === option.value;
          const pending = metricIsPending(
            option.value,
            hasFundingData,
            hasRevenueData,
          );

          return (
            <button
              aria-pressed={active}
              className={[
                "startup-meta min-h-9 border px-3 py-2 text-left transition",
                active
                  ? "border-[#63d2c6] bg-[#63d2c6]/16 text-[#8ff4eb]"
                  : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-[#63d2c6]/70 hover:text-white",
              ].join(" ")}
              key={option.value}
              type="button"
              onClick={() => onMetricChange(option.value)}
            >
              <span className="flex items-center justify-between gap-2">
                {option.label}
                {pending ? (
                  <span className="text-[10px] leading-none text-[#ff8a4c]">
                    PENDING
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <span className="startup-kicker flex items-center justify-between text-slate-500">
          <span className="inline-flex items-center gap-2">
            <BarChart3 className="size-3" />
            Height multiplier
          </span>
          <span className="text-[#f7c948]">{normalizedScale}x</span>
        </span>
        <input
          aria-label="Map height multiplier"
          className="mt-3 h-2 w-full cursor-pointer accent-[#f7c948]"
          disabled={metric === "none"}
          max={startupMapHeightScale.max}
          min={startupMapHeightScale.min}
          step={1}
          type="range"
          value={normalizedScale}
          onChange={(event) => onScaleChange(Number(event.currentTarget.value))}
        />
      </div>

      <p className="startup-body-compact mt-3 text-slate-500">
        Heights render as packed hex cliffs so outliers stay readable.
      </p>
      {pendingMetric ? (
        <p className="startup-body-compact mt-2 border border-[#ff8a4c]/30 bg-[#ff8a4c]/10 px-3 py-2 text-[#ffb08a]">
          This metric is wired, but no sourced observations are loaded yet.
        </p>
      ) : null}
    </section>
  );
}
