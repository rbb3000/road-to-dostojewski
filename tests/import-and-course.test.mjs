import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const de = JSON.parse(readFileSync(new URL("../content/de.json", import.meta.url)));
const report = JSON.parse(readFileSync(new URL("../content/import-report.json", import.meta.url)));
const alignment = JSON.parse(readFileSync(new URL("../content/alignment-b1c1.json", import.meta.url)));
const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));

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

test("Buch I Kapitel 1 folgt der russischen Absatzfolge", () => {
  const ruParas = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === 1);
  assert.equal(ruParas.length, 3);
  assert.equal(alignment.passages.length, 3);
  assert.equal(alignment.passages[2].de.length, 2);
  assert.equal(alignment.passages[0].alignment, "context");
  const first = ruParas[0].text.slice(0, "Алексей Федорович Карамазов был третьим сыном".length);
  assert.equal(first, "Алексей Федорович Карамазов был третьим сыном");
});

test("jede Kursmarkierung lässt sich aus der Quelle rekonstruieren", () => {
  const byId = Object.fromEntries(ru.paragraphs.map((p) => [p.id, p.text]));
  for (const session of course.sessions) {
    for (const span of [...session.sourceSpans, ...session.closing.evidence]) {
      const text = byId[span.paragraphId];
      assert.ok(text, span.paragraphId);
      assert.equal(text.slice(span.start, span.end).length, span.end - span.start);
      assert.ok(text.slice(span.start, span.end).length > 0);
    }
  }
  assert.equal(course.sessions.length, 12);
  assert.ok(course.learningTexts.every((item) => item.kind === "lerntext"));
});

test("alle 33 Buchstaben kommen in den Einführungen vor", () => {
  const letters = course.sessions.flatMap((session) => session.letters);
  assert.equal(new Set(letters).size, 33);
});
