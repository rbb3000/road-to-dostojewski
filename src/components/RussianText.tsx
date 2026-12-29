"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { introducedSet, isCyrillicLetter, normalizeKey } from "@/lib/cyrillic";
import { pronounce } from "@/lib/pronounce";
import { hasCyrillic, speakableWord, splitRussianSentences } from "@/lib/russian";
import { wordGloss } from "@/lib/word-gloss";
import {
  listenUtterance,
  liveRussianVoice,
  pickRussianVoice,
  POST_ROLL_MS,
  PRE_ROLL_MS,
  readVoices,
  SPEECH_LANG,
  SPEECH_RATE,
  usesSystemLanguageVoice,
  waitForRussianVoices,
} from "@/lib/speech";

type Glossary = Record<string, { lemma: string; meaning: string; pos: string }>;

export function RussianText({
  text,
  introduced,
  glossary,
  showTranslit,
  showWordGloss = false,
  markTargets,
  selectedMarks,
  onToggleMark,
  gloss = true,
  fadeUnknown = true,
  resetKey,
}: {
  text: string;
  introduced: string[];
  glossary: Glossary;
  showTranslit: boolean;
  showWordGloss?: boolean;
  markTargets?: string[];
  selectedMarks?: string[];
  onToggleMark?: (word: string) => void;
  gloss?: boolean;
  fadeUnknown?: boolean;
  resetKey?: string | number;
}) {
  const known = useMemo(() => introducedSet(introduced), [introduced]);
  const glossId = `${resetKey ?? ""}:${text}`;
  const [open, setOpen] = useState<{ key: string; word: string } | null>(null);
  const [heardMark, setHeardMark] = useState<string | null>(null);
  const [seenGlossId, setSeenGlossId] = useState(glossId);
  const sentences = useMemo(() => splitRussianSentences(text), [text]);
  const markable = Boolean(markTargets && onToggleMark);

  if (seenGlossId !== glossId) {
    setSeenGlossId(glossId);
    setOpen(null);
    setHeardMark(null);
  }

  return (
    <div className="ru-block">
      {sentences.map((sentence, sentenceIndex) => {
        const tokens = sentence.split(/(\s+)/);
        return (
          <p
            key={`${sentenceIndex}-${sentence}`}
            className={showTranslit || showWordGloss ? "ru-line ru-sentence with-phonetic" : "ru-line ru-sentence"}
            lang="ru"
            data-hear="sentence"
            onClick={() => {
              if (hasCyrillic(sentence)) speak(sentence);
            }}
          >
            {tokens.map((token, tokenIndex) => {
              if (/^\s+$/.test(token)) return <span key={tokenIndex}>{token}</span>;
              const spoken = speakableWord(token);
              const wordKey = `${sentenceIndex}:${tokenIndex}`;
              const marked = Boolean(spoken && selectedMarks?.includes(spoken));
              const phonetic = showTranslit && spoken ? pronounce(spoken, sentence, occurrenceOf(tokens, tokenIndex, spoken)) : "";
              const meaning = showWordGloss && spoken ? wordGloss(spoken, glossary) : "";
              const stacked = Boolean(phonetic || meaning);
              return (
                <button
                  key={tokenIndex}
                  type="button"
                  className={`word${marked ? " marked" : ""}${stacked ? " word-stack" : ""}`}
                  data-hear="word"
                  onClick={(event: MouseEvent<HTMLButtonElement>) => {
                    event.stopPropagation();
                    if (spoken) speak(spoken);
                    if (markable && spoken && onToggleMark) {
                      if (heardMark === wordKey) {
                        onToggleMark(spoken);
                        setHeardMark(null);
                      } else {
                        setHeardMark(wordKey);
                      }
                    }
                    if (gloss) setOpen({ key: wordKey, word: spoken || token });
                  }}
                >
                  <span className="word-ru">
                    {[...token].map((ch, charIndex) => (
                      <span
                        key={charIndex}
                        className={fadeUnknown && isCyrillicLetter(ch) && !known.has(ch) ? "pale" : undefined}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                  {phonetic ? <span className="phonetic">{phonetic}</span> : null}
                  {meaning ? <span className="word-gloss" lang="de">{meaning}</span> : null}
                </button>
              );
            })}
          </p>
        );
      })}
      {gloss && seenGlossId === glossId && open ? (
        <p className="gloss">
          {explain(open.word, glossary)}
        </p>
      ) : null}
    </div>
  );
}

export function RussianHear({
  text,
  className,
  showTranslit = false,
}: {
  text: string;
  className?: string;
  showTranslit?: boolean;
}) {
  if (!hasCyrillic(text)) return <span className={className}>{text}</span>;
  return (
    <div className={className ? `ru-hear ${className}` : "ru-hear"}>
      <RussianText
        text={text}
        introduced={[]}
        glossary={{}}
        showTranslit={showTranslit}
        gloss={false}
        fadeUnknown={false}
      />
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

let speakGeneration = 0;
let heldUtterances: SpeechSynthesisUtterance[] = [];
let pendingTimers: number[] = [];

export function speak(text: string, rate?: number) {
  const synth = speechSynth();
  if (!synth) return;
  const spoken = listenUtterance(text);
  if (!spoken) return;
  const generation = ++speakGeneration;
  clearPendingTimers();
  startPreRoll(synth);
  const voices = readVoices(synth);
  if (usesSystemLanguageVoice() || pickRussianVoice(voices)) {
    scheduleWord(synth, spoken, voices, generation, rate);
    return;
  }
  void waitForRussianVoices(synth).then((ready) => {
    if (generation !== speakGeneration) return;
    scheduleWord(synth, spoken, ready, generation, rate);
  });
}

function startPreRoll(synth: SpeechSynthesis) {
  try {
    if (synth.speaking || synth.pending) synth.cancel();
    try {
      synth.resume();
    } catch {
      // Some engines reject resume when idle.
    }
    heldUtterances = [];
    const pre = rollUtterance(synth);
    heldUtterances.push(pre);
    synth.speak(pre);
  } catch {
    // A later speak in the same tap can still succeed.
  }
}

function scheduleWord(
  synth: SpeechSynthesis,
  spoken: string,
  voices: ReturnType<typeof readVoices>,
  generation: number,
  rate?: number,
) {
  schedule(PRE_ROLL_MS, () => {
    if (generation !== speakGeneration) return;
    speakNow(synth, spoken, voices, generation, rate);
  });
}

function speakNow(
  synth: SpeechSynthesis,
  spoken: string,
  voices: ReturnType<typeof readVoices>,
  generation: number,
  rate?: number,
) {
  try {
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = SPEECH_LANG;
    if (typeof rate === "number") utter.rate = rate;
    assignListenVoice(utter, synth, voices);
    heldUtterances.push(utter);
    let rolled = false;
    const finish = () => {
      if (rolled || generation !== speakGeneration) return;
      rolled = true;
      const post = rollUtterance(synth, voices);
      heldUtterances.push(post);
      try {
        synth.speak(post);
      } catch {
        // The lesson stays usable if the post-roll cannot start.
      }
    };
    utter.onend = finish;
    utter.onerror = finish;
    synth.speak(utter);
    const playbackRate = typeof rate === "number" && rate > 0 ? rate : SPEECH_RATE;
    schedule(Math.max(POST_ROLL_MS, spoken.length * 280) / playbackRate + PRE_ROLL_MS, finish);
  } catch {
    // Speech can fail if the engine is unavailable; the lesson stays usable.
  }
}

function rollUtterance(synth: SpeechSynthesis, voices: ReturnType<typeof readVoices> = readVoices(synth)) {
  const utter = new SpeechSynthesisUtterance(" ");
  utter.lang = SPEECH_LANG;
  utter.volume = 0;
  utter.rate = 1;
  assignListenVoice(utter, synth, voices);
  return utter;
}

function assignListenVoice(
  utter: SpeechSynthesisUtterance,
  synth: SpeechSynthesis,
  voices: ReturnType<typeof readVoices>,
) {
  if (usesSystemLanguageVoice()) return;
  const live = liveRussianVoice(readVoices(synth), pickRussianVoice(voices));
  if (!live) return;
  try {
    utter.voice = live as SpeechSynthesisVoice;
  } catch {
    // Keep lang=ru-RU if the engine rejects the chosen voice object.
  }
}

function occurrenceOf(tokens: string[], tokenIndex: number, spoken: string): number {
  let seen = 0;
  for (let i = 0; i < tokenIndex; i++) {
    if (speakableWord(tokens[i]) === spoken) seen += 1;
  }
  return seen;
}

function schedule(ms: number, fn: () => void) {
  const id = window.setTimeout(fn, ms) as unknown as number;
  pendingTimers.push(id);
}

function clearPendingTimers() {
  for (const id of pendingTimers) window.clearTimeout(id);
  pendingTimers = [];
}
