import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { meaningChoices, resolvedReviewItems } from "../src/lib/review.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));

const ROLE_ANSWERS = new Set([
  "Vorname",
  "Vatersname",
  "Familienname",
  "Vollform",
  "Kurzform",
  "Anrede mit Vatersname",
]);

const FILLER = ["eine Zahl", "ein Ort", "eine Verneinung", "eine Berufsbezeichnung", "eine Zeitangabe"];

function uniqueChoices(choices, answer, label) {
  assert.ok(choices?.length >= 2, `${label}: zu wenige Wahlen`);
  assert.equal(new Set(choices).size, choices.length, `${label}: doppelte Wahl`);
  assert.equal(choices.filter((item) => item === answer).length, 1, `${label}: Antwort nicht genau einmal`);
}

test("Bedeutungswiederholung nutzt keine Füllwahlen wie Zahl oder Ort", () => {
  for (const session of course.sessions) {
    const items = resolvedReviewItems(session, course);
    for (const [index, item] of items.entries()) {
      if (ROLE_ANSWERS.has(item.answer)) continue;
      const label = `Tag ${session.day} Wiederholung ${index} ${item.prompt}`;
      uniqueChoices(item.choices, item.answer, label);
      assert.ok(item.choices.length >= 8, `${label}: zu wenige Bedeutungswahlen`);
      for (const filler of FILLER) {
        assert.equal(item.choices.includes(filler), false, `${label}: ${filler}`);
      }
      const generated = meaningChoices(item.answer, item.prompt, course);
      uniqueChoices(generated, item.answer, `${label} Fallback`);
      assert.equal(generated.includes("eine Zahl"), false, `${label}: Fallback Zahl`);
      assert.equal(generated.includes("ein Ort"), false, `${label}: Fallback Ort`);
    }
  }
});

test("Wortübungen mischen Bedeutungen und bleiben verschieden", () => {
  const seen = new Set();
  for (const session of course.sessions) {
    for (const item of session.practice ?? []) {
      uniqueChoices(item.choices, item.answer, `Tag ${session.day} Übung ${item.speak}`);
      assert.ok(item.choices.length >= 8, `Tag ${session.day} Übung zu kurz: ${item.speak}`);
      seen.add(item.choices.join("|"));
    }
  }
  assert.ok(seen.size > 10, "die falschen Antworten wiederholen sich zu oft");
});
