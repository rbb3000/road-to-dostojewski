"use client";

import { useMemo, useState } from "react";
import { introducedSet, isCyrillicLetter, normalizeKey, transliterate } from "@/lib/cyrillic";
import { listenUtterance, pickRussianVoice, readVoices, waitForVoices } from "@/lib/speech";

type Glossary = Record<string, { lemma: string; meaning: string; pos: string }>;

export function RussianText({
  text,
  introduced,
  glossary,
  showTranslit,
  markTargets,
  selectedMarks,
  onToggleMark,
  gloss = true,
}: {
  text: string;
  introduced: string[];
  glossary: Glossary;
  showTranslit: boolean;
  markTargets?: string[];
  selectedMarks?: string[];
  onToggleMark?: (word: string) => void;
  gloss?: boolean;
}) {
  const known = useMemo(() => introducedSet(introduced), [introduced]);
  const [open, setOpen] = useState<{ index: number; word: string } | null>(null);
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);

  return (
    <div className="ru-block">
      <p className="ru-line" lang="ru">
        {tokens.map((token, index) => {
          if (/^\s+$/.test(token)) return <span key={index}>{token}</span>;
          const bare = token.replace(/^[^А-Яа-яЁё]+|[^А-Яа-яЁё]+$/g, "");
          const marked = selectedMarks?.includes(bare);
          const markable = Boolean(markTargets && bare);
          return (
            <button
              key={index}
              type="button"
              className={`word${marked ? " marked" : ""}`}
              onClick={() => {
                if (markable && onToggleMark && bare) onToggleMark(bare);
                if (gloss) setOpen({ index, word: bare || token });
              }}
            >
              {[...token].map((ch, charIndex) => (
                <span
                  key={charIndex}
                  className={isCyrillicLetter(ch) && !known.has(ch) ? "pale" : undefined}
                >
                  {ch}
                </span>
              ))}
            </button>
          );
        })}
      </p>
      {gloss && open ? (
        <p className="gloss">
          {explain(open.word, glossary)}
          {showTranslit ? ` · Umschrift: ${transliterate(open.word)}` : ""}
        </p>
      ) : null}
    </div>
  );
}

function explain(word: string, glossary: Glossary) {
  const key = normalizeKey(word);
  const hit = glossary[key] || glossary[key.replace(/е/g, "ё")];
  if (!word) return "Kein Wort gewählt.";
  if (!hit) return `${word}: noch keine Wortangabe.`;
  return `${word}: ${hit.meaning}. Grundform ${hit.lemma}.`;
}

function speechSynth(): SpeechSynthesis | null {
  if (typeof window === "undefined") return null;
  try {
    return window.speechSynthesis ?? null;
  } catch {
    return null;
  }
}

export function primeSpeechVoices() {
  const synth = speechSynth();
  if (!synth) return;
  readVoices(synth);
}

if (typeof window !== "undefined") {
  primeSpeechVoices();
}

export function speak(text: string) {
  const synth = speechSynth();
  if (!synth) return;
  const spoken = listenUtterance(text);
  if (!spoken) return;
  const voices = readVoices(synth);
  if (voices.length) {
    speakNow(synth, spoken, voices);
    return;
  }
  void waitForVoices(synth).then((ready) => speakNow(synth, spoken, ready));
}

function speakNow(synth: SpeechSynthesis, spoken: string, voices: SpeechSynthesisVoice[] | ReturnType<typeof readVoices>) {
  try {
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = "ru-RU";
    const voice = pickRussianVoice(voices);
    if (voice) {
      try {
        utter.voice = voice as SpeechSynthesisVoice;
      } catch {
        // Keep lang=ru-RU if the engine rejects the chosen voice object.
      }
    }
    synth.speak(utter);
  } catch {
    // Speech can fail if the engine is unavailable; the lesson stays usable.
  }
}
