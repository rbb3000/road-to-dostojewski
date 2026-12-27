"use client";

import { useEffect, useState } from "react";
import { RussianText } from "@/components/RussianText";
import { useProgress } from "@/components/ProgressProvider";
import { phoneticsOn, withPhonetics } from "@/lib/progress";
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
  const [helpFor, setHelpFor] = useState<string | null>(null);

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
      <h1>{heading}</h1>
      <p className="muted">Original. Tippe ein Wort zum Hören und zur Bedeutung.</p>
      {paragraphs.map((paragraph) => {
        const help = german.find((g) => g.ruId === paragraph.id);
        return (
          <section key={paragraph.id} className="stack">
            <RussianText
              text={paragraph.text}
              introduced={progress.introduced}
              glossary={glossary}
              showTranslit={phoneticsOn(progress)}
              fadeUnknown={false}
              resetKey={paragraph.id}
            />
            {bookOne ? (
              <button type="button" className="quiet" onClick={() => setHelpFor(helpFor === paragraph.id ? null : paragraph.id)}>
                {helpFor === paragraph.id ? "Deutsche Hilfe schließen" : "Deutsche Hilfe"}
              </button>
            ) : null}
            {bookOne && helpFor === paragraph.id ? (
              <div className="help">
                <p className="muted">
                  Deutsche Hilfe, nicht der Originaltext.
                  {!help || help.alignment === "missing" || !help.de
                    ? " Keine deutsche Stelle."
                    : " Nur Kontext, keine wortgenaue Entsprechung."}
                </p>
                {help?.de ? <p>{help.de}</p> : null}
              </div>
            ) : null}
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
      <button
        type="button"
        className="quiet"
        onClick={() => setProgress((prev) => withPhonetics(prev, !phoneticsOn(prev)))}
      >
        {phoneticsOn(progress) ? "Umschrift aus" : "Umschrift"}
      </button>
    </div>
  );
}
