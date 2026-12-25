import { TodayClient } from "./today-client";
import { loadCourse, loadRu, paragraphMap } from "@/lib/server-content";

export default function HeutePage() {
  const course = loadCourse();
  const ru = loadRu();
  const needed = new Set(
    course.sessions.flatMap((session) => [
      ...session.sourceSpans.map((span) => span.paragraphId),
      ...(session.openingSpans ?? []).map((span) => span.paragraphId),
    ]),
  );
  const texts = Object.fromEntries(
    Object.entries(paragraphMap(ru)).filter(([id]) => needed.has(id)),
  );
  const paragraphChapter = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.chapter]));
  return (
    <TodayClient
      course={course}
      texts={texts}
      paragraphChapter={paragraphChapter}
    />
  );
}
