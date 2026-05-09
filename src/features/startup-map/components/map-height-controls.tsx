"use client";

import { BarChart3, Box, Layers3 } from "lucide-react";
import {
  normalizeCliffTuning,
  startupMapCliffTuningRanges,
  type StartupMapCliffTuning,
} from "../map-cliff-layer";
import {
  normalizeMapHeightScale,
  startupMapHeightMetricOptions,
  startupMapHeightScale,
  type StartupMapHeightMetric,
} from "../map-visualization";

type MapHeightControlsProps = {
  hasFundingData: boolean;
  hasRevenueData: boolean;
  cliffTuning: StartupMapCliffTuning;
  metric: StartupMapHeightMetric;
  scale: number;
  onCliffTuningChange: (tuning: Partial<StartupMapCliffTuning>) => void;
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
  cliffTuning,
  hasFundingData,
  hasRevenueData,
  metric,
  onCliffTuningChange,
  onMetricChange,
  onScaleChange,
  scale,
}: MapHeightControlsProps) {
  const normalizedCliffTuning = normalizeCliffTuning(cliffTuning);
  const normalizedScale = normalizeMapHeightScale(scale);
  const pendingMetric = metricIsPending(metric, hasFundingData, hasRevenueData);
  const tuningDisabled = metric === "none";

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
          <Layers3 className="size-4 text-[#5f95c8]" />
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
                  ? "border-[#5f95c8] bg-[#5f95c8]/16 text-[#d7ecff]"
                  : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-[#5f95c8]/70 hover:text-white",
              ].join(" ")}
              key={option.value}
              type="button"
              onClick={() => onMetricChange(option.value)}
            >
              <span className="flex items-center justify-between gap-2">
                {option.label}
                {pending ? (
                  <span className="text-[10px] leading-none text-[#a9bed3]">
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
          <span className="text-[#8ecbff]">{normalizedScale}x</span>
        </span>
        <input
          aria-label="Map height multiplier"
          className="mt-3 h-2 w-full cursor-pointer accent-[#8ecbff]"
          disabled={tuningDisabled}
          max={startupMapHeightScale.max}
          min={startupMapHeightScale.min}
          step={1}
          type="range"
          value={normalizedScale}
          onChange={(event) => onScaleChange(Number(event.currentTarget.value))}
        />
      </div>

      <div className="mt-4 border-t border-white/10 pt-4">
        <p className="startup-kicker text-[#a9bed3]">Temporary visual tuning</p>
        <div className="mt-3 space-y-4">
          <TuningSlider
            disabled={tuningDisabled}
            label="Tower count"
            max={startupMapCliffTuningRanges.towerCount.max}
            min={startupMapCliffTuningRanges.towerCount.min}
            step={startupMapCliffTuningRanges.towerCount.step}
            value={normalizedCliffTuning.towerCount}
            valueLabel={normalizedCliffTuning.towerCount.toString()}
            onChange={(towerCount) => onCliffTuningChange({ towerCount })}
          />
          <TuningSlider
            disabled={tuningDisabled}
            label="Hex size"
            max={startupMapCliffTuningRanges.hexRadius.max}
            min={startupMapCliffTuningRanges.hexRadius.min}
            step={startupMapCliffTuningRanges.hexRadius.step}
            value={normalizedCliffTuning.hexRadius}
            valueLabel={`${normalizedCliffTuning.hexRadius.toFixed(2)}x`}
            onChange={(hexRadius) => onCliffTuningChange({ hexRadius })}
          />
          <TuningSlider
            disabled={tuningDisabled}
            label="Cell size"
            max={startupMapCliffTuningRanges.cellSize.max}
            min={startupMapCliffTuningRanges.cellSize.min}
            step={startupMapCliffTuningRanges.cellSize.step}
            value={normalizedCliffTuning.cellSize}
            valueLabel={`${normalizedCliffTuning.cellSize}m`}
            onChange={(cellSize) => onCliffTuningChange({ cellSize })}
          />
          <TuningSlider
            disabled={false}
            label="Circle size"
            max={startupMapCliffTuningRanges.markerScale.max}
            min={startupMapCliffTuningRanges.markerScale.min}
            step={startupMapCliffTuningRanges.markerScale.step}
            value={normalizedCliffTuning.markerScale}
            valueLabel={`${normalizedCliffTuning.markerScale.toFixed(2)}x`}
            onChange={(markerScale) => onCliffTuningChange({ markerScale })}
          />
          <TuningSlider
            disabled={tuningDisabled}
            label="Vertical squash"
            max={startupMapCliffTuningRanges.verticalDamping.max}
            min={startupMapCliffTuningRanges.verticalDamping.min}
            step={startupMapCliffTuningRanges.verticalDamping.step}
            value={normalizedCliffTuning.verticalDamping}
            valueLabel={`${normalizedCliffTuning.verticalDamping.toFixed(2)}x`}
            onChange={(verticalDamping) =>
              onCliffTuningChange({ verticalDamping })
            }
          />
        </div>
      </div>

      <p className="startup-body-compact mt-3 text-slate-500">
        Heights render as packed hex cliffs so outliers stay readable.
      </p>
      {pendingMetric ? (
        <p className="startup-body-compact mt-2 border border-[#a9bed3]/30 bg-[#a9bed3]/10 px-3 py-2 text-[#d8e8f7]">
          This metric is wired, but no sourced observations are loaded yet.
        </p>
      ) : null}
    </section>
  );
}

function TuningSlider({
  disabled,
  label,
  max,
  min,
  onChange,
  step,
  value,
  valueLabel,
}: {
  disabled: boolean;
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
  valueLabel: string;
}) {
  return (
    <div>
      <span className="startup-kicker flex items-center justify-between text-slate-500">
        <span>{label}</span>
        <span className="text-[#8ecbff]">{valueLabel}</span>
      </span>
      <input
        aria-label={label}
        className="mt-2 h-2 w-full cursor-pointer accent-[#5f95c8]"
        disabled={disabled}
        max={max}
        min={min}
        step={step}
        type="range"
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
    </div>
  );
}
