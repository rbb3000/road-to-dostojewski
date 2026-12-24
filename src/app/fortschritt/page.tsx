import { ProgressClient } from "./progress-client";
import { loadCoverage, loadReport, loadRu } from "@/lib/server-content";

export default function FortschrittPage() {
  const report = loadReport();
  const coverage = loadCoverage();
  const ru = loadRu();
  const bookParagraphs = ru.paragraphs.filter((p) => p.book === 1 && p.chapter).map((p) => p.id);
  return (
    <ProgressClient
      report={report}
      coverage={coverage}
      bookParagraphs={bookParagraphs}
      novelParagraphs={ru.paragraphs.filter((p) => p.book && p.chapter).length}
    />
  );
}
