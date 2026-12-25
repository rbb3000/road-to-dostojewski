import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyProgress, replayProgress, STORAGE_KEY } from "../src/lib/progress.ts";
import { dayStanding, lessonBookNote } from "../src/lib/today.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const paragraphChapter = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.chapter]));

test("Heute unterscheidet erledigte, jetzige und spätere Tage", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
  assert.equal(dayStanding(2, 3, [1, 2]), "done");
  assert.equal(dayStanding(3, 3, [1, 2]), "current");
  assert.equal(dayStanding(4, 3, [1, 2]), "later");
  assert.equal(dayStanding(1, 1, []), "current");
  assert.equal(dayStanding(2, 1, []), "later");
});

test("die Lektionsnotiz nennt Buch I und das erreichte Kapitel", () => {
  const start = lessonBookNote({
    sessions: course.sessions,
    paragraphChapter,
    currentDay: 1,
    completedDays: [],
  });
  assert.match(start, /Kapitel für Kapitel durch Buch I bis Kapitel 5/);
  assert.match(start, /Kapitel 1/);
  const later = lessonBookNote({
    sessions: course.sessions,
    paragraphChapter,
    currentDay: course.sessions.at(-1).day,
    completedDays: course.sessions.slice(0, -1).map((session) => session.day),
  });
  assert.match(later, /Kapitel 5/);
  assert.equal(course.sessions.every((session) => session.sourceSpans.every((span) => {
    const paragraph = ru.paragraphs.find((item) => item.id === span.paragraphId);
    return !paragraph?.book || paragraph.book === 1;
  })), true);
});

test("Wiederholen eines Tages lässt den gespeicherten Stand unberührt", () => {
  const saved = {
    ...emptyProgress(),
    day: 3,
    step: 2,
    completedDays: [1, 2],
    independentChecks: 4,
    romanParagraphId: "ru-keep",
    cards: [{ id: "letter:А а", prompt: "А а", answer: "a", due: "2026-12-25", intervalIndex: 0, errorStreak: 0 }],
  };
  const replay = replayProgress(saved, 2, "2026-12-25");
  replay.completedDays.push(3);
  replay.cards[0].errorStreak = 9;
  replay.independentChecks = 99;
  replay.day = 4;
  replay.step = 5;
  assert.equal(saved.day, 3);
  assert.equal(saved.step, 2);
  assert.deepEqual(saved.completedDays, [1, 2]);
  assert.equal(saved.independentChecks, 4);
  assert.equal(saved.romanParagraphId, "ru-keep");
  assert.equal(saved.cards[0].errorStreak, 0);
  assert.equal(replayProgress(saved, 2, "2026-12-25").day, 2);
  assert.equal(replayProgress(saved, 2, "2026-12-25").step, 0);
  assert.equal(replayProgress(saved, 2, "2026-12-25").reviewClearedOn, "2026-12-25");
});
