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
  assert.ok(choices.length <= 4, `${label}: mehr als vier Wahlen`);
  assert.equal(new Set(choices).size, choices.length, `${label}: doppelte Wahl`);
  assert.equal(choices.filter((item) => item === answer).length, 1, `${label}: Antwort nicht genau einmal`);
}

function cleanMeaning(meaning) {
  return meaning.replace(/,.*$/, "").replace(/:.*$/, "").trim();
}

function labelsFromForms(session) {
  const labels = [];
  for (const word of session.forms ?? []) {
    const key = word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
    const hit = course.glossary[key] || course.glossary[key.replace(/е/g, "ё")];
    if (!hit) continue;
    const label = cleanMeaning(hit.meaning);
    if (!label || labels.includes(label)) continue;
    labels.push(label);
  }
  return labels;
}

function overlaps(left, right) {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  return a === b || a.includes(b) || b.includes(a);
}

function usableMeanings(labels, answer) {
  const usable = [answer];
  for (const label of labels) {
    if (!label || label === answer || overlaps(label, answer)) continue;
    if (usable.some((seen) => overlaps(label, seen))) continue;
    usable.push(label);
  }
  return usable;
}

test("Bedeutungswiederholung nutzt keine Füllwahlen wie Zahl oder Ort", () => {
  for (const session of course.sessions) {
    const items = resolvedReviewItems(session, course);
    const dayLabels = labelsFromForms(session);
    for (const [index, item] of items.entries()) {
      if (ROLE_ANSWERS.has(item.answer)) continue;
      const label = `Tag ${session.day} Wiederholung ${index} ${item.prompt}`;
      uniqueChoices(item.choices, item.answer, label);
      for (const filler of FILLER) {
        assert.equal(item.choices.includes(filler), false, `${label}: ${filler}`);
      }
      for (const choice of item.choices) {
        assert.ok(dayLabels.includes(choice) || choice === item.answer, `${label}: ${choice} gehört nicht zum Tageswortschatz`);
      }
      const generated = meaningChoices(item.answer, item.prompt, course);
      uniqueChoices(generated, item.answer, `${label} Fallback`);
      assert.equal(generated.includes("eine Zahl"), false, `${label}: Fallback Zahl`);
      assert.equal(generated.includes("ein Ort"), false, `${label}: Fallback Ort`);
    }
  }
});

test("Wortübungen nehmen die Bedeutungen derselben Lektion", () => {
  const seen = new Set();
  for (const session of course.sessions) {
    const lessonLabels = labelsFromForms(session);
    const items = [...(session.practice ?? []), ...(session.reviewItems ?? []).filter((item) => item.question === "Was bedeutet diese Form?")];
    for (const item of items) {
      const answer = item.answer;
      const choices = item.choices;
      const label = `Tag ${session.day} ${item.speak ?? item.prompt}`;
      uniqueChoices(choices, answer, label);
      seen.add(choices.join("|"));
      for (const choice of choices) {
        assert.ok(lessonLabels.includes(choice), `${label}: ${choice} gehört nicht zum Tageswortschatz`);
        if (choice === answer) continue;
        assert.equal(overlaps(choice, answer), false, `${label}: zweite passende Wahl ${choice}`);
      }
      const available = usableMeanings(lessonLabels, answer);
      if (available.length >= 4) {
        assert.equal(choices.length, 4, `${label}: braucht genau vier Wahlen`);
      } else {
        assert.equal(choices.length, available.length, `${label}: soll alle Tagesbedeutungen zeigen`);
      }
    }
  }
  assert.ok(seen.size > 10, "die falschen Antworten wiederholen sich zu oft");
  const day1 = course.sessions[0].practice.find((item) => item.speak === "Алексей");
  assert.ok(day1, "Tag 1 prüft Алексей nicht");
  assert.equal(day1.choices.length, 4);
  assert.ok(day1.choices.includes("Vorname"), "Tag 1 zeigt Vorname nicht");
  for (const foreign of ["können", "werde sagen", "tausend", "kleine Geschäfte", "Ehefrau", "Sache / Angelegenheit"]) {
    assert.equal(day1.choices.includes(foreign), false, `Tag 1 zeigt fremdes Wort ${foreign}`);
  }
});
