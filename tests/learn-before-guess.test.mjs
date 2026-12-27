import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dailyWords, learnedWordRows, learnForms, lessonSteps, practiceRounds, wordPracticeItems } from "../src/lib/lesson-steps.ts";
import { STORAGE_KEY } from "../src/lib/progress.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));

test("der Speicherschlüssel bleibt karamasow-progress-v1", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
});

test("jede Lektion zeigt die Wörter, bevor sie wiederholt werden", () => {
  for (const session of course.sessions) {
    const steps = lessonSteps(session);
    const kinds = steps.map((step) => step.kind);
    assert.equal(kinds[0], "opening", `Tag ${session.day}: Lektion beginnt nicht mit dem Text`);
    assert.equal(kinds.includes("letters"), false, `Tag ${session.day}: Zeichenschritt`);
    assert.equal(kinds.includes("letters-practice"), false, `Tag ${session.day}: Zeichenübung`);
    const learnAt = kinds.indexOf("forms");
    const guessAt = kinds.indexOf("practice");
    const verbsAt = kinds.indexOf("verbs");
    const closeAt = kinds.indexOf("close");
    assert.ok(learnAt >= 0, `Tag ${session.day}: Lernschritt fehlt`);
    assert.ok(learnAt < guessAt, `Tag ${session.day}: Wortraten vor dem Lernen`);
    assert.ok(verbsAt > guessAt, `Tag ${session.day}: Verbformen fehlen`);
    assert.ok(learnAt < closeAt, `Tag ${session.day}: Abschluss vor dem Lernen`);
    const learned = new Set(learnForms(session));
    const words = dailyWords(session);
    assert.deepEqual(words, session.forms, `Tag ${session.day}: Tageswörter weichen von der Wortliste ab`);
    assert.deepEqual(
      wordPracticeItems(session).map((item) => item.speak),
      words,
      `Tag ${session.day}: Fragen prüfen nicht alle Tageswörter`,
    );
    const rounds = practiceRounds(session);
    assert.equal(rounds.length, words.length * 2, `Tag ${session.day}: Wiederholung fehlt`);
    assert.deepEqual(
      rounds.slice(0, words.length).map((item) => item.speak),
      words,
      `Tag ${session.day}: erste Fragerunde`,
    );
    assert.deepEqual(
      [...rounds.slice(words.length).map((item) => item.speak)].sort(),
      [...words].sort(),
      `Tag ${session.day}: zweite Fragerunde`,
    );
    for (const item of wordPracticeItems(session)) {
      assert.ok(learned.has(item.speak), `Tag ${session.day}: ${item.speak} fehlt im Lernschritt`);
      assert.ok(item.choices.length >= 2 && item.choices.length <= 4, `Tag ${session.day}: Wahlen nicht auf vier begrenzt bei ${item.promptDe}`);
    }
    const rows = learnedWordRows(session, course);
    assert.equal(rows.length, words.length, `Tag ${session.day}: Worttafel unvollständig`);
    for (const row of rows) {
      assert.ok(row.meaning, `Tag ${session.day}: Bedeutung fehlt für ${row.word}`);
    }
    for (const verb of session.verbs ?? []) {
      assert.ok(session.verbNotes?.[verb], `Tag ${session.day}: Verbnote fehlt für ${verb}`);
    }
  }
});
