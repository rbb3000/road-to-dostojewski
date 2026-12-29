"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { emptyProgress, loadProgress, phoneticsOn, replayProgress, saveProgress, withPhonetics, withWordGloss, wordGlossOn } from "@/lib/progress";
import type { ProgressState } from "@/lib/types";

type Ctx = {
  progress: ProgressState;
  setProgress: (update: (prev: ProgressState) => ProgressState) => void;
  ready: boolean;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgressState] = useState<ProgressState>(emptyProgress);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const loaded = loadProgress();
      setProgressState(loaded.day < 1 ? { ...loaded, day: 1, step: 0 } : loaded);
    } catch {
      setProgressState(emptyProgress());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveProgress(progress);
  }, [progress, ready]);

  const setProgress = useCallback((update: (prev: ProgressState) => ProgressState) => {
    setProgressState((prev) => update(prev));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      progress,
      ready,
      setProgress,
    }),
    [progress, ready, setProgress],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function ReplayProgressProvider({ day, children }: { day: number; children: React.ReactNode }) {
  const saved = useProgress();
  const [progress, setProgressState] = useState<ProgressState>(() => replayProgress(saved.progress, day));

  const setProgress = useCallback((update: (prev: ProgressState) => ProgressState) => {
    setProgressState((prev) => {
      const next = update(prev);
      if (phoneticsOn(next) !== phoneticsOn(prev)) {
        saved.setProgress((current) => withPhonetics(current, phoneticsOn(next)));
      }
      if (wordGlossOn(next) !== wordGlossOn(prev)) {
        saved.setProgress((current) => withWordGloss(current, wordGlossOn(next)));
      }
      return next;
    });
  }, [saved]);

  const value = useMemo<Ctx>(
    () => ({
      progress,
      ready: saved.ready,
      setProgress,
    }),
    [progress, saved.ready, setProgress],
  );

  if (!saved.ready) return <p className="muted">Laden …</p>;
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("ProgressProvider fehlt");
  return ctx;
}
