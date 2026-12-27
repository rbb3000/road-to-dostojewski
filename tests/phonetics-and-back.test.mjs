import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pronounce } from "../src/lib/pronounce.ts";
import { lessonSteps, practiceRounds, previousLessonPlace } from "../src/lib/lesson-steps.ts";
import { emptyProgress, normalizeProgress, phoneticsOn, STORAGE_KEY, withPhonetics } from "../src/lib/progress.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const day1 = course.sessions.find((session) => session.day === 1);

test("der Speicherschlüssel bleibt karamasow-progress-v1", () => {
  assert.equal(STORAGE_KEY, "karamasow-progress-v1");
});

test("gespeicherte Umschrift bleibt über Lektionen erhalten", () => {
  const fromOn = normalizeProgress({ translitOn: true, showTranslit: false, day: 2, step: 1 });
  assert.equal(phoneticsOn(fromOn), true);
  assert.equal(fromOn.translitOn, true);
  assert.equal(fromOn.showTranslit, true);
  const fromShow = normalizeProgress({ showTranslit: true, translitOn: false, day: 4, step: 0 });
  assert.equal(phoneticsOn(fromShow), true);
  const off = withPhonetics(fromOn, false);
  assert.equal(phoneticsOn(off), false);
  assert.equal(emptyProgress().translitOn, false);
});

test("die Lautschrift zeigt die Aussprache, nicht nur die Buchstaben", () => {
  assert.equal(pronounce("еще"), "jeschtschó");
  assert.equal(pronounce("ещё"), "jeschtschó");
  assert.equal(pronounce("своей"), "swajéj");
  assert.equal(pronounce("припоминаемого"), "pripaminájemawa");
  assert.equal(pronounce("Алексей"), "Aljeksjéj");
  assert.equal(pronounce("Федорович"), "Fjódarawitsch");
  assert.equal(pronounce("день"), "djén'");
  assert.equal(pronounce("свое"), "swajó");
  assert.equal(pronounce("своем"), "swajóm");
  assert.equal(pronounce("потом"), "patóm");
  assert.equal(pronounce("города"), "górada");
  assert.equal(pronounce("нашего города"), "náschewa górada");
  assert.equal(pronounce("три года спустя"), "trí gadá spustjá");
  assert.equal(pronounce("восьмого года"), "was'mówa góda");
  assert.equal(pronounce("они"), "aní");
  assert.equal(pronounce("или"), "ilí");
  assert.equal(pronounce("старик"), "starík");
  assert.equal(pronounce("взялись"), "wsjalís'");
  assert.equal(pronounce("сегодня"), "sjewódnja");
  assert.equal(pronounce("меня"), "mjenjá");
  assert.equal(pronounce("сказал"), "skasál");
  assert.equal(pronounce("сейчас"), "sjejtschás");
});

test("Zurück geht in einem Fragenblock nur eine Übung zurück", () => {
  const steps = lessonSteps(day1);
  const practiceAt = steps.findIndex((step) => step.kind === "practice");
  const rounds = practiceRounds(day1);
  assert.ok(practiceAt > 0);
  assert.ok(rounds.length > 3);
  const back = previousLessonPlace(day1, { step: practiceAt, practiceIndex: 3, closeIndex: 0 });
  assert.deepEqual(back, { step: practiceAt, practiceIndex: 2, closeIndex: 0 });
  const first = previousLessonPlace(day1, { step: practiceAt, practiceIndex: 0, closeIndex: 0 });
  assert.equal(first?.step, practiceAt - 1);
  assert.equal(first?.practiceIndex, 0);
  const fromVerbs = previousLessonPlace(day1, {
    step: steps.findIndex((step) => step.kind === "verbs"),
    practiceIndex: rounds.length - 1,
    closeIndex: 0,
  });
  assert.equal(fromVerbs?.step, practiceAt);
  assert.equal(fromVerbs?.practiceIndex, rounds.length - 1);
  assert.equal(previousLessonPlace(day1, { step: 0, practiceIndex: 0, closeIndex: 0 }), null);
});
