import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { learnForms, lessonSteps, wordPracticeItems } from "../src/lib/lesson-steps.ts";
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
    for (const item of wordPracticeItems(session)) {
      assert.ok(learned.has(item.speak), `Tag ${session.day}: ${item.speak} fehlt im Lernschritt`);
      assert.ok(item.choices.length >= 8, `Tag ${session.day}: zu wenige Wahlen bei ${item.promptDe}`);
    }
    for (const verb of session.verbs ?? []) {
      assert.ok(session.verbNotes?.[verb], `Tag ${session.day}: Verbnote fehlt für ${verb}`);
    }
  }
});
