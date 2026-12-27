import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  isReviewOrder,
  practiceRounds,
  shuffledReviewOrder,
  wordPracticeItems,
} from "../src/lib/lesson-steps.ts";
import { emptyProgress, normalizeProgress, STORAGE_KEY } from "../src/lib/progress.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const day1 = course.sessions.find((session) => session.day === 1);
const items = wordPracticeItems(day1);

function sequence(values) {
  let index = 0;
  return () => values[index++ % values.length];
}

test("der Speicherschlüssel bleibt karamasow-progress-v1", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
  assert.deepEqual(emptyProgress().reviewOrder, []);
});

test("die Wiederholung enthält dieselben Wörter in der gespeicherten Reihenfolge", () => {
  const order = shuffledReviewOrder(items.length, sequence([0.9, 0.1, 0.8, 0.2, 0.7]));
  assert.equal(isReviewOrder(order, items.length), true);
  assert.notDeepEqual(order, [...items.keys()].reverse());
  const rounds = practiceRounds(day1, order);
  assert.deepEqual(
    rounds.slice(0, items.length).map((item) => item.speak),
    items.map((item) => item.speak),
  );
  assert.deepEqual(
    rounds.slice(items.length).map((item) => item.speak),
    order.map((index) => items[index].speak),
  );
  assert.deepEqual(
    [...rounds.slice(items.length).map((item) => item.speak)].sort(),
    [...items.map((item) => item.speak)].sort(),
  );
  const again = practiceRounds(day1, order);
  assert.deepEqual(
    again.map((item) => item.speak),
    rounds.map((item) => item.speak),
  );
});

test("eine ungültige Wiederholungsreihenfolge fällt nicht auf die Übungsfolge zurück", () => {
  assert.equal(isReviewOrder([0, 0, 1, 2, 3, 4], items.length), false);
  assert.equal(isReviewOrder([5, 4, 3], items.length), false);
  const loaded = normalizeProgress({ day: 1, reviewOrder: [2, 0, 1, 5, 3, 4] });
  assert.deepEqual(loaded.reviewOrder, [2, 0, 1, 5, 3, 4]);
  const repaired = normalizeProgress({ day: 1, reviewOrder: ["был"] });
  assert.deepEqual(repaired.reviewOrder, []);
});
