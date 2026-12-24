#!/usr/bin/env node
/**
 * Aligns every Russian paragraph of Book I to the German edition.
 * German is context for a free translation, never a word-for-word match.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ru = JSON.parse(readFileSync(join(root, "content/ru.json"), "utf8"));
const de = JSON.parse(readFileSync(join(root, "content/de.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(root, "content/manifest.json"), "utf8"));

/** German paragraph indexes inside the same chapter. Empty means missing. */
const CHAPTER_MAP = {
  1: [[0], [1], [2, 3]],
  2: [[0], [1]],
  3: [[0], [1], [2], [3], [4], [5], [6]],
  4: [[0], [1], [2], [3], [4], [5], [6], [7], [8], [9], [10]],
  5: [[0], [1], [2], [3, 4, 5], [6], [7], [8]],
};

const ANCHORS = {
  "1:1": { ru: "Алексей", de: "Alexej" },
  "1:2": { ru: "три сына", de: "drei Söhne" },
  "1:3": { ru: "Аделаида Ивановна", de: "Adelaida" },
  "2:1": { ru: "Григорий", de: "Grigori" },
  "2:2": { ru: "Дмитрий Федорович", de: "Dmitri" },
  "3:1": { ru: "Софью Ивановну", de: "Sofja" },
  "3:2": { ru: "генеральша", de: "Generalin" },
  "3:3": { ru: "Ефим Петрович", de: "Jefim" },
  "3:4": { ru: "Иван Федорович", de: "Iwan" },
  "3:5": { ru: "Дмитрия Федоровича", de: "Dmitri" },
  "3:6": { ru: "посредника", de: "vermitteln" },
  "3:7": { ru: "Алексей Федорович", de: "Alexej" },
  "4:1": { ru: "двадцать лет", de: "zwanzig" },
  "4:2": { ru: "Поленова", de: "Poljonow" },
  "4:3": { ru: "Италию", de: "Italien" },
  "4:4": { ru: "могилу своей матери", de: "Grab seiner Mutter" },
  "4:5": { ru: "Одессе", de: "Odessa" },
  "4:6": { ru: "кадык", de: "Kinn" },
  "4:7": { ru: "послушником", de: "Novizen" },
  "4:8": { ru: "Алешу", de: "Aljoscha" },
  "4:9": { ru: "крючьев", de: "Feuerhaken" },
  "4:10": { ru: "тени крючьев", de: "Schatten von Feuerhaken" },
  "4:11": { ru: "сентиментален", de: "sentimental" },
  "5:1": { ru: "Алеша", de: "Aljoscha" },
  "5:2": { ru: "не кончил курса", de: "Gymnasium nicht beendet" },
  "5:3": { ru: "Зосима", de: "Sossima" },
  "5:4": { ru: "Старец Зосима", de: "Sossima" },
  "5:5": { ru: "Дмитрием Федоровичем", de: "Dmitri" },
  "5:6": { ru: "семейная сходка", de: "Treffen" },
  "5:7": { ru: "Алеша", de: "Aljoscha" },
};

function paras(edition, chapter) {
  return edition.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter && p.kind === "chapter");
}

function fullSpan(paragraph) {
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start: 0,
    end: paragraph.text.length,
  };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const passages = [];
const chapters = [];

for (const chapter of [1, 2, 3, 4, 5]) {
  const ruParas = paras(ru, chapter);
  const deParas = paras(de, chapter);
  const map = CHAPTER_MAP[chapter];
  if (!map) fail(`Keine Karte für Buch I, Kapitel ${chapter}.`);
  if (map.length !== ruParas.length) {
    fail(`Kapitel ${chapter}: ${ruParas.length} russische Absätze, Karte hat ${map.length}.`);
  }

  const usedDe = new Set();
  let open = 0;
  let missing = 0;

  ruParas.forEach((ruPara, index) => {
    const deIndexes = map[index];
    const deSpans = [];
    for (const deIndex of deIndexes) {
      const dePara = deParas[deIndex];
      if (!dePara) fail(`Kapitel ${chapter}: deutscher Absatz ${deIndex} fehlt.`);
      if (usedDe.has(deIndex)) fail(`Kapitel ${chapter}: deutscher Absatz ${deIndex} doppelt zugeordnet.`);
      usedDe.add(deIndex);
      deSpans.push(fullSpan(dePara));
    }

    const anchor = ANCHORS[`${chapter}:${index + 1}`];
    if (anchor) {
      if (!ruPara.text.includes(anchor.ru)) fail(`Anker fehlt russisch ${chapter}:${index + 1} ${anchor.ru}`);
      const deText = deIndexes.map((i) => deParas[i].text).join("\n");
      if (deIndexes.length && !deText.includes(anchor.de)) {
        fail(`Anker fehlt deutsch ${chapter}:${index + 1} ${anchor.de}`);
      }
    }

    const alignment = deSpans.length ? "context" : "missing";
    if (alignment === "missing") missing += 1;
    else open += 1;

    passages.push({
      id: `b1c${chapter}-p${index + 1}`,
      sceneId: `b1c${chapter}`,
      order: passages.length + 1,
      chapter,
      ru: [fullSpan(ruPara)],
      de: deSpans,
      alignment,
      register: ruPara.dialogue ? "dialogue" : "narration",
      reservedForTest: false,
      note:
        alignment === "missing"
          ? "Keine deutsche Stelle."
          : deSpans.length > 1
            ? "Ein russischer Absatz, mehrere deutsche Absätze. Nur Kontext."
            : "Nur Kontext, keine wortgenaue Entsprechung.",
    });
  });

  if (usedDe.size !== deParas.length) {
    fail(`Kapitel ${chapter}: ${deParas.length - usedDe.size} deutsche Absätze ohne russischen Absatz.`);
  }

  chapters.push({
    chapter,
    ruParagraphs: ruParas.length,
    deParagraphs: deParas.length,
    context: open,
    missing,
    verified: 0,
  });
}

const alignment = {
  scope: "book-1",
  canonical: "ru",
  help: "de",
  sourceEditionId: manifest.sourceOfTruth,
  helpEditionId: manifest.helpEdition,
  note: "Deutsche Stellen sind Kontext einer freien Übersetzung, keine wortgenaue Entsprechung. Stand context heißt: zugeordnet, aber nicht als wortgenau geprüft.",
  chapters,
  passages,
};

writeFileSync(join(root, "content/alignment-book1.json"), JSON.stringify(alignment, null, 2));
writeFileSync(
  join(root, "content/alignment-b1c1.json"),
  JSON.stringify(
    {
      scope: "book-1-chapter-1",
      canonical: "ru",
      help: "de",
      note: alignment.note,
      passages: passages.filter((p) => p.chapter === 1).map(({ chapter, note, ...rest }) => rest),
    },
    null,
    2,
  ),
);

console.log(`Buch I zugeordnet: ${passages.length} russische Absätze.`);
for (const chapter of chapters) {
  console.log(
    `Kapitel ${chapter.chapter}: ru ${chapter.ruParagraphs}, de ${chapter.deParagraphs}, Kontext ${chapter.context}, fehlend ${chapter.missing}`,
  );
}
