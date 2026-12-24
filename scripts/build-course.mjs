#!/usr/bin/env node
/**
 * Builds the twelve intro sessions from imported source paragraphs.
 * Original wording is copied by span, never rewritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ru = JSON.parse(readFileSync(join(root, "content/ru.json"), "utf8"));
const de = JSON.parse(readFileSync(join(root, "content/de.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(root, "content/manifest.json"), "utf8"));

function para(pred, label) {
  const found = ru.paragraphs.find(pred);
  if (!found) throw new Error(`Quelle fehlt: ${label}`);
  return found;
}

const title = para((p) => p.kind === "title", "Titel");
const author = para((p) => p.kind === "author-note", "Vorbemerkung");
const ch = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === 1);
if (ch.length !== 3) throw new Error("Buch I, Kapitel 1 hat nicht drei russische Absätze.");
const p1 = ch[0];
const p2 = ch[1];
const aleshaPara = para((p) => p.text.includes("Алеша"), "Kurzform Алеша");

function span(paragraph, needle, occurrence = 0) {
  let from = 0;
  let start = -1;
  for (let i = 0; i <= occurrence; i++) {
    start = paragraph.text.indexOf(needle, from);
    if (start < 0) throw new Error(`Stelle nicht gefunden: ${needle} in ${paragraph.id}`);
    from = start + needle.length;
  }
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start,
    end: start + needle.length,
  };
}

function slice(sp) {
  const paragraph = ru.paragraphs.find((p) => p.id === sp.paragraphId);
  return paragraph.text.slice(sp.start, sp.end);
}

const learningTexts = [
  {
    id: "lt-ivan-brother",
    kind: "lerntext",
    text: "Это Иван. Он брат Алексея.",
    note: "Lerntext. Vereinfachung, kein Romantext.",
  },
  {
    id: "lt-three-sons",
    kind: "lerntext",
    text: "У Фёдора три сына. Алексей — третий сын.",
    note: "Lerntext. Vereinfachung, kein Romantext.",
  },
  {
    id: "lt-anton",
    kind: "lerntext",
    text: "Антон был вторым сыном.",
    note: "Lerntext. Erfundener Prüfsatz, kein Romantext.",
  },
  {
    id: "lt-was-not",
    kind: "lerntext",
    text: "Иван был дома. Мать была там. Отец не был там.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-1",
    kind: "lerntext",
    text: "Это мать. Она дома.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-2",
    kind: "lerntext",
    text: "Дмитрий — первый сын.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-3",
    kind: "lerntext",
    text: "Иван был вторым сыном.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-4",
    kind: "lerntext",
    text: "Отец не был дома.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-5",
    kind: "lerntext",
    text: "Анна была мать.",
    note: "Lerntext. Kein Romantext.",
  },
];

const spans = {
  title: span(title, "Братья Карамазовы"),
  brothersWord: span(title, "Братья"),
  surnameTitle: span(title, "Карамазовы"),
  opening: span(p1, "Алексей Федорович Карамазов был третьим сыном"),
  alexeyFull: span(p1, "Алексей Федорович Карамазов"),
  surname: span(p1, "Карамазов"),
  byl: span(p1, "был"),
  synom: span(p1, "сыном"),
  tretimSynom: span(p1, "третьим сыном"),
  pomeshchik: span(p1, "помещика"),
  fedora: span(p1, "Федора"),
  fedorPavlovich: span(p1, "Федора Павловича Карамазова"),
  familyEnding: span(p1, "Карамазова"),
  alexey: span(p1, "Алексей"),
  ivanAlexey: span(p2, "Иван и Алексей"),
  ivan: span(p2, "Иван"),
  alexeyCh2: span(p2, "Алексей"),
  dmitri: span(p2, "Дмитрий"),
  threeSons: span(p2, "три сына"),
  authorAlexey: span(author, "Алексея Федоровича Карамазова"),
  alesha: span(aleshaPara, "Алеша"),
};

for (const [name, sp] of Object.entries(spans)) {
  const text = slice(sp);
  if (!text) throw new Error(`Leerer Span ${name}`);
}

const sessions = [
  {
    day: 1,
    title: "Карамазов",
    letters: ["А", "К", "М", "О", "Р", "З", "В"],
    letterNotes: { Р: "Р klingt wie r.", В: "В klingt wie deutsches w." },
    introduce: ["А а", "К к", "М м", "О о", "Р р", "З з", "В в"],
    sourceSpans: [spans.surname],
    audio: ["Карамазов", "Ка-ра-ма-зов"],
    closing: {
      kind: "select",
      promptDe: "Lies Карамазов ohne Umschrift. Welche Schreibweise ist der Familienname aus dem Roman?",
      choices: ["Карамазов", "Карамазоф", "Карамасов"],
      answer: "Карамазов",
      evidence: [spans.surname],
      explanationDe: "Im ersten Absatz von Buch I, Kapitel 1 steht Карамазов.",
    },
  },
  {
    day: 2,
    title: "Алексей und Иван",
    letters: ["Л", "Е", "С", "Й", "И", "Н"],
    letterNotes: { С: "С klingt wie stimmloses s.", Н: "Н ist n." },
    introduce: ["Л л", "Е е", "С с", "Й й", "И и", "Н н"],
    sourceSpans: [spans.alexey, spans.ivan],
    audio: ["Алексей", "Иван"],
    closing: {
      kind: "select",
      promptDe: "Höre zuerst Алексей, dann Иван. Welcher Name war der erste?",
      audioChoices: ["Алексей", "Иван"],
      choices: ["Алексей", "Иван"],
      answer: "Алексей",
      evidence: [spans.alexey, spans.ivan],
      explanationDe: "Алексей steht am Satzanfang. Иван steht im zweiten Absatz.",
    },
  },
  {
    day: 3,
    title: "брат, братья, сын",
    letters: ["Б", "Т", "Ы", "Д", "Ь", "Я"],
    letterNotes: { Ь: "Ь hat keinen eigenen Laut." },
    introduce: ["Б б", "Т т", "Ы ы", "Д д", "Ь ь", "Я я"],
    sourceSpans: [spans.title, spans.synom],
    audio: ["брат", "братья", "сын"],
    closing: {
      kind: "select",
      promptDe: "Welches Wort im Titel nennt die Brüder?",
      choices: ["Братья", "Карамазовы", "Алексей"],
      answer: "Братья",
      evidence: [spans.brothersWord],
      explanationDe: "Der Titel der russischen Ausgabe lautet Братья Карамазовы.",
      extraPromptDe: "Unterscheide брат, братья und сын. сын steht im ersten Absatz als сыном.",
    },
  },
  {
    day: 4,
    title: "Федор Павлович",
    letters: ["Ф", "Ё", "П", "Ч", "У"],
    letterNotes: {},
    introduce: ["Ф ф", "Ё ё", "П п", "Ч ч", "У у"],
    sourceSpans: [spans.fedorPavlovich],
    audio: ["Федор", "Павлович"],
    closing: {
      kind: "select",
      promptDe: "Die Quelle schreibt Федор Павлович. Was ist Павлович?",
      choices: ["Vatersname", "Vorname", "Familienname"],
      answer: "Vatersname",
      evidence: [spans.fedorPavlovich],
      explanationDe: "In der Quelle steht Федор ohne ё. Фёдор ist dieselbe Person in einer anderen Schreibweise. Павлович ist der Vatersname.",
    },
  },
  {
    day: 5,
    title: "был третьим сыном",
    letters: ["Г", "Ж", "Ш", "Ц", "Х"],
    letterNotes: {},
    introduce: ["Г г", "Ж ж", "Ш ш", "Ц ц", "Х х"],
    sourceSpans: [spans.opening],
    audio: ["был", "сын", "сыном"],
    learningTextId: "lt-three-sons",
    closing: {
      kind: "mark",
      promptDe: "Markiere im Satzanfang был, сын und сыном. сын kommt hier als сыном vor.",
      markParagraphId: p1.id,
      markText: "Алексей Федорович Карамазов был третьим сыном",
      targets: ["был", "сыном"],
      answer: "был|сыном",
      evidence: [spans.byl, spans.synom],
      explanationDe: "был zeigt die Vergangenheit. сыном ist die Form von сын nach был.",
    },
  },
  {
    day: 6,
    title: "Alle Zeichen",
    letters: ["Э", "Ю", "Щ", "Ъ"],
    letterNotes: { Ъ: "Ъ trennt, hat aber keinen eigenen Laut wie ein Vokal." },
    introduce: ["Э э", "Ю ю", "Щ щ", "Ъ ъ"],
    sourceSpans: [spans.alexeyFull, spans.ivan],
    audio: ["Алексей", "Иван"],
    closing: {
      kind: "select",
      promptDe: "Ohne Umschrift: Welcher Name ist Иван?",
      choices: ["Иван", "Алексей", "Федор"],
      answer: "Иван",
      evidence: [spans.ivan],
      explanationDe: "Иван steht im zweiten Absatz. Verwechslungen speicherst du für die Wiederholung.",
      saveConfusions: true,
      syllables: ["ма", "зо", "ты"],
    },
  },
  {
    day: 7,
    title: "Это, он, она",
    letters: [],
    introduce: [],
    forms: ["это", "он", "она", "отец", "мать"],
    sourceSpans: [spans.ivanAlexey],
    learningTextId: "lt-ivan-brother",
    closing: {
      kind: "select",
      promptDe: "Lerntext: Это Иван. Он брат Алексея. Wer ist wessen Bruder?",
      choices: ["Иван ist der Bruder von Алексей", "Алексей ist die Mutter", "Иван ist der Vater"],
      answer: "Иван ist der Bruder von Алексей",
      evidence: [],
      learningTextId: "lt-ivan-brother",
      explanationDe: "Он bezieht sich auf Иван. Im Russischen fehlt hier das deutsche „ist“.",
    },
  },
  {
    day: 8,
    title: "Namensformen",
    letters: [],
    introduce: [],
    sourceSpans: [spans.alexeyFull, spans.alesha, spans.authorAlexey],
    nameForms: [
      { form: "Алексей", role: "Vollform" },
      { form: "Алеша", role: "Kurzform in dieser Ausgabe" },
      { form: "Алексей Федорович", role: "Anrede mit Vatersname" },
    ],
    closing: {
      kind: "select",
      promptDe: "Welche Form ist die Kurzform in dieser Ausgabe? Федорович ist Vatersname, Карамазов Familienname.",
      choices: ["Алексей", "Алеша", "Алексей Федорович"],
      answer: "Алеша",
      evidence: [spans.alexey, spans.alesha, spans.alexeyFull],
      explanationDe: "Федорович ist der Vatersname. Карамазов ist der Familienname. Die Quelle schreibt Алеша ohne ё.",
    },
  },
  {
    day: 9,
    title: "третий сын",
    letters: [],
    introduce: [],
    forms: ["первый", "второй", "третий", "сын", "сыном"],
    sourceSpans: [spans.opening],
    learningTextId: "lt-anton",
    closing: {
      kind: "mark",
      promptDe: "Markiere die zwei Wörter, die belegen, der wievielte Sohn Алексей war.",
      markParagraphId: p1.id,
      markText: "Алексей Федорович Карамазов был третьим сыном",
      targets: ["третьим", "сыном"],
      answer: "третьим|сыном",
      evidence: [spans.tretimSynom],
      explanationDe: "третьим сыном belegt „dritter Sohn“. был zeigt die Vergangenheit.",
    },
  },
  {
    day: 10,
    title: "Федора und помещик",
    letters: [],
    introduce: [],
    sourceSpans: [spans.opening, spans.fedorPavlovich, spans.pomeshchik],
    closing: {
      kind: "mark",
      promptDe: "Markiere im Satzanfang den Sohn und den Vater. Vergleiche danach die Endungen Карамазов und Карамазова.",
      markParagraphId: p1.id,
      markText: p1.text.slice(0, spans.familyEnding.end),
      targets: ["Алексей", "Федора"],
      answer: "Алексей|Федора",
      evidence: [spans.alexey, spans.fedora, spans.surname, spans.familyEnding],
      explanationDe: "Федора ist die Zugehörigkeitsform zu Федор. помещик ist ein historisches Wort für einen Gutsbesitzer. Карамазов und Карамазова sind derselbe Familienname mit verschiedener Endung.",
    },
  },
  {
    day: 11,
    title: "был, была, были, не",
    letters: [],
    introduce: [],
    forms: ["был", "была", "были", "не"],
    sourceSpans: [spans.byl],
    learningTextId: "lt-was-not",
    closing: {
      kind: "select",
      promptDe: "Lerntext: Иван был дома. Мать была там. Отец не был там. Wer war ausdrücklich nicht dort?",
      choices: ["Отец", "Иван", "Мать"],
      answer: "Отец",
      evidence: [],
      learningTextId: "lt-was-not",
      explanationDe: "не был heißt: war nicht. был, была und были sind Vergangenheitsformen.",
    },
  },
  {
    day: 12,
    title: "Satzanfang und neue Sätze",
    letters: [],
    introduce: [],
    sourceSpans: [spans.opening],
    learningTextIds: ["lt-mini-1", "lt-mini-2", "lt-mini-3", "lt-mini-4", "lt-mini-5"],
    closing: {
      kind: "select",
      promptDe: "Lies zuerst den Satzanfang erneut. Dann: Lerntext „Иван был вторым сыном.“ Der wievielte Sohn?",
      choices: ["zweiter Sohn", "dritter Sohn", "erster Sohn"],
      answer: "zweiter Sohn",
      evidence: [spans.opening],
      learningTextId: "lt-mini-3",
      explanationDe: "вторым сыном heißt zweiter Sohn. Das ist ein Lerntext, nicht der Romansatz über Алексей.",
      miniChecks: [
        { textId: "lt-mini-1", promptDe: "Wer ist zu Hause?", answer: "die Mutter" },
        { textId: "lt-mini-2", promptDe: "Der wievielte Sohn ist Дмитрий laut Lerntext?", answer: "der erste" },
        { textId: "lt-mini-4", promptDe: "War der Vater zu Hause?", answer: "nein" },
        { textId: "lt-mini-5", promptDe: "Wer war Анна laut Lerntext?", answer: "die Mutter" },
      ],
    },
  },
];

const glossary = {
  карамазов: { lemma: "Карамазов", meaning: "Familienname", pos: "Name" },
  карамазова: { lemma: "Карамазов", meaning: "Familienname, Zugehörigkeitsform", pos: "Name" },
  карамазовы: { lemma: "Карамазов", meaning: "Familienname, Mehrzahl", pos: "Name" },
  алексей: { lemma: "Алексей", meaning: "Vorname", pos: "Name" },
  алексея: { lemma: "Алексей", meaning: "Vorname, Wenfall oder Zugehörigkeit", pos: "Name" },
  федорович: { lemma: "Федорович", meaning: "Vatersname: Sohn des Федор", pos: "Name" },
  федоровича: { lemma: "Федорович", meaning: "Vatersname, gebeugte Form", pos: "Name" },
  федор: { lemma: "Федор", meaning: "Vorname. Schreibvariante zu Фёдор.", pos: "Name" },
  федора: { lemma: "Федор", meaning: "Vorname in der Zugehörigkeitsform", pos: "Name" },
  павлович: { lemma: "Павлович", meaning: "Vatersname: Sohn des Павел", pos: "Name" },
  павловича: { lemma: "Павлович", meaning: "Vatersname, gebeugte Form", pos: "Name" },
  иван: { lemma: "Иван", meaning: "Vorname", pos: "Name" },
  дмитрий: { lemma: "Дмитрий", meaning: "Vorname", pos: "Name" },
  алеша: { lemma: "Алеша", meaning: "Kurzform von Алексей in dieser Ausgabe", pos: "Name" },
  был: { lemma: "быть", meaning: "war", pos: "Verb" },
  была: { lemma: "быть", meaning: "war, weiblich", pos: "Verb" },
  были: { lemma: "быть", meaning: "waren", pos: "Verb" },
  третьим: { lemma: "третий", meaning: "dritter", pos: "Zahlwort" },
  сыном: { lemma: "сын", meaning: "Sohn, Form nach был", pos: "Nomen" },
  сын: { lemma: "сын", meaning: "Sohn", pos: "Nomen" },
  сына: { lemma: "сын", meaning: "Sohnes / Sohn", pos: "Nomen" },
  помещика: { lemma: "помещик", meaning: "Gutsbesitzer, historisches Wort", pos: "Nomen" },
  братья: { lemma: "брат", meaning: "Brüder", pos: "Nomen" },
  брат: { lemma: "брат", meaning: "Bruder", pos: "Nomen" },
  это: { lemma: "это", meaning: "das ist / dies", pos: "Pronomen" },
  он: { lemma: "он", meaning: "er", pos: "Pronomen" },
  она: { lemma: "она", meaning: "sie", pos: "Pronomen" },
  отец: { lemma: "отец", meaning: "Vater", pos: "Nomen" },
  мать: { lemma: "мать", meaning: "Mutter", pos: "Nomen" },
  не: { lemma: "не", meaning: "nicht", pos: "Partikel" },
};

const course = {
  courseVersion: 1,
  sourceEditionId: manifest.sourceOfTruth,
  helpEditionId: manifest.helpEdition,
  aidOrder: [
    "audio",
    "meaning",
    "lemma",
    "syntax",
    "lerntext",
    "erklaerung",
    "deutsch",
  ],
  learningTexts,
  glossary,
  sessions,
  figures: [
    { id: "alexey", name: "Алексей Федорович Карамазов", forms: ["Алексей", "Алеша", "Алексей Федорович"], note: "In der Quelle ohne ё." },
    { id: "ivan", name: "Иван", forms: ["Иван"], note: "Zweiter genannter Sohn im zweiten Absatz." },
    { id: "dmitri", name: "Дмитрий Федорович", forms: ["Дмитрий"], note: "Ältester Sohn, im zweiten Absatz genannt." },
    { id: "fedor", name: "Федор Павлович Карамазов", forms: ["Федор", "Федора", "Федор Павлович"], note: "Die Quelle schreibt Федор. Фёдор ist eine Schreibvariante." },
  ],
};

writeFileSync(join(root, "content/course.json"), JSON.stringify(course, null, 2));
console.log(`Kurs geschrieben: ${sessions.length} Sitzungen.`);
for (const [name, sp] of Object.entries(spans)) {
  console.log(name, JSON.stringify(slice(sp)));
}
