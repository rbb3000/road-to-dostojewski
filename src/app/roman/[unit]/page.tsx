import { RomanReader } from "./reader";
import { loadAlignment, loadCourse, loadDe, loadRu } from "@/lib/server-content";

export default async function RomanUnitPage({ params }: { params: Promise<{ unit: string }> }) {
  const { unit } = await params;
  const unitId = decodeURIComponent(unit);
  const ru = loadRu();
  const de = loadDe();
  const course = loadCourse();
  const alignment = loadAlignment();
  const paragraphs = ru.paragraphs.filter((p) => p.unitId === unitId);
  const german =
    unitId === "book-1-ch-1"
      ? alignment.passages.map((passage) => ({
          ruId: passage.ru[0]?.paragraphId,
          de: passage.de
            .map((span) => de.paragraphs.find((p) => p.id === span.paragraphId)?.text)
            .filter(Boolean)
            .join("\n\n"),
          alignment: passage.alignment,
        }))
      : [];
  return (
    <RomanReader
      unitId={unitId}
      paragraphs={paragraphs.map((p) => ({ id: p.id, text: p.text }))}
      glossary={course.glossary}
      german={german}
    />
  );
}
