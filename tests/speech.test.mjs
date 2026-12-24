import test from "node:test";
import assert from "node:assert/strict";
import { listenUtterance, pickRussianVoice } from "../src/lib/speech.ts";

test("Hören spricht nur den Buchstaben oder das Wort", () => {
  assert.equal(listenUtterance("А"), "А");
  assert.equal(listenUtterance("а"), "а");
  assert.equal(listenUtterance("А а"), "а");
  assert.equal(listenUtterance("К к"), "к");
  assert.equal(listenUtterance("Карамазов"), "Карамазов");
  assert.equal(listenUtterance("Ка-ра-ма-зов"), "Ка-ра-ма-зов");
  assert.equal(listenUtterance("  Иван  "), "Иван");
});

test("eine russische Stimme wird der Standardstimme vorgezogen", () => {
  const voices = [
    { name: "German espeak-ng", lang: "de", localService: true },
    { name: "Russian (Latvia) espeak-ng", lang: "ru-LV", localService: true },
    { name: "Russian+whisper espeak-ng", lang: "ru", localService: true },
    { name: "Russian espeak-ng", lang: "ru", localService: true },
  ];
  assert.equal(pickRussianVoice(voices)?.name, "Russian espeak-ng");
  assert.equal(pickRussianVoice(voices.filter((voice) => voice.lang === "de")), undefined);
});
