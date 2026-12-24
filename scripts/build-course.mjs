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
    text: "Это Нина. Она дома.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-2",
    kind: "lerntext",
    text: "Борис — первый сын.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-3",
    kind: "lerntext",
    text: "Павел был вторым сыном.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-mini-4",
    kind: "lerntext",
    text: "Антон не был дома.",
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

const LETTER_SOUNDS = {
  А: "a", К: "k", М: "m", О: "o", Р: "r", З: "stimmhaftes s", В: "deutsches w",
  Л: "l", Е: "je oder e", С: "stimmloses s", Й: "kurzes j", И: "i", Н: "n",
  Б: "b", Т: "t", Ы: "dumpfes i", Д: "d", Ь: "kein eigener Laut", Я: "ja",
  Ф: "f", Ё: "jo", П: "p", Ч: "tsch", У: "u",
  Г: "g", Ж: "stimmhaftes sch", Ш: "sch", Ц: "z", Х: "ch",
  Э: "e", Ю: "ju", Щ: "langes sch", Ъ: "Trennzeichen, kein Vokal",
};

function notesFor(letters) {
  return Object.fromEntries(letters.map((letter) => [letter, `${letter} klingt wie ${LETTER_SOUNDS[letter]}.`]));
}

const sentenceEnd = p1.text.indexOf("Карамазова") + "Карамазова".length;
const sentenceStart = {
  editionId: p1.editionId,
  paragraphId: p1.id,
  start: 0,
  end: sentenceEnd,
};

const sessions = [
  {
    day: 1,
    title: "Карамазов",
    letters: ["А", "К", "М", "О", "Р", "З", "В"],
    letterNotes: notesFor(["А", "К", "М", "О", "Р", "З", "В"]),
    introduce: ["А а", "К к", "М м", "О о", "Р р", "З з", "В в"],
    practice: [
      { promptDe: "Tippe das Zeichen für r.", choices: ["Р", "В", "З"], answer: "Р", speak: "Р" },
      { promptDe: "Tippe das Zeichen für deutsches w.", choices: ["В", "Р", "З"], answer: "В", speak: "В" },
      { promptDe: "Tippe das Zeichen für stimmhaftes s.", choices: ["З", "В", "Р"], answer: "З", speak: "З" },
      { promptDe: "Tippe das Zeichen für o.", choices: ["О", "А", "В"], answer: "О", speak: "О" },
      { promptDe: "Tippe das Zeichen für a.", choices: ["А", "О", "М"], answer: "А", speak: "А" },
      { promptDe: "Welches Zeichen steht am Anfang von Карамазов?", choices: ["К", "М", "Р"], answer: "К", speak: "К" },
      { promptDe: "Tippe das Zeichen für m.", choices: ["М", "К", "Р"], answer: "М", speak: "М" },
    ],
    sourceSpans: [spans.surname],
    audio: ["Карамазов", "Ка-ра-ма-зов"],
    reviewMeaningDe: "Familienname",
    closing: {
      kind: "checks",
      promptDe: "Welche Schreibweise ist der Familienname aus dem gelesenen Wort?",
      answer: "Карамазов",
      evidence: [spans.surname],
      hintDe: "Lies die drei Schreibweisen Zeichen für Zeichen.",
      explanationDe: "Im ersten Absatz von Buch I, Kapitel 1 steht Карамазов.",
      checks: [
        {
          kind: "select",
          promptDe: "Welche Schreibweise ist der Familienname aus dem gelesenen Wort?",
          choices: ["Карамазов", "Камаразов", "Карамавоз"],
          answer: "Карамазов",
          show: "none",
        },
      ],
    },
  },
  {
    day: 2,
    title: "Алексей und Иван",
    letters: ["Л", "Е", "С", "Й", "И", "Н"],
    letterNotes: notesFor(["Л", "Е", "С", "Й", "И", "Н"]),
    introduce: ["Л л", "Е е", "С с", "Й й", "И и", "Н н"],
    practice: [
      { promptDe: "Tippe das Zeichen für n.", choices: ["Н", "И", "Л"], answer: "Н", speak: "Н" },
      { promptDe: "Tippe das Zeichen für i.", choices: ["И", "Н", "Й"], answer: "И", speak: "И" },
      { promptDe: "Tippe das Zeichen für kurzes j.", choices: ["Й", "И", "Л"], answer: "Й", speak: "Й" },
      { promptDe: "Tippe das Zeichen für stimmloses s.", choices: ["С", "О", "Е"], answer: "С", speak: "С" },
      { promptDe: "Tippe das Zeichen für je oder e.", choices: ["Е", "С", "З"], answer: "Е", speak: "Е" },
      { promptDe: "Tippe das Zeichen für l.", choices: ["Л", "И", "Н"], answer: "Л", speak: "Л" },
    ],
    sourceSpans: [spans.alexey, spans.ivan],
    audio: ["Алексей", "Иван"],
    reviewMeaningDe: "Vorname",
    closing: {
      kind: "checks",
      promptDe: "Welche Schreibweise war zuerst zu hören?",
      answer: "Алексей",
      evidence: [spans.alexey, spans.ivan],
      hintDe: "Höre beide Namen und vergleiche sie mit den Schreibweisen.",
      explanationDe: "Алексей steht am Satzanfang. Иван steht im zweiten Absatz.",
      checks: [
        {
          kind: "select",
          promptDe: "Welche Schreibweise war zuerst zu hören?",
          audioChoices: ["Алексей", "Иван"],
          choices: ["Алексей", "Алексеи", "Алексйе", "Иван"],
          answer: "Алексей",
          show: "none",
        },
        {
          kind: "select",
          promptDe: "Welche Schreibweise war danach zu hören?",
          audioChoices: ["Алексей", "Иван"],
          choices: ["Иван", "Инан", "Ивав", "Алексей"],
          answer: "Иван",
          show: "none",
        },
      ],
    },
  },
  {
    day: 3,
    title: "брат, братья, сын",
    letters: ["Б", "Т", "Ы", "Д", "Ь", "Я"],
    letterNotes: notesFor(["Б", "Т", "Ы", "Д", "Ь", "Я"]),
    introduce: ["Б б", "Т т", "Ы ы", "Д д", "Ь ь", "Я я"],
    practice: [
      { promptDe: "Tippe das Zeichen für b.", choices: ["Б", "В", "Д"], answer: "Б", speak: "Б" },
      { promptDe: "Tippe das Zeichen für dumpfes i.", choices: ["Ы", "Ь", "И"], answer: "Ы", speak: "Ы" },
      { promptDe: "Tippe das Zeichen ohne eigenen Laut.", choices: ["Ь", "Ы", "Т"], answer: "Ь", speak: "Ь" },
      { promptDe: "Tippe das Zeichen für ja.", choices: ["Я", "Р", "А"], answer: "Я", speak: "Я" },
      { promptDe: "Tippe das Zeichen für d.", choices: ["Д", "А", "Б"], answer: "Д", speak: "Д" },
      { promptDe: "Tippe das Zeichen für t.", choices: ["Т", "Д", "Ь"], answer: "Т", speak: "Т" },
    ],
    forms: ["брат", "братья", "сын", "сыном"],
    formNotes: { брат: "Bruder", братья: "Brüder", сын: "Sohn", сыном: "Sohn, Form nach был" },
    sourceSpans: [spans.title, spans.synom],
    audio: ["брат", "братья", "сын"],
    reviewMeaningDe: "Brüder",
    closing: {
      kind: "checks",
      promptDe: "Welches Wort bedeutet Brüder? Tippe danach im Titel das Wort an, das die Brüder nennt.",
      answer: "братья",
      evidence: [spans.brothersWord],
      hintDe: "Vergleiche die ähnlichen Wortformen. Der Buchtitel steht getrennt von der Stelle über den Sohn.",
      explanationDe: "брат heißt Bruder, братья heißt Brüder, сын heißt Sohn. Im Titel steht Братья. сыном steht im ersten Satz.",
      checks: [
        {
          kind: "select",
          promptDe: "Welches Wort bedeutet Brüder?",
          choices: ["братья", "брать", "брат"],
          answer: "братья",
          show: "none",
        },
        {
          kind: "select",
          promptDe: "Welches Wort bedeutet Sohn?",
          choices: ["сын", "сыны", "сыном"],
          answer: "сын",
          show: "none",
        },
        {
          kind: "mark",
          promptDe: "Tippe im Buchtitel das Wort an, das die Brüder nennt.",
          text: "Братья Карамазовы",
          targets: ["Братья"],
          answer: "Братья",
          show: "none",
        },
      ],
    },
  },
  {
    day: 4,
    title: "Федор Павлович",
    letters: ["Ф", "Ё", "П", "Ч", "У"],
    letterNotes: notesFor(["Ф", "Ё", "П", "Ч", "У"]),
    introduce: ["Ф ф", "Ё ё", "П п", "Ч ч", "У у"],
    sourceSpans: [spans.fedorPavlovich],
    audio: ["Федор", "Павлович"],
    reviewMeaningDe: "Vorname und Vatersname",
    closing: {
      kind: "checks",
      promptDe: "Zerlege den Namen und erkenne die Schreibweise der Quelle.",
      answer: "Федор",
      evidence: [spans.fedorPavlovich],
      hintDe: "Lies beide Namensteile und vergleiche е und ё.",
      explanationDe: "Федор ist der Vorname, Павлович der Vatersname. Die Quelle schreibt Федор ohne ё. Фёдор ist dieselbe Person.",
      checks: [
        {
          kind: "select",
          promptDe: "Welches Wort ist der Vorname?",
          choices: ["Федор", "Павлович"],
          answer: "Федор",
          show: "none",
          text: "Федор Павлович",
        },
        {
          kind: "select",
          promptDe: "Welches Wort ist der Vatersname?",
          choices: ["Федор", "Павлович"],
          answer: "Павлович",
          show: "none",
          text: "Федор Павлович",
        },
        {
          kind: "select",
          promptDe: "Welche Schreibweise steht in der Quelle?",
          choices: ["Федор", "Фёдор"],
          answer: "Федор",
          show: "none",
        },
      ],
    },
  },
  {
    day: 5,
    title: "был третьим сыном",
    letters: ["Г", "Ж", "Ш", "Ц", "Х"],
    letterNotes: notesFor(["Г", "Ж", "Ш", "Ц", "Х"]),
    introduce: ["Г г", "Ж ж", "Ш ш", "Ц ц", "Х х"],
    forms: ["был", "сын", "сыном"],
    formNotes: { был: "war", сын: "Sohn", сыном: "Sohn, Form nach был" },
    sourceSpans: [spans.opening],
    audio: ["был", "сын", "сыном"],
    learningTextId: "lt-three-sons",
    reviewMeaningDe: "war der dritte Sohn",
    closing: {
      kind: "checks",
      promptDe: "Markiere im Satzanfang das Wort für die Vergangenheit und die Form von Sohn.",
      answer: "был|сыном",
      evidence: [spans.byl, spans.synom],
      hintDe: "Suche die Vergangenheit und die Form nach diesem Wort.",
      explanationDe: "был zeigt die Vergangenheit. сын steht hier als сыном. был третьим сыном ist die Einheit.",
      checks: [
        {
          kind: "mark",
          promptDe: "Markiere im Satzanfang das Wort für die Vergangenheit und die Form von Sohn.",
          text: "Алексей Федорович Карамазов был третьим сыном",
          targets: ["был", "сыном"],
          answer: "был|сыном",
          show: "source",
        },
      ],
    },
  },
  {
    day: 6,
    title: "Alle Zeichen",
    letters: ["Э", "Ю", "Щ", "Ъ"],
    letterNotes: notesFor(["Э", "Ю", "Щ", "Ъ"]),
    introduce: ["Э э", "Ю ю", "Щ щ", "Ъ ъ"],
    sourceSpans: [spans.alexeyFull, spans.ivan],
    audio: ["Алексей", "Иван"],
    reviewMeaningDe: "zwei Vornamen",
    closing: {
      kind: "checks",
      promptDe: "Lies ohne Umschrift zwei Namen und drei Silben.",
      answer: "Iwan",
      evidence: [spans.alexeyFull, spans.ivan],
      hintDe: "Lies jedes Zeichen und setze die Silbe zusammen.",
      explanationDe: "Алексей liest sich Aleksej, Иван liest sich Iwan. ма, зо und ты lesen sich ma, so, ty.",
      checks: [
        {
          kind: "select",
          promptDe: "Wie liest du diesen Namen?",
          choices: ["Aleksej", "Iwan", "Fjodor"],
          answer: "Aleksej",
          show: "none",
          text: "Алексей",
          saveConfusions: true,
        },
        {
          kind: "select",
          promptDe: "Wie liest du diesen Namen?",
          choices: ["Aleksej", "Iwan", "Fjodor"],
          answer: "Iwan",
          show: "none",
          text: "Иван",
          saveConfusions: true,
        },
        {
          kind: "select",
          promptDe: "Wie liest du diese Silbe?",
          choices: ["ma", "so", "ty"],
          answer: "ma",
          show: "none",
          text: "ма",
          saveConfusions: true,
        },
        {
          kind: "select",
          promptDe: "Wie liest du diese Silbe?",
          choices: ["ma", "so", "ty"],
          answer: "so",
          show: "none",
          text: "зо",
          saveConfusions: true,
        },
        {
          kind: "select",
          promptDe: "Wie liest du diese Silbe?",
          choices: ["ma", "so", "ty"],
          answer: "ty",
          show: "none",
          text: "ты",
          saveConfusions: true,
        },
      ],
    },
  },
  {
    day: 7,
    title: "Это, он, она",
    letters: [],
    introduce: [],
    forms: ["это", "он", "она", "отец", "мать"],
    formNotes: { это: "das ist / dies", он: "er", она: "sie", отец: "Vater", мать: "Mutter" },
    sourceSpans: [spans.ivanAlexey],
    learningTextId: "lt-ivan-brother",
    reviewMeaningDe: "Iwan und Alexej",
    closing: {
      kind: "checks",
      promptDe: "Wer ist wessen Bruder?",
      answer: "Иван ist der Bruder von Алексей",
      evidence: [],
      learningTextId: "lt-ivan-brother",
      hintDe: "Achte darauf, auf wen sich das Pronomen bezieht.",
      explanationDe: "Он bezieht sich auf Иван. Im Russischen fehlt hier das deutsche „ist“.",
      checks: [
        {
          kind: "select",
          promptDe: "Wer ist wessen Bruder?",
          choices: [
            "Иван ist der Bruder von Алексей",
            "Иван ist der Vater von Алексей",
            "Иван ist der Bruder von Отец",
          ],
          answer: "Иван ist der Bruder von Алексей",
          show: "lerntext",
          learningTextId: "lt-ivan-brother",
        },
      ],
    },
  },
  {
    day: 8,
    title: "Namensformen",
    letters: [],
    introduce: [],
    forms: ["Алексей", "Алеша", "Алексей Федорович"],
    sourceSpans: [spans.alexeyFull, spans.alesha, spans.authorAlexey],
    reviewMeaningDe: "Namensformen von Alexej",
    closing: {
      kind: "checks",
      promptDe: "Weise die drei Formen zu und unterscheide Vatersname und Familienname.",
      answer: "Алеша",
      evidence: [spans.alexey, spans.alesha, spans.alexeyFull],
      hintDe: "Vergleiche die Länge der Formen und die beiden hinteren Namensteile.",
      explanationDe: "Алексей ist die Vollform, Алеша die Kurzform, Алексей Федорович die Anrede. Федорович ist der Vatersname, Карамазов der Familienname.",
      checks: [
        {
          kind: "select",
          promptDe: "Welche Rolle hat diese Form?",
          choices: ["Vollform", "Kurzform", "Anrede mit Vatersname"],
          answer: "Vollform",
          show: "none",
          text: "Алексей",
        },
        {
          kind: "select",
          promptDe: "Welche Rolle hat diese Form?",
          choices: ["Vollform", "Kurzform", "Anrede mit Vatersname"],
          answer: "Kurzform",
          show: "none",
          text: "Алеша",
        },
        {
          kind: "select",
          promptDe: "Welche Rolle hat diese Form?",
          choices: ["Vollform", "Kurzform", "Anrede mit Vatersname"],
          answer: "Anrede mit Vatersname",
          show: "none",
          text: "Алексей Федорович",
        },
        {
          kind: "select",
          promptDe: "Welches Wort ist der Vatersname?",
          choices: ["Алексей", "Федорович", "Карамазов"],
          answer: "Федорович",
          show: "none",
          text: "Алексей Федорович Карамазов",
        },
        {
          kind: "select",
          promptDe: "Welches Wort ist der Familienname?",
          choices: ["Алексей", "Федорович", "Карамазов"],
          answer: "Карамазов",
          show: "none",
          text: "Алексей Федорович Карамазов",
        },
      ],
    },
  },
  {
    day: 9,
    title: "третий сын",
    letters: [],
    introduce: [],
    forms: ["первый", "второй", "третий", "сын", "сыном"],
    formNotes: { первый: "erster", второй: "zweiter", третий: "dritter", сын: "Sohn", сыном: "Sohn, Form nach был" },
    sourceSpans: [spans.opening],
    learningTextId: "lt-anton",
    reviewMeaningDe: "dritter Sohn",
    closing: {
      kind: "checks",
      promptDe: "Markiere die zwei Wörter, die belegen, der wievielte Sohn er war.",
      answer: "третьим|сыном",
      evidence: [spans.tretimSynom],
      hintDe: "Suche die Ordnungszahl und das Wort für Sohn.",
      explanationDe: "третьим сыном belegt „dritter Sohn“. был zeigt die Vergangenheit.",
      checks: [
        {
          kind: "mark",
          promptDe: "Markiere die zwei Wörter, die belegen, der wievielte Sohn er war.",
          text: "Алексей Федорович Карамазов был третьим сыном",
          targets: ["третьим", "сыном"],
          answer: "третьим|сыном",
          show: "source",
        },
      ],
    },
  },
  {
    day: 10,
    title: "Федора und помещик",
    letters: [],
    introduce: [],
    forms: ["помещик", "Федора"],
    formNotes: { помещик: "Gutsbesitzer, historisches Wort", Федора: "Zugehörigkeitsform zu Федор" },
    sourceSpans: [sentenceStart],
    reviewMeaningDe: "Sohn und Vater im Satzanfang",
    closing: {
      kind: "checks",
      promptDe: "Markiere den Vornamen des Sohnes und den Vornamen des Vaters. Vergleiche danach die beiden Familiennamen.",
      answer: "Алексей|Федора",
      evidence: [spans.alexey, spans.fedora, spans.surname, spans.familyEnding],
      hintDe: "Lies den Satzanfang von vorn und dann die Angabe nach помещика.",
      explanationDe: "Федора ist die Zugehörigkeitsform zu Федор. помещика ist die Form von помещик. Карамазов und Карамазова sind derselbe Familienname mit verschiedener Endung.",
      checks: [
        {
          kind: "mark",
          promptDe: "Markiere den Vornamen des Sohnes und den Vornamen des Vaters.",
          text: p1.text.slice(0, sentenceEnd),
          targets: ["Алексей", "Федора"],
          answer: "Алексей|Федора",
          show: "source",
        },
        {
          kind: "select",
          promptDe: "Sind die beiden Familiennamen derselbe Name?",
          choices: ["ja, nur die Endung ist anders", "nein, es sind zwei Familien"],
          answer: "ja, nur die Endung ist anders",
          show: "none",
          text: "Карамазов Карамазова",
        },
      ],
    },
  },
  {
    day: 11,
    title: "был, была, были, не",
    letters: [],
    introduce: [],
    forms: ["был", "была", "были", "не", "дома", "там"],
    formNotes: { был: "war", была: "war, weiblich", были: "waren", не: "nicht", дома: "zu Hause", там: "dort" },
    sourceSpans: [spans.byl],
    learningTextId: "lt-was-not",
    reviewMeaningDe: "war, war nicht",
    closing: {
      kind: "checks",
      promptDe: "Wer war wo, und wer war ausdrücklich nicht dort?",
      answer: "Отец",
      evidence: [],
      learningTextId: "lt-was-not",
      hintDe: "Lies, wer war, und wo die Verneinung steht.",
      explanationDe: "Иван war zu Hause, die Mutter war dort, der Vater war ausdrücklich nicht dort. не был heißt: war nicht.",
      checks: [
        {
          kind: "select",
          promptDe: "Wer war zu Hause?",
          choices: ["Иван", "Мать", "Отец"],
          answer: "Иван",
          show: "lerntext",
          learningTextId: "lt-was-not",
        },
        {
          kind: "select",
          promptDe: "Wer war dort?",
          choices: ["Иван", "Мать", "Отец"],
          answer: "Мать",
          show: "lerntext",
          learningTextId: "lt-was-not",
        },
        {
          kind: "select",
          promptDe: "Wer war ausdrücklich nicht dort?",
          choices: ["Иван", "Мать", "Отец"],
          answer: "Отец",
          show: "lerntext",
          learningTextId: "lt-was-not",
        },
      ],
    },
  },
  {
    day: 12,
    title: "Satzanfang und neue Sätze",
    letters: [],
    introduce: [],
    sourceSpans: [spans.opening],
    learningTextIds: ["lt-mini-1", "lt-mini-2", "lt-mini-3", "lt-mini-4", "lt-mini-5"],
    reviewMeaningDe: "Satzanfang über den dritten Sohn",
    closing: {
      kind: "checks",
      promptDe: "Lies den Satzanfang erneut. Löse danach die fünf Lerntexte.",
      answer: "zweiter Sohn",
      evidence: [spans.opening],
      hintDe: "Lies jeden Lerntext für sich. Die Romanhandlung beantwortet diese Sätze nicht.",
      explanationDe: "Der Satzanfang nennt den dritten Sohn. Die fünf Lerntexte gelten anderen Personen.",
      checks: [
        {
          kind: "select",
          promptDe: "Lies den Satzanfang. Der wievielte Sohn ist genannt?",
          choices: ["der erste", "der zweite", "der dritte"],
          answer: "der dritte",
          show: "source",
        },
        {
          kind: "select",
          promptDe: "Wer ist zu Hause?",
          choices: ["die Mutter", "der Vater", "der Sohn"],
          answer: "die Mutter",
          show: "lerntext",
          learningTextId: "lt-mini-1",
        },
        {
          kind: "select",
          promptDe: "Der wievielte Sohn ist genannt?",
          choices: ["der erste", "der zweite", "der dritte"],
          answer: "der erste",
          show: "lerntext",
          learningTextId: "lt-mini-2",
        },
        {
          kind: "select",
          promptDe: "Der wievielte Sohn ist genannt?",
          choices: ["der erste", "der zweite", "der dritte"],
          answer: "der zweite",
          show: "lerntext",
          learningTextId: "lt-mini-3",
        },
        {
          kind: "select",
          promptDe: "War die genannte Person zu Hause?",
          choices: ["ja", "nein"],
          answer: "nein",
          show: "lerntext",
          learningTextId: "lt-mini-4",
        },
        {
          kind: "select",
          promptDe: "Wer ist die genannte Person?",
          choices: ["die Mutter", "der Vater", "der Sohn"],
          answer: "die Mutter",
          show: "lerntext",
          learningTextId: "lt-mini-5",
        },
      ],
    },
  },
];

const reviewByDay = {
  1: [{ prompt: "Карамазов", answer: "Familienname" }],
  2: [
    { prompt: "Алексей", answer: "Vorname" },
    { prompt: "Иван", answer: "Vorname" },
  ],
  3: [
    { prompt: "Братья", answer: "Brüder" },
    { prompt: "Карамазовы", answer: "Familienname" },
    { prompt: "сыном", answer: "Sohn, Form nach был" },
  ],
  4: [
    { prompt: "Федора", answer: "Vorname" },
    { prompt: "Павловича", answer: "Vatersname" },
    { prompt: "Карамазова", answer: "Familienname" },
  ],
  5: [{ prompt: "Алексей Федорович Карамазов был третьим сыном", answer: "war der dritte Sohn" }],
  6: [
    { prompt: "Алексей", answer: "Vorname" },
    { prompt: "Федорович", answer: "Vatersname" },
    { prompt: "Карамазов", answer: "Familienname" },
    { prompt: "Иван", answer: "Vorname" },
  ],
  7: [{ prompt: "Иван и Алексей", answer: "Iwan und Alexej" }],
  8: [
    { prompt: "Алексей", answer: "Vollform", question: "Welche Rolle hat diese Form?" },
    { prompt: "Алеша", answer: "Kurzform", question: "Welche Rolle hat diese Form?" },
    { prompt: "Алексей Федорович", answer: "Anrede mit Vatersname", question: "Welche Rolle hat diese Form?" },
    { prompt: "Федорович", answer: "Vatersname" },
    { prompt: "Карамазов", answer: "Familienname" },
  ],
  9: [{ prompt: "Алексей Федорович Карамазов был третьим сыном", answer: "dritter Sohn" }],
  10: [{ prompt: slice(sentenceStart), answer: "Sohn und Vater im Satzanfang" }],
  11: [{ prompt: "был", answer: "war" }],
  12: [{ prompt: "Алексей Федорович Карамазов был третьим сыном", answer: "Satzanfang über den dritten Sohn" }],
};

for (const session of sessions) {
  session.reviewItems = reviewByDay[session.day];
  if (!session.reviewItems?.length) throw new Error(`Wiederholung fehlt: Tag ${session.day}`);
}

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
  дома: { lemma: "дома", meaning: "zu Hause", pos: "Adverb" },
  там: { lemma: "там", meaning: "dort", pos: "Adverb" },
  первый: { lemma: "первый", meaning: "erster", pos: "Zahlwort" },
  второй: { lemma: "второй", meaning: "zweiter", pos: "Zahlwort" },
  третий: { lemma: "третий", meaning: "dritter", pos: "Zahlwort" },
  вторым: { lemma: "второй", meaning: "zweiter, Form nach был", pos: "Zahlwort" },
  помещик: { lemma: "помещик", meaning: "Gutsbesitzer, historisches Wort", pos: "Nomen" },
  и: { lemma: "и", meaning: "und", pos: "Konjunktion" },
  нина: { lemma: "Нина", meaning: "Vorname", pos: "Name" },
  борис: { lemma: "Борис", meaning: "Vorname", pos: "Name" },
  павел: { lemma: "Павел", meaning: "Vorname", pos: "Name" },
  антон: { lemma: "Антон", meaning: "Vorname", pos: "Name" },
  анна: { lemma: "Анна", meaning: "Vorname", pos: "Name" },
};

const course = {
  courseVersion: 4,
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
