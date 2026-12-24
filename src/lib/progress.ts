import type { Card, ProgressState } from "./types";

export const STORAGE_KEY = "karamasow-progress-v1";

export const INTERVALS = [1, 3, 7, 14, 30, 60];

export function todayIso(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function emptyProgress(): ProgressState {
  return {
    day: 1,
    step: 0,
    completedDays: [],
    introduced: [],
    translitOn: true,
    showTranslit: false,
    hintLevel: 0,
    hintLog: [],
    cards: [],
    confusions: [],
    romanUnit: "book-1-ch-1",
    romanParagraphId: null,
    originalConfirmed: [],
    scenesNoted: [],
    independentChecks: 0,
    attempts: [],
    lastAidReset: false,
    solvedDay: null,
    closeIndex: 0,
    reviewClearedOn: null,
  };
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    return { ...emptyProgress(), ...JSON.parse(raw) };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function scheduleCard(card: Card, correct: boolean, usedHelp: boolean, today = todayIso()): Card {
  if (!correct) {
    return { ...card, intervalIndex: 0, errorStreak: card.errorStreak + 1, due: addDays(today, 1) };
  }
  if (usedHelp) {
    return { ...card, errorStreak: 0, due: addDays(today, 1) };
  }
  const nextIndex = Math.min(card.intervalIndex + 1, INTERVALS.length - 1);
  const days = INTERVALS[Math.min(card.intervalIndex, INTERVALS.length - 1)];
  return { ...card, intervalIndex: nextIndex, errorStreak: 0, due: addDays(today, days) };
}
