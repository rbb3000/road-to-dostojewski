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
    translitOn: false,
    showTranslit: false,
    wordGlossOn: false,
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
    practiceIndex: 0,
    reviewOrder: [],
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
    translitOn: phoneticsFromSaved(parsed, empty.translitOn),
    showTranslit: phoneticsFromSaved(parsed, empty.showTranslit),
    wordGlossOn: booleanOr(parsed.wordGlossOn, empty.wordGlossOn),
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
    practiceIndex: numberOr(parsed.practiceIndex, empty.practiceIndex),
    reviewOrder: indexListOr(parsed.reviewOrder, empty.reviewOrder),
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

export function replayProgress(progress: ProgressState, day: number, today = todayIso()): ProgressState {
  return {
    ...progress,
    day,
    step: 0,
    showTranslit: progress.showTranslit,
    translitOn: progress.translitOn,
    wordGlossOn: progress.wordGlossOn,
    solvedDay: null,
    closeIndex: 0,
    practiceIndex: 0,
    reviewOrder: [],
    reviewClearedOn: today,
    completedDays: [...progress.completedDays],
    introduced: [...progress.introduced],
    cards: progress.cards.map((card) => ({ ...card })),
    confusions: [...progress.confusions],
    originalConfirmed: [...progress.originalConfirmed],
    scenesNoted: [...progress.scenesNoted],
    attempts: [...progress.attempts],
  };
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
    return { ...card, intervalIndex: 0, errorStreak: card.errorStreak + 1, due: today };
  }
  if (usedHelp || card.errorStreak > 0) {
    return {
      ...card,
      intervalIndex: 0,
      errorStreak: Math.max(0, card.errorStreak - (usedHelp ? 0 : 1)),
      due: addDays(today, 1),
    };
  }
  const nextIndex = Math.min(card.intervalIndex + 1, INTERVALS.length - 1);
  const days = INTERVALS[Math.min(card.intervalIndex, INTERVALS.length - 1)];
  return { ...card, intervalIndex: nextIndex, errorStreak: 0, due: addDays(today, days) };
}

export function dueCards(cards: Card[], today = todayIso()): Card[] {
  return cards
    .filter((card) => card.due <= today)
    .sort((a, b) => b.errorStreak - a.errorStreak || a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
}

export function checkCardId(day: number, index: number): string {
  return `check:${day}:${index}`;
}

export function missedCheckCard(input: {
  day: number;
  index: number;
  prompt: string;
  question: string;
  answer: string;
  kind: "select" | "mark";
  choices?: string[];
  targets?: string[];
  today?: string;
}): Card {
  const today = input.today ?? todayIso();
  return {
    id: checkCardId(input.day, input.index),
    prompt: input.prompt,
    question: input.question,
    answer: input.answer,
    ask: "check",
    kind: input.kind,
    choices: input.choices,
    targets: input.targets,
    due: today,
    intervalIndex: 0,
    errorStreak: 1,
  };
}

export function upsertMissedCheck(cards: Card[], card: Card, today = todayIso()): Card[] {
  const existing = cards.find((item) => item.id === card.id);
  if (!existing) return [...cards, { ...card, due: today, intervalIndex: 0, errorStreak: Math.max(1, card.errorStreak) }];
  return cards.map((item) => (item.id === card.id ? scheduleCard(item, false, false, today) : item));
}

export function recoverCheckCard(cards: Card[], id: string, usedHelp: boolean, today = todayIso()): Card[] {
  return cards.map((item) => (item.id === id ? scheduleCard(item, true, usedHelp, today) : item));
}

export function phoneticsOn(progress: Pick<ProgressState, "translitOn" | "showTranslit">): boolean {
  return Boolean(progress.translitOn || progress.showTranslit);
}

export function withPhonetics<T extends ProgressState>(progress: T, on: boolean): T {
  return { ...progress, translitOn: on, showTranslit: on };
}

export function wordGlossOn(progress: Pick<ProgressState, "wordGlossOn">): boolean {
  return Boolean(progress.wordGlossOn);
}

export function withWordGloss<T extends ProgressState>(progress: T, on: boolean): T {
  return { ...progress, wordGlossOn: on };
}

function phoneticsFromSaved(parsed: Partial<ProgressState>, fallback: boolean): boolean {
  const hasOn = typeof parsed.translitOn === "boolean";
  const hasShow = typeof parsed.showTranslit === "boolean";
  if (!hasOn && !hasShow) return fallback;
  return Boolean((hasOn && parsed.translitOn) || (hasShow && parsed.showTranslit));
}

function arrayOr<T>(value: T[] | null | undefined, fallback: T[]): T[] {
  return Array.isArray(value) ? value : fallback;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function indexListOr(value: unknown, fallback: number[]): number[] {
  if (!Array.isArray(value)) return fallback;
  if (!value.every((item) => Number.isInteger(item))) return fallback;
  return value;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}
