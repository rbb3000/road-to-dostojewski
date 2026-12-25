import type { SessionDef } from "./types";

export type DayStanding = "done" | "current" | "later";

export function dayStanding(day: number, currentDay: number, completedDays: number[]): DayStanding {
  if (day === currentDay) return "current";
  if (completedDays.includes(day) || day < currentDay) return "done";
  return "later";
}

export function sessionChapter(
  session: SessionDef,
  paragraphChapter: Record<string, number | null>,
): number | null {
  let chapter: number | null = null;
  for (const span of [...session.sourceSpans, ...(session.openingSpans ?? [])]) {
    const value = paragraphChapter[span.paragraphId];
    if (typeof value === "number" && (chapter === null || value > chapter)) chapter = value;
  }
  return chapter;
}

export function lessonBookNote(input: {
  sessions: SessionDef[];
  paragraphChapter: Record<string, number | null>;
  currentDay: number;
  completedDays: number[];
}): string {
  const lastDay = input.sessions[input.sessions.length - 1]?.day ?? input.currentDay;
  const courseChapter = furthestChapter(input.sessions, input.paragraphChapter, lastDay) ?? 1;
  const reachedDay = Math.max(input.currentDay, 0, ...input.completedDays);
  const reachedChapter = furthestChapter(input.sessions, input.paragraphChapter, reachedDay) ?? 1;
  return `Die Lektionen gehen Kapitel für Kapitel durch Buch I bis Kapitel ${courseChapter}. Du stehst in Kapitel ${reachedChapter}.`;
}

function furthestChapter(
  sessions: SessionDef[],
  paragraphChapter: Record<string, number | null>,
  throughDay: number,
): number | null {
  let chapter: number | null = null;
  for (const session of sessions) {
    if (session.day > throughDay) continue;
    const value = sessionChapter(session, paragraphChapter);
    if (value !== null && (chapter === null || value > chapter)) chapter = value;
  }
  return chapter;
}
