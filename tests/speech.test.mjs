import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_HEAR_SPEED,
  HEAR_SPEEDS,
  hearSpeechRates,
  listenUtterance,
  OPENING_SPEECH_RATE,
  pickRussianVoice,
  SPEECH_RATE,
  SPEECH_RATE_MIN,
  usesSystemLanguageVoice,
  waitForRussianVoices,
  waitForVoices,
} from "../src/lib/speech.ts";
import { readFileSync } from "node:fs";

test("die Eröffnung wird halb so schnell gesprochen wie ein Worttipp", () => {
  assert.equal(SPEECH_RATE, 1);
  assert.equal(OPENING_SPEECH_RATE, SPEECH_RATE * 0.5);
  const speech = readFileSync(new URL("../src/components/RussianText.tsx", import.meta.url), "utf8");
  assert.match(speech, /export function speak\(text: string, rate\?: number\)/);
  assert.match(speech, /if \(typeof rate === "number"\) utter\.rate = rate;/);
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  assert.match(intro, /hearBaseline=\{step\.kind === "opening" \? OPENING_SPEECH_RATE : SPEECH_RATE\}/);
  assert.match(intro, /speak\(speakText, hearSpeechRate\(next, hearBaseline\)\)/);
  assert.match(speech, /if \(spoken\) speak\(spoken\);/);
  assert.equal(speech.includes("speak(spoken, "), false);
});

test("Hören bietet vier Tempi und behält das heutige Mittel", () => {
  assert.deepEqual(
    HEAR_SPEEDS.map((speed) => speed.label),
    ["sehr langsam", "langsam", "mittel", "schnell"],
  );
  assert.equal(DEFAULT_HEAR_SPEED, "mittel");
  const opening = hearSpeechRates(OPENING_SPEECH_RATE);
  assert.equal(opening.mittel, OPENING_SPEECH_RATE);
  assert.equal(opening.schnell, SPEECH_RATE);
  assert.ok(opening.langsam < opening.mittel);
  assert.ok(opening["sehr-langsam"] < opening.langsam);
  assert.ok(opening.mittel - opening.langsam >= 0.1);
  assert.ok(opening.langsam - opening["sehr-langsam"] >= 0.1);
  assert.ok(opening["sehr-langsam"] >= SPEECH_RATE_MIN);
  const source = hearSpeechRates(SPEECH_RATE);
  assert.equal(source.mittel, SPEECH_RATE);
  assert.equal(source.schnell, SPEECH_RATE * 2);
  assert.ok(source.langsam < source.mittel);
  assert.ok(source["sehr-langsam"] < source.langsam);
  assert.ok(source["sehr-langsam"] >= SPEECH_RATE_MIN);
  const intro = readFileSync(new URL("../src/app/intro-lesson.tsx", import.meta.url), "utf8");
  const head = intro.slice(intro.indexOf("export function LessonHead"), intro.indexOf("function rotate"));
  assert.match(head, /sehr langsam|HEAR_SPEEDS/);
  assert.match(head, /aria-haspopup="menu"/);
  assert.match(head, /data-hear-speed-option/);
  const reader = readFileSync(new URL("../src/app/roman/[unit]/reader.tsx", import.meta.url), "utf8");
  const review = readFileSync(new URL("../src/app/wiederholen/review-client.tsx", import.meta.url), "utf8");
  assert.match(reader, /<LessonHead/);
  assert.match(review, /<LessonHead/);
  assert.equal(reader.includes("hearBaseline="), false);
  assert.equal(review.includes("hearBaseline="), false);
});

test("Hören spricht nur den Buchstaben oder das Wort", () => {
  assert.equal(listenUtterance("А"), "а");
  assert.equal(listenUtterance("а"), "а");
  assert.equal(listenUtterance("О"), "о");
  assert.equal(listenUtterance("Л"), "л");
  assert.equal(listenUtterance("Е"), "е");
  assert.equal(listenUtterance("Й"), "й");
  assert.equal(listenUtterance("А а"), "а");
  assert.equal(listenUtterance("К к"), "к");
  assert.equal(listenUtterance("Карамазов"), "Карамазов");
  assert.equal(listenUtterance("Ка-ра-ма-зов"), "Ка-ра-ма-зов");
  assert.equal(listenUtterance("Алексей"), "Алексей");
  assert.equal(listenUtterance("  Иван  "), "Иван");
  const day1Sentence =
    "Алексей Федорович Карамазов был третьим сыном помещика нашего уезда Федора Павловича Карамазова, столь известного в свое время (да и теперь еще у нас припоминаемого) по трагической и темной кончине своей, приключившейся ровно тринадцать лет назад и о которой сообщу в своем месте.";
  assert.equal(listenUtterance(day1Sentence), day1Sentence);
  assert.equal(listenUtterance(`  ${day1Sentence}  `), day1Sentence);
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

test("iPhone und iPad nutzen die Systemstimme der Ausgabesprache", () => {
  assert.equal(
    usesSystemLanguageVoice({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    }),
    true,
  );
  assert.equal(
    usesSystemLanguageVoice({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Brave/1.0 Mobile/15E148 Safari/604.1",
    }),
    true,
  );
  assert.equal(
    usesSystemLanguageVoice({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      platform: "MacIntel",
      maxTouchPoints: 5,
    }),
    true,
  );
  assert.equal(
    usesSystemLanguageVoice({
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      platform: "Linux x86_64",
      maxTouchPoints: 0,
    }),
    false,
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

test("Hören wartet, bis eine russische Stimme in der Liste steht", async () => {
  let voices = [{ name: "Anna", lang: "de-DE", localService: true }];
  const listeners = new Set();
  const synth = {
    getVoices: () => voices,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  const pending = waitForRussianVoices(synth, 300);
  voices = [
    { name: "Anna", lang: "de-DE", localService: true },
    { name: "Milena", lang: "ru-RU", localService: true },
  ];
  for (const listener of listeners) listener();
  const ready = await pending;
  assert.equal(pickRussianVoice(ready)?.name, "Milena");
});
