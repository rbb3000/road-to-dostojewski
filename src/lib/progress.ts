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

export function normalizeProgress(value: unknown): ProgressState {
  const empty = emptyProgress();
  if (!value || typeof value !== "object") return empty;
  const parsed = value as Partial<ProgressState>;
  return {
    ...empty,
    ...parsed,
    day: numberOr(parsed.day, empty.day),
    step: numberOr(parsed.step, empty.step),
    completedDays: arrayOr(parsed.completedDays, empty.completedDays),
    introduced: arrayOr(parsed.introduced, empty.introduced),
    translitOn: booleanOr(parsed.translitOn, empty.translitOn),
    showTranslit: booleanOr(parsed.showTranslit, empty.showTranslit),
    hintLevel: numberOr(parsed.hintLevel, empty.hintLevel),
    hintLog: arrayOr(parsed.hintLog, empty.hintLog),
    cards: arrayOr(parsed.cards, empty.cards),
    confusions: arrayOr(parsed.confusions, empty.confusions),
    romanUnit: typeof parsed.romanUnit === "string" ? parsed.romanUnit : empty.romanUnit,
    romanParagraphId: typeof parsed.romanParagraphId === "string" ? parsed.romanParagraphId : empty.romanParagraphId,
    originalConfirmed: arrayOr(parsed.originalConfirmed, empty.originalConfirmed),
    scenesNoted: arrayOr(parsed.scenesNoted, empty.scenesNoted),
    independentChecks: numberOr(parsed.independentChecks, empty.independentChecks),
    attempts: arrayOr(parsed.attempts, empty.attempts),
    lastAidReset: booleanOr(parsed.lastAidReset, empty.lastAidReset),
    solvedDay: parsed.solvedDay === null || typeof parsed.solvedDay === "number" ? parsed.solvedDay : empty.solvedDay,
    closeIndex: numberOr(parsed.closeIndex, empty.closeIndex),
    reviewClearedOn:
      parsed.reviewClearedOn === null || typeof parsed.reviewClearedOn === "string"
        ? parsed.reviewClearedOn
        : empty.reviewClearedOn,
  };
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep the in-memory lesson usable if the browser blocks or fills storage.
  }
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

function arrayOr<T>(value: T[] | null | undefined, fallback: T[]): T[] {
  return Array.isArray(value) ? value : fallback;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}
