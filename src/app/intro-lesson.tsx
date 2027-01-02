"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { OpeningPassage } from "@/components/OpeningPassage";
import { RussianHear, RussianText, speak } from "@/components/RussianText";
import {
  DEFAULT_HEAR_SPEED,
  HEAR_SPEEDS,
  OPENING_SPEECH_RATE,
  SPEECH_RATE,
  hearSpeechRate,
  loadHearSpeed,
  saveHearSpeed,
  type HearSpeed,
} from "@/lib/speech";
import { useProgress } from "@/components/ProgressProvider";
import { normalizeKey } from "@/lib/cyrillic";
import { pronounce } from "@/lib/pronounce";
import { LETTER_SOUNDS, soundChoices } from "@/lib/letters";
import { hasCyrillic } from "@/lib/russian";
import {
  dailyWords,
  isReviewOrder,
  learnedWordRows,
  learnNote,
  lessonSteps,
  practiceRounds,
  previousLessonPlace,
  sessionLearningTextIds,
  sessionOpeningSpeech,
  sessionSourceSpeech,
  shuffledReviewOrder,
  wordPracticeItems,
} from "@/lib/lesson-steps";
import type { LessonPlace } from "@/lib/lesson-steps";
import { makeReviewCard, meaningChoices, preparedReview, resolvedReviewItems, reviewQuestion, syncReviewCards } from "@/lib/review";
import {
  addDays,
  checkCardId,
  missedCheckCard,
  phoneticsOn,
  recoverCheckCard,
  todayIso,
  upsertMissedCheck,
  withPhonetics,
  withWordGloss,
  wordGlossOn,
} from "@/lib/progress";
import type { Card, CloseCheck, Course, PracticeItem, ProgressState, SessionDef, Span } from "@/lib/types";

function placeWithReviewOrder(
  progress: ProgressState,
  place: LessonPlace,
  practiceRoundSize: number,
): ProgressState {
  return {
    ...progress,
    ...place,
    reviewOrder: place.practiceIndex < practiceRoundSize ? [] : progress.reviewOrder,
  };
}

const WRONG_FEEDBACK = "Falsch.";

export function IntroLesson({
  course,
  texts,
  replay = false,
}: {
  course: Course;
  texts: Record<string, string>;
  replay?: boolean;
}) {
  const { progress, setProgress, ready } = useProgress();
  const session = course.sessions.find((item) => item.day === progress.day) ?? course.sessions[0];
  const lastDay = course.sessions[course.sessions.length - 1]?.day ?? 12;
  const steps = useMemo(() => lessonSteps(session), [session]);
  const step = steps[Math.min(progress.step, steps.length - 1)];
  const dailyPractice = wordPracticeItems(session);
  const practiceRoundSize = dailyPractice.length;
  const reviewOrder = isReviewOrder(progress.reviewOrder, practiceRoundSize) ? progress.reviewOrder : undefined;
  const practiceItems = step.kind === "practice" ? practiceRounds(session, reviewOrder) : [];
  const repeatingWords = step.kind === "practice" && progress.practiceIndex >= practiceRoundSize;
  const checks = session.closing.checks ?? [];
  const check = checks[Math.min(progress.closeIndex, Math.max(checks.length - 1, 0))];
  const [choice, setChoice] = useState<string | null>(null);
  const [marks, setMarks] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const solved = progress.solvedDay === session.day;
  const showPhonetics = phoneticsOn(progress);
  const showWordGloss = wordGlossOn(progress);
  const placeRef = useRef({
    step: progress.step,
    practiceIndex: progress.practiceIndex,
    closeIndex: progress.closeIndex,
  });
  placeRef.current = {
    step: progress.step,
    practiceIndex: progress.practiceIndex,
    closeIndex: progress.closeIndex,
  };

  useEffect(() => {
    if (!ready) return;
    setProgress((prev) => {
      const cards = syncReviewCards(prev.cards, course, todayIso());
      return cards === prev.cards ? prev : { ...prev, cards };
    });
  }, [ready, course, setProgress]);

  useEffect(() => {
    if (!ready || solved) return;
    if (step.kind !== "practice" || practiceRoundSize < 1) return;
    if (progress.practiceIndex < practiceRoundSize) return;
    if (isReviewOrder(progress.reviewOrder, practiceRoundSize)) return;
    setProgress((prev) => {
      if (isReviewOrder(prev.reviewOrder, practiceRoundSize)) return prev;
      return { ...prev, reviewOrder: shuffledReviewOrder(practiceRoundSize) };
    });
  }, [ready, solved, step.kind, practiceRoundSize, progress.practiceIndex, progress.reviewOrder, setProgress]);

  useEffect(() => {
    if (!ready || solved) return;
    window.history.pushState({ rtdLesson: session.day }, "");
    const onPop = () => {
      const prevPlace = previousLessonPlace(session, placeRef.current);
      setChoice(null);
      setMarks([]);
      setFeedback(null);
      if (!prevPlace) {
        window.dispatchEvent(new Event("today-overview"));
        return;
      }
      setProgress((prev) => placeWithReviewOrder(prev, prevPlace, wordPracticeItems(session).length));
      window.history.pushState({ rtdLesson: session.day }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [ready, solved, session, setProgress]);

  if (!ready) return <p className="muted">Laden …</p>;

  const introduced = [...progress.introduced, ...session.introduce, ...(session.forms ?? [])];

  function go(nextStep: number) {
    setChoice(null);
    setMarks([]);
    setFeedback(null);
    setProgress((prev) => ({ ...prev, step: nextStep }));
  }

  function goBack() {
    const prevPlace = previousLessonPlace(session, {
      step: progress.step,
      practiceIndex: progress.practiceIndex,
      closeIndex: progress.closeIndex,
    });
    if (!prevPlace) return;
    setChoice(null);
    setMarks([]);
    setFeedback(null);
    setProgress((prev) => placeWithReviewOrder(prev, prevPlace, practiceRoundSize));
  }

  function togglePhonetics() {
    setProgress((prev) => withPhonetics(prev, !phoneticsOn(prev)));
  }

  function toggleWordGloss() {
    setProgress((prev) => withWordGloss(prev, !wordGlossOn(prev)));
  }

  function finishSession() {
    const stamp = todayIso();
    setProgress((prev) => ({
      ...prev,
      completedDays: prev.completedDays.includes(session.day) ? prev.completedDays : [...prev.completedDays, session.day],
      introduced: unique([...prev.introduced, ...session.introduce, ...(session.forms ?? [])]),
      cards: upsertCards(
        recoverCheckCard(prev.cards, checkCardId(session.day, prev.closeIndex), false, stamp),
        session,
        texts,
        course,
        stamp,
      ),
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
          firstExposure: !prev.attempts.some((item) => item.day === session.day),
        },
      ],
      solvedDay: session.day,
      practiceIndex: 0,
      reviewOrder: [],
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
      const missed = lessonCheckCard(session, check, progress.closeIndex, texts);
      setProgress((prev) => ({
        ...prev,
        cards: upsertMissedCheck(prev.cards, missed),
        attempts: [
          ...prev.attempts,
          {
            day: session.day,
            at: new Date().toISOString(),
            result: "wrong",
            firstExposure: !prev.attempts.some((item) => item.day === session.day),
          },
        ],
        confusions: check.saveConfusions ? unique([...prev.confusions, choice || "unsicher"]) : prev.confusions,
      }));
      setFeedback(WRONG_FEEDBACK);
      return;
    }
    const recoveredId = checkCardId(session.day, progress.closeIndex);
    if (progress.closeIndex + 1 < checks.length) {
      setChoice(null);
      setMarks([]);
      setFeedback(null);
      setProgress((prev) => ({
        ...prev,
        cards: recoverCheckCard(prev.cards, recoveredId, false),
        closeIndex: prev.closeIndex + 1,
      }));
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
      solvedDay: null,
      closeIndex: 0,
      practiceIndex: 0,
      reviewOrder: [],
      reviewClearedOn: null,
      cards: prev.cards.map((card) => (card.due > todayIso() ? { ...card, due: todayIso() } : card)),
    }));
  }

  if (solved) {
    return (
      <div className="stack">
        <LessonHead
          label={`Tag ${session.day}${session.chapter ? ` · Kapitel ${session.chapter}` : ""} · ${session.title}`}
          phoneticsOn={showPhonetics}
          onTogglePhonetics={togglePhonetics}
        />
        <h1>Wörter</h1>
        <p>{session.closing.explanationDe}</p>
        <WordTable key={session.day} session={session} course={course} showTranslit={showPhonetics} />
        {!replay && progress.day < lastDay ? (
          <button type="button" className="primary" onClick={goNextDay}>Nächster Tag</button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="stack">
      <LessonHead
        label={`Tag ${session.day}${session.chapter ? ` · Kapitel ${session.chapter}` : ""} · ${session.title}`}
        phoneticsOn={showPhonetics}
        onTogglePhonetics={togglePhonetics}
        wordGlossOn={showWordGloss}
        onToggleWordGloss={toggleWordGloss}
        speakText={
          step.kind === "opening"
            ? sessionOpeningSpeech(session, texts)
            : step.kind === "source" || (step.kind === "close" && check?.show === "source")
              ? sessionSourceSpeech(session, texts)
              : undefined
        }
        hearLabel={step.kind === "opening" ? "Eröffnung hören" : "Text hören"}
        hearKind={step.kind === "opening" ? "opening-sentence" : "source-sentence"}
        hearBaseline={step.kind === "opening" ? OPENING_SPEECH_RATE : SPEECH_RATE}
      />
      <h1>{repeatingWords ? "Wiederholen" : step.title}</h1>

      {step.kind === "opening" ? (
        <OpeningPassage
          session={session}
          texts={texts}
          course={course}
          introduced={introduced}
          showTranslit={showPhonetics}
          showWordGloss={showWordGloss}
        />
      ) : null}

      {step.kind === "forms" ? (
        <LearnForms
          session={session}
          course={course}
          introduced={introduced}
          showTranslit={showPhonetics}
        />
      ) : null}

      {step.kind === "verbs" ? (
        <LearnVerbs session={session} course={course} introduced={introduced} showTranslit={showPhonetics} />
      ) : null}

      {step.kind === "practice" && repeatingWords && !reviewOrder ? <p className="muted">Laden …</p> : null}

      {step.kind === "practice" && !(repeatingWords && !reviewOrder) ? (
        <PracticeView
          item={practiceItems[Math.min(progress.practiceIndex, Math.max(practiceItems.length - 1, 0))]}
          course={course}
          introduced={introduced}
          total={practiceRoundSize}
          index={practiceRoundSize ? progress.practiceIndex % practiceRoundSize : 0}
          practiceIndex={progress.practiceIndex}
          feedback={feedback}
          showTranslit={showPhonetics}
          onPick={(value) => {
            const item = practiceItems[progress.practiceIndex];
            if (!item) return;
            if (value !== item.answer) {
              setFeedback(WRONG_FEEDBACK);
              return;
            }
            speak(item.speak);
            setFeedback(null);
            if (progress.practiceIndex + 1 < practiceItems.length) {
              setProgress((prev) => {
                const nextIndex = prev.practiceIndex + 1;
                if (nextIndex === practiceRoundSize) {
                  return {
                    ...prev,
                    practiceIndex: nextIndex,
                    reviewOrder: shuffledReviewOrder(practiceRoundSize),
                  };
                }
                return { ...prev, practiceIndex: nextIndex };
              });
              return;
            }
            go(progress.step + 1);
          }}
        />
      ) : null}

      {step.kind === "source" ? (
        <SourceView session={session} texts={texts} course={course} introduced={introduced} showTranslit={showPhonetics} showWordGloss={showWordGloss} />
      ) : null}

      {step.kind === "close" && check ? (
        <CloseView
          check={check}
          checkIndex={progress.closeIndex}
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
          showTranslit={showPhonetics}
          showWordGloss={showWordGloss}
        />
      ) : null}

      {step.kind === "close" ? (
        <div className="stack">
          <button type="button" className="primary" onClick={checkCurrent}>Prüfen</button>
          {feedback ? <p>{feedback}</p> : null}
        </div>
      ) : null}

      <div className="row">
        {previousLessonPlace(session, {
          step: progress.step,
          practiceIndex: progress.practiceIndex,
          closeIndex: progress.closeIndex,
        }) ? (
          <button type="button" onClick={goBack}>Zurück</button>
        ) : null}
        {step.kind !== "close" && step.kind !== "practice" ? (
          <button
            type="button"
            className="primary"
            onClick={() => go(progress.step + 1)}
          >
            Weiter
          </button>
        ) : null}
      </div>
    </div>
  );
}

function CloseView({
  check,
  checkIndex,
  session,
  course,
  texts,
  introduced,
  choice,
  marks,
  onChoice,
  onToggleMark,
  showTranslit,
  showWordGloss,
}: {
  check: CloseCheck;
  checkIndex: number;
  session: SessionDef;
  course: Course;
  texts: Record<string, string>;
  introduced: string[];
  choice: string | null;
  marks: string[];
  onChoice: (value: string) => void;
  onToggleMark: (word: string) => void;
  showTranslit: boolean;
  showWordGloss: boolean;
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
          showTranslit={showTranslit}
          showWordGloss={showWordGloss && check.show === "source"}
          fadeUnknown={false}
          markTargets={check.kind === "mark" ? check.targets : undefined}
          selectedMarks={marks}
          onToggleMark={onToggleMark}
          resetKey={`close:${checkIndex}`}
        />
      ) : null}
      {check.show === "source" && session.sourceDe ? <p className="opening-de">{session.sourceDe}</p> : null}
      {check.show === "lerntext" && learning ? (
        <div className="lern">
          <p className="muted">Lerntext</p>
          <RussianText
            text={learning.text}
            introduced={introduced}
            glossary={course.glossary}
            showTranslit={showTranslit}
            fadeUnknown={false}
            resetKey={`close-lern:${checkIndex}:${learning.id}`}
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
        ? (
          <ChoiceButtons
            choices={rotate(check.choices ?? [], check.promptDe + (check.text ?? ""))}
            selected={choice}
            onPick={onChoice}
          />
        )
        : <p className="note">Tippe ein Wort zum Hören. Tippe dasselbe Wort noch einmal zum Markieren.</p>}
    </div>
  );
}

function WordTable({
  session,
  course,
  showTranslit,
}: {
  session: SessionDef;
  course: Course;
  showTranslit: boolean;
}) {
  const rows = learnedWordRows(session, course);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <table className="word-table">
      <tbody>
        {rows.map((row) => (
          <Fragment key={row.word}>
            <tr>
              <td>
                <button
                  type="button"
                  className={showTranslit ? "word ru-line word-stack" : "word ru-line"}
                  lang="ru"
                  onClick={() => {
                    speak(row.word);
                    setOpen(row.word);
                  }}
                >
                  <span className="word-ru">{row.word}</span>
                  {showTranslit ? <span className="phonetic">{pronounce(row.word)}</span> : null}
                </button>
              </td>
              <td className="note">{row.meaning}</td>
            </tr>
            {open === row.word ? (
              <tr>
                <td className="gloss" colSpan={2}>{tableGloss(row.word, course.glossary)}</td>
              </tr>
            ) : null}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}

function tableGloss(word: string, glossary: Course["glossary"]) {
  const key = normalizeKey(word);
  const hit = glossary[key] || glossary[key.replace(/е/g, "ё")];
  if (!hit) return `${word}: noch keine Wortangabe.`;
  return `${word}: ${hit.meaning}. Grundform ${hit.lemma}.`;
}

function LearnForms({
  session,
  course,
  introduced,
  showTranslit,
}: {
  session: SessionDef;
  course: Course;
  introduced: string[];
  showTranslit: boolean;
}) {
  const forms = dailyWords(session);
  const learningIds = sessionLearningTextIds(session);
  return (
    <div className="stack">
      {forms.map((form) => {
        const note = learnNote(session, form, course);
        return (
          <div key={form} className="form-row">
            <RussianText
              text={form}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              fadeUnknown={false}
              resetKey={`${session.day}:${form}`}
            />
            {note ? <p className="note">{note}</p> : null}
          </div>
        );
      })}
      {learningIds.map((id) => {
        const item = course.learningTexts.find((text) => text.id === id);
        if (!item) return null;
        return (
          <div key={id} className="lern">
            <p className="muted">Lerntext</p>
            <RussianText
              text={item.text}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              fadeUnknown={false}
              resetKey={`${session.day}:${id}`}
            />
            <p className="muted">{item.note}</p>
          </div>
        );
      })}
    </div>
  );
}

function LearnVerbs({
  session,
  course,
  introduced,
  showTranslit,
}: {
  session: SessionDef;
  course: Course;
  introduced: string[];
  showTranslit: boolean;
}) {
  return (
    <div className="stack">
      {(session.verbs ?? []).map((verb) => {
        const note = session.verbNotes?.[verb] ?? learnNote(session, verb, course);
        return (
          <div key={verb} className="form-row">
            <RussianText
              text={verb}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              fadeUnknown={false}
              resetKey={`${session.day}:${verb}`}
            />
            {note ? <p className="note">{note}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

function PracticeView({
  item,
  course,
  introduced,
  total,
  index,
  practiceIndex,
  feedback,
  showTranslit,
  onPick,
}: {
  item?: PracticeItem;
  course: Course;
  introduced: string[];
  total: number;
  index: number;
  practiceIndex: number;
  feedback: string | null;
  showTranslit: boolean;
  onPick: (value: string) => void;
}) {
  if (!item) return null;
  const compact = item.choices.every((choice) => choice.length <= 2);
  const rotated = rotate(item.choices, item.promptDe + (item.text ?? ""));
  return (
    <div className="stack">
      <p className="note">{index + 1} von {total}</p>
      {item.text ? (
        <RussianText
          text={item.text}
          introduced={introduced}
          glossary={course.glossary}
          showTranslit={showTranslit}
          fadeUnknown={false}
          resetKey={practiceIndex}
        />
      ) : null}
      <p>{item.promptDe}</p>
      {compact ? (
        <div className="letter-choices">
          {rotated.map((choice) => (
            <button key={choice} type="button" className="letter-choice" lang="ru" onClick={() => onPick(choice)}>
              <ChoiceLabel text={choice} lang="ru" showTranslit={showTranslit} />
            </button>
          ))}
        </div>
      ) : (
        <ChoiceButtons choices={rotated} selected={null} onPick={onPick} lang="ru" showTranslit={showTranslit} />
      )}
      {feedback ? <p>{feedback}</p> : null}
    </div>
  );
}

export function ChoiceButtons({
  choices,
  selected,
  onPick,
  lang,
  showTranslit = false,
}: {
  choices: string[];
  selected: string | null;
  onPick: (value: string) => void;
  lang?: string;
  showTranslit?: boolean;
}) {
  const grid = choices.length > 4 && choices.every((choice) => choice.length <= 18);
  const buttons = choices.map((choice) => (
    <button
      key={choice}
      type="button"
      className={selected === choice ? "choice primary" : "choice"}
      lang={lang}
      onClick={() => onPick(choice)}
    >
      <ChoiceLabel text={choice} lang={lang} showTranslit={showTranslit} />
    </button>
  ));
  return grid ? <div className="choice-grid">{buttons}</div> : <>{buttons}</>;
}

function ChoiceLabel({
  text,
  lang,
  showTranslit,
}: {
  text: string;
  lang?: string;
  showTranslit: boolean;
}) {
  if (!showTranslit || lang !== "ru" || !hasCyrillic(text)) return text;
  return (
    <span className="word-stack">
      <span className="word-ru">{text}</span>
      <span className="phonetic">{pronounce(text)}</span>
    </span>
  );
}

function SourceView({
  session,
  texts,
  course,
  introduced,
  showTranslit,
  showWordGloss,
}: {
  session: SessionDef;
  texts: Record<string, string>;
  course: Course;
  introduced: string[];
  showTranslit: boolean;
  showWordGloss: boolean;
}) {
  const titleSpan = session.sourceSpans.find((span) => span.paragraphId.endsWith(":title"));
  const otherSpans = session.sourceSpans.filter((span) => span !== titleSpan);
  const sourceText = session.sourceSpans.map((span) => sliceSpan(texts, span)).join(" ");
  const spokenWords = (session.audio ?? []).filter((item) => !sourceText.includes(item));
  return (
    <div className="stack">
      {titleSpan ? (
        <div className="stack">
          <p className="note">Buchtitel</p>
          <RussianText
            text={sliceSpan(texts, titleSpan)}
            introduced={introduced}
            glossary={course.glossary}
            showTranslit={showTranslit}
            showWordGloss={showWordGloss}
            fadeUnknown={false}
            resetKey={`${session.day}:${titleSpan.paragraphId}:${titleSpan.start}`}
          />
        </div>
      ) : null}
      {otherSpans.length ? (
        <div className="stack">
          {titleSpan ? <p className="note">Stelle aus Kapitel {session.chapter ?? 1}</p> : null}
          {otherSpans.map((span, index) => (
            <RussianText
              key={`${session.day}-${span.paragraphId}-${index}`}
              text={sliceSpan(texts, span)}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              showWordGloss={showWordGloss}
              fadeUnknown={false}
              resetKey={`${session.day}:${span.paragraphId}:${span.start}:${index}`}
            />
          ))}
          {session.sourceDe ? <p className="opening-de">{session.sourceDe}</p> : null}
        </div>
      ) : session.sourceDe ? (
        <p className="opening-de">{session.sourceDe}</p>
      ) : null}
      {session.audio?.length ? (
        <div className="stack">
          {spokenWords.length ? <RussianHear text={spokenWords.join(" · ")} className="spoken-words" showTranslit={showTranslit} /> : null}
          {session.audio.map((item, index) => (
            <button key={item} type="button" className="quiet" onClick={() => speak(item)}>
              {index + 1} hören
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function sliceSpan(texts: Record<string, string>, span: Span) {
  const text = texts[span.paragraphId] ?? "";
  return text.slice(span.start, span.end);
}

function unique(items: string[]) {
  return [...new Set(items)];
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

export function prepareCard(card: Card, course: Course) {
  if (card.ask === "check" || card.id.startsWith("check:")) {
    const current = currentCheck(card, course);
    const kind = current?.kind ?? card.kind ?? (card.targets?.length ? "mark" : "select");
    const answer = current?.answer ?? card.answer;
    const question = current?.promptDe ?? card.question ?? card.prompt;
    const choices = current?.choices ?? card.choices;
    const targets = current?.targets ?? card.targets;
    return {
      prompt: current?.text ?? card.prompt,
      question,
      answer,
      ask: "check" as const,
      kind,
      choices: kind === "mark" ? [] : rotate(choices?.length ? choices : [answer], card.id),
      targets,
    };
  }
  if (card.prompt.startsWith("letter:") || card.id.startsWith("letter:")) {
    const letter = card.prompt.split(" ")[0];
    const answer = LETTER_SOUNDS[letter] ?? card.answer;
    return {
      prompt: card.prompt.startsWith("ru-") ? letter : card.prompt,
      answer,
      ask: "sound" as const,
      kind: "select" as const,
      question: undefined as string | undefined,
      targets: undefined as string[] | undefined,
      choices: rotate(card.choices?.length ? card.choices : soundChoices(letter), card.id),
    };
  }
  const refreshed = preparedReview(card, course);
  const answer = refreshed?.answer ?? (card.answer !== card.prompt ? card.answer : course.glossary[card.prompt.toLowerCase()]?.meaning ?? "Bedeutung aus der Lektion");
  const prompt = refreshed?.prompt ?? (card.prompt.startsWith("ru-") ? card.answer : card.prompt);
  const question = refreshed?.question ?? reviewQuestion(answer, card.question);
  const choices = refreshed?.choices ?? meaningChoices(answer, prompt, course);
  return {
    prompt,
    answer,
    ask: (card.ask ?? "meaning") as "sound" | "meaning",
    kind: "select" as const,
    question,
    targets: undefined as string[] | undefined,
    choices: rotate(choices, card.id),
  };
}

function currentCheck(card: Card, course: Course) {
  const match = /^check:(\d+):(\d+)$/.exec(card.id);
  if (!match) return null;
  const session = course.sessions.find((item) => item.day === Number(match[1]));
  if (!session) return null;
  if (session.closing.checks?.length) return session.closing.checks[Number(match[2])] ?? null;
  return {
    kind: session.closing.kind === "mark" ? ("mark" as const) : ("select" as const),
    promptDe: session.closing.promptDe,
    choices: session.closing.choices,
    answer: session.closing.answer,
    targets: session.closing.targets,
    text: session.closing.markText,
  };
}

function lessonCheckCard(session: SessionDef, check: CloseCheck, index: number, texts: Record<string, string>) {
  const source = session.sourceSpans.map((span) => sliceSpan(texts, span)).join(" ");
  const prompt = check.text || (check.show === "source" ? source : "") || check.promptDe;
  return missedCheckCard({
    day: session.day,
    index,
    prompt,
    question: check.promptDe,
    answer: check.answer,
    kind: check.kind,
    choices: check.choices,
    targets: check.targets,
  });
}

export function ReviewPrompt({
  prepared,
  course,
  introduced,
  marks,
  onToggleMark,
  showTranslit = false,
  showWordGloss = false,
  resetKey,
  passageDe,
}: {
  prepared: ReturnType<typeof prepareCard>;
  course: Course;
  introduced: string[];
  marks: string[];
  onToggleMark: (word: string) => void;
  showTranslit?: boolean;
  showWordGloss?: boolean;
  resetKey?: string | number;
  passageDe?: string;
}) {
  const showRussian = /[А-Яа-яЁё]/.test(prepared.prompt) && prepared.prompt !== prepared.question;
  return (
    <>
      {prepared.ask === "check" ? (
        <>
          {showRussian ? (
            <RussianText
              text={prepared.prompt}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              showWordGloss={showWordGloss}
              fadeUnknown={false}
              markTargets={prepared.kind === "mark" ? prepared.targets : undefined}
              selectedMarks={marks}
              onToggleMark={prepared.kind === "mark" ? onToggleMark : undefined}
              resetKey={resetKey}
            />
          ) : null}
          {showRussian && passageDe ? <p className="opening-de">{passageDe}</p> : null}
          <p>{prepared.question ?? prepared.prompt}</p>
          {prepared.kind === "mark" ? (
            <p className="note">Tippe ein Wort zum Hören. Tippe dasselbe Wort noch einmal zum Markieren.</p>
          ) : null}
        </>
      ) : (
        <>
          {prepared.ask === "sound" ? (
            <p lang="ru" className="letters">
              <ChoiceLabel text={prepared.prompt} lang="ru" showTranslit={showTranslit} />
            </p>
          ) : (
            <RussianText
              text={prepared.prompt}
              introduced={introduced}
              glossary={course.glossary}
              showTranslit={showTranslit}
              fadeUnknown={false}
              resetKey={resetKey}
            />
          )}
          <p>{prepared.question ?? (prepared.ask === "sound" ? "Wie klingt diese Form?" : "Was bedeutet diese Form?")}</p>
        </>
      )}
    </>
  );
}

export function LessonHead({
  label,
  phoneticsOn: on,
  onTogglePhonetics,
  wordGlossOn: glossOn = false,
  onToggleWordGloss,
  speakText,
  hearLabel = "Text hören",
  hearKind = "source-sentence",
  hearBaseline = SPEECH_RATE,
}: {
  label: string;
  phoneticsOn: boolean;
  onTogglePhonetics: () => void;
  wordGlossOn?: boolean;
  onToggleWordGloss?: () => void;
  speakText?: string;
  hearLabel?: string;
  hearKind?: string;
  hearBaseline?: number;
}) {
  return (
    <div className="lesson-head">
      <p className="muted">{label}</p>
      <div className="lesson-head-tools">
        {speakText ? (
          <HearSpeedControl
            speakText={speakText}
            hearLabel={hearLabel}
            hearKind={hearKind}
            hearBaseline={hearBaseline}
          />
        ) : null}
        {speakText && onToggleWordGloss ? (
          <button
            type="button"
            className="phonetic-switch"
            role="switch"
            aria-checked={glossOn}
            aria-label="Wörtlich"
            onClick={onToggleWordGloss}
          >
            Wörtlich
          </button>
        ) : null}
        <button
          type="button"
          className="phonetic-switch"
          role="switch"
          aria-checked={on}
          aria-label="Umschrift"
          onClick={onTogglePhonetics}
        >
          Umschrift
        </button>
      </div>
    </div>
  );
}

function HearSpeedControl({
  speakText,
  hearLabel,
  hearKind,
  hearBaseline,
}: {
  speakText: string;
  hearLabel: string;
  hearKind: string;
  hearBaseline: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState<HearSpeed>(DEFAULT_HEAR_SPEED);

  useEffect(() => {
    setSpeed(loadHearSpeed());
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(next: HearSpeed) {
    saveHearSpeed(next);
    setSpeed(next);
    setOpen(false);
    speak(speakText, hearSpeechRate(next, hearBaseline));
  }

  return (
    <div className="hear-speed" ref={wrapRef}>
      <button
        type="button"
        className="hear-sentence"
        aria-label={hearLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        data-hear={hearKind}
        data-hear-speed={speed}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 9.2v5.6h3.4L12 19V5L7.4 9.2H4zm10.2 2.8a3.2 3.2 0 0 0-1.6-2.8v5.6a3.2 3.2 0 0 0 1.6-2.8zm-1.6-6.3v1.7a5 5 0 0 1 0 9.2v1.7a6.7 6.7 0 0 0 0-12.6z" />
        </svg>
        <span>Hören</span>
      </button>
      {open ? (
        <div className="hear-speed-menu" role="menu" aria-label="Sprechtempo">
          {HEAR_SPEEDS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={speed === item.id}
              data-hear-speed-option={item.id}
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function rotate(items: string[], seed: string) {
  if (items.length < 2) return items;
  const shift = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}
