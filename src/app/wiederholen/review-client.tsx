"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { speak } from "@/components/RussianText";
import { prepareCard, ReviewPrompt } from "@/app/intro-lesson";
import { dueCards, scheduleCard, todayIso } from "@/lib/progress";
import { syncReviewCards } from "@/lib/review";
import type { Course } from "@/lib/types";

const WRONG_FEEDBACK = "Falsch.";

export function ReviewClient({ course }: { course: Course }) {
  const { progress, setProgress, ready } = useProgress();
  const [choice, setChoice] = useState<string | null>(null);
  const [marks, setMarks] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    setProgress((prev) => {
      const cards = syncReviewCards(prev.cards, course, todayIso());
      return cards === prev.cards ? prev : { ...prev, cards };
    });
  }, [ready, course, setProgress]);
  if (!ready) return <p className="muted">Laden …</p>;

  const due = dueCards(progress.cards, todayIso());
  const card = due[0];
  const prepared = card ? prepareCard(card, course) : null;
  const introduced = progress.introduced;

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
          <ReviewPrompt
            prepared={prepared}
            course={course}
            introduced={introduced}
            marks={marks}
            onToggleMark={(word) =>
              setMarks((prev) => (prev.includes(word) ? prev.filter((item) => item !== word) : [...prev, word]))
            }
          />
          {prepared.kind === "mark"
            ? null
            : prepared.choices.map((item) => (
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
              const correct =
                prepared.kind === "mark"
                  ? prepared.answer.split("|").every((item) => marks.includes(item))
                  : choice === prepared.answer;
              setProgress((prev) => ({
                ...prev,
                cards: prev.cards.map((item) => (item.id === card.id ? scheduleCard(item, correct, false) : item)),
              }));
              setChoice(null);
              setMarks([]);
              setFeedback(correct ? "Richtig." : WRONG_FEEDBACK);
              if (correct && (card.ask === "sound" || card.id.startsWith("letter:"))) {
                speak(card.prompt.split(" ")[0]);
              }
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
