"use client";

import { useEffect } from "react";
import { LessonHead } from "@/app/intro-lesson";
import { RussianText } from "@/components/RussianText";
import { useProgress } from "@/components/ProgressProvider";
import { isLongRussianText } from "@/lib/lesson-steps";
import { phoneticsOn, withPhonetics, withWordGloss, wordGlossOn } from "@/lib/progress";
import type { Course } from "@/lib/types";

export function RomanReader({
  unitId,
  heading,
  bookOne,
  paragraphs,
  glossary,
  german,
}: {
  unitId: string;
  heading: string;
  bookOne: boolean;
  paragraphs: { id: string; text: string }[];
  glossary: Course["glossary"];
  german: { ruId?: string; de: string; alignment: string }[];
}) {
  const { progress, setProgress, ready } = useProgress();
  const hearText = paragraphs
    .map((paragraph) => paragraph.text.trim())
    .filter(Boolean)
    .join(" ");
  const speakWhole = isLongRussianText(hearText) ? hearText : undefined;

  useEffect(() => {
    if (!ready) return;
    const firstId = paragraphs[0]?.id ?? null;
    setProgress((prev) => {
      if (prev.romanUnit === unitId && prev.romanParagraphId) return prev;
      return { ...prev, romanUnit: unitId, romanParagraphId: firstId };
    });
  }, [ready, unitId, paragraphs, setProgress]);

  if (!ready) return <p className="muted">Laden …</p>;

  return (
    <div className="stack">
      <LessonHead
        label={heading}
        phoneticsOn={phoneticsOn(progress)}
        onTogglePhonetics={() => setProgress((prev) => withPhonetics(prev, !phoneticsOn(prev)))}
        wordGlossOn={wordGlossOn(progress)}
        onToggleWordGloss={() => setProgress((prev) => withWordGloss(prev, !wordGlossOn(prev)))}
        speakText={speakWhole}
        hearLabel="Text hören"
        hearKind="source-sentence"
      />
      <p className="muted">Original. Tippe ein Wort zum Hören und zur Bedeutung.</p>
      {paragraphs.map((paragraph) => {
        const help = german.find((g) => g.ruId === paragraph.id);
        const long = isLongRussianText(paragraph.text);
        return (
          <section key={paragraph.id} className="stack">
            <RussianText
              text={paragraph.text}
              introduced={progress.introduced}
              glossary={glossary}
              showTranslit={phoneticsOn(progress)}
              showWordGloss={Boolean(speakWhole) && wordGlossOn(progress)}
              fadeUnknown={false}
              resetKey={paragraph.id}
            />
            {bookOne && long && help?.de ? <p className="opening-de">{help.de}</p> : null}
            {bookOne ? (
              <button
                type="button"
                onClick={() =>
                  setProgress((prev) => ({
                    ...prev,
                    romanParagraphId: paragraph.id,
                    originalConfirmed: prev.originalConfirmed.includes(paragraph.id)
                      ? prev.originalConfirmed
                      : [...prev.originalConfirmed, paragraph.id],
                  }))
                }
              >
                Diesen Absatz als gelesen bestätigen
              </button>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
