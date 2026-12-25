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

test("Wortübungen der Tage 1 bis 12 mischen Lektionswörter", () => {
  for (const session of course.sessions.filter((item) => item.day <= 12)) {
    for (const item of session.practice ?? []) {
      if (item.choices.every((choice) => choice.length <= 2)) continue;
      if (/Zeichen|Silbe|Vorname|Vatersname|Familienname|Schreibweise|Rolle|Kurzform|Vollform|Anrede/.test(item.promptDe)) continue;
      uniqueChoices(item.choices, item.answer, `Tag ${session.day} Übung ${item.promptDe}`);
      assert.ok(item.choices.length >= 8, `Tag ${session.day} Übung zu kurz: ${item.promptDe}`);
    }
    for (const check of session.closing.checks ?? []) {
      if (check.kind !== "select") continue;
      if (!/bedeutet/.test(check.promptDe)) continue;
      if (/Vorname|Vatersname|Familienname|Schreibweise|Namenszeile/.test(check.promptDe)) continue;
      uniqueChoices(check.choices, check.answer, `Tag ${session.day} Abschluss ${check.promptDe}`);
      assert.ok(check.choices.length >= 8, `Tag ${session.day} Abschluss zu kurz: ${check.promptDe}`);
    }
  }
});

test("Lektionsbedeutungen kehren in den Antwortwahlen wieder", () => {
  const day1 = resolvedReviewItems(course.sessions[0], course).filter((item) => item.answer !== "Familienname");
  const day1Meanings = ["Mutter", "Rahmen", "Krebs", "Ruf"];
  for (const item of day1) {
    const hits = day1Meanings.filter((meaning) => item.choices.includes(meaning));
    assert.ok(hits.length >= 3, `Tag 1 ${item.prompt}: Lektionsbedeutungen fehlen`);
  }
  const day2 = resolvedReviewItems(course.sessions[1], course).filter((item) => !ROLE_ANSWERS.has(item.answer));
  for (const item of day2) {
    assert.equal(item.choices.includes("Kraft") || item.answer === "Kraft", true);
    assert.equal(item.choices.includes("Dorf") || item.answer === "Dorf", true);
    assert.equal(item.choices.includes("Nase") || item.answer === "Nase", true);
  }
});
