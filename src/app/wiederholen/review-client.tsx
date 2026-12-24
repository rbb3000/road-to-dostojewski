"use client";

import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { speak } from "@/components/RussianText";
import { scheduleCard, todayIso } from "@/lib/progress";
import type { Course } from "@/lib/types";

export function ReviewClient({ glossary }: { glossary: Course["glossary"] }) {
  const { progress, setProgress, ready } = useProgress();
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  if (!ready) return <p className="muted">Laden …</p>;

  const due = progress.cards.filter((card) => card.due <= todayIso());
  const card = due[index];

  return (
    <div className="stack">
      <h1>Wiederholen</h1>
      {progress.confusions.length ? (
        <p className="muted">Gespeicherte Verwechslungen: {progress.confusions.join(", ")}</p>
      ) : null}
      {!card ? <p>Heute nichts fällig.</p> : null}
      {card ? (
        <div className="stack">
          <p className="muted">{index + 1} / {due.length}</p>
          <p lang="ru" className="letters">{card.prompt.startsWith("ru-") ? card.answer : card.prompt}</p>
          <button type="button" className="quiet" onClick={() => speak(card.answer)}>Hören</button>
          {shown ? <p>{card.answer}</p> : <button type="button" onClick={() => setShown(true)}>Auflösen</button>}
          {shown ? (
            <div className="row">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  grade(true);
                }}
              >
                Gewusst
              </button>
              <button type="button" onClick={() => grade(false)}>Nochmal</button>
            </div>
          ) : null}
        </div>
      ) : null}
      <p className="muted">{Object.keys(glossary).length} Wortformen sind für die Einstiegssitzungen hinterlegt.</p>
    </div>
  );

  function grade(correct: boolean) {
    if (!card) return;
    setProgress((prev) => ({
      ...prev,
      cards: prev.cards.map((item) => (item.id === card.id ? scheduleCard(item, correct, false) : item)),
    }));
    setShown(false);
    setIndex((n) => n + 1);
  }
}
