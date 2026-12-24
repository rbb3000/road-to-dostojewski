"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { emptyProgress, loadProgress, saveProgress } from "@/lib/progress";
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
      setProgressState(loadProgress());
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

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("ProgressProvider fehlt");
  return ctx;
}
