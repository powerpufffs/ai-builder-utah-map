import { useCallback, useMemo, useState } from "react";
import {
  normalizeCliffTuning,
  startupMapCliffTuningDefaults,
  type StartupMapCliffTuning,
} from "./map-cliff-layer";

export function useCliffTuning() {
  const [rawCliffTuning, setRawCliffTuning] = useState<StartupMapCliffTuning>(
    startupMapCliffTuningDefaults,
  );
  const cliffTuning = useMemo(
    () => normalizeCliffTuning(rawCliffTuning),
    [rawCliffTuning],
  );

  const handleCliffTuningChange = useCallback(
    (nextTuning: Partial<StartupMapCliffTuning>) => {
      setRawCliffTuning((current) =>
        normalizeCliffTuning({
          ...current,
          ...nextTuning,
        }),
      );
    },
    [],
  );

  return { cliffTuning, handleCliffTuningChange };
}
