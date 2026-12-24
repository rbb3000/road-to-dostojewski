"use client";

import { useProgress } from "@/components/ProgressProvider";
import type { Course } from "@/lib/types";
import { IntroLesson } from "./intro-lesson";
import { LaterLesson } from "./later-lesson";

export function TodayClient({
  course,
  texts,
  germanByParagraph,
}: {
  course: Course;
  texts: Record<string, string>;
  germanByParagraph: Record<string, string>;
}) {
  const { progress, ready } = useProgress();
  if (!ready) return <p className="muted">Laden …</p>;
  if (progress.day <= 12) return <IntroLesson course={course} texts={texts} />;
  return <LaterLesson course={course} texts={texts} germanByParagraph={germanByParagraph} />;
}
