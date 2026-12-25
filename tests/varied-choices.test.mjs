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

function labelsFromText(text) {
  const labels = [];
  for (const word of wordsIn(text)) {
    const key = word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
    const hit = course.glossary[key] || course.glossary[key.replace(/е/g, "ё")];
    if (!hit || !["Nomen", "Verb", "Adjektiv", "Partizip", "Zahlwort"].includes(hit.pos)) continue;
    const label = cleanMeaning(hit.meaning);
    if (label.length < 4 || labels.includes(label)) continue;
    labels.push(label);
  }
  return labels;
}

function spanText(span, ru) {
  const paragraph = ru.paragraphs.find((item) => item.id === span.paragraphId);
  return paragraph.text.slice(span.start, span.end);
}

test("Wortübungen mischen Bedeutungen und bleiben verschieden", () => {
  const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
  const seen = new Set();
  for (const [index, session] of course.sessions.entries()) {
    const lessonText = session.sourceSpans.map((span) => spanText(span, ru)).join(" ");
    const lessonLabels = new Set(labelsFromText(lessonText));
    const nearby = course.sessions
      .slice(Math.max(0, index - 1), index + 2)
      .flatMap((item) => item.sourceSpans.map((span) => spanText(span, ru)));
    const paragraphId = session.sourceSpans[0].paragraphId;
    const paragraph = ru.paragraphs.find((item) => item.id === paragraphId);
    nearby.push(paragraph.text);
    const book = ru.paragraphs.filter((item) => item.book === 1);
    const at = book.findIndex((item) => item.id === paragraphId);
    if (book[at - 1]) nearby.push(book[at - 1].text);
    if (book[at + 1]) nearby.push(book[at + 1].text);
    const nearbyLabels = new Set(nearby.flatMap((text) => labelsFromText(text)));
    const items = [...(session.practice ?? []), ...(session.reviewItems ?? []).filter((item) => item.question === "Was bedeutet diese Form?")];
    for (const item of items) {
      const answer = item.answer;
      const choices = item.choices;
      const label = `Tag ${session.day} ${item.speak ?? item.prompt}`;
      uniqueChoices(choices, answer, label);
      assert.ok(choices.length >= 8, `${label}: zu wenige Wahlen`);
      seen.add(choices.join("|"));
      let fromLesson = 0;
      for (const choice of choices) {
        if (choice === answer) continue;
        assert.equal(OLD_FILLERS.includes(choice) && !lessonLabels.has(choice) && !nearbyLabels.has(choice), false, `${label}: fremde Füllwahl ${choice}`);
      }
      const fillerCount = choices.filter((choice) => choice !== answer && OLD_FILLERS.includes(choice)).length;
      assert.ok(fillerCount < 3, `${label}: die alten Füllwahlen wiederholen sich`);
      for (const choice of choices) {
        if (choice === answer) continue;
        assert.ok(lessonLabels.has(choice) || nearbyLabels.has(choice), `${label}: ${choice} steht nicht in der Lektion oder daneben`);
        if (lessonLabels.has(choice)) fromLesson += 1;
        assert.equal(choice === answer || answer.includes(choice) || choice.includes(answer), false, `${label}: zweite passende Wahl ${choice}`);
      }
      const lessonDistractors = [...lessonLabels].filter((item) => item !== answer && !answer.includes(item) && !item.includes(answer));
      if (lessonDistractors.length >= 5) {
        assert.ok(fromLesson >= 3, `${label}: zu wenige Bedeutungen aus der Lektion`);
      } else if (lessonDistractors.length > 0) {
        assert.ok(fromLesson >= 1, `${label}: keine Bedeutung aus der Lektion`);
      }
    }
  }
  assert.ok(seen.size > 10, "die falschen Antworten wiederholen sich zu oft");
});
