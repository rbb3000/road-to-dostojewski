"use client";

import { dayStanding, lessonBookNote } from "@/lib/today";
import type { Course } from "@/lib/types";
import { useProgress } from "@/components/ProgressProvider";

export function TodayOverview({
  course,
  paragraphChapter,
  onStartCurrent,
  onReplay,
}: {
  course: Course;
  paragraphChapter: Record<string, number | null>;
  onStartCurrent: () => void;
  onReplay: (day: number) => void;
}) {
  const { progress, ready } = useProgress();
  if (!ready) return <p className="muted">Laden …</p>;

  const current = course.sessions.find((session) => session.day === progress.day) ?? course.sessions[0];
  const next = course.sessions.find((session) => session.day === progress.day + 1);
  const currentDone = progress.completedDays.includes(progress.day) || progress.solvedDay === progress.day;
  const note = lessonBookNote({
    sessions: course.sessions,
    paragraphChapter,
    currentDay: progress.day,
    completedDays: progress.completedDays,
  });

  return (
    <div className="stack">
      <h1>Heute</h1>
      <p className="note">{note}</p>
      <p className="note">
        {currentDone
          ? next
            ? `Tag ${current.day} ist abgeschlossen. Als Nächstes: Tag ${next.day} · ${next.title}`
            : `Tag ${current.day} ist abgeschlossen.`
          : `Jetzt: Tag ${current.day} · ${current.title}`}
      </p>
      <ol className="day-list">
        {course.sessions.map((session) => {
          const standing = dayStanding(session.day, progress.day, progress.completedDays);
          const done = progress.completedDays.includes(session.day) || session.day < progress.day;
          const label = session.chapter
            ? `Tag ${session.day} · Kapitel ${session.chapter} · ${session.title}`
            : `Tag ${session.day} · ${session.title}`;
          if (standing === "later") {
            return (
              <li key={session.day}>
                <p className="day-row later">{label}</p>
              </li>
            );
          }
          if (standing === "current") {
            return (
              <li key={session.day}>
                <button type="button" className="day-row current" onClick={onStartCurrent}>
                  <span className="day-mark" aria-hidden="true">{done ? "✓" : ""}</span>
                  <span>{label}</span>
                </button>
              </li>
            );
          }
          return (
            <li key={session.day}>
              <button
                type="button"
                className="day-row done"
                onClick={() => onReplay(session.day)}
              >
                <span className="day-mark" aria-hidden="true">✓</span>
                <span>{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
