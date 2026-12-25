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

const OLD_FILLERS = ["Fall", "Name", "Geld", "Ende", "Grab", "Echo", "Male"];

function wordsIn(text) {
  return [...text.matchAll(/[А-Яа-яЁё]+/g)].map((match) => match[0]);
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

test("Wortübungen nehmen zuerst die Wörter derselben Lektion", () => {
  const seen = new Set();
  for (const [index, session] of course.sessions.entries()) {
    const lessonLabels = labelsFromForms(session);
    const nearbyLabels = [];
    for (const offset of [1, -1, 2, -2, 3, -3]) {
      const neighbor = course.sessions[index + offset];
      if (!neighbor) continue;
      for (const label of labelsFromForms(neighbor)) {
        if (!nearbyLabels.includes(label)) nearbyLabels.push(label);
      }
    }
    const items = [...(session.practice ?? []), ...(session.reviewItems ?? []).filter((item) => item.question === "Was bedeutet diese Form?")];
    for (const item of items) {
      const answer = item.answer;
      const choices = item.choices;
      const label = `Tag ${session.day} ${item.speak ?? item.prompt}`;
      uniqueChoices(choices, answer, label);
      assert.ok(choices.length >= 8, `${label}: zu wenige Wahlen`);
      seen.add(choices.join("|"));
      const lessonWrong = lessonLabels.filter((itemLabel) => !overlaps(itemLabel, answer));
      for (const choice of choices) {
        if (choice === answer) continue;
        assert.ok(lessonLabels.includes(choice) || nearbyLabels.includes(choice), `${label}: ${choice} gehört nicht zur Lektion oder zu nahen Wörtern`);
        assert.equal(overlaps(choice, answer), false, `${label}: zweite passende Wahl ${choice}`);
      }
      const shownLesson = lessonWrong.filter((itemLabel) => choices.includes(itemLabel));
      if (lessonWrong.length <= 7) {
        assert.equal(shownLesson.length, lessonWrong.length, `${label}: Lektionswörter fehlen`);
      } else {
        assert.ok(shownLesson.length >= 5, `${label}: zu wenige Wörter derselben Lektion`);
      }
      const nearbyCount = choices.filter((choice) => choice !== answer && !lessonLabels.includes(choice)).length;
      assert.ok(nearbyCount <= 3 || lessonWrong.length < 5, `${label}: zu viele nahe Wörter`);
    }
  }
  assert.ok(seen.size > 10, "die falschen Antworten wiederholen sich zu oft");
  const day1 = course.sessions[0].practice.find((item) => item.speak === "сыном");
  assert.ok(day1, "Tag 1 prüft сыном nicht");
  for (const meaning of ["Gutsbesitzer", "Vorname", "Familienname", "war"]) {
    assert.ok(day1.choices.includes(meaning), `Tag 1 wiederholt ${meaning} nicht`);
  }
  for (const foreign of ["können", "werde sagen", "tausend", "kleine Geschäfte"]) {
    assert.equal(day1.choices.includes(foreign), false, `Tag 1 zeigt fremdes Wort ${foreign}`);
  }
});
