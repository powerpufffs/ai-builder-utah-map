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
  setUrlState: SetStartupMapUrlState;
  towerCount: number;
  verticalDamping: number;
};

export function useCliffTuning({
  cellSize,
  hexRadius,
  setUrlState,
  towerCount,
  verticalDamping,
}: UseCliffTuningInput) {
  const cliffTuning = useMemo(
    () =>
      normalizeCliffTuning({
        cellSize,
        hexRadius,
        towerCount,
        verticalDamping,
      }),
    [cellSize, hexRadius, towerCount, verticalDamping],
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
        cliffTowerCount: normalized.towerCount,
        cliffVerticalDamping: normalized.verticalDamping,
      });
    },
    [cliffTuning, setUrlState],
  );

  return { cliffTuning, handleCliffTuningChange };
}
