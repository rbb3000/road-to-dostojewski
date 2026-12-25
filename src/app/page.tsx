import { TodayClient } from "./today-client";
import { loadAlignment, loadCourse, loadDe, loadRu, paragraphMap } from "@/lib/server-content";

export default function HeutePage() {
  const course = loadCourse();
  const ru = loadRu();
  const de = loadDe();
  const alignment = loadAlignment();
  const needed = new Set(
    course.sessions.flatMap((session) => [
      ...session.sourceSpans.map((span) => span.paragraphId),
      ...(session.openingSpans ?? []).map((span) => span.paragraphId),
    ]),
  );
  const texts = Object.fromEntries(
    Object.entries(paragraphMap(ru)).filter(([id]) => needed.has(id)),
  );
  const germanByParagraph: Record<string, string> = {};
  for (const passage of alignment.passages) {
    const ruId = passage.ru[0]?.paragraphId;
    if (!ruId) continue;
    const text = passage.de
      .map((span) => de.paragraphs.find((p) => p.id === span.paragraphId)?.text)
      .filter(Boolean)
      .join("\n\n");
    if (text) germanByParagraph[ruId] = text;
  }
  const paragraphChapter = Object.fromEntries(ru.paragraphs.map((paragraph) => [paragraph.id, paragraph.chapter]));
  return (
    <TodayClient
      course={course}
      texts={texts}
      germanByParagraph={germanByParagraph}
      paragraphChapter={paragraphChapter}
    />
  );
}
