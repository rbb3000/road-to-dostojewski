import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lessonSteps, sessionOpeningSpans, sessionOpeningSpeech } from "../src/lib/lesson-steps.ts";
import { listenUtterance } from "../src/lib/speech.ts";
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
  assert.ok(course.sessions.length >= 30);
  for (const session of course.sessions) {
    const steps = lessonSteps(session);
    assert.equal(steps[0].kind, "opening", `Tag ${session.day}: erster Schritt ist nicht der Text`);
    assert.equal(steps.some((step) => step.kind === "letters" || step.kind === "letters-practice"), false);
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
      const source = ru.paragraphs.find((item) => item.id === span.paragraphId);
      assert.equal(source.book, 1);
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
  assert.match(day1, /^Алексей Федорович Карамазов был третьим сыном/);
});

test("Tag 1 hat einen Satzschalter für den ganzen russischen Eröffnungssatz", () => {
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  assert.match(intro, /session\.day === 1 && step\.kind === "opening"/);
  assert.match(intro, /data-hear="opening-sentence"/);
  assert.match(intro, /speak\(speakText\)/);
  assert.match(intro, /aria-label="Satz hören"/);
  assert.equal(/Hören/.test(intro.slice(intro.indexOf("function LessonHead"), intro.indexOf("function rotate"))), false);
  const session = course.sessions.find((item) => item.day === 1);
  const spoken = sessionOpeningSpeech(session, byId);
  assert.equal(spoken, openingText(session));
  assert.equal(listenUtterance(spoken), spoken);
  assert.match(spoken, /^Алексей Федорович Карамазов был третьим сыном/);
  assert.match(spoken, /сообщу в своем месте\.$/);
});

test("jede Eröffnung hat eine ganze deutsche Übersetzung unter dem russischen Text", () => {
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  const opening = readFileSync(new URL("../src/components/OpeningPassage.tsx", import.meta.url), "utf8");
  assert.match(opening, /session\.openingDe/);
  assert.match(opening, /opening-de/);
  assert.equal(intro.includes("Tag {session.day} · Wiederholung"), false);
  assert.equal(intro.includes("const reviewing"), false);
  for (const session of course.sessions) {
    assert.equal(typeof session.openingDe, "string", `Tag ${session.day}: openingDe fehlt`);
    assert.ok(session.openingDe.trim().length >= 20, `Tag ${session.day}: deutsche Eröffnung zu kurz`);
    assert.equal(/[А-Яа-яЁё]/.test(session.openingDe), false, `Tag ${session.day}: deutsche Eröffnung enthält Kyrillisch`);
    assert.match(session.openingDe, /[.!?…]["»«)]*$/, `Tag ${session.day}: deutsche Eröffnung endet nicht als Satz`);
  }
  const day1 = course.sessions.find((item) => item.day === 1);
  assert.match(day1.openingDe, /dritte Sohn/);
  const later = course.sessions.find((item) => item.day === 13);
  assert.match(later.openingDe, /anderen beiden Söhnen/);
});

test("Lernen bleibt vor dem Raten, danach folgen Verben und Weiterlesen", () => {
  for (const session of course.sessions) {
    const kinds = lessonSteps(session).map((step) => step.kind);
    assert.equal(kinds[0], "opening");
    const learnAt = kinds.indexOf("forms");
    const guessAt = kinds.indexOf("practice");
    const verbsAt = kinds.indexOf("verbs");
    const sourceAt = kinds.indexOf("source");
    assert.ok(learnAt > 0, `Tag ${session.day}: Wörter fehlen`);
    assert.ok(guessAt > learnAt, `Tag ${session.day}: Wiederholen vor den Wörtern`);
    assert.ok(verbsAt > guessAt, `Tag ${session.day}: Verben fehlen nach dem Wiederholen`);
    assert.ok(sourceAt > verbsAt, `Tag ${session.day}: Weiterlesen fehlt nach den Verben`);
  }
});
