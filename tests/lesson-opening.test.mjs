import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { introLessonSteps, laterLessonSteps, sessionOpeningSpans } from "../src/lib/lesson-steps.ts";
import { STORAGE_KEY } from "../src/lib/progress.ts";
import { splitRussianSentences } from "../src/lib/russian.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const byId = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.text]));

function openingText(session) {
  return sessionOpeningSpans(session)
    .map((span) => byId[span.paragraphId].slice(span.start, span.end))
    .join(" ");
}

function words(text) {
  return [...text.matchAll(/[А-Яа-яЁё]+/g)].map((match) => match[0]);
}

function startsAtSentence(paragraph, start) {
  const before = paragraph.slice(0, start).trim();
  return before.length === 0 || /[.!?…]["»)]*$/.test(before);
}

function endsAtSentence(text) {
  return /[.!?…]["»)]*$/.test(text.trim());
}

test("jede Lektion beginnt mit einem Eröffnungstext aus der russischen Quelle", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
  assert.equal(course.sessions.length, 31);
  for (const session of course.sessions) {
    const steps = session.day <= 12 ? introLessonSteps(session) : laterLessonSteps(session);
    assert.equal(steps[0].kind, "opening", `Tag ${session.day}: erster Schritt ist nicht der Text`);
    assert.ok(session.openingSpans?.length, `Tag ${session.day}: openingSpans fehlen`);
    assert.ok(session.openingSpans.length <= 3, `Tag ${session.day}: mehr als drei Eröffnungssätze`);
    for (const span of session.openingSpans) {
      const paragraph = byId[span.paragraphId];
      assert.ok(paragraph, span.paragraphId);
      const slice = paragraph.slice(span.start, span.end);
      assert.ok(slice.trim().length > 0);
      assert.equal(paragraph.includes(slice), true);
      assert.equal(startsAtSentence(paragraph, span.start), true, `Tag ${session.day}: Satzanfang fehlt`);
      assert.equal(endsAtSentence(slice), true, `Tag ${session.day}: Satzende fehlt: ${slice}`);
      if (session.day > 12) {
        const source = ru.paragraphs.find((item) => item.id === span.paragraphId);
        assert.equal(source.book, 1);
      }
    }
    const text = openingText(session);
    const tokens = words(text);
    assert.ok(tokens.length >= 8, `Tag ${session.day}: Eröffnung ist zu kurz`);
    const sentences = session.openingSpans.flatMap((span) =>
      splitRussianSentences(byId[span.paragraphId].slice(span.start, span.end)),
    );
    assert.ok(sentences.length >= 1 && sentences.length <= 3, `Tag ${session.day}: ${sentences.length} Sätze`);
    for (const token of tokens) {
      const key = token.toLowerCase().replace(/ё/g, "е");
      assert.ok(
        course.glossary[key] || course.glossary[key.replace(/е/g, "ё")],
        `Tag ${session.day}: keine Wortangabe für ${token}`,
      );
    }
  }

  const day1 = openingText(course.sessions.find((item) => item.day === 1));
  const day2 = openingText(course.sessions.find((item) => item.day === 2));
  assert.equal(
    day1,
    "Начиная жизнеописание героя моего, Алексея Федоровича Карамазова, нахожусь в некотором недоумении.",
  );
  assert.equal(
    day2,
    "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй.",
  );

  const distinct = [3, 4, 5, 6, 9, 10, 11, 12].map((day) => openingText(course.sessions.find((item) => item.day === day)));
  assert.equal(new Set(distinct).size, distinct.length, "Tage 3–6 und 9–12 dürfen nicht denselben Eröffnungstext haben");
});

test("Lernen bleibt vor dem Raten, auch nach dem Eröffnungstext", () => {
  for (const session of course.sessions.filter((item) => item.day <= 12)) {
    const kinds = introLessonSteps(session).map((step) => step.kind);
    assert.equal(kinds[0], "opening");
    const learnAt = kinds.indexOf("forms");
    const guessAt = kinds.indexOf("practice");
    assert.ok(learnAt > 0 && (guessAt < 0 || learnAt < guessAt));
  }
  for (const session of course.sessions.filter((item) => item.day > 12)) {
    const kinds = laterLessonSteps(session).map((step) => step.kind);
    assert.equal(kinds[0], "opening");
    const learnAt = kinds.indexOf("forms");
    const sourceAt = kinds.indexOf("source");
    assert.ok(sourceAt > 0);
    if (learnAt >= 0) assert.ok(learnAt < sourceAt);
  }
});
