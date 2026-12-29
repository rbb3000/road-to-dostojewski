"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { speak } from "@/components/RussianText";
import { ChoiceButtons, LessonHead, prepareCard, ReviewPrompt } from "@/app/intro-lesson";
import { isLongRussianText } from "@/lib/lesson-steps";
import { dueCards, phoneticsOn, scheduleCard, todayIso, withPhonetics, withWordGloss, wordGlossOn } from "@/lib/progress";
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
  const longPassage = Boolean(prepared && isLongRussianText(prepared.prompt) && prepared.prompt !== prepared.question);
  const passageDe = card && longPassage ? reviewPassageDe(card.id, course) : undefined;

  return (
    <div className="stack">
      <h1>Wiederholen</h1>
      {progress.confusions.length ? (
        <p className="muted">Gespeicherte Verwechslungen: {progress.confusions.join(", ")}</p>
      ) : null}
      {!card || !prepared ? <p>Heute nichts fällig.</p> : null}
      {card && prepared ? (
        <div className="stack">
          {longPassage ? (
            <LessonHead
              label={`${due.length} fällig`}
              phoneticsOn={phoneticsOn(progress)}
              onTogglePhonetics={() => setProgress((prev) => withPhonetics(prev, !phoneticsOn(prev)))}
              wordGlossOn={wordGlossOn(progress)}
              onToggleWordGloss={() => setProgress((prev) => withWordGloss(prev, !wordGlossOn(prev)))}
              speakText={prepared.prompt}
              hearLabel="Text hören"
              hearKind="source-sentence"
            />
          ) : (
            <p className="muted">{due.length} fällig</p>
          )}
          <ReviewPrompt
            prepared={prepared}
            course={course}
            introduced={introduced}
            marks={marks}
            onToggleMark={(word) =>
              setMarks((prev) => (prev.includes(word) ? prev.filter((item) => item !== word) : [...prev, word]))
            }
            showTranslit={phoneticsOn(progress)}
            showWordGloss={longPassage && wordGlossOn(progress)}
            resetKey={card.id}
            passageDe={passageDe}
          />
          {prepared.kind === "mark"
            ? null
            : <ChoiceButtons choices={prepared.choices} selected={choice} onPick={setChoice} />}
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

function reviewPassageDe(cardId: string, course: Course) {
  const match = /^check:(\d+):/.exec(cardId);
  if (!match) return undefined;
  return course.sessions.find((session) => session.day === Number(match[1]))?.sourceDe;
}
