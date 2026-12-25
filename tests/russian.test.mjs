import test from "node:test";
import assert from "node:assert/strict";
import { hasCyrillic, isIsolatedLetter, speakableWord, splitRussianSentences } from "../src/lib/russian.ts";

test("Sätze werden an Satzzeichen getrennt", () => {
  assert.deepEqual(splitRussianSentences("Это Иван. Он брат Алексея."), [
    "Это Иван.",
    "Он брат Алексея.",
  ]);
  assert.deepEqual(splitRussianSentences("мама. рама. рак."), ["мама.", "рама.", "рак."]);
  assert.deepEqual(splitRussianSentences("Алексей Федорович Карамазов"), [
    "Алексей Федорович Карамазов",
  ]);
  assert.deepEqual(splitRussianSentences("  "), []);
});

test("ein Wort wird ohne umgebende Satzzeichen gesprochen", () => {
  assert.equal(speakableWord("Карамазов,"), "Карамазов");
  assert.equal(speakableWord("«мама»"), "мама");
  assert.equal(speakableWord("рак."), "рак");
  assert.equal(speakableWord("·"), "");
  assert.equal(hasCyrillic("Familienname"), false);
  assert.equal(hasCyrillic("брат"), true);
  assert.equal(isIsolatedLetter("Р"), true);
  assert.equal(isIsolatedLetter("ма"), false);
});
