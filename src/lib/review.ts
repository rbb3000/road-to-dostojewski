import type { Card, Course, SessionDef } from "./types";

function normalizeKey(word: string): string {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}

export const NAME_ROLES = ["Vorname", "Vatersname", "Familienname"] as const;
export const FORM_ROLES = ["Vollform", "Kurzform", "Anrede mit Vatersname"] as const;

export type ReviewItem = {
  prompt: string;
  answer: string;
  question?: string;
  choices?: string[];
};

export function glossaryMeaning(course: Course, prompt: string): string | undefined {
  const key = normalizeKey(prompt);
  if (!key) return undefined;
  return course.glossary[key]?.meaning ?? course.glossary[key.replace(/е/g, "ё")]?.meaning;
}

export function nameRoleFromMeaning(meaning: string): (typeof NAME_ROLES)[number] | "Kurzform" | null {
  const text = meaning.trim();
  if (text === "Kurzform" || text.startsWith("Kurzform")) return "Kurzform";
  if (text === "Vatersname" || text.startsWith("Vatersname")) return "Vatersname";
  if (text === "Familienname" || text.startsWith("Familienname")) return "Familienname";
  if (text === "Vorname" || text.startsWith("Vorname") || text.startsWith("Alexej")) return "Vorname";
  return null;
}

export function reviewQuestion(answer: string, question?: string): string {
  if (question) return question;
  if ((NAME_ROLES as readonly string[]).includes(answer) || nameRoleFromMeaning(answer) === "Vorname" || nameRoleFromMeaning(answer) === "Vatersname" || nameRoleFromMeaning(answer) === "Familienname") {
    return "Welcher Namensteil ist diese Form?";
  }
  if ((FORM_ROLES as readonly string[]).includes(answer)) return "Welche Rolle hat diese Form?";
  return "Was bedeutet diese Form?";
}

function tokens(prompt: string): string[] {
  return prompt.split(/[^\p{L}Ёё]+/u).filter(Boolean);
}

function overlaps(left: string, right: string): boolean {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  return a === b || a.includes(b) || b.includes(a);
}

const FALLBACK_MEANINGS = [
  "Mutter",
  "Rahmen",
  "Krebs",
  "Ruf",
  "Kraft",
  "Dorf",
  "Nase",
  "Bruder",
  "Brüder",
  "Sohn",
  "dort",
  "Stunde",
  "Papa",
  "Ehefrau",
  "gut",
  "Süden",
  "Kohlsuppe",
  "Vater",
  "sie",
  "er",
  "war",
  "zu Hause",
  "Fenster",
  "Haus",
  "Stadt",
  "Wald",
  "Licht",
  "Brot",
  "Tee",
];

function storedMeaningChoices(answer: string, prompt: string, course: Course): string[] | undefined {
  for (const session of course.sessions) {
    const item = session.reviewItems?.find((entry) => entry.prompt === prompt && entry.answer === answer);
    if (item?.choices?.length) return item.choices;
  }
  return undefined;
}

function lessonMeanings(prompt: string, course: Course): string[] {
  const session =
    course.sessions.find((item) => item.reviewItems?.some((entry) => entry.prompt === prompt)) ??
    course.sessions.find((item) => (item.forms ?? []).some((form) => prompt.includes(form)));
  const day = session?.day ?? course.sessions[course.sessions.length - 1]?.day ?? 1;
  const meanings: string[] = [];
  for (const item of course.sessions) {
    if (item.day > day) continue;
    for (const note of Object.values(item.formNotes ?? {})) {
      if (/^Silbe |^Vorname|^Vatersname|^Familienname|^Vollform|^Kurzform|^Anrede/.test(note)) continue;
      meanings.push(note.replace(/, Form nach был$/, "").replace(/;.*$/, "").replace(/:.*$/, "").trim());
    }
    for (const review of item.reviewItems ?? []) {
      if ((NAME_ROLES as readonly string[]).includes(review.answer)) continue;
      if ((FORM_ROLES as readonly string[]).includes(review.answer)) continue;
      meanings.push(review.answer);
    }
  }
  return meanings;
}

export function meaningChoices(answer: string, prompt: string, course: Course): string[] {
  if ((NAME_ROLES as readonly string[]).includes(answer)) return [...NAME_ROLES];
  if ((FORM_ROLES as readonly string[]).includes(answer)) return [...FORM_ROLES];
  const role = nameRoleFromMeaning(answer);
  if (role === "Kurzform") return [...FORM_ROLES];
  if (role) return [...NAME_ROLES];

  const stored = storedMeaningChoices(answer, prompt, course);
  if (stored) return stored;

  const blocked = new Set<string>([answer]);
  for (const token of tokens(prompt)) {
    const meaning = glossaryMeaning(course, token);
    if (!meaning) continue;
    blocked.add(meaning);
    const tokenRole = nameRoleFromMeaning(meaning);
    if (tokenRole) blocked.add(tokenRole);
  }
  const pool = [...lessonMeanings(prompt, course), ...FALLBACK_MEANINGS];
  const distractors: string[] = [];
  for (const item of pool) {
    if (distractors.length >= 11) break;
    if (!item || item === "eine Zahl" || item === "ein Ort") continue;
    if ([...blocked].some((block) => overlaps(item, block))) continue;
    if (distractors.some((seen) => overlaps(item, seen))) continue;
    distractors.push(item);
  }
  if (distractors.length < 7) {
    for (const item of FALLBACK_MEANINGS) {
      if (distractors.length >= 7) break;
      if (item === answer || distractors.includes(item)) continue;
      distractors.push(item);
    }
  }
  return [answer, ...distractors];
}

export function resolvedReviewItems(session: SessionDef, course: Course): ReviewItem[] {
  return (session.reviewItems ?? []).map((item) => {
    const role = nameRoleFromMeaning(item.answer);
    const answer = (NAME_ROLES as readonly string[]).includes(item.answer) || (FORM_ROLES as readonly string[]).includes(item.answer)
      ? item.answer
      : role === "Kurzform"
        ? "Kurzform"
        : role ?? item.answer;
    return {
      prompt: item.prompt,
      answer,
      question: reviewQuestion(answer, item.question),
      choices: item.choices?.length ? item.choices : meaningChoices(answer, item.prompt, course),
    };
  });
}

function cardDayIndex(id: string): { day: number; index: number } | null {
  const match = /^(?:span|review):(\d+):(\d+)$/.exec(id);
  if (!match) return null;
  return { day: Number(match[1]), index: Number(match[2]) };
}

export function reviewCardId(day: number, index: number): string {
  return `review:${day}:${index}`;
}

export function makeReviewCard(session: SessionDef, item: ReviewItem, index: number, due: string, previous?: Card): Card {
  return {
    id: reviewCardId(session.day, index),
    prompt: item.prompt,
    answer: item.answer,
    question: item.question,
    ask: "meaning",
    choices: item.choices,
    due: previous?.due ?? due,
    intervalIndex: previous?.intervalIndex ?? 0,
    errorStreak: previous?.errorStreak ?? 0,
  };
}

export function syncReviewCards(cards: Card[], course: Course, today: string): Card[] {
  const days = new Set<number>();
  for (const card of cards) {
    const parsed = cardDayIndex(card.id);
    if (parsed) days.add(parsed.day);
  }
  if (!days.size) return cards;

  let changed = false;
  const next = cards.filter((card) => {
    const parsed = cardDayIndex(card.id);
    if (!parsed) return true;
    const session = course.sessions.find((item) => item.day === parsed.day);
    if (!session?.reviewItems?.length) return true;
    changed = true;
    return false;
  });

  for (const day of days) {
    const session = course.sessions.find((item) => item.day === day);
    if (!session?.reviewItems?.length) continue;
    const items = resolvedReviewItems(session, course);
    const previous = cards.filter((card) => cardDayIndex(card.id)?.day === day);
    items.forEach((item, index) => {
      const old = previous.find((card) => card.id === reviewCardId(day, index) || card.id === `span:${day}:${index}`) ?? previous[0];
      next.push(makeReviewCard(session, item, index, old?.due ?? today, old));
    });
  }

  if (!changed && next.length === cards.length) {
    const same = next.every((card, index) => card.id === cards[index]?.id && card.prompt === cards[index]?.prompt && card.answer === cards[index]?.answer);
    if (same) return cards;
  }
  return next;
}

export function preparedReview(card: Card, course: Course): ReviewItem | null {
  const parsed = cardDayIndex(card.id);
  if (!parsed) return null;
  const session = course.sessions.find((item) => item.day === parsed.day);
  if (!session) return null;
  const items = resolvedReviewItems(session, course);
  return items[parsed.index] ?? items[0] ?? null;
}
