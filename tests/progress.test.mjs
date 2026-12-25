import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  dueCards,
  emptyProgress,
  missedCheckCard,
  normalizeProgress,
  recoverCheckCard,
  scheduleCard,
  todayIso,
  upsertMissedCheck,
} from "../src/lib/progress.ts";

test("fehlende oder ungültige Speicherfelder ergeben einen startbaren Stand", () => {
  const empty = emptyProgress();
  assert.deepEqual(normalizeProgress(null), empty);
  assert.deepEqual(normalizeProgress("{bad"), empty);
  const repaired = normalizeProgress({
    day: 1,
    step: 0,
    introduced: null,
    cards: null,
    hintLog: null,
    completedDays: null,
  });
  assert.deepEqual(repaired.cards, []);
  assert.deepEqual(repaired.introduced, []);
  assert.equal(repaired.day, 1);
});

test("ein gespeicherter Stand behält den Lerntag", () => {
  const loaded = normalizeProgress({ day: 4, step: 2, introduced: ["А а"], cards: [] });
  assert.equal(loaded.day, 4);
  assert.equal(loaded.step, 2);
  assert.deepEqual(loaded.introduced, ["А а"]);
  assert.deepEqual(loaded.cards, []);
});

test("ein alter Stand mit späterem Tag bleibt lesbar", () => {
  const loaded = normalizeProgress({
    day: 31,
    step: 4,
    completedDays: [1, 2, 3],
    introduced: ["А а", "Карамазов"],
    cards: [{ id: "letter:А а", prompt: "А а", answer: "a", due: "2026-12-25", intervalIndex: 0, errorStreak: 0 }],
  });
  assert.equal(loaded.day, 31);
  assert.equal(loaded.step, 4);
  assert.deepEqual(loaded.completedDays, [1, 2, 3]);
  assert.equal(loaded.cards[0].id, "letter:А а");
});

test("alte Hinweisfelder verhindern das Laden nicht", () => {
  const loaded = normalizeProgress({
    day: 3,
    step: 1,
    hintLevel: 2,
    hintLog: [{ day: 3, step: 1, hint: "audio", at: "2026-12-24T10:00:00.000Z" }],
    attempts: [{ day: 2, at: "2026-12-23T10:00:00.000Z", result: "correct", hints: ["audio"], firstExposure: true }],
    introduced: ["А а"],
    cards: [],
  });
  assert.equal(loaded.day, 3);
  assert.equal(loaded.step, 1);
  assert.deepEqual(loaded.introduced, ["А а"]);
  assert.equal(loaded.attempts[0].day, 2);
  assert.equal(loaded.attempts[0].result, "correct");
});

test("eine falsche Karte ist früher fällig und bleibt schwerer als eine richtige", () => {
  const today = "2026-12-24";
  const fresh = {
    id: "letter:А а",
    prompt: "А а",
    answer: "a",
    due: today,
    intervalIndex: 0,
    errorStreak: 0,
  };
  const missed = scheduleCard(fresh, false, false, today);
  const known = scheduleCard(fresh, true, false, today);
  assert.equal(missed.due, today);
  assert.equal(known.due, addDays(today, 1));
  assert.ok(missed.due < known.due);
  assert.equal(missed.errorStreak, 1);
  assert.equal(known.errorStreak, 0);
  const again = scheduleCard(missed, true, false, today);
  assert.equal(again.due, addDays(today, 1));
  assert.equal(again.intervalIndex, 0);
  const later = scheduleCard({ ...again, errorStreak: 0, intervalIndex: 1 }, true, false, today);
  assert.equal(later.due, addDays(today, 3));
});

test("eine verfehlte Abschlusskarte steht in der Wiederholung vor leichteren Karten", () => {
  const today = todayIso();
  const missed = missedCheckCard({
    day: 1,
    index: 0,
    prompt: "Welche Schreibweise ist der Familienname aus dem gelesenen Wort?",
    question: "Welche Schreibweise ist der Familienname aus dem gelesenen Wort?",
    answer: "Карамазов",
    kind: "select",
    choices: ["Карамазов", "Камаразов", "Карамавоз"],
    today,
  });
  const easy = {
    id: "letter:А а",
    prompt: "А а",
    answer: "a",
    due: today,
    intervalIndex: 0,
    errorStreak: 0,
  };
  const cards = upsertMissedCheck([easy], missed, today);
  const due = dueCards(cards, today);
  assert.equal(due[0].id, "check:1:0");
  assert.equal(due[0].errorStreak, 1);
  assert.equal(due[0].due, today);
  const recovered = recoverCheckCard(cards, "check:1:0", false, today);
  const check = recovered.find((card) => card.id === "check:1:0");
  assert.equal(check?.due, addDays(today, 1));
  assert.equal(check?.errorStreak, 0);
});
