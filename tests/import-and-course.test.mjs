import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const de = JSON.parse(readFileSync(new URL("../content/de.json", import.meta.url)));
const report = JSON.parse(readFileSync(new URL("../content/import-report.json", import.meta.url)));
const alignment = JSON.parse(readFileSync(new URL("../content/alignment-book1.json", import.meta.url)));
const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const coverage = JSON.parse(readFileSync(new URL("../content/book1-coverage.json", import.meta.url)));

test("beide Ausgaben sind versioniert und die russische ist maßgeblich", () => {
  assert.equal(ru.role, "source");
  assert.equal(de.role, "help");
  assert.match(ru.editionId, /^ru-/);
  assert.match(de.editionId, /^de-/);
});

test("Bericht nennt fehlende deutsche Stellen und keine Doppelungen", () => {
  assert.equal(report.duplicates.length, 0);
  assert.ok(report.missing.some((item) => item.edition === "de" && item.unit === "4:7"));
  assert.ok(report.missing.some((item) => item.edition === "de" && item.unit === "dedication"));
});

test("jeder russische Absatz von Buch I ist als Kontext zugeordnet oder fehlend", () => {
  const ruParas = ru.paragraphs.filter((p) => p.book === 1 && p.chapter);
  assert.equal(ruParas.length, 30);
  assert.equal(alignment.passages.length, 30);
  assert.equal(alignment.scope, "book-1");
  const seen = new Set();
  for (const passage of alignment.passages) {
    assert.ok(passage.alignment === "context" || passage.alignment === "missing");
    assert.notEqual(passage.alignment, "verified");
    const ruId = passage.ru[0].paragraphId;
    assert.ok(ruParas.some((p) => p.id === ruId));
    assert.equal(seen.has(ruId), false);
    seen.add(ruId);
    if (passage.alignment === "missing") assert.equal(passage.de.length, 0);
    else assert.ok(passage.de.length >= 1);
    for (const span of passage.de) {
      const dePara = de.paragraphs.find((p) => p.id === span.paragraphId);
      assert.ok(dePara);
      assert.equal(dePara.book, 1);
      assert.equal(dePara.chapter, passage.chapter);
    }
  }
  assert.equal(seen.size, 30);
  const chapter1 = alignment.passages.filter((p) => p.chapter === 1);
  assert.equal(chapter1.length, 3);
  assert.equal(chapter1[2].de.length, 2);
  const chapter5 = alignment.passages.filter((p) => p.chapter === 5);
  assert.equal(chapter5[3].de.length, 3);
  const first = ruParas[0].text.slice(0, "Алексей Федорович Карамазов был третьим сыном".length);
  assert.equal(first, "Алексей Федорович Карамазов был третьим сыном");
});

test("jede Kursmarkierung lässt sich aus der Quelle rekonstruieren", () => {
  const byId = Object.fromEntries(ru.paragraphs.map((p) => [p.id, p.text]));
  for (const session of course.sessions) {
    for (const span of [...session.sourceSpans, ...session.closing.evidence, ...(session.openingSpans ?? [])]) {
      const text = byId[span.paragraphId];
      assert.ok(text, span.paragraphId);
      assert.equal(text.slice(span.start, span.end).length, span.end - span.start);
      assert.ok(text.slice(span.start, span.end).length > 0);
      const paragraph = ru.paragraphs.find((p) => p.id === span.paragraphId);
      assert.equal(paragraph.book, 1);
    }
    assert.ok(session.closing.answer);
    assert.ok(session.closing.explanationDe);
    assert.ok(session.closing.evidence.length > 0);
    assert.equal(session.letters.length, 0);
    assert.equal(session.introduce.length, 0);
    assert.ok(session.verbs?.length, `Verb fehlt: Tag ${session.day}`);
    assert.ok(session.practice?.length >= 4, `Fragen fehlen: Tag ${session.day}`);
    assert.deepEqual(
      (session.practice ?? []).map((item) => item.speak),
      session.forms,
      `Tag ${session.day}: Fragen prüfen nicht alle Tageswörter`,
    );
    assert.deepEqual(
      (session.reviewItems ?? []).map((item) => item.prompt),
      session.forms,
      `Tag ${session.day}: Wiederholung nimmt nicht alle Tageswörter`,
    );
  }
  assert.equal(course.sessions[0].chapter, 1);
  assert.equal(course.sessions.at(-1).chapter, 5);
  assert.ok(course.learningTexts.every((item) => item.kind === "lerntext"));
});

test("die Lektionen folgen Buch I Kapitel für Kapitel ohne Zeichendrill", () => {
  const chapters = course.sessions.map((session) => session.chapter);
  assert.deepEqual([...new Set(chapters)], [1, 2, 3, 4, 5]);
  for (let i = 1; i < chapters.length; i++) {
    assert.ok(chapters[i] >= chapters[i - 1], `Kapitelreihenfolge Tag ${i + 1}`);
  }
  const blob = JSON.stringify(course.sessions);
  assert.equal(/Tippe das Zeichen|Tippe die Silbe|Alle Zeichen/.test(blob), false);
  assert.equal(course.sessions.some((session) => (session.practice ?? []).some((item) => /Zeichen|Silbe/.test(item.promptDe))), false);
  const day1 = course.sessions[0];
  const byId = Object.fromEntries(ru.paragraphs.map((p) => [p.id, p.text]));
  const opening = day1.openingSpans.map((span) => byId[span.paragraphId].slice(span.start, span.end)).join(" ");
  assert.match(opening, /Алексей Федорович Карамазов был третьим сыном/);
  assert.ok(day1.forms.includes("сыном"));
  assert.ok(day1.verbs.includes("был"));
});

test("jeder russische Absatz von Buch I steht in einer Lektion", () => {
  const covered = new Set(course.sessions.flatMap((session) => session.sourceSpans.map((span) => span.paragraphId)));
  const book1 = ru.paragraphs.filter((p) => p.book === 1 && p.chapter);
  assert.equal(book1.length, 30);
  for (const paragraph of book1) {
    assert.ok(covered.has(paragraph.id), paragraph.id);
  }
});

test("der Bericht nennt offene Zuordnung, ungeprüfte Aufgaben und ungelesene Lektionsabsätze", () => {
  assert.equal(coverage.book2Started, false);
  assert.equal(coverage.totals.ruParagraphs, 30);
  assert.equal(coverage.totals.openAlignments, 30);
  assert.equal(coverage.totals.missingAlignments, 0);
  assert.equal(coverage.totals.uncoveredParagraphs, 0);
  assert.equal(coverage.chapters.length, 5);
  const covered = new Set(course.sessions.flatMap((session) => session.sourceSpans.map((span) => span.paragraphId)));
  for (const chapter of coverage.chapters) {
    const ids = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter.chapter).map((p) => p.id);
    assert.deepEqual(
      chapter.uncoveredParagraphs,
      ids.filter((id) => !covered.has(id)),
    );
  }
  const reviewDays = course.sessions.filter((session) => session.closing.status === "review");
  assert.equal(coverage.totals.uncheckedExercises, reviewDays.length);
});
