import { useCallback, useMemo } from "react";
import {
  normalizeCliffTuning,
  type StartupMapCliffTuning,
} from "./map-cliff-layer";
import type { StartupMapUrlState } from "./url-state";

type SetStartupMapUrlState = (state: Partial<StartupMapUrlState>) => unknown;

type UseCliffTuningInput = {
  cellSize: number;
  hexRadius: number;
  markerScale: number;
  setUrlState: SetStartupMapUrlState;
  towerCount: number;
  verticalDamping: number;
};

export function useCliffTuning({
  cellSize,
  hexRadius,
  markerScale,
  setUrlState,
  towerCount,
  verticalDamping,
}: UseCliffTuningInput) {
  const cliffTuning = useMemo(
    () =>
      normalizeCliffTuning({
        cellSize,
        hexRadius,
        markerScale,
        towerCount,
        verticalDamping,
      }),
    [cellSize, hexRadius, markerScale, towerCount, verticalDamping],
  );

  const handleCliffTuningChange = useCallback(
    (nextTuning: Partial<StartupMapCliffTuning>) => {
      const normalized = normalizeCliffTuning({
        ...cliffTuning,
        ...nextTuning,
      });

      void setUrlState({
        cliffCellSize: normalized.cellSize,
        cliffHexRadius: normalized.hexRadius,
        cliffMarkerScale: normalized.markerScale,
        cliffTowerCount: normalized.towerCount,
        cliffVerticalDamping: normalized.verticalDamping,
      });
    },
    [cliffTuning, setUrlState],
  );

  return { cliffTuning, handleCliffTuningChange };
}
