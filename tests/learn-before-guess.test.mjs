import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  introLessonSteps,
  laterLessonSteps,
  learnForms,
  letterPracticeItems,
  sessionLearningTextIds,
  wordPracticeItems,
} from "../src/lib/lesson-steps.ts";
import { STORAGE_KEY } from "../src/lib/progress.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));

test("der Speicherschlüssel bleibt karamasow-progress-v1", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
});

test("Tage 1 bis 12 zeigen die Wörter, bevor sie geraten werden", () => {
  for (const session of course.sessions.filter((item) => item.day <= 12)) {
    const steps = introLessonSteps(session);
    const kinds = steps.map((step) => step.kind);
    assert.equal(kinds[0], "opening", `Tag ${session.day}: Lektion beginnt nicht mit dem Text`);
    const learnAt = kinds.indexOf("forms");
    const guessAt = kinds.indexOf("practice");
    const letterGuessAt = kinds.indexOf("letters-practice");
    const lettersAt = kinds.indexOf("letters");
    assert.ok(learnAt >= 0, `Tag ${session.day}: Lernschritt fehlt`);
    if (letterGuessAt >= 0) {
      assert.ok(lettersAt >= 0 && lettersAt < letterGuessAt, `Tag ${session.day}: Zeichenübung vor den Zeichen`);
      assert.ok(letterGuessAt < learnAt, `Tag ${session.day}: Wortlernen nach der Zeichenübung`);
    }
    if (guessAt >= 0) {
      assert.ok(learnAt < guessAt, `Tag ${session.day}: Wortraten vor dem Lernen`);
    }
    const closeAt = kinds.indexOf("close");
    assert.ok(learnAt < closeAt, `Tag ${session.day}: Abschluss vor dem Lernen`);
    const learned = new Set(learnForms(session));
    for (const item of wordPracticeItems(session)) {
      assert.ok(learned.has(item.answer), `Tag ${session.day}: ${item.answer} fehlt im Lernschritt`);
      if (!/Silbe|Vorname|Vatersname|Familienname|Schreibweise|Kurzform|Vollform|Anrede|Rolle/.test(item.promptDe)) {
        assert.ok(item.choices.length >= 8, `Tag ${session.day}: zu wenige Wahlen bei ${item.promptDe}`);
      }
    }
    for (const item of letterPracticeItems(session)) {
      assert.equal(item.choices.length, 3, `Tag ${session.day}: Zeichenwahl verändert`);
    }
    for (const id of sessionLearningTextIds(session)) {
      assert.ok(course.learningTexts.some((text) => text.id === id), `Tag ${session.day}: Lerntext ${id} fehlt`);
    }
  }
});

test("Tage 13 bis 31 zeigen Formen oder Lerntexte vor dem Abschluss", () => {
  for (const session of course.sessions.filter((item) => item.day > 12)) {
    const steps = laterLessonSteps(session);
    const kinds = steps.map((step) => step.kind);
    assert.equal(kinds[0], "opening", `Tag ${session.day}: Lektion beginnt nicht mit dem Text`);
    const closeAt = kinds.indexOf("close");
    const sourceAt = kinds.indexOf("source");
    assert.ok(sourceAt >= 0 && sourceAt < closeAt, `Tag ${session.day}: Original fehlt vor dem Abschluss`);
    if (session.forms?.length || session.learningTextId || session.learningTextIds?.length) {
      const learnAt = kinds.indexOf("forms");
      assert.ok(learnAt >= 0 && learnAt < sourceAt, `Tag ${session.day}: Lernen fehlt vor dem Original`);
    }
  }
});

test("Wortfragen behalten die gemischten Lektionswahlen", () => {
  const day1 = course.sessions[0].practice.find((item) => item.answer === "рак");
  assert.ok(day1.choices.length >= 8);
  assert.ok(day1.choices.includes("мама"));
  assert.ok(day1.choices.includes("рама"));
  const day7 = course.sessions.find((session) => session.day === 7);
  const phrase = wordPracticeItems(day7).find((item) => item.answer === "Он брат Алексея.");
  assert.ok(phrase);
  assert.ok(learnForms(day7).includes("Он брат Алексея."));
  assert.ok(sessionLearningTextIds(day7).includes("lt-ivan-brother"));
});
