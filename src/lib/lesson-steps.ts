import type { Course, PracticeItem, SessionDef } from "./types";

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "w", г: "g", д: "d", е: "e", ё: "jo", ж: "sch", з: "s",
  и: "i", й: "j", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "ch", ц: "z", ч: "tsch", ш: "sch",
  щ: "schtsch", ъ: "", ы: "y", ь: "", э: "e", ю: "ju", я: "ja",
};

function normalizeKey(word: string): string {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}

function glossaryMeaning(course: Course, prompt: string): string | undefined {
  const key = normalizeKey(prompt);
  if (!key) return undefined;
  return course.glossary[key]?.meaning ?? course.glossary[key.replace(/е/g, "ё")]?.meaning;
}

function syllableSound(form: string): string {
  return [...form]
    .map((ch) => {
      const mapped = TRANSLIT[ch.toLowerCase()];
      return mapped == null ? ch : mapped;
    })
    .join("");
}

export type LessonStepKind =
  | "opening"
  | "letters"
  | "letters-practice"
  | "forms"
  | "practice"
  | "source"
  | "close";

export type LessonStep = {
  kind: LessonStepKind;
  title: string;
};

export function isLetterPractice(item: PracticeItem): boolean {
  if (/Zeichen/.test(item.promptDe)) return true;
  const letters = [...item.answer].filter((ch) => /[А-Яа-яЁё]/.test(ch));
  return letters.length === 1 && item.choices.every((choice) => [...choice].filter((ch) => /[А-Яа-яЁё]/.test(ch)).length === 1);
}

export function letterPracticeItems(session: SessionDef): PracticeItem[] {
  return (session.practice ?? []).filter(isLetterPractice);
}

export function wordPracticeItems(session: SessionDef): PracticeItem[] {
  return (session.practice ?? []).filter((item) => !isLetterPractice(item));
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

export function learnForms(session: SessionDef): string[] {
  const items: string[] = [];
  const seen = new Set<string>();
  const add = (value: string) => {
    const key = value.trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push(key);
  };
  for (const form of session.forms ?? []) add(form);
  for (const item of wordPracticeItems(session)) add(item.answer);
  return items;
}

export function learnNote(session: SessionDef, form: string, course: Course): string | undefined {
  const fromSession = session.formNotes?.[form];
  if (fromSession) return fromSession;
  const fromGlossary = glossaryMeaning(course, form);
  if (fromGlossary) return fromGlossary;
  const letters = [...form].filter((ch) => /[А-Яа-яЁё]/.test(ch));
  if (letters.length >= 2 && letters.length <= 3 && letters.length === [...form].filter((ch) => ch.trim()).length) {
    const sound = syllableSound(form);
    return sound ? `Silbe ${sound}` : "Silbe";
  }
  return undefined;
}

export function sessionOpeningSpans(session: SessionDef) {
  return session.openingSpans?.length ? session.openingSpans : session.sourceSpans;
}

export function introLessonSteps(session: SessionDef): LessonStep[] {
  const steps: LessonStep[] = [{ kind: "opening", title: "Text" }];
  if (session.introduce.length) steps.push({ kind: "letters", title: "Zeichen" });
  if (letterPracticeItems(session).length) steps.push({ kind: "letters-practice", title: "Üben" });
  if (learnForms(session).length || sessionLearningTextIds(session).length) {
    steps.push({ kind: "forms", title: "Formen" });
  }
  if (wordPracticeItems(session).length) steps.push({ kind: "practice", title: "Üben" });
  steps.push({ kind: "source", title: "Original" });
  steps.push({ kind: "close", title: "Abschluss" });
  return steps;
}

export function laterLessonSteps(session: SessionDef): LessonStep[] {
  const steps: LessonStep[] = [{ kind: "opening", title: "Text" }];
  if (session.introduce.length) steps.push({ kind: "letters", title: "Zeichen" });
  if (session.forms?.length || session.nameForms?.length || sessionLearningTextIds(session).length) {
    steps.push({
      kind: "forms",
      title: session.forms?.length || session.nameForms?.length ? "Formen" : "Lernen",
    });
  }
  steps.push({ kind: "source", title: "Original" });
  steps.push({ kind: "close", title: "Abschluss" });
  return steps;
}
