#!/usr/bin/env node
/**
 * Adds Module A family lessons for Book I after the twelve intro sessions.
 * Original wording is copied by span. Generated sentences stay Lerntext.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ru = JSON.parse(readFileSync(join(root, "content/ru.json"), "utf8"));
const course = JSON.parse(readFileSync(join(root, "content/course.json"), "utf8"));
const alignment = JSON.parse(readFileSync(join(root, "content/alignment-book1.json"), "utf8"));

function para(chapter, index) {
  const found = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter);
  const paragraph = found[index];
  if (!paragraph) throw new Error(`Absatz fehlt: Buch I, Kapitel ${chapter}, Nr. ${index + 1}`);
  return paragraph;
}

function span(paragraph, needle) {
  const start = paragraph.text.indexOf(needle);
  if (start < 0) throw new Error(`Stelle nicht gefunden: ${needle} in ${paragraph.id}`);
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start,
    end: start + needle.length,
  };
}

const pSons = para(1, 1);
const pAdelaida = para(1, 2);
const pMoney = para(1, 0);
const pGrigori = para(2, 0);
const pMitjaMoney = para(2, 1);
const pSofya = para(3, 0);
const pAges = para(4, 0);
const pBrothers = para(5, 4);

const agesStart = pAges.text.indexOf("Было ему тогда всего двадцать лет");
const agesEndNeedle = "двадцать восьмой).";
const agesEnd = pAges.text.indexOf(agesEndNeedle, agesStart);
if (agesStart < 0 || agesEnd < 0) throw new Error("Alterssatz in Kapitel 4 nicht gefunden.");

const spans = {
  threeSons: span(pSons, "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй."),
  dmitri: span(pSons, "Дмитрий"),
  firstWife: span(pSons, "первой супруги"),
  mitjaLeft: span(pAdelaida, "оставив Федору Павловичу на руках трехлетнего Митю"),
  mitja: span(pAdelaida, "Митю"),
  grigoriCare: span(pGrigori, "трехлетнего мальчика Митю взял на свое попечение верный слуга этого дома Григорий"),
  grigori: span(pGrigori, "Григорий"),
  sofyaSons: span(pSofya, "Родила она, однако же, Федору Павловичу двух сыновей, Ивана и Алексея"),
  ivan: span(pSofya, "Ивана"),
  alexeyAcc: span(pSofya, "Алексея"),
  twenty: span(pAges, "двадцать лет"),
  nothingLeft: span(pMitjaMoney, "у него уже ровно нет ничего"),
  hundredThousand: span(pMoney, "у него оказалось до ста тысяч рублей чистыми деньгами"),
  dmitriCloser: span(pBrothers, "С братом Дмитрием Федоровичем он сошелся скорее и ближе"),
};

// The ages sentence uses a special dash in the source. Resolve the real slice.
{
  const start = pAges.text.indexOf("Было ему тогда всего двадцать лет");
  const endNeedle = "двадцать восьмой).";
  const end = pAges.text.indexOf(endNeedle, start);
  if (start < 0 || end < 0) throw new Error("Alterssatz in Kapitel 4 nicht gefunden.");
  spans.ages = {
    editionId: pAges.editionId,
    paragraphId: pAges.id,
    start,
    end: end + endNeedle.length,
  };
}

const learningTexts = [
  {
    id: "lt-a-three-sons",
    kind: "lerntext",
    text: "У Федора три сына. Дмитрий — старший сын.",
    note: "Lerntext. Vereinfachung, kein Romantext.",
  },
  {
    id: "lt-a-mother",
    kind: "lerntext",
    text: "Аделаида — мать Дмитрия. Софья — мать Ивана и Алексея.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-house",
    kind: "lerntext",
    text: "У Григория есть изба. У Мити нет своего дома.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-ages",
    kind: "lerntext",
    text: "Алексею двадцать лет. Ивану двадцать четыре года. Дмитрию двадцать восемь лет.",
    note: "Lerntext. Die Altersangaben folgen dem Kapitelanfang, die Sätze sind vereinfacht.",
  },
  {
    id: "lt-a-money",
    kind: "lerntext",
    text: "У Федора есть деньги. У Мити нет имения.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-1",
    kind: "lerntext",
    text: "Иван — брат Алексея. Они сыновья Софьи.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-2",
    kind: "lerntext",
    text: "Дмитрий — сын Аделаиды. Федор — его отец.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-3",
    kind: "lerntext",
    text: "У Софьи нет дома у генеральши.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-4",
    kind: "lerntext",
    text: "У Алексея есть братья. Матери у него нет.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-5",
    kind: "lerntext",
    text: "Григорий — слуга. Он не отец Мити.",
    note: "Lerntext. Kein Romantext.",
  },
];

const sessions = [
  {
    day: 13,
    module: "A",
    title: "три сына",
    letters: [],
    introduce: [],
    forms: ["у", "было", "сына", "старший", "супруги"],
    sourceSpans: [spans.threeSons],
    learningTextId: "lt-a-three-sons",
    sceneId: "b1c1-sons",
    closing: {
      kind: "mark",
      status: "review",
      promptDe: "Markiere den ältesten Sohn und die erste Frau.",
      markParagraphId: pSons.id,
      markText: "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй.",
      targets: ["Дмитрий", "первой"],
      answer: "Дмитрий|первой",
      evidence: [spans.dmitri, spans.firstWife],
      explanationDe: "Дмитрий ist der älteste Sohn, от первой супруги. Иван und Алексей stammen von der zweiten Frau. у него было heißt: er hatte.",
    },
  },
  {
    day: 14,
    module: "A",
    title: "Митя bleibt zurück",
    letters: [],
    introduce: [],
    forms: ["трехлетнего", "Митю"],
    sourceSpans: [spans.mitjaLeft],
    learningTextId: "lt-a-mother",
    sceneId: "b1c1-adelaida",
    closing: {
      kind: "select",
      status: "review",
      promptDe: "Wen lässt Аделаида bei Федор Павлович zurück?",
      choices: ["den dreijährigen Mitja", "Iwan und Alexej", "Grigori"],
      answer: "den dreijährigen Mitja",
      evidence: [spans.mitjaLeft, spans.mitja],
      explanationDe: "трехлетнего Митю: der dreijährige Mitja. Das ist die Kurzform von Дмитрий.",
    },
  },
  {
    day: 15,
    module: "A",
    title: "Григорий und das Kind",
    letters: [],
    introduce: [],
    forms: ["слуга", "попечение"],
    sourceSpans: [spans.grigoriCare],
    sceneId: "b1c2-grigori",
    closing: {
      kind: "mark",
      status: "review",
      promptDe: "Markiere, wer den dreijährigen Mitja in seine Obhut nahm.",
      markParagraphId: pGrigori.id,
      markText: "трехлетнего мальчика Митю взял на свое попечение верный слуга этого дома Григорий",
      targets: ["Григорий"],
      answer: "Григорий",
      evidence: [spans.grigori],
      explanationDe: "Григорий ist der Diener. Er ist nicht der Vater. Der Vater hatte das Kind vergessen.",
    },
  },
  {
    day: 16,
    module: "A",
    title: "Иван und Алексей",
    letters: [],
    introduce: [],
    forms: ["родила", "сыновей", "второй"],
    sourceSpans: [spans.sofyaSons],
    learningTextId: "lt-a-mother",
    sceneId: "b1c3-sofya",
    closing: {
      kind: "select",
      status: "review",
      promptDe: "Wessen Söhne sind Иван und Алексей laut dieser Stelle?",
      choices: ["Söhne von Sofja und Fjodor", "Söhne von Adelaida", "Söhne von Grigori"],
      answer: "Söhne von Sofja und Fjodor",
      evidence: [spans.sofyaSons, spans.ivan, spans.alexeyAcc],
      explanationDe: "Родила она ... Федору Павловичу двух сыновей, Ивана и Алексея. она ist Sofja Iwanowna, die zweite Frau.",
    },
  },
  {
    day: 17,
    module: "A",
    title: "Alter der Brüder",
    letters: [],
    introduce: [],
    forms: ["лет", "год", "двадцать"],
    sourceSpans: [spans.ages],
    learningTextId: "lt-a-ages",
    sceneId: "b1c4-ages",
    closing: {
      kind: "select",
      status: "review",
      promptDe: "Wie alt ist der älteste Bruder an dieser Stelle?",
      choices: ["28", "24", "20"],
      answer: "28",
      evidence: [spans.ages],
      explanationDe: "Alexej ist zwanzig, Iwan im vierundzwanzigsten Jahr, Dmitri achtundzwanzig. лет und год sind Altersangaben.",
    },
  },
  {
    day: 18,
    module: "A",
    title: "Besitz und нет",
    letters: [],
    introduce: [],
    forms: ["есть", "нет", "оказалось"],
    sourceSpans: [spans.hundredThousand, spans.nothingLeft],
    learningTextId: "lt-a-money",
    sceneId: "b1c2-property",
    closing: {
      kind: "select",
      status: "review",
      promptDe: "Was sagt die zweite Stelle über Mitjas Vermögen?",
      choices: ["Er hat gar nichts mehr", "Er hat hunderttausend Rubel", "Er hat das Haus der Mutter"],
      answer: "Er hat gar nichts mehr",
      evidence: [spans.nothingLeft, spans.hundredThousand],
      explanationDe: "нет ничего heißt: es ist nichts da. Die erste Stelle sagt, dass Fjodor bei seinem Tod Geld hatte. Besitz und Fehlen stehen hier getrennt.",
    },
  },
  {
    day: 19,
    module: "A",
    title: "Familienverhältnisse",
    letters: [],
    introduce: [],
    sourceSpans: [spans.threeSons, spans.dmitriCloser],
    learningTextIds: ["lt-a-proof-1", "lt-a-proof-2", "lt-a-proof-3", "lt-a-proof-4", "lt-a-proof-5"],
    sceneId: "b1-family-check",
    closing: {
      kind: "select",
      status: "review",
      promptDe: "Lies die fünf Lerntexte. Welche vier Verhältnisse stimmen zusammen?",
      choices: [
        "Iwan und Alexej: Söhne Sofjas; Dmitri: Sohn Adelaidas; Alexej: Brüder ja, Mutter nein; Grigori: Diener, nicht Vater",
        "Dmitri und Iwan: Söhne Sofjas; Grigori: Vater Mitjas",
        "Alexej: Sohn Adelaidas; Sofja: Mutter Dmitris",
      ],
      answer:
        "Iwan und Alexej: Söhne Sofjas; Dmitri: Sohn Adelaidas; Alexej: Brüder ja, Mutter nein; Grigori: Diener, nicht Vater",
      evidence: [spans.threeSons],
      explanationDe:
        "Die Lerntexte sind keine Romanstellen. Im Original steht, dass Dmitri von der ersten Frau stammt und Iwan und Alexej von der zweiten. Grigori ist der Diener. Die Prüfung bleibt ungeprüft, bis jemand die Aufgabe gegen den Text gelesen hat.",
    },
  },
];

const glossaryAdd = {
  у: { lemma: "у", meaning: "bei; у него было: er hatte", pos: "Präposition" },
  него: { lemma: "он", meaning: "ihm / ihn, nach у", pos: "Pronomen" },
  было: { lemma: "быть", meaning: "war / es gab", pos: "Verb" },
  сына: { lemma: "сын", meaning: "Sohnes / Sohn, hier nach три", pos: "Nomen" },
  сыновей: { lemma: "сын", meaning: "Söhne", pos: "Nomen" },
  старший: { lemma: "старший", meaning: "ältester", pos: "Adjektiv" },
  супруги: { lemma: "супруга", meaning: "Ehefrau, Genitiv", pos: "Nomen" },
  супруга: { lemma: "супруга", meaning: "Ehefrau", pos: "Nomen" },
  первой: { lemma: "первый", meaning: "ersten", pos: "Zahlwort" },
  второй: { lemma: "второй", meaning: "zweiten", pos: "Zahlwort" },
  остальные: { lemma: "остальной", meaning: "die übrigen", pos: "Adjektiv" },
  женат: { lemma: "женатый", meaning: "verheiratet, männlich", pos: "Adjektiv" },
  раза: { lemma: "раз", meaning: "Male", pos: "Nomen" },
  дмитрий: { lemma: "Дмитрий", meaning: "Vorname", pos: "Name" },
  федорович: { lemma: "Федорович", meaning: "Vatersname: Sohn des Федор", pos: "Name" },
  митю: { lemma: "Митя", meaning: "Kurzform von Дмитрий, Wenfall", pos: "Name" },
  митя: { lemma: "Митя", meaning: "Kurzform von Дмитрий", pos: "Name" },
  трехлетнего: { lemma: "трехлетний", meaning: "dreijährigen", pos: "Adjektiv" },
  мальчика: { lemma: "мальчик", meaning: "Jungen", pos: "Nomen" },
  григорий: { lemma: "Григорий", meaning: "Diener im Haus", pos: "Name" },
  слуга: { lemma: "слуга", meaning: "Diener", pos: "Nomen" },
  попечение: { lemma: "попечение", meaning: "Obhut", pos: "Nomen" },
  родила: { lemma: "родить", meaning: "gebar", pos: "Verb" },
  ивана: { lemma: "Иван", meaning: "Iwan, Wenfall", pos: "Name" },
  алексея: { lemma: "Алексей", meaning: "Alexej, Wenfall oder Zugehörigkeit", pos: "Name" },
  лет: { lemma: "год", meaning: "Jahre, Altersangabe", pos: "Nomen" },
  год: { lemma: "год", meaning: "Jahr", pos: "Nomen" },
  двадцать: { lemma: "двадцать", meaning: "zwanzig", pos: "Zahlwort" },
  четвертый: { lemma: "четвертый", meaning: "vierter", pos: "Zahlwort" },
  восьмой: { lemma: "восьмой", meaning: "achter", pos: "Zahlwort" },
  нет: { lemma: "нет", meaning: "es gibt nicht / kein", pos: "Partikel" },
  ничего: { lemma: "ничто", meaning: "nichts", pos: "Pronomen" },
  есть: { lemma: "есть", meaning: "es gibt / ist vorhanden", pos: "Verb" },
  оказалось: { lemma: "оказаться", meaning: "es stellte sich heraus / es fanden sich", pos: "Verb" },
  тысяч: { lemma: "тысяча", meaning: "tausend", pos: "Zahlwort" },
  рублей: { lemma: "рубль", meaning: "Rubel", pos: "Nomen" },
  братом: { lemma: "брат", meaning: "Bruder, Form nach с", pos: "Nomen" },
  сошелся: { lemma: "сойтись", meaning: "kam näher / fand Anschluss", pos: "Verb" },
  аделаида: { lemma: "Аделаида", meaning: "erste Frau von Fjodor", pos: "Name" },
  софья: { lemma: "Софья", meaning: "zweite Frau von Fjodor", pos: "Name" },
  софьи: { lemma: "Софья", meaning: "Sofja, Zugehörigkeit", pos: "Name" },
};

const figuresAdd = [
  { id: "adelaida", name: "Аделаида Ивановна Миусова", forms: ["Аделаида", "Аделаиды"], note: "Erste Frau. Mutter von Дмитрий." },
  { id: "sofya", name: "Софья Ивановна", forms: ["Софья", "Софьи"], note: "Zweite Frau. Mutter von Иван und Алексей." },
  { id: "grigori", name: "Григорий", forms: ["Григорий"], note: "Diener. Nahm den kleinen Mitja auf." },
  { id: "mitja", name: "Митя", forms: ["Митя", "Митю", "Дмитрий"], note: "Kurzform von Дмитрий in Buch I." },
];

const intro = course.sessions.filter((session) => session.day <= 12);
if (intro.length !== 12) throw new Error("Die zwölf Einstiegssitzungen fehlen.");

const existingLearning = course.learningTexts.filter((item) => !item.id.startsWith("lt-a-"));
const nextCourse = {
  ...course,
  courseVersion: 2,
  learningTexts: [...existingLearning, ...learningTexts],
  glossary: { ...course.glossary, ...glossaryAdd },
  sessions: [...intro, ...sessions],
  figures: [
    ...course.figures.filter((figure) => !figuresAdd.some((item) => item.id === figure.id)),
    ...figuresAdd,
  ],
};

writeFileSync(join(root, "content/course.json"), JSON.stringify(nextCourse, null, 2));

const usedParagraphs = new Set(
  nextCourse.sessions.flatMap((session) => session.sourceSpans.map((item) => item.paragraphId)),
);
const unchecked = nextCourse.sessions
  .filter((session) => session.day > 12)
  .map((session) => ({
    day: session.day,
    title: session.title,
    status: session.closing.status || "review",
  }));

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
    uncheckedExercises: unchecked.filter((exercise) => {
      const session = nextCourse.sessions.find((item) => item.day === exercise.day);
      return session?.sourceSpans.some((item) => ruParas.some((paragraph) => paragraph.id === item.paragraphId));
    }),
    uncoveredParagraphs: uncovered,
    readableInRoman: true,
  };
});

const report = {
  scope: "book-1",
  note: "Offen heißt: deutsche Zuordnung nur als Kontext, nicht wortgenau geprüft. Ungeprüft heißt: Aufgabe noch nicht gegen den Text abgenommen. Nicht erfasst heißt: russischer Absatz in keiner Lektion als Quelle.",
  book2Started: false,
  chapters,
  totals: {
    ruParagraphs: chapters.reduce((sum, chapter) => sum + chapter.ruParagraphs, 0),
    openAlignments: chapters.reduce((sum, chapter) => sum + chapter.openAlignments.length, 0),
    missingAlignments: chapters.reduce((sum, chapter) => sum + chapter.alignedMissing, 0),
    uncheckedExercises: unchecked.length,
    uncoveredParagraphs: chapters.reduce((sum, chapter) => sum + chapter.uncoveredParagraphs.length, 0),
  },
};

writeFileSync(join(root, "content/book1-coverage.json"), JSON.stringify(report, null, 2));
const md = [
  "# Buch I: Zuordnung und Lektionen",
  "",
  "Russische Absätze sind maßgeblich. Deutsche Stellen sind nur Kontext.",
  "",
  `| Kapitel | Russische Absätze | Offene Zuordnung | Fehlend | Ungeprüfte Aufgaben | Nicht in Lektionen |`,
  `|---|---:|---:|---:|---:|---:|`,
  ...chapters.map(
    (chapter) =>
      `| ${chapter.chapter} | ${chapter.ruParagraphs} | ${chapter.openAlignments.length} | ${chapter.alignedMissing} | ${chapter.uncheckedExercises.length} | ${chapter.uncoveredParagraphs.length} |`,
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
  ...unchecked.map((item) => `- Tag ${item.day}: ${item.title} (${item.status})`),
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

console.log(`Modul A ergänzt: ${sessions.length} Sitzungen. Kurs gesamt: ${nextCourse.sessions.length}.`);
console.log(
  `Bericht: offen ${report.totals.openAlignments}, ungeprüft ${report.totals.uncheckedExercises}, nicht in Lektionen ${report.totals.uncoveredParagraphs}.`,
);
