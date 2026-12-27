"use client";

import { RussianText } from "@/components/RussianText";
import { sessionOpeningSpans } from "@/lib/lesson-steps";
import type { Course, SessionDef, Span } from "@/lib/types";

export function OpeningPassage({
  session,
  texts,
  course,
  introduced,
  showTranslit,
}: {
  session: SessionDef;
  texts: Record<string, string>;
  course: Course;
  introduced: string[];
  showTranslit: boolean;
}) {
  return (
    <div className="stack">
      {sessionOpeningSpans(session).map((span, index) => (
        <RussianText
          key={`${session.day}-${span.paragraphId}-${span.start}-${index}`}
          text={sliceSpan(texts, span)}
          introduced={introduced}
          glossary={course.glossary}
          showTranslit={showTranslit}
          fadeUnknown={false}
          resetKey={`${session.day}:${span.paragraphId}:${span.start}`}
        />
      ))}
      {session.openingDe ? <p className="opening-de">{session.openingDe}</p> : null}
    </div>
  );
}

function sliceSpan(texts: Record<string, string>, span: Span) {
  const text = texts[span.paragraphId] ?? "";
  return text.slice(span.start, span.end);
}
