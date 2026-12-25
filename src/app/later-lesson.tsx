"use client";

import { useMemo, useState } from "react";
import { OpeningPassage } from "@/components/OpeningPassage";
import { RussianHear, RussianText, speak } from "@/components/RussianText";
import { useProgress } from "@/components/ProgressProvider";
import { transliterate } from "@/lib/cyrillic";
import { addDays, checkCardId, missedCheckCard, recoverCheckCard, todayIso, upsertMissedCheck } from "@/lib/progress";
import { ChoiceButtons } from "@/app/intro-lesson";
import { laterLessonSteps, learnNote, sessionLearningTextIds } from "@/lib/lesson-steps";
import { makeReviewCard, resolvedReviewItems } from "@/lib/review";
import type { Card, Course, SessionDef, Span } from "@/lib/types";

const WRONG_FEEDBACK = "Falsch.";

const AID_LABELS: Record<string, string> = {
  audio: "Audio und Betonung",
  meaning: "Wortbedeutung",
  lemma: "Grundform und Endung",
  syntax: "Satzglieder",
  lerntext: "Lerntext",
  erklaerung: "Deutsche Erklärung",
  deutsch: "Deutsche Buchstelle",
};

export function LaterLesson({
  course,
  texts,
  germanByParagraph,
  replay = false,
}: {
  course: Course;
  texts: Record<string, string>;
  germanByParagraph: Record<string, string>;
  replay?: boolean;
}) {
  const { progress, setProgress, ready } = useProgress();
  const session = course.sessions.find((s) => s.day === progress.day) ?? course.sessions[0];
  const lastDay = course.sessions[course.sessions.length - 1]?.day ?? 12;
  const germanHelp =
    [...new Set(session.sourceSpans.map((span) => span.paragraphId))]
      .map((id) => germanByParagraph[id])
      .filter(Boolean)
      .join("\n\n") || null;
  const steps = useMemo(() => laterLessonSteps(session), [session]);
  const step = steps[Math.min(progress.step, steps.length - 1)];
  const [choice, setChoice] = useState<string | null>(null);
  const [marks, setMarks] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const solved = progress.solvedDay === session.day;
  const shownFeedback = feedback ?? (solved ? "Richtig." : null);

  if (!ready) return <p className="muted">Laden …</p>;

  const introduced = [...progress.introduced, ...session.introduce];
  const showTranslit = progress.showTranslit;

  function go(nextStep: number) {
    setChoice(null);
    setMarks([]);
    setFeedback(null);
    setProgress((prev) => ({ ...prev, step: nextStep, hintLevel: 0, showTranslit: false }));
  }

  function revealAid() {
    const next = Math.min(progress.hintLevel + 1, course.aidOrder.length);
    const hint = course.aidOrder[next - 1];
    setProgress((prev) => ({
      ...prev,
      hintLevel: next,
      hintLog: [...prev.hintLog, { day: prev.day, step: prev.step, hint, at: new Date().toISOString() }],
    }));
  }

  function finishSession(correct: boolean) {
    const today = todayIso();
    setProgress((prev) => {
      const attempts = [
        ...prev.attempts,
        {
          day: session.day,
          at: new Date().toISOString(),
          result: correct ? ("correct" as const) : ("wrong" as const),
          hints: prev.hintLog.filter((h) => h.day === session.day).map((h) => h.hint),
          firstExposure: !prev.attempts.some((a) => a.day === session.day),
        },
      ];
      if (!correct) {
        return {
          ...prev,
          attempts,
          cards: upsertMissedCheck(prev.cards, laterCheckCard(session, texts, today)),
          confusions: session.closing.saveConfusions
            ? unique([...prev.confusions, choice || "unsicher"])
            : prev.confusions,
        };
      }
      const completed = prev.completedDays.includes(session.day)
        ? prev.completedDays
        : [...prev.completedDays, session.day];
      return {
        ...prev,
        completedDays: completed,
        introduced: unique([...prev.introduced, ...session.introduce, ...(session.forms ?? [])]),
        cards: upsertCards(
          recoverCheckCard(prev.cards, checkCardId(session.day, 0), prev.hintLevel > 0, today),
          session,
          texts,
          course,
          today,
        ),
        translitOn: session.day >= 7 ? false : prev.translitOn,
        scenesNoted:
          session.sceneId && !prev.scenesNoted.includes(session.sceneId)
            ? [...prev.scenesNoted, session.sceneId]
            : session.day >= 5 && session.day <= 12 && !prev.scenesNoted.includes("b1c1-opening")
              ? [...prev.scenesNoted, "b1c1-opening"]
              : prev.scenesNoted,
        attempts,
        solvedDay: session.day,
      };
    });
    setFeedback(correct ? "Richtig." : WRONG_FEEDBACK);
  }

  function goNextDay() {
    setChoice(null);
    setMarks([]);
    setFeedback(null);
    setProgress((prev) => ({
      ...prev,
      day: Math.min(lastDay, prev.day + 1),
      step: 0,
      hintLevel: 0,
      showTranslit: false,
      solvedDay: null,
      closeIndex: 0,
    }));
  }

  return (
    <div className="stack">
      <p className="muted">
        Tag {session.day}
        {session.module ? ` · Modul ${session.module}` : ""} · {session.title}
      </p>
      <h1>{step.title}</h1>

      {step.kind === "opening" ? (
        <OpeningPassage session={session} texts={texts} course={course} introduced={introduced} />
      ) : null}

      {step.kind === "letters" ? (
        <div className="stack">
          <p className="letters" lang="ru">
            {session.introduce.map((pair) => (
              <button key={pair} type="button" className="word letters" onClick={() => speak(pair.split(" ")[0])}>
                {pair}{" "}
              </button>
            ))}
          </p>
          {session.letters.map((letter) =>
            session.letterNotes?.[letter] ? (
              <p key={letter}>{letter}: {session.letterNotes[letter]}</p>
            ) : null,
          )}
          <p className="muted">Tippe ein Zeichen zum Hören.</p>
        </div>
      ) : null}

      {step.kind === "source" || step.kind === "close" ? (
        <SourceBlock
          session={session}
          texts={texts}
          introduced={introduced}
          glossary={course.glossary}
          showTranslit={showTranslit}
          marks={marks}
          onToggleMark={(word) =>
            setMarks((prev) => (prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]))
          }
          marking={step.kind === "close" && session.closing.kind === "mark"}
        />
      ) : null}

      {step.kind === "forms" ? (
        <div className="stack">
          {(session.forms ?? session.nameForms?.map((n) => n.form) ?? []).map((form) => {
            const note = learnNote(session, form, course);
            return (
              <div key={form} className="form-row">
                <div className="form-hear">
                  <RussianHear text={form} />
                  <button type="button" className="quiet" onClick={() => speak(form)}>Hören</button>
                </div>
                {note ? <p className="note">{note}</p> : null}
              </div>
            );
          })}
          {session.nameForms?.map((item) => (
            <p key={item.form}>
              <RussianHear text={item.form} /> {item.role}
            </p>
          ))}
          {sessionLearningTextIds(session).map((id) => (
            <Lerntext key={id} course={course} id={id} introduced={introduced} showTranslit={showTranslit} />
          ))}
        </div>
      ) : null}

      {session.learningTextId && (step.kind === "source" || step.kind === "close") ? (
        <Lerntext course={course} id={session.learningTextId} introduced={introduced} showTranslit={showTranslit} />
      ) : null}

      {step.kind === "close" && session.closing.learningTextId && session.closing.learningTextId !== session.learningTextId ? (
        <Lerntext course={course} id={session.closing.learningTextId} introduced={introduced} showTranslit={showTranslit} />
      ) : null}

      {(step.kind === "source" || step.kind === "close") && session.learningTextIds ? (
        session.learningTextIds.map((id) => (
          <Lerntext key={id} course={course} id={id} introduced={introduced} showTranslit={showTranslit} />
        ))
      ) : null}

      {step.kind === "close" ? (
        <div className="stack">
          <p>{session.closing.promptDe}</p>
          {session.closing.extraPromptDe ? <p className="muted">{session.closing.extraPromptDe}</p> : null}
          {session.closing.syllables ? (
            <div>
              <p className="note">Silben</p>
              <RussianHear text={session.closing.syllables.join(" · ")} />
            </div>
          ) : null}
          {session.closing.kind !== "mark"
            ? <ChoiceButtons choices={session.closing.choices ?? []} selected={choice} onPick={setChoice} />
            : <p className="note">Tippe ein Wort zum Hören. Tippe dasselbe Wort noch einmal zum Markieren.</p>}
          {session.closing.audioChoices ? (
            <div className="row">
              {session.closing.audioChoices.map((item, index) => (
                <button key={item} type="button" onClick={() => speak(item)}>
                  {index + 1}. hören
                </button>
              ))}
            </div>
          ) : null}
          {solved ? null : (
            <button
              type="button"
              className="primary"
              onClick={() => {
                const correct = checkAnswer(session, choice, marks);
                finishSession(correct);
              }}
            >
              Prüfen
            </button>
          )}
          {shownFeedback ? <p>{shownFeedback}</p> : null}
          {shownFeedback === "Richtig." ? <p className="muted">{session.closing.explanationDe}</p> : null}
          {shownFeedback === "Richtig." && !replay && progress.day < lastDay ? (
            <button type="button" className="primary" onClick={goNextDay}>Nächster Tag</button>
          ) : null}
        </div>
      ) : null}

      {progress.hintLevel > 0 ? (
        <AidPanel
          level={progress.hintLevel}
          order={course.aidOrder}
          session={session}
          course={course}
          texts={texts}
          germanHelp={germanHelp}
          introduced={introduced}
        />
      ) : null}

      <div className="row">
        {progress.step > 0 ? (
          <button type="button" onClick={() => go(progress.step - 1)}>Zurück</button>
        ) : null}
        {step.kind !== "close" ? (
          <button
            type="button"
            className="primary"
            onClick={() => {
              if (step.kind === "letters") {
                setProgress((prev) => ({
                  ...prev,
                  introduced: unique([...prev.introduced, ...session.introduce]),
                }));
              }
              go(progress.step + 1);
            }}
          >
            Weiter
          </button>
        ) : null}
        <button type="button" onClick={revealAid}>Hilfe</button>
        <button
          type="button"
          className="quiet"
          onClick={() => setProgress((prev) => ({ ...prev, showTranslit: !prev.showTranslit }))}
        >
          {showTranslit ? "Umschrift aus" : "Umschrift"}
        </button>
      </div>
      {showTranslit && step.kind === "letters" ? (
        <p className="muted">Umschrift: {session.introduce.map((pair) => transliterate(pair)).join(" · ")}</p>
      ) : null}
      {progress.hintLevel >= course.aidOrder.length ? (
        <button type="button" className="quiet" onClick={() => setProgress((prev) => ({ ...prev, hintLevel: 0 }))}>
          Wieder nur Original
        </button>
      ) : null}
    </div>
  );
}

function SourceBlock({
  session,
  texts,
  introduced,
  glossary,
  showTranslit,
  marks,
  onToggleMark,
  marking,
}: {
  session: SessionDef;
  texts: Record<string, string>;
  introduced: string[];
  glossary: Course["glossary"];
  showTranslit: boolean;
  marks: string[];
  onToggleMark: (word: string) => void;
  marking: boolean;
}) {
  return (
    <div className="stack">
      {session.sourceSpans.map((sp, i) => (
        <RussianText
          key={`${sp.paragraphId}-${i}`}
          text={sliceSpan(texts, sp)}
          introduced={introduced}
          glossary={glossary}
          showTranslit={showTranslit}
          markTargets={marking ? session.closing.targets : undefined}
          selectedMarks={marks}
          onToggleMark={onToggleMark}
        />
      ))}
      {session.audio?.map((item) => (
        <button key={item} type="button" className="quiet" onClick={() => speak(item)}>
          {item} hören
        </button>
      ))}
    </div>
  );
}

function Lerntext({
  course,
  id,
  introduced,
  showTranslit,
}: {
  course: Course;
  id: string;
  introduced: string[];
  showTranslit: boolean;
}) {
  const item = course.learningTexts.find((t) => t.id === id);
  if (!item) return null;
  return (
    <div className="lern">
      <p className="muted">Lerntext</p>
      <RussianText text={item.text} introduced={introduced} glossary={course.glossary} showTranslit={showTranslit} />
      <p className="muted">{item.note}</p>
    </div>
  );
}

function AidPanel({
  level,
  order,
  session,
  course,
  texts,
  germanHelp,
  introduced,
}: {
  level: number;
  order: string[];
  session: SessionDef;
  course: Course;
  texts: Record<string, string>;
  germanHelp: string | null;
  introduced: string[];
}) {
  const shown = order.slice(0, level);
  return (
    <div className="help stack">
      {shown.map((aid) => (
        <div key={aid}>
          <p className="muted">{AID_LABELS[aid]}</p>
          {aid === "audio" ? (
            <button type="button" onClick={() => speak(sliceSpan(texts, session.sourceSpans[0]))}>Anfang hören</button>
          ) : null}
          {aid === "meaning" ? <p>Tippe ein Wort an. Die Erklärung steht unter der Zeile.</p> : null}
          {aid === "lemma" ? <p>Achte auf die Endung. Die Grundform erscheint beim Antippen.</p> : null}
          {aid === "syntax" ? <p>Suche zuerst, wer handelt, dann die Ergänzung.</p> : null}
          {aid === "lerntext" && session.learningTextId ? (
            <Lerntext course={course} id={session.learningTextId} introduced={introduced} showTranslit={false} />
          ) : null}
          {aid === "lerntext" && !session.learningTextId ? <p className="muted">Für diese Stelle gibt es noch keinen Lerntext.</p> : null}
          {aid === "erklaerung" ? <p>{session.closing.explanationDe}</p> : null}
          {aid === "deutsch" ? (
            germanHelp ? (
              <div>
                <p className="muted">Deutsche Hilfe, nicht der Originaltext.</p>
                <p>{germanHelp}</p>
              </div>
            ) : (
              <p className="muted">Keine deutsche Stelle zugeordnet.</p>
            )
          ) : null}
        </div>
      ))}
    </div>
  );
}

function sliceSpan(texts: Record<string, string>, sp: Span) {
  const text = texts[sp.paragraphId] ?? "";
  return text.slice(sp.start, sp.end);
}

function checkAnswer(session: SessionDef, choice: string | null, marks: string[]) {
  if (session.closing.kind === "mark") {
    const need = session.closing.answer.split("|");
    return need.every((item) => marks.includes(item));
  }
  return choice === session.closing.answer;
}

function unique(items: string[]) {
  return [...new Set(items)];
}

function laterCheckCard(session: SessionDef, texts: Record<string, string>, today: string) {
  const source = session.sourceSpans.map((span) => sliceSpan(texts, span)).join(" ");
  const kind = session.closing.kind === "mark" ? "mark" : "select";
  const prompt = session.closing.markText || source || session.closing.promptDe;
  return missedCheckCard({
    day: session.day,
    index: 0,
    prompt,
    question: session.closing.promptDe,
    answer: session.closing.answer,
    kind,
    choices: session.closing.choices,
    targets: session.closing.targets,
    today,
  });
}

function upsertCards(
  cards: Card[],
  session: SessionDef,
  texts: Record<string, string>,
  course: Course,
  today: string,
) {
  const next = [...cards];
  const due = addDays(today, 1);
  const entries: Card[] = [
    ...session.introduce.map((pair) => ({
      id: `letter:${pair}`,
      prompt: pair,
      answer: pair,
      due,
      intervalIndex: 0,
      errorStreak: 0,
    })),
    ...resolvedReviewItems(session, course).map((item, index) => makeReviewCard(session, item, index, due)),
  ];
  const kept = next.filter((card) => !card.id.startsWith(`span:${session.day}:`));
  for (const entry of entries) {
    const existing = kept.find((card) => card.id === entry.id);
    if (!existing) kept.push(entry);
    else {
      kept[kept.indexOf(existing)] = {
        ...existing,
        prompt: entry.prompt,
        answer: entry.answer,
        question: entry.question,
        choices: entry.choices,
        ask: entry.ask,
      };
    }
  }
  return kept;
}
