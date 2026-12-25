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
    for (const span of [...session.sourceSpans, ...session.closing.evidence]) {
      const text = byId[span.paragraphId];
      assert.ok(text, span.paragraphId);
      assert.equal(text.slice(span.start, span.end).length, span.end - span.start);
      assert.ok(text.slice(span.start, span.end).length > 0);
      const paragraph = ru.paragraphs.find((p) => p.id === span.paragraphId);
      if (session.day > 12) assert.equal(paragraph.book, 1);
    }
    if (session.day > 12) {
      assert.ok(session.closing.answer);
      assert.ok(session.closing.explanationDe);
      assert.ok(session.closing.hintLevel);
      assert.ok(session.closing.evidence.length > 0);
      const shown = session.sourceSpans.map((span) => byId[span.paragraphId].slice(span.start, span.end)).join(" ");
      for (const target of session.closing.targets ?? []) {
        assert.ok(shown.includes(target), `${session.day} ${target}`);
      }
    }
  }
  assert.equal(course.sessions.filter((session) => session.day <= 12).length, 12);
  for (const day of [13, 14, 15, 16, 17, 18, 19]) {
    assert.ok(course.sessions.some((session) => session.day === day && session.module === "A"));
  }
  assert.ok(course.learningTexts.every((item) => item.kind === "lerntext"));
  const day16 = course.sessions.find((session) => session.day === 16);
  const day16Text = day16.sourceSpans.map((span) => byId[span.paragraphId].slice(span.start, span.end)).join(" ");
  assert.ok(day16Text.includes("Софью"));
  const day18 = course.sessions.find((session) => session.day === 18);
  const day18Text = day18.sourceSpans.map((span) => byId[span.paragraphId].slice(span.start, span.end)).join(" ");
  assert.ok(day18Text.includes("Митя"));
  assert.ok(day18Text.includes("нет ничего"));
});

test("Tage 1 bis 12 folgen dem Lektionsablauf", () => {
  const intro = course.sessions.filter((session) => session.day <= 12);
  assert.equal(intro.length, 12);
  for (const session of intro) {
    for (const letter of session.letters) {
      assert.ok(session.letterNotes?.[letter], `Laut fehlt: Tag ${session.day} ${letter}`);
    }
    for (const form of session.forms ?? []) {
      if (session.day === 8) continue;
      assert.ok(session.formNotes?.[form], `Bedeutung fehlt: Tag ${session.day} ${form}`);
    }
    assert.equal(session.closing.kind, "checks");
    assert.ok(session.closing.checks?.length);
    assert.ok(session.closing.hintDe);
    assert.equal(session.closing.explanationDe.includes(session.closing.hintDe), false);
    for (const check of session.closing.checks) {
      assert.equal(check.promptDe.includes(check.answer), false, `Antwort in der Frage: Tag ${session.day}`);
      assert.equal(session.closing.hintDe.includes(check.answer), false, `Antwort im Hinweis: Tag ${session.day}`);
      if (check.kind === "select") assert.ok(check.choices?.includes(check.answer));
    }
  }
  const day1 = intro[0].closing.checks[0];
  assert.equal(day1.promptDe.includes("Карамазов"), false);
  assert.deepEqual(day1.choices, ["Карамазов", "Камаразов", "Карамавоз"]);
  for (const day of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const session = intro[day - 1];
    assert.ok(session.practice?.length, `Übung fehlt: Tag ${day}`);
    assert.ok(session.practice.length >= (day <= 3 ? 12 : 5), `Übung zu kurz: Tag ${day}`);
    for (const item of session.practice) {
      assert.equal(item.choices.includes(item.answer), true);
      assert.equal(new Set(item.choices).size, item.choices.length);
      assert.equal(item.speak, item.answer);
      if (item.text) assert.equal(item.promptDe.includes(item.answer) && item.text === item.answer, false);
    }
  }
  const paragraphText = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.text]));
  assert.ok(intro[0].forms.includes("мама"));
  assert.ok(intro[0].sourceSpans.some((span) => paragraphText[span.paragraphId].slice(span.start, span.end).includes("Карамазов")));
  assert.ok(intro[0].closing.checks.length >= 4);
  assert.ok(intro[9].closing.checks.length >= 6);
  assert.ok(intro[9].sourceSpans.some((span) => paragraphText[span.paragraphId].slice(span.start, span.end).includes("известного")));
  const day2 = intro[1].closing.checks;
  assert.deepEqual(day2[0].choices, ["Алексей", "Алексеи", "Алексйе", "Иван"]);
  assert.deepEqual(day2[1].choices, ["Иван", "Инан", "Ивав", "Алексей"]);
  const day3 = intro[2].closing.checks;
  assert.equal(day3[0].choices.includes("братья"), true);
  assert.equal(day3[0].choices.includes("брат"), true);
  assert.ok(day3[0].choices.length >= 8);
  assert.equal(day3[1].choices.includes("сын"), true);
  assert.ok(day3[1].choices.length >= 8);
  assert.equal(day3[2].text, "Братья Карамазовы");
  const day5 = intro[4].closing.checks[0];
  assert.equal(day5.promptDe.includes("был"), false);
  assert.equal(day5.promptDe.includes("сыном"), false);
  const day7 = intro[6].closing.checks[0];
  assert.equal(day7.promptDe.includes("брат"), false);
  assert.equal(day7.show, "lerntext");
  const day12 = intro[11];
  assert.ok(day12.closing.checks.length >= 6);
  assert.equal(day12.closing.checks.filter((check) => check.show === "lerntext").length, 5);
  const mini = course.learningTexts.filter((item) => item.id.startsWith("lt-mini-")).map((item) => item.text).join(" ");
  assert.equal(mini.includes("Иван"), false);
  assert.equal(mini.includes("Дмитрий"), false);
  assert.ok(course.glossary.дома);
  assert.ok(course.glossary.вторым);
  assert.ok(course.glossary.первый);
});

test("alle 33 Buchstaben kommen in den Einführungen vor", () => {
  const letters = course.sessions.flatMap((session) => session.letters);
  assert.equal(new Set(letters).size, 33);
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
  const reviewDays = course.sessions.filter((session) => session.day > 12 && session.closing.status === "review");
  assert.equal(coverage.totals.uncheckedExercises, reviewDays.length);
});
