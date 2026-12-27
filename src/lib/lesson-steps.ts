import type { Course, PracticeItem, SessionDef } from "./types";

function normalizeKey(word: string): string {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}

function glossaryMeaning(course: Course, prompt: string): string | undefined {
  const key = normalizeKey(prompt);
  if (!key) return undefined;
  return course.glossary[key]?.meaning ?? course.glossary[key.replace(/е/g, "ё")]?.meaning;
}

export type LessonStepKind =
  | "opening"
  | "forms"
  | "practice"
  | "verbs"
  | "source"
  | "close";

export type LessonStep = {
  kind: LessonStepKind;
  title: string;
};

export function wordPracticeItems(session: SessionDef): PracticeItem[] {
  return session.practice ?? [];
}

export function sessionLearningTextIds(session: SessionDef): string[] {
  const ids: string[] = [];
  if (session.learningTextId) ids.push(session.learningTextId);
  for (const id of session.learningTextIds ?? []) ids.push(id);
  if (session.closing.learningTextId) ids.push(session.closing.learningTextId);
  for (const check of session.closing.checks ?? []) {
    if (check.learningTextId) ids.push(check.learningTextId);
  }
  return [...new Set(ids)];
}

export function dailyWords(session: SessionDef): string[] {
  const items: string[] = [];
  const seen = new Set<string>();
  for (const form of session.forms ?? []) {
    const key = form.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(key);
  }
  return items;
}

export function learnForms(session: SessionDef): string[] {
  const items = dailyWords(session);
  const seen = new Set(items);
  for (const item of wordPracticeItems(session)) {
    const key = (item.speak || item.answer).trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(key);
  }
  return items;
}

export function learnedWordRows(session: SessionDef, course: Course): { word: string; meaning: string }[] {
  return dailyWords(session).map((word) => ({
    word,
    meaning: learnNote(session, word, course) ?? "",
  }));
}

export function shuffledReviewOrder(length: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = order[index];
    order[index] = order[swap]!;
    order[swap] = current!;
  }
  return order;
}

export function isReviewOrder(order: unknown, length: number): order is number[] {
  if (length < 1) return Array.isArray(order) && order.length === 0;
  if (!Array.isArray(order) || order.length !== length) return false;
  const seen = new Set<number>();
  for (const value of order) {
    if (!Number.isInteger(value) || value < 0 || value >= length || seen.has(value)) return false;
    seen.add(value);
  }
  return true;
}

export function practiceRounds(session: SessionDef, reviewOrder?: readonly number[]): PracticeItem[] {
  const items = wordPracticeItems(session);
  if (!items.length) return [];
  const order = isReviewOrder(reviewOrder, items.length) ? reviewOrder : items.map((_, index) => index);
  return [...items, ...order.map((index) => items[index]!)];
}

export function learnNote(session: SessionDef, form: string, course: Course): string | undefined {
  const fromSession = session.formNotes?.[form] ?? session.verbNotes?.[form];
  if (fromSession) return fromSession;
  return glossaryMeaning(course, form);
}

export function sessionOpeningSpans(session: SessionDef) {
  return session.openingSpans?.length ? session.openingSpans : session.sourceSpans;
}

export function sessionOpeningSpeech(
  session: SessionDef,
  texts: Record<string, string>,
): string {
  return sessionOpeningSpans(session)
    .map((span) => (texts[span.paragraphId] ?? "").slice(span.start, span.end).trim())
    .filter(Boolean)
    .join(" ");
}

export function sessionSourceSpeech(
  session: SessionDef,
  texts: Record<string, string>,
): string {
  return session.sourceSpans
    .map((span) => (texts[span.paragraphId] ?? "").slice(span.start, span.end).trim())
    .filter(Boolean)
    .join(" ");
}

export function isLongRussianText(text: string): boolean {
  return (text.match(/[А-Яа-яЁё]+/g) ?? []).length >= 8;
}

export type LessonPlace = {
  step: number;
  practiceIndex: number;
  closeIndex: number;
};

export function previousLessonPlace(session: SessionDef, place: LessonPlace): LessonPlace | null {
  const steps = lessonSteps(session);
  const stepIndex = Math.min(Math.max(place.step, 0), Math.max(steps.length - 1, 0));
  const step = steps[stepIndex];
  if (!step) return null;
  if (step.kind === "practice" && place.practiceIndex > 0) {
    return { ...place, step: stepIndex, practiceIndex: place.practiceIndex - 1 };
  }
  if (step.kind === "close" && place.closeIndex > 0 && (session.closing.checks?.length ?? 0) > 1) {
    return { ...place, step: stepIndex, closeIndex: place.closeIndex - 1 };
  }
  if (stepIndex <= 0) return null;
  return {
    step: stepIndex - 1,
    practiceIndex: place.practiceIndex,
    closeIndex: place.closeIndex,
  };
}

export function lessonSteps(session: SessionDef): LessonStep[] {
  const steps: LessonStep[] = [{ kind: "opening", title: "Text" }];
  if (learnForms(session).length || sessionLearningTextIds(session).length) {
    steps.push({ kind: "forms", title: "Wörter" });
  }
  if (wordPracticeItems(session).length) steps.push({ kind: "practice", title: "Fragen" });
  if (session.verbs?.length) steps.push({ kind: "verbs", title: "Verben" });
  steps.push({ kind: "source", title: "Weiterlesen" });
  steps.push({ kind: "close", title: "Abschluss" });
  return steps;
}

export function introLessonSteps(session: SessionDef): LessonStep[] {
  return lessonSteps(session);
}

export function laterLessonSteps(session: SessionDef): LessonStep[] {
  return lessonSteps(session);
}
