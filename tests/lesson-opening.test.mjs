import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lessonSteps, sessionOpeningSpans, sessionOpeningSpeech, sessionSourceSpeech } from "../src/lib/lesson-steps.ts";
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

test("jede Buch-I-Eröffnung hat einen Hörschalter für den ganzen russischen Text", () => {
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  assert.match(intro, /step\.kind === "opening"\s*\n\s*\? sessionOpeningSpeech\(session, texts\)/);
  assert.equal(intro.includes("session.day === 1 && step.kind === \"opening\""), false);
  assert.match(intro, /hearKind=\{step\.kind === "opening" \? "opening-sentence" : "source-sentence"\}/);
  assert.match(intro, /speak\(speakText, hearSpeechRate\(next, hearBaseline\)\)/);
  assert.match(intro, /hearBaseline=\{step\.kind === "opening" \? OPENING_SPEECH_RATE : SPEECH_RATE\}/);
  assert.match(intro, /hearLabel=\{step\.kind === "opening" \? "Eröffnung hören" : "Text hören"\}/);
  assert.match(intro.slice(intro.indexOf("export function LessonHead"), intro.indexOf("function rotate")), /Hören/);
  for (const session of course.sessions) {
    const spoken = sessionOpeningSpeech(session, byId);
    assert.equal(
      spoken.replace(/\s+/g, " "),
      openingText(session).replace(/\s+/g, " "),
      `Tag ${session.day}: Hörtext weicht vom Eröffnungstext ab`,
    );
    assert.equal(listenUtterance(spoken), spoken.replace(/\s+/g, " ").trim());
    assert.deepEqual(words(spoken), words(openingText(session)), `Tag ${session.day}: Hörtext spricht nicht den ganzen Eröffnungstext`);
  }
  const day1 = sessionOpeningSpeech(course.sessions.find((item) => item.day === 1), byId);
  assert.match(day1, /^Алексей Федорович Карамазов был третьим сыном/);
  assert.match(day1, /сообщу в своем месте\.$/);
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

function sourceText(session) {
  return session.sourceSpans
    .map((span) => byId[span.paragraphId].slice(span.start, span.end))
    .join(" ");
}

test("jedes Weiterlesen hat Hören, ganze deutsche Übersetzung und Umschrift", () => {
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  assert.match(intro, /sessionSourceSpeech\(session, texts\)/);
  assert.match(intro, /session\.sourceDe/);
  assert.match(intro, /step\.kind === "source" \|\| \(step\.kind === "close" && check\?\.show === "source"\)/);
  for (const session of course.sessions) {
    const spoken = sessionSourceSpeech(session, byId);
    assert.equal(
      spoken.replace(/\s+/g, " "),
      sourceText(session).replace(/\s+/g, " "),
      `Tag ${session.day}: Hörtext weicht vom Weiterlesen ab`,
    );
    assert.equal(listenUtterance(spoken), spoken.replace(/\s+/g, " ").trim());
    assert.deepEqual(words(spoken), words(sourceText(session)), `Tag ${session.day}: Hörtext spricht nicht das ganze Weiterlesen`);
    assert.equal(typeof session.sourceDe, "string", `Tag ${session.day}: sourceDe fehlt`);
    assert.ok(session.sourceDe.trim().length >= 20, `Tag ${session.day}: deutsche Weiterlesen-Stelle zu kurz`);
    assert.equal(/[А-Яа-яЁё]/.test(session.sourceDe), false, `Tag ${session.day}: deutsche Weiterlesen-Stelle enthält Kyrillisch`);
    assert.match(session.sourceDe, /[.!?…]["»«)]*$/, `Tag ${session.day}: deutsche Weiterlesen-Stelle endet nicht als Satz`);
    if (sourceText(session).replace(/\s+/g, " ") !== openingText(session).replace(/\s+/g, " ")) {
      assert.ok(
        session.sourceDe.length > session.openingDe.length,
        `Tag ${session.day}: Weiterlesen-Übersetzung ist nicht länger als die Eröffnung`,
      );
    }
  }
  const day1 = course.sessions.find((item) => item.day === 1);
  assert.match(day1.sourceDe, /dritte Sohn/);
  assert.match(day1.sourceDe, /Gutsbesitzer/);
  const later = course.sessions.find((item) => item.day === 17);
  assert.match(later.sourceDe, /Diener Grigori/);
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
