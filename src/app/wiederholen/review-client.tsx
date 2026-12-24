"use client";

import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { speak } from "@/components/RussianText";
import { prepareCard } from "@/app/intro-lesson";
import { scheduleCard, todayIso } from "@/lib/progress";
import type { Course } from "@/lib/types";

export function ReviewClient({ course }: { course: Course }) {
  const { progress, setProgress, ready } = useProgress();
  const [choice, setChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  if (!ready) return <p className="muted">Laden …</p>;

  const due = progress.cards.filter((card) => card.due <= todayIso());
  const card = due[0];
  const prepared = card ? prepareCard(card, course) : null;

  return (
    <div className="stack">
      <h1>Wiederholen</h1>
      {progress.confusions.length ? (
        <p className="muted">Gespeicherte Verwechslungen: {progress.confusions.join(", ")}</p>
      ) : null}
      {!card || !prepared ? <p>Heute nichts fällig.</p> : null}
      {card && prepared ? (
        <div className="stack">
          <p className="muted">{due.length} fällig</p>
          <p lang="ru" className="letters">{prepared.prompt}</p>
          <button type="button" className="quiet" onClick={() => speak(prepared.prompt)}>Hören</button>
          <p>{prepared.ask === "sound" ? "Wie klingt diese Form?" : "Was bedeutet diese Form?"}</p>
          {prepared.choices.map((item) => (
            <button
              key={item}
              type="button"
              className={choice === item ? "choice primary" : "choice"}
              onClick={() => setChoice(item)}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            className="primary"
            onClick={() => {
              const correct = choice === prepared.answer;
              setProgress((prev) => ({
                ...prev,
                cards: prev.cards.map((item) => (item.id === card.id ? scheduleCard(item, correct, false) : item)),
              }));
              setChoice(null);
              setFeedback(correct ? "Richtig." : "Nochmal am nächsten Tag.");
            }}
          >
            Prüfen
          </button>
          {feedback ? <p>{feedback}</p> : null}
        </div>
      ) : null}
      <p className="muted">{Object.keys(course.glossary).length} Wortformen sind hinterlegt.</p>
    </div>
  );
}
