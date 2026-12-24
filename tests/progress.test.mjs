import test from "node:test";
import assert from "node:assert/strict";
import { emptyProgress, normalizeProgress } from "../src/lib/progress.ts";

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
