import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { meaningChoices, preparedReview, resolvedReviewItems, reviewQuestion } from "../src/lib/review.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const sourceText = ru.paragraphs.map((paragraph) => paragraph.text).join("\n");
const learningText = course.learningTexts.map((item) => item.text).join("\n");

function uniqueChoices(choices, answer, label) {
  assert.ok(choices?.length >= 2, `${label}: zu wenige Wahlen`);
  assert.ok(choices.length <= 4, `${label}: mehr als vier Wahlen`);
  assert.equal(new Set(choices).size, choices.length, `${label}: doppelte Wahl`);
  assert.equal(choices.filter((item) => item === answer).length, 1, `${label}: Antwort nicht genau einmal`);
  assert.equal(choices.includes("Nachname"), false, `${label}: Nachname neben Familienname`);
}

test("jede Abschlusswahl hat genau eine richtige Antwort", () => {
  for (const session of course.sessions) {
    const checks = session.closing.checks ?? [
      {
        kind: session.closing.kind,
        promptDe: session.closing.promptDe,
        choices: session.closing.choices,
        answer: session.closing.answer,
      },
    ];
    for (const [index, check] of checks.entries()) {
      const label = `Tag ${session.day} Abschluss ${index}`;
      if (check.kind === "select") uniqueChoices(check.choices, check.answer, label);
      assert.equal(check.promptDe.includes(check.answer), false, `${label}: Antwort in der Frage`);
    }
  }
});

test("Wiederholung zeigt keinen mehrteiligen Namen mit mehreren passenden Namensteilen", () => {
  for (const session of course.sessions) {
    assert.ok(session.reviewItems?.length, `Tag ${session.day}: Wiederholung fehlt`);
    const items = resolvedReviewItems(session, course);
    for (const [index, item] of items.entries()) {
      const label = `Tag ${session.day} Wiederholung ${index}`;
      uniqueChoices(item.choices, item.answer, label);
      assert.equal(sourceText.includes(item.prompt) || learningText.includes(item.prompt), true, `${label}: ${item.prompt}`);
      const words = item.prompt.split(/\s+/);
      if (["Vorname", "Vatersname", "Familienname"].includes(item.answer)) {
        assert.equal(words.length, 1, `${label}: Namensteil braucht eine einzelne Form`);
        assert.equal(item.question, "Welcher Namensteil ist diese Form?");
        assert.deepEqual(item.choices, ["Vorname", "Vatersname", "Familienname"]);
      }
      if (item.answer === "Kurzform") {
        assert.equal(words.length, 1, `${label}: Kurzform braucht eine einzelne Form`);
        assert.equal(item.question, "Welche Rolle hat diese Form?");
        assert.deepEqual(item.choices, ["Vollform", "Kurzform", "Anrede mit Vatersname"]);
      }
      if (item.answer === "Vorname und Vatersname") {
        assert.fail(`${label}: unklare Sammelbedeutung`);
      }
    }
  }
});

test("eine alte Namenskarte öffnet die aktuelle Namensfrage des Tages", () => {
  const prepared = preparedReview(
    {
      id: "span:1:0",
      prompt: "Федора Павловича Карамазова",
      answer: "Vorname und Vatersname",
      due: "2026-12-24",
      intervalIndex: 0,
      errorStreak: 0,
    },
    course,
  );
  assert.equal(prepared.prompt, "Алексей");
  assert.equal(prepared.answer, "Vorname");
  assert.equal(prepared.question, "Welcher Namensteil ist diese Form?");
  assert.deepEqual([...prepared.choices].sort(), ["Familienname", "Vatersname", "Vorname"]);
});

test("Bedeutungswahlen wiederholen keine zweite passende Angabe", () => {
  const choices = meaningChoices("Sohn", "сыном", course);
  uniqueChoices(choices, "Sohn", "Tageswort");
  assert.equal(choices.includes("eine Zahl"), false);
  assert.equal(choices.includes("ein Ort"), false);
  assert.ok(choices.length <= 4);
  assert.equal(choices.length, 4);
  const day1 = new Set(["Vorname", "Familienname", "Sohn", "Gutsbesitzer", "Vorname in der Zugehörigkeitsform", "war"]);
  for (const choice of choices) {
    assert.ok(day1.has(choice), `fremde Wahl ${choice}`);
  }
  assert.equal(reviewQuestion("Familienname"), "Welcher Namensteil ist diese Form?");
});
