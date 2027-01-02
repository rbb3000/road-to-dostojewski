import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyProgress, normalizeProgress, withWordGloss, wordGlossOn } from "../src/lib/progress.ts";
import { interlinearMeaning, wordGloss } from "../src/lib/word-gloss.ts";
import { sessionOpeningSpans } from "../src/lib/lesson-steps.ts";

const course = JSON.parse(readFileSync(new URL("../content/course.json", import.meta.url)));
const ru = JSON.parse(readFileSync(new URL("../content/ru.json", import.meta.url)));
const byId = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.text]));
const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
const russian = readFileSync(new URL("../src/components/RussianText.tsx", import.meta.url), "utf8");

test("Wörtlich bleibt aus, bis der Schalter gesetzt wird", () => {
  assert.equal(emptyProgress().wordGlossOn, false);
  assert.equal(wordGlossOn(normalizeProgress({ day: 1, translitOn: true })), false);
  const on = withWordGloss(emptyProgress(), true);
  assert.equal(wordGlossOn(on), true);
  assert.equal(normalizeProgress(on).wordGlossOn, true);
  assert.equal(normalizeProgress({ wordGlossOn: true }).translitOn, false);
});

test("die Eins-zu-eins-Hilfe kürzt die Wortangabe auf die deutsche Bedeutung", () => {
  assert.equal(interlinearMeaning("Vatersname: Sohn des Федор"), "Vatersname");
  assert.equal(interlinearMeaning("Gutsbesitzer, Herr eines поместье"), "Gutsbesitzer");
  assert.equal(interlinearMeaning("bei; у него было: er hatte"), "bei");
  assert.equal(interlinearMeaning("ja / und, auch: und sogar"), "ja / und");
  assert.equal(interlinearMeaning("Vorname. Schreibvariante zu Фёдор."), "Vorname");
  assert.equal(wordGloss("Алексей", course.glossary), "Vorname");
  assert.equal(wordGloss("был", course.glossary), "war");
  assert.equal(wordGloss("сыном", course.glossary), "Sohn");
});

test("jede Lektionsstelle hat eine kurze deutsche Wortbedeutung", () => {
  for (const session of course.sessions) {
    const spans = [...sessionOpeningSpans(session), ...session.sourceSpans];
    const text = spans.map((span) => byId[span.paragraphId].slice(span.start, span.end)).join(" ");
    for (const word of text.match(/[А-Яа-яЁё]+/g) ?? []) {
      const gloss = wordGloss(word, course.glossary);
      assert.ok(gloss, `Tag ${session.day}: keine Eins-zu-eins-Bedeutung für ${word}`);
      assert.equal(/[А-Яа-яЁё]/.test(gloss), false, `Tag ${session.day}: ${word} zeigt Kyrillisch: ${gloss}`);
    }
  }
});

test("Wörtlich steht nur neben dem Hören-Knopf für einen langen Text", () => {
  const head = intro.slice(intro.indexOf("export function LessonHead"), intro.indexOf("function HearSpeedControl"));
  assert.match(head, /speakText && onToggleWordGloss/);
  assert.match(head, /Wörtlich/);
  assert.match(head, /aria-label="Wörtlich"/);
  assert.match(intro, /showWordGloss=\{showWordGloss\}/);
  assert.match(intro, /showWordGloss=\{showWordGloss && check.show === "source"\}/);
  assert.match(russian, /showWordGloss = false/);
  assert.match(russian, /className="word-gloss"/);
  const opening = readFileSync(new URL("../src/components/OpeningPassage.tsx", import.meta.url), "utf8");
  assert.match(opening, /showWordGloss=\{showWordGloss\}/);
});
