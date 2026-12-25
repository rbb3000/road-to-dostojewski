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

test("jede Lektion beginnt mit einem Eröffnungstext aus der russischen Quelle", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
  assert.equal(course.sessions.length, 31);
  for (const session of course.sessions) {
    const steps = session.day <= 12 ? introLessonSteps(session) : laterLessonSteps(session);
    assert.equal(steps[0].kind, "opening", `Tag ${session.day}: erster Schritt ist nicht der Text`);
    assert.ok(session.openingSpans?.length, `Tag ${session.day}: openingSpans fehlen`);
    for (const span of session.openingSpans) {
      const paragraph = byId[span.paragraphId];
      assert.ok(paragraph, span.paragraphId);
      const slice = paragraph.slice(span.start, span.end);
      assert.equal(slice, paragraph.slice(span.start, span.end));
      assert.ok(slice.trim().length > 0);
      assert.equal(paragraph.includes(slice), true);
      if (session.day > 12) {
        const source = ru.paragraphs.find((item) => item.id === span.paragraphId);
        assert.equal(source.book, 1);
      }
    }
    const text = openingText(session);
    const tokens = words(text);
    assert.ok(tokens.length >= 3, `Tag ${session.day}: Eröffnung ist zu kurz`);
    if (session.day === 18) {
      assert.ok(text.length <= 400, `Tag 18: Eröffnung ist zu lang (${text.length})`);
    }
    if (session.day <= 2) {
      assert.ok(/[.!?…]/.test(text), `Tag ${session.day}: Eröffnung ist kein Quellsatz`);
      assert.ok(tokens.length >= 8, `Tag ${session.day}: Quellsatz zu kurz`);
      assert.notEqual(text.trim(), "Алексей Федорович Карамазов");
      assert.notEqual(text.trim(), "Алексей Федорович Карамазов Иван");
    } else if (![3, 4, 5, 6, 9, 10, 11, 12, 18].includes(session.day)) {
      const sentences = session.openingSpans.flatMap((span) =>
        splitRussianSentences(byId[span.paragraphId].slice(span.start, span.end)),
      );
      assert.ok(sentences.length >= 1 && sentences.length <= 3, `Tag ${session.day}: ${sentences.length} Sätze`);
    }
    for (const token of tokens) {
      const key = token.toLowerCase().replace(/ё/g, "е");
      assert.ok(
        course.glossary[key] || course.glossary[key.replace(/е/g, "ё")],
        `Tag ${session.day}: keine Wortangabe für ${token}`,
      );
    }
  }

  const reused = [3, 4, 5, 6, 9, 10, 11, 12].map((day) => {
    const session = course.sessions.find((item) => item.day === day);
    return openingText(session);
  });
  assert.equal(new Set(reused).size, reused.length, "Tage 3–6 und 9–12 dürfen nicht denselben Eröffnungstext haben");
  const p10 = ru.paragraphs.find((paragraph) => paragraph.id.endsWith(":p:10"));
  const firstP10 = splitRussianSentences(p10.text)[0];
  for (const text of reused) {
    assert.notEqual(text.trim(), firstP10, "Eröffnung wiederholt den ersten Satz von Absatz 10");
    assert.equal(text.includes(firstP10), false, "Eröffnung enthält den ganzen ersten Satz von Absatz 10");
  }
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
