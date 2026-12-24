import test from "node:test";
import assert from "node:assert/strict";
import { listenUtterance, pickRussianVoice, waitForVoices } from "../src/lib/speech.ts";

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

test("eine erweiterte russische iPhone-Stimme geht der kompakten Standardstimme vor", () => {
  const voices = [
    { name: "Anna", lang: "de-DE", localService: true, voiceURI: "com.apple.voice.compact.de-DE.Anna" },
    {
      name: "Milena",
      lang: "ru-RU",
      localService: true,
      default: true,
      voiceURI: "com.apple.voice.compact.ru-RU.Milena",
    },
    {
      name: "Milena (Erweitert)",
      lang: "ru-RU",
      localService: true,
      voiceURI: "com.apple.voice.enhanced.ru-RU.Milena",
    },
  ];
  assert.equal(pickRussianVoice(voices)?.name, "Milena (Erweitert)");
});

test("eine lokale russische Stimme geht einer entfernten vor, bleibt aber hinter Enhanced", () => {
  const voices = [
    { name: "Milena Compact", lang: "ru-RU", localService: true, voiceURI: "com.apple.ttsbundle.Milena-compact" },
    { name: "Remote Russian", lang: "ru-RU", localService: false, voiceURI: "remote-ru" },
    { name: "Milena Enhanced", lang: "ru-RU", localService: true, voiceURI: "com.apple.voice.enhanced.ru-RU.Milena" },
  ];
  assert.equal(pickRussianVoice(voices)?.name, "Milena Enhanced");
  assert.equal(
    pickRussianVoice(voices.filter((voice) => !voice.name.includes("Enhanced")))?.name,
    "Milena Compact",
  );
});

test("eine leere Stimmenliste wartet auf voiceschanged", async () => {
  let voices = [];
  const listeners = new Set();
  const synth = {
    getVoices: () => voices,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  const pending = waitForVoices(synth, 200);
  voices = [{ name: "Milena", lang: "ru-RU", localService: true }];
  for (const listener of listeners) listener();
  const ready = await pending;
  assert.equal(ready[0]?.name, "Milena");
});
