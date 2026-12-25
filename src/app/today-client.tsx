"use client";

import { useEffect, useState } from "react";
import { ReplayProgressProvider, useProgress } from "@/components/ProgressProvider";
import type { Course } from "@/lib/types";
import { IntroLesson } from "./intro-lesson";
import { LaterLesson } from "./later-lesson";
import { TodayOverview } from "./today-overview";

export function TodayClient({
  course,
  texts,
  germanByParagraph,
  paragraphChapter,
}: {
  course: Course;
  texts: Record<string, string>;
  germanByParagraph: Record<string, string>;
  paragraphChapter: Record<string, number | null>;
}) {
  const { ready } = useProgress();
  const [mode, setMode] = useState<"overview" | "current" | number>("overview");

  useEffect(() => {
    const showOverview = () => setMode("overview");
    window.addEventListener("today-overview", showOverview);
    return () => window.removeEventListener("today-overview", showOverview);
  }, []);

  if (!ready) return <p className="muted">Laden …</p>;

  if (mode === "overview") {
    return (
      <TodayOverview
        course={course}
        paragraphChapter={paragraphChapter}
        onStartCurrent={() => setMode("current")}
        onReplay={(day) => setMode(day)}
      />
    );
  }

  const replay = typeof mode === "number";
  const lesson = (
    <Lesson
      course={course}
      texts={texts}
      germanByParagraph={germanByParagraph}
      replay={replay}
    />
  );

  return (
    <div className="stack">
      <button type="button" className="quiet" onClick={() => setMode("overview")}>
        Übersicht
      </button>
      {replay ? <ReplayProgressProvider day={mode}>{lesson}</ReplayProgressProvider> : lesson}
    </div>
  );
}

function Lesson({
  course,
  texts,
  germanByParagraph,
  replay,
}: {
  course: Course;
  texts: Record<string, string>;
  germanByParagraph: Record<string, string>;
  replay: boolean;
}) {
  const { progress } = useProgress();
  if (progress.day <= 12) return <IntroLesson course={course} texts={texts} replay={replay} />;
  return <LaterLesson course={course} texts={texts} germanByParagraph={germanByParagraph} replay={replay} />;
}
