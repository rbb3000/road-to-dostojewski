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

export function meaningChoices(answer: string, prompt: string, course: Course): string[] {
  if ((NAME_ROLES as readonly string[]).includes(answer)) return [...NAME_ROLES];
  if ((FORM_ROLES as readonly string[]).includes(answer)) return [...FORM_ROLES];
  const role = nameRoleFromMeaning(answer);
  if (role === "Kurzform") return [...FORM_ROLES];
  if (role) return [...NAME_ROLES];

  const blocked = new Set<string>([answer]);
  for (const token of tokens(prompt)) {
    const meaning = glossaryMeaning(course, token);
    if (!meaning) continue;
    blocked.add(meaning);
    const tokenRole = nameRoleFromMeaning(meaning);
    if (tokenRole) blocked.add(tokenRole);
  }
  if (/zahl|jahr|jähr|rubel|alter|zwanzig|hundert|achtund|sechzig|fünfund|neunzehn/i.test(answer) || /\d/.test(prompt)) blocked.add("eine Zahl");
  if (/ort|kloster|stadt|zelle|haus|grab|wohnt/i.test(answer)) blocked.add("ein Ort");
  if (/nicht|kein|nichts|verne/i.test(answer)) blocked.add("eine Verneinung");
  if (/diener|mönch|starez|beruf/i.test(answer)) blocked.add("eine Berufsbezeichnung");
  const pool = [
    "eine Zahl",
    "ein Ort",
    "eine Verneinung",
    "eine Berufsbezeichnung",
    "eine Zeitangabe",
    "Brüder",
    "Sohn",
    "Vater",
    "Mutter",
    "Kloster",
    "Vatersname",
    "Vorname",
    "Familienname",
  ];
  const nameTokens = tokens(prompt).filter((token) => nameRoleFromMeaning(glossaryMeaning(course, token) ?? ""));
  const distractors = pool
    .filter((item) => ![...blocked].some((block) => overlaps(item, block)))
    .filter((item) => !(nameTokens.length >= 2 && ["Brüder", "Sohn", "Vater", "Mutter"].includes(item)))
    .slice(0, 2);
  if (distractors.length < 2) distractors.push("eine Zahl");
  if (distractors.length < 2) distractors.push("ein Ort");
  return [answer, ...new Set(distractors)].slice(0, 3);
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
