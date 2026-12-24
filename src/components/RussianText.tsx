"use client";

import { useMemo, useState } from "react";
import { introducedSet, isCyrillicLetter, normalizeKey, transliterate } from "@/lib/cyrillic";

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

export function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ru-RU";
  window.speechSynthesis.speak(utter);
}
