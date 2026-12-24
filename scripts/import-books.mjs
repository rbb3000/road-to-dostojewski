#!/usr/bin/env node
/**
 * Repeatable import of the two provided EPUB editions.
 * Original files are read only. Generated JSON is versioned by content hash.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "content");
const tmpRoot = join(root, ".import-tmp");

const RU_FILE = "Братья Карамазовы - Федор Михайлович Достоевский - EPUB.epub";
const DE_FILE = "die-brueder-karamasow.epub";

const RU_BOOKS = [
  "первая",
  "вторая",
  "третья",
  "четвертая",
  "пятая",
  "шестая",
  "седьмая",
  "восьмая",
  "девятая",
  "десятая",
  "одиннадцатая",
  "двенадцатая",
];

const DE_BOOK_WORDS = {
  Erstes: 1,
  Zweites: 2,
  Drittes: 3,
  Viertes: 4,
  Fünftes: 5,
  Sechstes: 6,
  Siebentes: 7,
  Achtes: 8,
  Neuntes: 9,
  Zehntes: 10,
  Elftes: 11,
  Zwölftes: 12,
};

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ""));
}

function unzip(epubPath, dest) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  execFileSync("unzip", ["-q", "-o", epubPath, "-d", dest]);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readRequired(path, label) {
  if (!existsSync(path)) fail(`EPUB nicht lesbar: ${label} fehlt (${path}).`);
  return readFileSync(path, "utf8");
}

function extractBlocks(html) {
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!body) return [];
  const blocks = [];
  const re = /<(h[1-4]|p|blockquote)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = re.exec(body[1]))) {
    blocks.push({ tag: match[1].toLowerCase(), attrs: match[2] || "", inner: match[3] });
  }
  return blocks;
}

function separateGermanNotes(inner) {
  const footnotes = [];
  const tooltips = [];
  let textHtml = inner.replace(/<span class="footnote">([\s\S]*?)<\/span>/gi, (_, note) => {
    footnotes.push(stripTags(note).trim());
    return "";
  });
  textHtml = textHtml.replace(
    /<span title="([^"]*)" class="tooltip">([\s\S]*?)<\/span>/gi,
    (_, title, word) => {
      tooltips.push({ word: stripTags(word), note: decodeEntities(title) });
      return word;
    },
  );
  const text = stripTags(textHtml).replace(/[ \t]+\n/g, "\n").trim();
  return { text, footnotes, tooltips };
}

function separateRussianNotes(inner) {
  const refs = [];
  const textHtml = inner.replace(
    /<a\b[^>]*href="[^"]*section(\d+)\.xhtml#n_(\d+)"[^>]*>[\s\S]*?<\/a>/gi,
    (_, section, num) => {
      refs.push({ note: Number(num), section: Number(section) });
      return "";
    },
  );
  const text = stripTags(textHtml).replace(/\u00a0/g, "\u00a0").trim();
  return { text, refs };
}

function romanValue(token) {
  const map = { I: 1, V: 5, X: 10 };
  let total = 0;
  for (let i = 0; i < token.length; i++) {
    const cur = map[token[i]] || 0;
    const next = map[token[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

function importRussian(epubPath) {
  const bytes = readFileSync(epubPath);
  const editionId = `ru-${sha256(bytes).slice(0, 16)}`;
  const dest = join(tmpRoot, "ru");
  try {
    unzip(epubPath, dest);
  } catch (err) {
    fail(`Russische EPUB konnte nicht entpackt werden: ${err.message}`);
  }
  const opf = readRequired(join(dest, "OEBPS/content.opf"), "content.opf");
  const title = (opf.match(/<dc:title>([^<]+)<\/dc:title>/) || [])[1];
  if (!title) fail("Russische EPUB: Titel fehlt in der OPF.");

  const textDir = join(dest, "OEBPS/Text");
  const files = readdirSync(textDir).filter((f) => f.endsWith(".xhtml"));
  if (!files.includes("section5.xhtml") || !files.includes("section2.xhtml")) {
    fail("Russische EPUB: erwartete Kapiteldateien fehlen.");
  }

  const sections = [];
  const footnotes = [];
  const editorial = [];
  const paragraphs = [];
  let paragraphOrder = 0;

  const titleHtml = readRequired(join(textDir, "title.xhtml"), "title.xhtml");
  const titlePageText = stripTags(titleHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1]).replace(/\s+/g, " ").trim();
  editorial.push({
    id: `${editionId}:editorial:title`,
    kind: "title-page",
    text: titlePageText,
  });
  const workTitle = (titleHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  if (workTitle) {
    paragraphs.push({
      id: `${editionId}:title`,
      editionId,
      order: 0,
      section: 0,
      indexInSection: 1,
      unitId: "title",
      kind: "title",
      part: null,
      book: null,
      chapter: null,
      text: stripTags(workTitle).trim(),
      footnoteRefs: [],
      dialogue: false,
    });
  }

  let part = null;
  let book = null;
  let chapter = null;
  let unit = null;

  const sectionNumbers = files
    .map((f) => {
      const m = f.match(/^section(\d+)\.xhtml$/);
      return m ? Number(m[1]) : null;
    })
    .filter((n) => n != null)
    .sort((a, b) => a - b);

  for (const num of sectionNumbers) {
    const html = readRequired(join(textDir, `section${num}.xhtml`), `section${num}.xhtml`);
    const heading = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
    const noteFile = html.match(/id="n_(\d+)"/);
    if (heading === "notes" || noteFile) {
      if (noteFile) {
        const p = html.match(/<p>([\s\S]*?)<\/p>/);
        footnotes.push({
          id: `${editionId}:note:${noteFile[1]}`,
          number: Number(noteFile[1]),
          text: p ? stripTags(p[1]).trim() : "",
          sourceSection: num,
        });
      } else {
        editorial.push({
          id: `${editionId}:editorial:notes`,
          kind: "notes-heading",
          text: "Примечания",
        });
      }
      continue;
    }

    const blocks = extractBlocks(html);
    const h2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) =>
      stripTags(m[1].replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, "")).trim(),
    );

    if (num === 1) {
      unit = { kind: "front", id: "dedication-epigraph" };
    } else if (h2[0] === "От автора") {
      unit = { kind: "author-note", id: "author-note", title: "От автора" };
      part = null;
      book = null;
      chapter = null;
    } else if (h2[0] && /^Часть /.test(h2[0])) {
      part = h2[0];
      unit = { kind: "part", id: `part-${part}`, title: part };
      book = null;
      chapter = null;
    } else if (h2[0] && /^Книга /.test(h2[0])) {
      const word = h2[0].replace(/^Книга\s+/, "").trim();
      const bookNumber = RU_BOOKS.indexOf(word) + 1;
      book = { number: bookNumber, title: h2[1] || h2[0], label: h2[0] };
      chapter = null;
      unit = { kind: "book", id: `book-${bookNumber}`, title: `${h2[0]} ${h2[1] || ""}`.trim() };
    } else if (h2[0] === "Эпилог") {
      book = { number: 13, title: "Эпилог", label: "Эпилог" };
      chapter = null;
      unit = { kind: "epilogue", id: "epilogue", title: "Эпилог" };
    } else if (h2[0] && /^[IVX]+$/.test(h2[0]) && book) {
      chapter = { number: romanValue(h2[0]), numeral: h2[0], title: h2[1] || "" };
      unit = {
        kind: book.number === 13 ? "epilogue-chapter" : "chapter",
        id: book.number === 13 ? `epilogue-${chapter.number}` : `book-${book.number}-ch-${chapter.number}`,
        title: `${h2[0]} ${h2[1] || ""}`.trim(),
      };
    }

    const sectionParagraphs = [];
    const headingNotes = [];
    for (const block of blocks) {
      if (block.tag.startsWith("h")) {
        const separatedHeading = separateRussianNotes(block.inner);
        headingNotes.push(...separatedHeading.refs);
      }
    }
    let pIndex = 0;
    for (const block of blocks) {
      if (block.tag !== "p") continue;
      const separated = separateRussianNotes(block.inner);
      if (!separated.text) continue;
      pIndex += 1;
      paragraphOrder += 1;
      const paragraph = {
        id: `${editionId}:p:${paragraphOrder}`,
        editionId,
        order: paragraphOrder,
        section: num,
        indexInSection: pIndex,
        unitId: unit?.id || `section-${num}`,
        kind: unit?.kind || "other",
        part,
        book: book?.number ?? null,
        chapter: chapter?.number ?? null,
        text: separated.text,
        footnoteRefs: separated.refs,
        dialogue: /^[—–-]/.test(separated.text),
      };
      paragraphs.push(paragraph);
      sectionParagraphs.push(paragraph.id);
    }

    if (num === 1) {
      const authorLine = html.match(/<div class="epigraph_author">([\s\S]*?)<\/div>/);
      const text = authorLine ? stripTags(authorLine[1]).trim() : "";
      if (text) {
        pIndex += 1;
        paragraphOrder += 1;
        const paragraph = {
          id: `${editionId}:p:${paragraphOrder}`,
          editionId,
          order: paragraphOrder,
          section: num,
          indexInSection: pIndex,
          unitId: "dedication-epigraph",
          kind: "front",
          part: null,
          book: null,
          chapter: null,
          text,
          footnoteRefs: [],
          dialogue: false,
        };
        paragraphs.push(paragraph);
        sectionParagraphs.push(paragraph.id);
      }
    }

    sections.push({
      section: num,
      heading,
      unitId: unit?.id || null,
      kind: unit?.kind || "other",
      part,
      book: book?.number ?? null,
      chapter: chapter?.number ?? null,
      paragraphIds: sectionParagraphs,
      headingNotes,
    });
  }

  return {
    editionId,
    language: "ru",
    role: "source",
    fileName: RU_FILE,
    sha256: sha256(bytes),
    byteLength: bytes.length,
    title,
    orthography: detectOrthography(paragraphs.map((p) => p.text).join("\n")),
    sections,
    paragraphs,
    footnotes,
    editorial,
  };
}

function detectOrthography(text) {
  const pre = (text.match(/[ѣіѳѵѢІѲѴ]/g) || []).length;
  return {
    preReformCharacters: pre,
    modernReadingViewNeeded: pre > 0,
    yoCount: (text.match(/[ёЁ]/g) || []).length,
  };
}

function importGerman(epubPath) {
  const bytes = readFileSync(epubPath);
  const editionId = `de-${sha256(bytes).slice(0, 16)}`;
  const dest = join(tmpRoot, "de");
  try {
    unzip(epubPath, dest);
  } catch (err) {
    fail(`Deutsche EPUB konnte nicht entpackt werden: ${err.message}`);
  }
  const opf = readRequired(join(dest, "OEBPS/content.opf"), "content.opf");
  const title = (opf.match(/<dc:title>([^<]+)<\/dc:title>/) || [])[1];
  if (!title) fail("Deutsche EPUB: Titel fehlt in der OPF.");

  const paragraphs = [];
  const footnotes = [];
  const editorial = [];
  const sections = [];
  let paragraphOrder = 0;
  let noteOrder = 0;

  for (let i = 1; i <= 16; i++) {
    const file = `chapter-${String(i).padStart(4, "0")}.xhtml`;
    const html = readRequired(join(dest, "OEBPS", file), file);
    const blocks = extractBlocks(html);
    let part = null;
    let book = null;
    let chapter = null;
    let unitKind = "other";
    let unitId = `file-${i}`;

    if (i === 1) {
      unitKind = "title-page";
      editorial.push({
        id: `${editionId}:editorial:title`,
        kind: "title-page",
        text: stripTags(html.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1]).replace(/\s+/g, " ").trim(),
      });
    } else if (i === 2) {
      unitKind = "author-note";
      unitId = "author-note";
    } else if (i === 16) {
      unitKind = "editorial-index";
      editorial.push({
        id: `${editionId}:editorial:index`,
        kind: "name-index",
        text: "Anhang: Namensregister",
      });
    } else if (i === 15) {
      unitKind = "epilogue";
      book = 13;
      unitId = "epilogue";
    }

    const sectionParagraphs = [];
    let pIndex = 0;
    for (const block of blocks) {
      const plain = stripTags(block.inner.replace(/<[^>]+>/g, "")).trim();
      if (block.tag === "h1" && /Teil$/.test(plain)) {
        part = plain;
        continue;
      }
      if (block.tag === "h2" && /Buch$/.test(plain)) {
        const word = plain.replace(/\s+Buch$/, "");
        book = DE_BOOK_WORDS[word] || null;
        chapter = null;
        unitKind = "book";
        unitId = book ? `book-${book}` : unitId;
        continue;
      }
      if (block.tag === "h1" && plain === "Epilog") {
        book = 13;
        unitKind = "epilogue";
        unitId = "epilogue";
        continue;
      }
      if (block.tag === "h4") {
        const m = plain.match(/^(\d+)\.\s*(.*)$/);
        if (m && book) {
          chapter = Number(m[1]);
          unitKind = book === 13 ? "epilogue-chapter" : "chapter";
          unitId = book === 13 ? `epilogue-${chapter}` : `book-${book}-ch-${chapter}`;
        }
        continue;
      }
      if (block.tag !== "p" && block.tag !== "blockquote") continue;
      if (i === 1 || i === 16) continue;

      const separated = separateGermanNotes(block.inner);
      if (!separated.text) continue;
      pIndex += 1;
      paragraphOrder += 1;
      const id = `${editionId}:p:${paragraphOrder}`;
      for (const note of separated.footnotes) {
        noteOrder += 1;
        footnotes.push({
          id: `${editionId}:note:${noteOrder}`,
          paragraphId: id,
          kind: "footnote",
          text: note,
        });
      }
      for (const tip of separated.tooltips) {
        noteOrder += 1;
        footnotes.push({
          id: `${editionId}:note:${noteOrder}`,
          paragraphId: id,
          kind: "tooltip",
          word: tip.word,
          text: tip.note,
        });
      }
      const paragraph = {
        id,
        editionId,
        order: paragraphOrder,
        file: i,
        indexInFile: pIndex,
        unitId,
        kind: i === 2 ? "author-note" : unitKind === "epilogue" && !chapter ? "epilogue" : chapter ? unitKind : "other",
        part,
        book: i === 2 ? null : book,
        chapter,
        text: separated.text,
        dialogue: /^[»«"]/.test(separated.text) || /^[—–-]/.test(separated.text),
      };
      // Epilogue blockquote is the relocated gospel epigraph, not a novel paragraph.
      if (block.tag === "blockquote" || /Weizenkorn/.test(separated.text)) {
        paragraph.kind = "epigraph";
        paragraph.unitId = "epigraph";
      }
      paragraphs.push(paragraph);
      sectionParagraphs.push(id);
    }

    sections.push({
      file: i,
      unitId,
      kind: unitKind,
      paragraphIds: sectionParagraphs,
    });
  }

  return {
    editionId,
    language: "de",
    role: "help",
    fileName: DE_FILE,
    sha256: sha256(bytes),
    byteLength: bytes.length,
    title,
    translatorNote: "Deutsch von H. Röhl",
    sections,
    paragraphs,
    footnotes,
    editorial,
  };
}

function chapterKey(book, chapter) {
  return `${book}:${chapter}`;
}

function buildReport(ru, de) {
  const missing = [];
  const duplicates = [];
  const notes = [];

  const ruChapters = new Map();
  for (const p of ru.paragraphs) {
    if (p.book && p.chapter) {
      const key = chapterKey(p.book, p.chapter);
      if (!ruChapters.has(key)) ruChapters.set(key, []);
      ruChapters.get(key).push(p.id);
    }
  }
  const deChapters = new Map();
  for (const p of de.paragraphs) {
    if (p.book && p.chapter && p.kind !== "epigraph") {
      const key = chapterKey(p.book, p.chapter);
      if (!deChapters.has(key)) deChapters.set(key, []);
      deChapters.get(key).push(p.id);
    }
  }

  const expected = [];
  const ruBookChapters = {
    1: 5, 2: 8, 3: 11, 4: 7, 5: 7, 6: 3, 7: 4, 8: 8, 9: 9, 10: 7, 11: 10, 12: 14, 13: 3,
  };
  for (const [book, count] of Object.entries(ruBookChapters)) {
    for (let ch = 1; ch <= count; ch++) expected.push(chapterKey(Number(book), ch));
  }

  for (const key of expected) {
    if (!ruChapters.has(key)) missing.push({ edition: "ru", unit: key, reason: "Kapitel ohne Absätze" });
    if (!deChapters.has(key)) missing.push({ edition: "de", unit: key, reason: "Kapitel in der deutschen Ausgabe nicht gefunden" });
  }
  for (const key of ruChapters.keys()) {
    if (!expected.includes(key)) missing.push({ edition: "ru", unit: key, reason: "unerwartetes Kapitel" });
  }

  if (!ru.paragraphs.some((p) => p.kind === "author-note")) {
    missing.push({ edition: "ru", unit: "author-note", reason: "Vorbemerkung fehlt" });
  }
  if (!de.paragraphs.some((p) => p.kind === "author-note")) {
    missing.push({ edition: "de", unit: "author-note", reason: "Vorwort fehlt" });
  }
  if (!ru.paragraphs.some((p) => /пшеничное зерно/.test(p.text) && p.section === 1)) {
    missing.push({ edition: "ru", unit: "epigraph", reason: "Epigraph fehlt" });
  }
  if (!de.paragraphs.some((p) => p.kind === "epigraph")) {
    notes.push("Deutsches Epigraph steht nicht am Anfang, Suche im Epilog.");
  } else {
    notes.push("Das deutsche Epigraph steht am Ende des Epilogs, nicht vor der Vorbemerkung.");
  }
  if (!ru.paragraphs.some((p) => /Посвящается/.test(p.text))) {
    missing.push({ edition: "ru", unit: "dedication", reason: "Widmung fehlt" });
  } else if (!de.paragraphs.some((p) => /gewidmet|Zueignung|gewidmet/i.test(p.text))) {
    missing.push({ edition: "de", unit: "dedication", reason: "Widmung in der deutschen Ausgabe nicht gefunden" });
  }

  function findDuplicateParagraphs(edition) {
    const seen = new Map();
    for (const p of edition.paragraphs) {
      if (p.text.length < 80) continue;
      const hash = sha256(p.text);
      if (!seen.has(hash)) seen.set(hash, []);
      seen.get(hash).push(p.id);
    }
    for (const ids of seen.values()) {
      if (ids.length > 1) duplicates.push({ edition: edition.language, paragraphIds: ids });
    }
  }
  findDuplicateParagraphs(ru);
  findDuplicateParagraphs(de);

  const ruNoteNumbers = new Set(ru.footnotes.map((n) => n.number));
  const referenced = new Set();
  for (const p of ru.paragraphs) for (const ref of p.footnoteRefs) referenced.add(ref.note);
  for (const s of ru.sections) for (const ref of s.headingNotes || []) referenced.add(ref.note);
  for (const n of referenced) {
    if (!ruNoteNumbers.has(n)) missing.push({ edition: "ru", unit: `note-${n}`, reason: "Fußnote ohne Text" });
  }
  for (const n of ruNoteNumbers) {
    if (!referenced.has(n)) notes.push(`Russische Fußnote ${n} ist keinem Absatz und keiner Überschrift zugeordnet.`);
  }
  const headingNoteNumbers = [];
  for (const s of ru.sections) for (const ref of s.headingNotes || []) headingNoteNumbers.push(ref.note);
  if (headingNoteNumbers.length) {
    notes.push(`Fußnoten an Überschriften, nicht im Absatztext: ${headingNoteNumbers.join(", ")}.`);
  }

  if (ru.orthography.modernReadingViewNeeded) {
    notes.push("Vorreformierte Zeichen gefunden; moderne Leseansicht wäre zusätzlich nötig.");
  } else {
    notes.push("Die russische Ausgabe verwendet keine vorreformierten Zeichen ѣ, і, ѳ, ѵ. Eine zusätzliche moderne Leseansicht ist für diese Datei nicht nötig.");
  }

  notes.push("Die russische Ausgabe ist maßgeblich. Die deutsche Ausgabe ist nur Hilfe.");
  notes.push(`Russische Fußnoten getrennt: ${ru.footnotes.length}. Deutsche Fußnoten und Tooltips getrennt: ${de.footnotes.length}.`);

  return {
    generatedAt: new Date().toISOString(),
    editions: {
      ru: { editionId: ru.editionId, sha256: ru.sha256, paragraphs: ru.paragraphs.length, footnotes: ru.footnotes.length },
      de: { editionId: de.editionId, sha256: de.sha256, paragraphs: de.paragraphs.length, footnotes: de.footnotes.length },
    },
    structure: {
      ruAuthorNoteParagraphs: ru.paragraphs.filter((p) => p.kind === "author-note").length,
      deAuthorNoteParagraphs: de.paragraphs.filter((p) => p.kind === "author-note").length,
      ruNovelParagraphs: ru.paragraphs.filter((p) => p.book && p.chapter).length,
      deNovelParagraphs: de.paragraphs.filter((p) => p.book && p.chapter && p.kind !== "epigraph").length,
      expectedChapters: expected.length,
      ruChaptersFound: ruChapters.size,
      deChaptersFound: deChapters.size,
    },
    missing,
    duplicates,
    notes,
  };
}

function alignBookOneChapterOne(ru, de) {
  const ruParas = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === 1);
  const deParas = de.paragraphs.filter((p) => p.book === 1 && p.chapter === 1);
  if (ruParas.length === 0) fail("Buch I, Kapitel 1 fehlt in der russischen Ausgabe.");

  // Paragraph order is canonical on the Russian side.
  // German paragraphs are context only. Chapter 1 splits the third Russian paragraph.
  const groups = [];
  if (ruParas[0]) {
    groups.push({ ru: [ruParas[0]], de: deParas[0] ? [deParas[0]] : [] });
  }
  if (ruParas[1]) {
    groups.push({ ru: [ruParas[1]], de: deParas[1] ? [deParas[1]] : [] });
  }
  if (ruParas[2]) {
    groups.push({ ru: [ruParas[2]], de: deParas.slice(2) });
  }
  for (const extra of ruParas.slice(3)) {
    groups.push({ ru: [extra], de: [] });
  }

  const passages = groups.map((group, index) => {
    const alignment = group.de.length === 0 ? "missing" : "context";
    return {
      id: `b1c1-p${index + 1}`,
      sceneId: "b1c1-opening",
      order: index + 1,
      ru: group.ru.map((p) => ({
        editionId: ru.editionId,
        paragraphId: p.id,
        start: 0,
        end: p.text.length,
      })),
      de: group.de.map((p) => ({
        editionId: de.editionId,
        paragraphId: p.id,
        start: 0,
        end: p.text.length,
      })),
      alignment,
      register: "narration",
      reservedForTest: false,
    };
  });

  return {
    scope: "book-1-chapter-1",
    canonical: "ru",
    help: "de",
    note: "Deutsche Stellen sind Kontext einer freien Übersetzung, keine wortgenaue Entsprechung.",
    passages,
  };
}

function slimEdition(edition) {
  return {
    editionId: edition.editionId,
    language: edition.language,
    role: edition.role,
    fileName: edition.fileName,
    sha256: edition.sha256,
    byteLength: edition.byteLength,
    title: edition.title,
    translatorNote: edition.translatorNote || null,
    orthography: edition.orthography || null,
    paragraphs: edition.paragraphs,
    footnotes: edition.footnotes,
    editorial: edition.editorial,
    sections: edition.sections,
  };
}

function main() {
  const ruPath = join(root, RU_FILE);
  const dePath = join(root, DE_FILE);
  if (!existsSync(ruPath)) fail(`Russische EPUB fehlt: ${RU_FILE}`);
  if (!existsSync(dePath)) fail(`Deutsche EPUB fehlt: ${DE_FILE}`);

  mkdirSync(tmpRoot, { recursive: true });
  mkdirSync(outDir, { recursive: true });

  let ru;
  let de;
  try {
    ru = importRussian(ruPath);
    de = importGerman(dePath);
  } catch (err) {
    fail(`Import abgebrochen: ${err.stack || err.message}`);
  }

  if (ru.paragraphs.length < 1000) fail("Russische EPUB wirkt unvollständig: zu wenige Absätze.");
  if (de.paragraphs.length < 1000) fail("Deutsche EPUB wirkt unvollständig: zu wenige Absätze.");

  const report = buildReport(ru, de);
  const alignment = alignBookOneChapterOne(ru, de);

  const manifest = {
    importVersion: 1,
    sourceOfTruth: ru.editionId,
    helpEdition: de.editionId,
    editions: [
      { editionId: ru.editionId, language: "ru", role: "source", sha256: ru.sha256, fileName: ru.fileName },
      { editionId: de.editionId, language: "de", role: "help", sha256: de.sha256, fileName: de.fileName },
    ],
  };

  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(join(outDir, "ru.json"), JSON.stringify(slimEdition(ru)));
  writeFileSync(join(outDir, "de.json"), JSON.stringify(slimEdition(de)));
  writeFileSync(join(outDir, "alignment-b1c1.json"), JSON.stringify(alignment, null, 2));
  writeFileSync(join(outDir, "import-report.json"), JSON.stringify(report, null, 2));

  const md = [
    "# Importbericht",
    "",
    `Russische Ausgabe: ${ru.editionId}`,
    `Deutsche Ausgabe: ${de.editionId}`,
    "",
    "## Struktur",
    "",
    `- Russische Romanabsätze: ${report.structure.ruNovelParagraphs}`,
    `- Deutsche Romanabsätze: ${report.structure.deNovelParagraphs}`,
    `- Kapitel russisch: ${report.structure.ruChaptersFound} / ${report.structure.expectedChapters}`,
    `- Kapitel deutsch: ${report.structure.deChaptersFound} / ${report.structure.expectedChapters}`,
    "",
    "## Fehlend",
    "",
    ...(report.missing.length ? report.missing.map((m) => `- ${m.edition} ${m.unit}: ${m.reason}`) : ["- keine"]),
    "",
    "## Doppelt",
    "",
    ...(report.duplicates.length ? report.duplicates.map((d) => `- ${d.edition}: ${d.paragraphIds.join(", ")}`) : ["- keine"]),
    "",
    "## Hinweise",
    "",
    ...report.notes.map((n) => `- ${n}`),
    "",
  ].join("\n");
  writeFileSync(join(outDir, "import-report.md"), md);

  rmSync(tmpRoot, { recursive: true, force: true });
  console.log(`Import fertig. RU ${ru.paragraphs.length} Absätze, DE ${de.paragraphs.length} Absätze.`);
  console.log(`Fehlend: ${report.missing.length}, doppelt: ${report.duplicates.length}.`);
}

main();
