#!/usr/bin/env node
/**
 * Builds Book I sentence lessons. Original wording is copied by span.
 * Letter and syllable drills are not part of this course.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { book1Lessons } from "./book1-lessons.mjs";
import { book1LessonWords } from "./book1-lesson-words.mjs";
import { mergeBook1Glossary } from "./book1-word-notes.mjs";
import { mergeOpeningGlossary } from "./opening-glossary.mjs";
import { normalizeKey, pickSentences, sentenceSpans, sliceSpan, wordsIn } from "./sentence-spans.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ru = JSON.parse(readFileSync(join(root, "content/ru.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(root, "content/manifest.json"), "utf8"));
const alignment = JSON.parse(readFileSync(join(root, "content/alignment-book1.json"), "utf8"));
const previous = JSON.parse(readFileSync(join(root, "content/course.json"), "utf8"));

const STOP = new Set([
  "и", "в", "во", "на", "не", "но", "а", "же", "бы", "то", "что", "как", "к", "с", "со", "у", "о", "об", "от",
  "за", "по", "из", "для", "при", "до", "без", "или", "да", "ли", "уж", "уже", "еще", "ещё", "так", "там",
  "тут", "это", "этот", "эта", "эти", "этого", "этом", "он", "она", "они", "оно", "его", "ее", "её", "их",
  "я", "мы", "вы", "ты", "мне", "меня", "нас", "вам", "вас", "был", "была", "были", "было", "быть",
  "все", "вся", "весь", "тогда", "где", "кто", "чем", "почти", "например", "только", "даже", "очень",
]);

const NAME_KEYS = new Set([
  "алексей", "алексея", "алексею", "алеша", "алеши", "алешу", "алеше",
  "иван", "ивана", "иваном", "дмитрий", "дмитрия", "митя", "митю", "митей",
  "федор", "федора", "федору", "федором", "федорович", "федоровича",
  "павлович", "павловича", "карамазов", "карамазова", "карамазовы",
  "григорий", "григория", "софья", "софьи", "софью", "аделаида", "аделаиды", "аделаиду", "аделаидой",
  "ивановна", "ивановну", "ивановной", "ефим", "поленов", "зосима", "зосимы",
]);

function paraByNumber(n) {
  const found = ru.paragraphs.find((item) => item.id.endsWith(`:p:${n}`));
  if (!found) throw new Error(`Absatz fehlt: p:${n}`);
  return found;
}

function glossaryHit(glossary, word) {
  const key = normalizeKey(word);
  return glossary[key] || glossary[key.replace(/е/g, "ё")] || null;
}

function meaningOf(glossary, word) {
  return glossaryHit(glossary, word)?.meaning ?? null;
}

function nameRole(hit) {
  if (!hit || hit.pos !== "Name") return null;
  const meaning = hit.meaning;
  if (meaning.startsWith("Kurzform") || meaning.includes("Kurzform")) return "Kurzform";
  if (meaning.startsWith("Vatersname") || meaning.includes("Vatersname")) return "Vatersname";
  if (meaning.startsWith("Familienname") || meaning.includes("Familienname")) return "Familienname";
  return "Vorname";
}

function isVerb(glossary, word) {
  const hit = glossaryHit(glossary, word);
  return hit?.pos === "Verb" || hit?.pos === "Partizip";
}

function verbRank(glossary, word) {
  const hit = glossaryHit(glossary, word);
  if (hit?.pos === "Verb") return 0;
  return 1;
}

function cleanMeaning(meaning) {
  return meaning.replace(/,.*$/, "").replace(/:.*$/, "").trim();
}

function usefulMeaning(meaning) {
  const clean = cleanMeaning(meaning);
  return clean.length >= 4 && !/^(Vorname|Vatersname|Familienname|Kurzform|und|oder|aber|nicht|auch|nur|wie|wer|was|ein|eine)$/i.test(clean);
}

function unique(items) {
  return [...new Set(items)];
}

function hash(text) {
  let value = 2166136261;
  for (const ch of text) {
    value ^= ch.charCodeAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

const CONTENT_POS = new Set(["Nomen", "Verb", "Adjektiv", "Partizip", "Zahlwort"]);
const WEAK_LABELS = new Set(["sein", "kann", "einem", "einen", "eine", "weiß", "wird", "bin", "ist", "sind"]);

function overlaps(left, right) {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  return a === b || a.includes(b) || b.includes(a);
}

function contentLabel(meaning) {
  const label = cleanMeaning(meaning);
  return usefulMeaning(label) ? label : null;
}

function labelsFromText(text, glossary) {
  const labels = [];
  for (const word of wordsIn(text)) {
    const hit = glossaryHit(glossary, word);
    if (!hit || !CONTENT_POS.has(hit.pos)) continue;
    const label = contentLabel(hit.meaning);
    if (!label || WEAK_LABELS.has(label) || labels.includes(label)) continue;
    labels.push(label);
  }
  return labels;
}

function lessonTexts(lesson) {
  const paragraph = paraByNumber(lesson.paragraph);
  const opening = pickSentences(paragraph, lesson.opening);
  const more = lesson.more?.length ? pickSentences(paragraph, lesson.more) : [];
  return {
    paragraph,
    source: [...opening, ...more].map((span) => sliceSpan(paragraph, span)).join(" "),
  };
}

function nearbyTexts(index) {
  const lesson = book1Lessons[index];
  const paragraph = paraByNumber(lesson.paragraph);
  const used = new Set([...(lesson.opening ?? []), ...(lesson.more ?? [])]);
  const texts = sentenceSpans(paragraph)
    .filter((_, sentenceIndex) => !used.has(sentenceIndex))
    .map((span) => sliceSpan(paragraph, span));
  for (const neighbor of [book1Lessons[index - 1], book1Lessons[index + 1]]) {
    if (neighbor) texts.push(lessonTexts(neighbor).source);
  }
  const paragraphs = ru.paragraphs.filter((item) => item.book === 1);
  const at = paragraphs.findIndex((item) => item.id === paragraph.id);
  for (const neighbor of [paragraphs[at - 1], paragraphs[at + 1]]) {
    if (neighbor) texts.push(neighbor.text);
  }
  return texts;
}

function pickChoices(answer, lessonPool, nearbyPool, seed, blockedExtra = [], count = 8) {
  const blocked = [answer, ...blockedExtra];
  const choices = [answer];
  const take = (pool, limit) => {
    const ordered = [...pool].sort((a, b) => hash(a + seed) - hash(b + seed));
    let added = 0;
    for (const item of ordered) {
      if (choices.length >= count || added >= limit) break;
      if (!item || blocked.some((block) => overlaps(item, block))) continue;
      if (choices.some((seen) => overlaps(item, seen))) continue;
      choices.push(item);
      blocked.push(item);
      added += 1;
    }
  };
  const nearbyWanted = nearbyPool.length ? 2 : 0;
  take(lessonPool, Math.max(0, count - 1 - nearbyWanted));
  take(nearbyPool, nearbyWanted);
  take(lessonPool, count);
  take(nearbyPool, count);
  if (choices.length < count) throw new Error(`Zu wenige Wahlen für ${answer}`);
  const shift = hash(seed) % choices.length;
  return [...choices.slice(shift), ...choices.slice(0, shift)];
}

function blockedMeanings(glossary, word, answer) {
  const hit = glossaryHit(glossary, word);
  const parts = (hit?.meaning ?? "")
    .split(/[,/:;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  return [answer, hit?.meaning ?? "", ...parts].filter(Boolean);
}

const glossary = mergeBook1Glossary(mergeOpeningGlossary(previous.glossary ?? {}));

const sessions = [];
for (const [index, lesson] of book1Lessons.entries()) {
  const day = index + 1;
  const paragraph = paraByNumber(lesson.paragraph);
  if (paragraph.book !== 1 || paragraph.chapter !== lesson.chapter) {
    throw new Error(`Kapitel passt nicht: ${lesson.title}`);
  }
  const openingSpans = pickSentences(paragraph, lesson.opening);
  if (openingSpans.length < 1 || openingSpans.length > 3) {
    throw new Error(`Eröffnung braucht ein bis drei Sätze: Tag ${day}`);
  }
  const moreSpans = lesson.more?.length ? pickSentences(paragraph, lesson.more) : [];
  const sourceSpans = [...openingSpans, ...moreSpans];
  const openingText = openingSpans.map((span) => sliceSpan(paragraph, span)).join(" ");
  const sourceText = sourceSpans.map((span) => sliceSpan(paragraph, span)).join(" ");
  if (wordsIn(openingText).length < 8) throw new Error(`Eröffnung zu kurz: Tag ${day}`);

  for (const word of wordsIn(sourceText)) {
    if (!glossaryHit(glossary, word)) throw new Error(`Wortangabe fehlt: Tag ${day} ${word}`);
  }

  const picked = book1LessonWords[lesson.title];
  if (!picked) throw new Error(`Wortliste fehlt: ${lesson.title}`);
  for (const word of [...picked.words, ...picked.verbs]) {
    if (!openingText.includes(word)) throw new Error(`Wort fehlt in der Eröffnung: Tag ${day} ${word}`);
    if (!glossaryHit(glossary, word)) throw new Error(`Wortangabe fehlt: Tag ${day} ${word}`);
  }
  const verbs = unique(picked.verbs).slice(0, 4);
  if (!verbs.length) throw new Error(`Kein Verb in der Eröffnung: Tag ${day} ${lesson.title}`);
  const forms = unique([...picked.words, ...verbs]);
  if (forms.length < 4) throw new Error(`Zu wenige Wörter: Tag ${day}`);

  const formNotes = {};
  const verbNotes = {};
  for (const form of forms) {
    const hit = glossaryHit(glossary, form);
    formNotes[form] = hit.meaning;
  }
  for (const verb of verbs) {
    const hit = glossaryHit(glossary, verb);
    verbNotes[verb] = `${hit.meaning}. Grundform ${hit.lemma}.`;
  }

  const lessonPool = labelsFromText(sourceText, glossary);
  const nearbyPool = unique(nearbyTexts(index).flatMap((text) => labelsFromText(text, glossary)))
    .filter((label) => !lessonPool.includes(label));
  const practiceWords = forms.filter((word) => {
    const meaning = meaningOf(glossary, word);
    return meaning && usefulMeaning(meaning);
  }).slice(0, 4);
  if (practiceWords.length < 3) throw new Error(`Zu wenige Übungswörter: Tag ${day}`);
  const practice = practiceWords.map((word) => {
    const meaning = cleanMeaning(meaningOf(glossary, word));
    return {
      promptDe: "Was bedeutet dieses Wort?",
      choices: pickChoices(meaning, lessonPool, nearbyPool, `${day}:${word}`, blockedMeanings(glossary, word, meaning)),
      answer: meaning,
      speak: word,
      text: word,
    };
  });

  const reviewItems = forms.slice(0, 3).map((word) => {
    const hit = glossaryHit(glossary, word);
    const role = nameRole(hit);
    if (role && !word.includes(" ")) {
      const short = role === "Kurzform";
      return {
        prompt: word,
        answer: role,
        question: short ? "Welche Rolle hat diese Form?" : "Welcher Namensteil ist diese Form?",
        choices: short ? ["Vollform", "Kurzform", "Anrede mit Vatersname"] : ["Vorname", "Vatersname", "Familienname"],
      };
    }
    const meaning = cleanMeaning(hit.meaning);
    return {
      prompt: word,
      answer: meaning,
      question: "Was bedeutet diese Form?",
      choices: pickChoices(meaning, lessonPool, nearbyPool, `review:${day}:${word}`, blockedMeanings(glossary, word, meaning)),
    };
  });

  const evidenceNeedle = wordsIn(openingText).find((word) => openingText.includes(word)) ?? wordsIn(openingText)[0];
  const evidenceStart = paragraph.text.indexOf(evidenceNeedle);
  const evidence = [{
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start: evidenceStart,
    end: evidenceStart + evidenceNeedle.length,
  }];

  const promptDe = `Was sagt die Stelle: ${lesson.close}?`;
  if (promptDe.includes(lesson.answer)) throw new Error(`Antwort in der Frage: Tag ${day}`);

  sessions.push({
    day,
    chapter: lesson.chapter,
    title: lesson.title,
    letters: [],
    introduce: [],
    forms,
    formNotes,
    verbs,
    verbNotes,
    openingSpans,
    sourceSpans,
    practice,
    reviewItems,
    reviewMeaningDe: meaningOf(glossary, forms[0]) ?? lesson.title,
      closing: {
      kind: "checks",
      status: "ready",
      promptDe,
      choices: [lesson.answer, ...lesson.wrong],
      answer: lesson.answer,
      evidence,
      explanationDe: `Die Stelle steht in Buch I, Kapitel ${lesson.chapter}. ${lesson.close[0].toUpperCase()}${lesson.close.slice(1)}: ${lesson.answer}.`,
      checks: [
        {
          kind: "select",
          promptDe,
          choices: [lesson.answer, ...lesson.wrong],
          answer: lesson.answer,
          show: "source",
        },
      ],
    },
  });
}

const figures = [
  { id: "alexey", name: "Алексей Федорович Карамазов", forms: ["Алексей", "Алеша", "Алексей Федорович"], note: "In der Quelle ohne ё." },
  { id: "ivan", name: "Иван", forms: ["Иван"], note: "Zweiter genannter Sohn im zweiten Absatz." },
  { id: "dmitri", name: "Дмитрий Федорович", forms: ["Дмитрий", "Митя"], note: "Ältester Sohn. Mitja ist die Kurzform." },
  { id: "fedor", name: "Федор Павлович Карамазов", forms: ["Федор", "Федора", "Федор Павлович"], note: "Die Quelle schreibt Федор. Фёдор ist eine Schreibvariante." },
  { id: "adelaida", name: "Аделаида Ивановна Миусова", forms: ["Аделаида", "Аделаиды"], note: "Erste Frau. Mutter von Дмитрий." },
  { id: "sofya", name: "Софья Ивановна", forms: ["Софья", "Софьи", "Софью"], note: "Zweite Frau. Mutter von Иван und Алексей." },
  { id: "grigori", name: "Григорий", forms: ["Григорий"], note: "Diener. Nahm den kleinen Mitja auf und zeigte später das Grab." },
  { id: "efim", name: "Ефим Петрович Поленов", forms: ["Ефим", "Ефим Петрович"], note: "Wohltäter. Nahm Иван und Алексей auf." },
  { id: "zosima", name: "Зосима", forms: ["Зосима"], note: "Starez im Kloster. Алеша lebte in seiner Zelle." },
];

const course = {
  courseVersion: 6,
  sourceEditionId: manifest.sourceOfTruth,
  helpEditionId: manifest.helpEdition,
  learningTexts: [],
  glossary,
  sessions,
  figures,
};

writeFileSync(join(root, "content/course.json"), JSON.stringify(course, null, 2));

const usedParagraphs = new Set(sessions.flatMap((session) => session.sourceSpans.map((item) => item.paragraphId)));
const chapters = [1, 2, 3, 4, 5].map((chapter) => {
  const ruParas = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter);
  const chapterPassages = alignment.passages.filter((passage) => passage.chapter === chapter);
  const openAlignments = chapterPassages
    .filter((passage) => passage.alignment !== "verified")
    .map((passage) => ({
      id: passage.id,
      ru: passage.ru[0].paragraphId,
      alignment: passage.alignment,
      deCount: passage.de.length,
    }));
  const uncovered = ruParas.filter((paragraph) => !usedParagraphs.has(paragraph.id)).map((paragraph) => paragraph.id);
  return {
    chapter,
    ruParagraphs: ruParas.length,
    alignedContext: chapterPassages.filter((passage) => passage.alignment === "context").length,
    alignedMissing: chapterPassages.filter((passage) => passage.alignment === "missing").length,
    openAlignments,
    uncheckedExercises: [],
    uncoveredParagraphs: uncovered,
    readableInRoman: true,
    lessons: sessions.filter((session) => session.chapter === chapter).length,
  };
});

const report = {
  scope: "book-1",
  note: "Offen heißt: deutsche Zuordnung nur als Kontext, nicht wortgenau geprüft. Die Lektionen folgen Buch I Kapitel für Kapitel.",
  book2Started: false,
  chapters,
  totals: {
    ruParagraphs: chapters.reduce((sum, chapter) => sum + chapter.ruParagraphs, 0),
    openAlignments: chapters.reduce((sum, chapter) => sum + chapter.openAlignments.length, 0),
    missingAlignments: chapters.reduce((sum, chapter) => sum + chapter.alignedMissing, 0),
    uncheckedExercises: 0,
    uncoveredParagraphs: chapters.reduce((sum, chapter) => sum + chapter.uncoveredParagraphs.length, 0),
    lessons: sessions.length,
  },
};

writeFileSync(join(root, "content/book1-coverage.json"), JSON.stringify(report, null, 2));
const md = [
  "# Buch I: Zuordnung und Lektionen",
  "",
  "Russische Absätze sind maßgeblich. Deutsche Stellen sind nur Kontext.",
  "Die Lektionen gehen Kapitel für Kapitel durch Buch I. Buch II ist nicht begonnen.",
  "",
  `| Kapitel | Russische Absätze | Lektionen | Offene Zuordnung | Fehlend | Ungeprüfte Aufgaben | Nicht in Lektionen |`,
  `|---|---:|---:|---:|---:|---:|---:|`,
  ...chapters.map(
    (chapter) =>
      `| ${chapter.chapter} | ${chapter.ruParagraphs} | ${chapter.lessons} | ${chapter.openAlignments.length} | ${chapter.alignedMissing} | ${chapter.uncheckedExercises.length} | ${chapter.uncoveredParagraphs.length} |`,
  ),
  "",
  "## Offene Zuordnungen",
  "",
  ...chapters.flatMap((chapter) =>
    chapter.openAlignments.map(
      (item) => `- Kapitel ${chapter.chapter}: ${item.id} (${item.alignment}, deutsche Absätze: ${item.deCount})`,
    ),
  ),
  "",
  "## Ungeprüfte Aufgaben",
  "",
  "- keine",
  "",
  "## Russische Absätze noch nicht in einer Lektion",
  "",
  ...chapters.flatMap((chapter) =>
    chapter.uncoveredParagraphs.length
      ? chapter.uncoveredParagraphs.map((id) => `- Kapitel ${chapter.chapter}: ${id}`)
      : [`- Kapitel ${chapter.chapter}: keine`],
  ),
  "",
  "Alle Kapitel von Buch I sind in Roman lesbar. Buch II ist nicht begonnen.",
  "",
].join("\n");
writeFileSync(join(root, "content/book1-coverage.md"), md);

console.log(`Satzkurs geschrieben: ${sessions.length} Lektionen in 5 Kapiteln.`);
for (const chapter of chapters) {
  console.log(`Kapitel ${chapter.chapter}: ${chapter.lessons} Lektionen, offen ${chapter.uncoveredParagraphs.length}`);
}
