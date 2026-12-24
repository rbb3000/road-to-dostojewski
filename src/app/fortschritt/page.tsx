import { ProgressClient } from "./progress-client";
import { loadReport, loadRu } from "@/lib/server-content";

export default function FortschrittPage() {
  const report = loadReport();
  const ru = loadRu();
  const chapterParagraphs = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === 1).map((p) => p.id);
  return <ProgressClient report={report} chapterParagraphs={chapterParagraphs} novelParagraphs={ru.paragraphs.filter((p) => p.book && p.chapter).length} />;
}
