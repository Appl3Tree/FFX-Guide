import { useCallback, useEffect, useState } from 'react';
import {
  isPlaystyleMode,
  loadCompanionState,
  sanitizeCompanionText,
  subscribeCompanion,
  updateCompanion,
} from '../lib/companionStorage';
import type { CompanionState, PlaystyleMode } from '../types/guide';

function companionStatesEqual(a: CompanionState, b: CompanionState): boolean {
  return (
    a.playstyle === b.playstyle &&
    a.focusMode === b.focusMode &&
    a.currentLabel === b.currentLabel &&
    a.nextCutoff === b.nextCutoff &&
    a.updatedAt === b.updatedAt
  );
}

export function useCompanion(): {
  companion: CompanionState;
  setPlaystyle: (mode: PlaystyleMode) => void;
  toggleFocusMode: () => void;
  publishTelemetry: (currentLabel: string, nextCutoff: string) => void;
} {
  const [companion, setCompanion] = useState<CompanionState>(() =>
    loadCompanionState(),
  );

  useEffect(() => {
    const syncFromStore = () => {
      const next = loadCompanionState();
      setCompanion((prev) => (companionStatesEqual(prev, next) ? prev : next));
    };

    syncFromStore();
    return subscribeCompanion(syncFromStore);
  }, []);

  const setPlaystyle = useCallback((mode: PlaystyleMode) => {
    if (!isPlaystyleMode(mode)) return;
    updateCompanion({ playstyle: mode });
  }, []);

  const toggleFocusMode = useCallback(() => {
    const current = loadCompanionState();
    updateCompanion({ focusMode: !current.focusMode });
  }, []);

  const publishTelemetry = useCallback(
    (currentLabel: string, nextCutoff: string) => {
      const cleanLabel = sanitizeCompanionText(currentLabel);
      const cleanCutoff = sanitizeCompanionText(nextCutoff);
      const current = loadCompanionState();
      if (
        current.currentLabel === cleanLabel &&
        current.nextCutoff === cleanCutoff
      ) {
        return;
      }
      updateCompanion({
        currentLabel: cleanLabel,
        nextCutoff: cleanCutoff,
      });
    },
    [],
  );

  return {
    companion,
    setPlaystyle,
    toggleFocusMode,
    publishTelemetry,
  };
}
