import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dailyWords, learnedWordRows, lessonSteps, practiceRounds, sessionOpeningSpans } from "../src/lib/lesson-steps.ts";
import { STORAGE_KEY } from "../src/lib/progress.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const byId = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.text]));

function openingText(session) {
  return sessionOpeningSpans(session)
    .map((span) => byId[span.paragraphId].slice(span.start, span.end))
    .join(" ");
}

test("jede Lektion lernt, prüft und wiederholt die Wörter aus dem Eröffnungstext", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
  assert.equal(course.sessions.length, 46);
  for (const session of course.sessions) {
    const kinds = lessonSteps(session).map((step) => step.kind);
    assert.equal(kinds[0], "opening", `Tag ${session.day}: Text fehlt am Anfang`);
    assert.ok(kinds.indexOf("forms") > 0, `Tag ${session.day}: Wörter fehlen`);
    assert.ok(kinds.indexOf("practice") > kinds.indexOf("forms"), `Tag ${session.day}: Fragen vor den Wörtern`);
    assert.equal(kinds.includes("letters"), false, `Tag ${session.day}: Zeichenschritt`);
    assert.equal(kinds.includes("letters-practice"), false, `Tag ${session.day}: Zeichenübung`);
    const opening = openingText(session);
    const words = dailyWords(session);
    assert.ok(words.length >= 4, `Tag ${session.day}: zu wenige Tageswörter`);
    for (const word of words) {
      assert.equal(opening.includes(word), true, `Tag ${session.day}: ${word} fehlt im Eröffnungstext`);
    }
    assert.deepEqual(
      (session.practice ?? []).map((item) => item.speak),
      words,
      `Tag ${session.day}: Fragen nutzen nicht die Tageswörter`,
    );
    const rounds = practiceRounds(session);
    assert.deepEqual(
      rounds.slice(0, words.length).map((item) => item.speak),
      words,
      `Tag ${session.day}: erste Fragerunde folgt nicht den Tageswörtern`,
    );
    assert.deepEqual(
      [...rounds.slice(words.length).map((item) => item.speak)].sort(),
      [...words].sort(),
      `Tag ${session.day}: Wiederholung der Tageswörter fehlt`,
    );
    const rows = learnedWordRows(session, course);
    assert.deepEqual(rows.map((row) => row.word), words);
    for (const row of rows) {
      assert.ok(row.meaning.trim().length > 0, `Tag ${session.day}: deutsche Bedeutung fehlt für ${row.word}`);
    }
  }
});
