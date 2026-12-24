import { TodayClient } from "./today-client";
import { loadAlignment, loadCourse, loadDe, loadRu, paragraphMap } from "@/lib/server-content";

export default function HeutePage() {
  const course = loadCourse();
  const ru = loadRu();
  const de = loadDe();
  const alignment = loadAlignment();
  const needed = new Set(course.sessions.flatMap((session) => session.sourceSpans.map((span) => span.paragraphId)));
  const texts = Object.fromEntries(
    Object.entries(paragraphMap(ru)).filter(([id]) => needed.has(id)),
  );
  const first = alignment.passages[0];
  const germanHelp = first?.de[0] ? de.paragraphs.find((p) => p.id === first.de[0].paragraphId)?.text ?? null : null;
  return <TodayClient course={course} texts={texts} germanHelp={germanHelp} />;
}
