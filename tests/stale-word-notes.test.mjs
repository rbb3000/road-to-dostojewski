import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const russianText = readFileSync(new URL("../src/components/RussianText.tsx", import.meta.url), "utf8");
const introLesson = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
const reviewClient = readFileSync(new URL("../src/app/wiederholen/review-client.tsx", import.meta.url), "utf8");
const reader = readFileSync(new URL("../src/app/roman/[unit]/reader.tsx", import.meta.url), "utf8");
const opening = readFileSync(new URL("../src/components/OpeningPassage.tsx", import.meta.url), "utf8");

test("eine angetippte Wortnote bleibt nur, solange dieselbe Übung denselben Text zeigt", () => {
  assert.match(russianText, /resetKey\?: string \| number/);
  assert.match(russianText, /const glossId = `\$\{resetKey \?\? ""\}:\$\{text\}`/);
  assert.match(russianText, /if \(seenGlossId !== glossId\)/);
  assert.match(russianText, /setOpen\(null\)/);
  assert.match(russianText, /seenGlossId === glossId && open/);
});

test("Fragen, Wiederholung im Fragenblock, Abschluss und Review setzen die Wortnote zurück", () => {
  assert.match(introLesson, /resetKey=\{practiceIndex\}/);
  assert.match(introLesson, /resetKey=\{`close:\$\{checkIndex\}`\}/);
  assert.match(introLesson, /resetKey=\{resetKey\}/);
  assert.match(reviewClient, /resetKey=\{card\.id\}/);
  assert.match(reader, /resetKey=\{paragraph\.id\}/);
  assert.match(opening, /resetKey=\{`\$\{session\.day\}:\$\{span\.paragraphId\}:\$\{span\.start\}`\}/);
});
