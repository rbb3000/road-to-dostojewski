"use client";

import { useEffect, useState } from "react";
import { ReplayProgressProvider, useProgress } from "@/components/ProgressProvider";
import type { Course } from "@/lib/types";
import { IntroLesson } from "./intro-lesson";
import { TodayOverview } from "./today-overview";

export function TodayClient({
  course,
  texts,
  paragraphChapter,
}: {
  course: Course;
  texts: Record<string, string>;
  paragraphChapter: Record<string, number | null>;
}) {
  const { progress, setProgress, ready } = useProgress();
  const [mode, setMode] = useState<"overview" | "current" | number>("overview");
  const lastDay = course.sessions[course.sessions.length - 1]?.day ?? 1;

  useEffect(() => {
    const showOverview = () => setMode("overview");
    window.addEventListener("today-overview", showOverview);
    return () => window.removeEventListener("today-overview", showOverview);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (progress.day >= 1 && progress.day <= lastDay) return;
    setProgress((prev) => ({
      ...prev,
      day: Math.min(Math.max(prev.day, 1), lastDay),
      step: 0,
      closeIndex: 0,
      practiceIndex: 0,
      reviewOrder: [],
    }));
  }, [ready, progress.day, lastDay, setProgress]);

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
  replay,
}: {
  course: Course;
  texts: Record<string, string>;
  replay: boolean;
}) {
  return <IntroLesson course={course} texts={texts} replay={replay} />;
}
