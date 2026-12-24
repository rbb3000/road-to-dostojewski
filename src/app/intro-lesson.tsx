"use client";

import { useMemo, useState } from "react";
import { RussianText, speak } from "@/components/RussianText";
import { useProgress } from "@/components/ProgressProvider";
import { transliterate } from "@/lib/cyrillic";
import { LETTER_SOUNDS, soundChoices } from "@/lib/letters";
import { addDays, scheduleCard, todayIso } from "@/lib/progress";
import type { Card, CloseCheck, Course, SessionDef, Span } from "@/lib/types";

const AID_LABELS: Record<string, string> = {
  audio: "Audio und Betonung",
  umschrift: "Umschrift",
  meaning: "Wortbedeutung",
  lemma: "Grundform und Endung",
  syntax: "Satzglieder",
  lerntext: "Lerntext",
  erklaerung: "Hinweis",
};

const INTRO_AIDS = ["audio", "umschrift", "meaning", "lemma", "syntax", "lerntext", "erklaerung"];

export function IntroLesson({
  course,
  texts,
}: {
  course: Course;
  texts: Record<string, string>;
}) {
  const { progress, setProgress, ready } = useProgress();
  const session = course.sessions.find((item) => item.day === progress.day) ?? course.sessions[0];
  const lastDay = course.sessions[course.sessions.length - 1]?.day ?? 12;
  const steps = useMemo(() => buildSteps(session), [session]);
  const step = steps[Math.min(progress.step, steps.length - 1)];
  const checks = session.closing.checks ?? [];
  const check = checks[Math.min(progress.closeIndex, Math.max(checks.length - 1, 0))];
  const [choice, setChoice] = useState<string | null>(null);
  const [marks, setMarks] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reviewChoice, setReviewChoice] = useState<string | null>(null);
  const solved = progress.solvedDay === session.day;
  const today = todayIso();
  const due = progress.cards.filter((card) => card.due <= today);
  const reviewing = due.length > 0 && progress.reviewClearedOn !== today;

  if (!ready) return <p className="muted">Laden …</p>;

  const introduced = [...progress.introduced, ...session.introduce, ...(session.forms ?? [])];
  const sourceText = session.sourceSpans.map((span) => sliceSpan(texts, span)).join(" ");

  function go(nextStep: number) {
    setChoice(null);
    setMarks([]);
    setFeedback(null);
    setProgress((prev) => ({ ...prev, step: nextStep, hintLevel: 0, showTranslit: false, closeIndex: 0 }));
  }

  function revealAid() {
    const next = Math.min(progress.hintLevel + 1, INTRO_AIDS.length);
    const hint = INTRO_AIDS[next - 1];
    setProgress((prev) => ({
      ...prev,
      hintLevel: next,
      hintLog: [...prev.hintLog, { day: prev.day, step: prev.step, hint, at: new Date().toISOString() }],
    }));
  }

  function gradeReview(card: Card, correct: boolean) {
    setReviewChoice(null);
    setProgress((prev) => {
      const cards = prev.cards.map((item) => (item.id === card.id ? scheduleCard(item, correct, false) : item));
      const stillDue = cards.some((item) => item.due <= todayIso());
      return { ...prev, cards, reviewClearedOn: stillDue ? prev.reviewClearedOn : todayIso() };
    });
  }

  function finishSession() {
    const stamp = todayIso();
    setProgress((prev) => ({
      ...prev,
      completedDays: prev.completedDays.includes(session.day) ? prev.completedDays : [...prev.completedDays, session.day],
      introduced: unique([...prev.introduced, ...session.introduce, ...(session.forms ?? [])]),
      cards: upsertCards(prev.cards, session, texts, course, stamp),
      translitOn: session.day >= 7 ? false : prev.translitOn,
      scenesNoted:
        session.day >= 5 && !prev.scenesNoted.includes("b1c1-opening")
          ? [...prev.scenesNoted, "b1c1-opening"]
          : prev.scenesNoted,
      attempts: [
        ...prev.attempts,
        {
          day: session.day,
          at: new Date().toISOString(),
          result: "correct",
          hints: prev.hintLog.filter((item) => item.day === session.day).map((item) => item.hint),
          firstExposure: !prev.attempts.some((item) => item.day === session.day),
        },
      ],
      solvedDay: session.day,
      hintLevel: 0,
      showTranslit: false,
    }));
    setFeedback("Richtig.");
  }

  function checkCurrent() {
    if (!check) return;
    const correct =
      check.kind === "mark"
        ? (check.answer.split("|")).every((item) => marks.includes(item))
        : choice === check.answer;
    if (!correct) {
      setProgress((prev) => ({
        ...prev,
        attempts: [
          ...prev.attempts,
          {
            day: session.day,
            at: new Date().toISOString(),
            result: "wrong",
            hints: prev.hintLog.filter((item) => item.day === session.day).map((item) => item.hint),
            firstExposure: !prev.attempts.some((item) => item.day === session.day),
          },
        ],
        confusions: check.saveConfusions ? unique([...prev.confusions, choice || "unsicher"]) : prev.confusions,
      }));
      setFeedback("Noch nicht. Die Stelle bleibt.");
      return;
    }
    if (progress.closeIndex + 1 < checks.length) {
      setChoice(null);
      setMarks([]);
      setFeedback(null);
      setProgress((prev) => ({ ...prev, closeIndex: prev.closeIndex + 1, hintLevel: 0, showTranslit: false }));
      return;
    }
    finishSession();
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
      reviewClearedOn: null,
      cards: prev.cards.map((card) => (card.due > todayIso() ? { ...card, due: todayIso() } : card)),
    }));
  }

  if (reviewing) {
    const card = due[0];
    const prepared = prepareCard(card, course);
    return (
      <div className="stack">
        <p className="muted">Tag {session.day} · Wiederholung</p>
        <h1>Wiederholen</h1>
        <p lang="ru" className="letters">{prepared.prompt}</p>
        <button type="button" className="quiet" onClick={() => speak(prepared.prompt)}>Hören</button>
        <p>{prepared.ask === "sound" ? "Wie klingt diese Form?" : "Was bedeutet diese Form?"}</p>
        {prepared.choices.map((item) => (
          <button
            key={item}
            type="button"
            className={reviewChoice === item ? "choice primary" : "choice"}
            onClick={() => setReviewChoice(item)}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          className="primary"
          onClick={() => gradeReview(card, reviewChoice === prepared.answer)}
        >
          Prüfen
        </button>
      </div>
    );
  }

  if (solved) {
    return (
      <div className="stack">
        <p className="muted">Tag {session.day} · {session.title}</p>
        <h1>Original</h1>
        {session.sourceSpans.map((span, index) => (
          <RussianText
            key={`${span.paragraphId}-${index}`}
            text={sliceSpan(texts, span)}
            introduced={introduced}
            glossary={course.glossary}
            showTranslit={false}
          />
        ))}
        <p className="muted">{session.closing.explanationDe}</p>
        {progress.day < lastDay ? (
          <button type="button" className="primary" onClick={goNextDay}>Nächster Tag</button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="stack">
      <p className="muted">Tag {session.day} · {session.title}</p>
      <h1>{step.title}</h1>

      {step.kind === "letters" ? (
        <div className="stack">
          {session.introduce.map((pair) => {
            const letter = pair.split(" ")[0];
            return (
              <div key={pair} className="letter-row">
                <div>
                  <p className="letter-pair" lang="ru">{pair}</p>
                  <p className="muted">{session.letterNotes?.[letter] ?? `${letter} klingt wie ${LETTER_SOUNDS[letter]}.`}</p>
                </div>
                <button type="button" className="quiet" onClick={() => speak(letter)}>Hören</button>
              </div>
            );
          })}
        </div>
      ) : null}

      {step.kind === "forms" ? (
        <div className="stack">
          {(session.forms ?? []).map((form) => (
            <div key={form} className="form-row">
              <p lang="ru">
                {form}{" "}
                <button type="button" className="quiet" onClick={() => speak(form)}>Hören</button>
              </p>
              {session.formNotes?.[form] ? <p className="muted">{session.formNotes[form]}</p> : null}
            </div>
          ))}
        </div>
      ) : null}

      {step.kind === "source" ? (
        <div className="stack">
          {session.sourceSpans.map((span, index) => (
            <RussianText
              key={`${span.paragraphId}-${index}`}
              text={sliceSpan(texts, span)}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={progress.showTranslit}
            />
          ))}
          {session.audio?.map((item, index) => (
            <button key={item} type="button" className="quiet" onClick={() => speak(item)}>
              {index + 1} hören
            </button>
          ))}
        </div>
      ) : null}

      {step.kind === "close" && check ? (
        <CloseView
          check={check}
          session={session}
          course={course}
          texts={texts}
          introduced={introduced}
          choice={choice}
          marks={marks}
          onChoice={setChoice}
          onToggleMark={(word) =>
            setMarks((prev) => (prev.includes(word) ? prev.filter((item) => item !== word) : [...prev, word]))
          }
        />
      ) : null}

      {step.kind === "close" ? (
        <div className="stack">
          <button type="button" className="primary" onClick={checkCurrent}>Prüfen</button>
          {feedback ? <p>{feedback}</p> : null}
        </div>
      ) : null}

      {progress.hintLevel > 0 && step.kind !== "letters" ? (
        <AidPanel
          level={progress.hintLevel}
          session={session}
          course={course}
          sourceText={sourceText}
          introduced={introduced}
          onClose={step.kind === "close"}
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
      </div>
    </div>
  );
}

function CloseView({
  check,
  session,
  course,
  texts,
  introduced,
  choice,
  marks,
  onChoice,
  onToggleMark,
}: {
  check: CloseCheck;
  session: SessionDef;
  course: Course;
  texts: Record<string, string>;
  introduced: string[];
  choice: string | null;
  marks: string[];
  onChoice: (value: string) => void;
  onToggleMark: (word: string) => void;
}) {
  const learning = check.learningTextId
    ? course.learningTexts.find((item) => item.id === check.learningTextId)
    : null;
  const shownText =
    check.show === "source"
      ? check.text ?? session.sourceSpans.map((span) => sliceSpan(texts, span)).join(" ")
      : check.text;
  return (
    <div className="stack">
      {check.show === "source" || check.text ? (
        <RussianText
          text={shownText ?? ""}
          introduced={introduced}
          glossary={course.glossary}
          showTranslit={false}
          gloss={false}
          markTargets={check.kind === "mark" ? check.targets : undefined}
          selectedMarks={marks}
          onToggleMark={onToggleMark}
        />
      ) : null}
      {check.show === "lerntext" && learning ? (
        <div className="lern">
          <p className="muted">Lerntext</p>
          <RussianText
            text={learning.text}
            introduced={introduced}
            glossary={course.glossary}
            showTranslit={false}
            gloss={false}
          />
          <p className="muted">{learning.note}</p>
        </div>
      ) : null}
      <p>{check.promptDe}</p>
      {check.audioChoices ? (
        <div className="row">
          {check.audioChoices.map((item, index) => (
            <button key={item} type="button" onClick={() => speak(item)}>
              {index + 1} hören
            </button>
          ))}
        </div>
      ) : null}
      {check.kind === "select"
        ? rotate(check.choices ?? [], check.promptDe + (check.text ?? "")).map((item) => (
            <button
              key={item}
              type="button"
              className={choice === item ? "choice primary" : "choice"}
              onClick={() => onChoice(item)}
            >
              {item}
            </button>
          ))
        : <p className="muted">Tippe die Wörter an.</p>}
    </div>
  );
}

function AidPanel({
  level,
  session,
  course,
  sourceText,
  introduced,
  onClose,
}: {
  level: number;
  session: SessionDef;
  course: Course;
  sourceText: string;
  introduced: string[];
  onClose: boolean;
}) {
  const shown = INTRO_AIDS.slice(0, level);
  const learningId = session.learningTextId;
  const learning = learningId ? course.learningTexts.find((item) => item.id === learningId) : null;
  return (
    <div className="help stack">
      {shown.map((aid) => (
        <div key={aid}>
          <p className="muted">{AID_LABELS[aid]}</p>
          {aid === "audio" ? (
            <button type="button" onClick={() => speak(sourceText)}>Anfang hören</button>
          ) : null}
          {aid === "umschrift" ? (
            onClose ? (
              <p className="muted">Umschrift kommt nach der Prüfung.</p>
            ) : (
              <p className="muted">Umschrift: {transliterateSafe(sourceText)}</p>
            )
          ) : null}
          {aid === "meaning" ? <p className="muted">Die Bedeutung der neuen Wörter steht bei den Formen.</p> : null}
          {aid === "lemma" ? <p className="muted">Achte auf die Endung der Form im Satz.</p> : null}
          {aid === "syntax" ? <p className="muted">Suche zuerst, wer genannt ist.</p> : null}
          {aid === "lerntext" && learning && !onClose ? (
            <div className="lern">
              <p className="muted">Lerntext</p>
              <RussianText text={learning.text} introduced={introduced} glossary={course.glossary} showTranslit={false} gloss={false} />
              <p className="muted">{learning.note}</p>
            </div>
          ) : null}
          {aid === "lerntext" && (!learning || onClose) ? (
            <p className="muted">{onClose ? "Der Lerntext bleibt, wenn die Aufgabe ihn braucht." : "Für diese Stelle gibt es noch keinen Lerntext."}</p>
          ) : null}
          {aid === "erklaerung" ? <p>{session.closing.hintDe ?? "Lies die russische Stelle noch einmal."}</p> : null}
        </div>
      ))}
    </div>
  );
}

function buildSteps(session: SessionDef) {
  const steps = [];
  if (session.introduce.length) steps.push({ kind: "letters" as const, title: "Zeichen" });
  if (session.forms?.length) steps.push({ kind: "forms" as const, title: "Formen" });
  steps.push({ kind: "source" as const, title: "Original" });
  steps.push({ kind: "close" as const, title: "Abschluss" });
  return steps;
}

function sliceSpan(texts: Record<string, string>, span: Span) {
  const text = texts[span.paragraphId] ?? "";
  return text.slice(span.start, span.end);
}

function unique(items: string[]) {
  return [...new Set(items)];
}

function transliterateSafe(text: string) {
  return transliterate(text);
}

function upsertCards(cards: Card[], session: SessionDef, texts: Record<string, string>, course: Course, today: string) {
  const next = [...cards];
  const due = addDays(today, 1);
  const entries: Card[] = [
    ...session.introduce.map((pair) => {
      const letter = pair.split(" ")[0];
      const answer = LETTER_SOUNDS[letter] ?? "Laut";
      return {
        id: `letter:${pair}`,
        prompt: pair,
        answer,
        ask: "sound" as const,
        choices: soundChoices(letter),
        due,
        intervalIndex: 0,
        errorStreak: 0,
      };
    }),
    ...session.sourceSpans.map((span, index) => {
      const prompt = sliceSpan(texts, span) || session.title;
      const answer = session.reviewMeaningDe ?? course.glossary[prompt.toLowerCase()]?.meaning ?? "Bedeutung aus der Lektion";
      return {
        id: `span:${session.day}:${index}`,
        prompt,
        answer: answer === prompt ? "Bedeutung aus der Lektion" : answer,
        ask: "meaning" as const,
        choices: meaningChoices(answer === prompt ? "Bedeutung aus der Lektion" : answer),
        due,
        intervalIndex: 0,
        errorStreak: 0,
      };
    }),
  ];
  for (const entry of entries) {
    if (!next.some((card) => card.id === entry.id)) next.push(entry);
  }
  return next;
}

function meaningChoices(answer: string) {
  const pool = ["Familienname", "Vorname", "Bruder", "Sohn", "Vater", "Mutter"];
  return [answer, ...pool.filter((item) => item !== answer).slice(0, 2)];
}

export function prepareCard(card: Card, course: Course) {
  if (card.prompt.startsWith("letter:") || card.id.startsWith("letter:")) {
    const letter = card.prompt.split(" ")[0];
    const answer = LETTER_SOUNDS[letter] ?? card.answer;
    return {
      prompt: card.prompt.startsWith("ru-") ? letter : card.prompt,
      answer,
      ask: "sound" as const,
      choices: rotate(card.choices?.length ? card.choices : soundChoices(letter), card.id),
    };
  }
  const glossaryHit = course.glossary[card.prompt.toLowerCase()]?.meaning;
  const answer = card.answer !== card.prompt ? card.answer : glossaryHit ?? "Bedeutung aus der Lektion";
  return {
    prompt: card.prompt.startsWith("ru-") ? card.answer : card.prompt,
    answer: answer === card.prompt ? "Bedeutung aus der Lektion" : answer,
    ask: (card.ask ?? "meaning") as "sound" | "meaning",
    choices: rotate(
      card.choices?.length ? card.choices : meaningChoices(answer === card.prompt ? "Bedeutung aus der Lektion" : answer),
      card.id,
    ),
  };
}

function rotate(items: string[], seed: string) {
  if (items.length < 2) return items;
  const shift = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}
