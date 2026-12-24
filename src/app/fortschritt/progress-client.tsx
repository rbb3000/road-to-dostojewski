"use client";

import { useProgress } from "@/components/ProgressProvider";

export function ProgressClient({
  report,
  coverage,
  bookParagraphs,
  novelParagraphs,
}: {
  report: {
    missing: { edition: string; unit: string; reason: string }[];
    notes: string[];
    editions: Record<string, { editionId: string }>;
  };
  coverage: {
    totals: {
      ruParagraphs: number;
      openAlignments: number;
      missingAlignments: number;
      uncheckedExercises: number;
      uncoveredParagraphs: number;
    };
    chapters: {
      chapter: number;
      ruParagraphs: number;
      alignedMissing: number;
      openAlignments: { id: string; alignment: string; deCount: number }[];
      uncheckedExercises: { day: number; title: string; status: string }[];
      uncoveredParagraphs: string[];
    }[];
  };
  bookParagraphs: string[];
  novelParagraphs: number;
}) {
  const { progress, ready } = useProgress();
  if (!ready) return <p className="muted">Laden …</p>;
  const confirmed = bookParagraphs.filter((id) => progress.originalConfirmed.includes(id)).length;
  return (
    <div className="stack">
      <h1>Fortschritt</h1>
      <p>Erzählte Szenen: {progress.scenesNoted.length}</p>
      <p>
        Gelesener Originaltext: {confirmed} / {bookParagraphs.length} Absätze in Buch I
      </p>
      <p className="muted">Romanabsätze insgesamt: {novelParagraphs}. Bestätigung gilt nur nach ausdrücklicher Angabe, nicht durch Scrollen.</p>
      <p>Selbstständig: {progress.independentChecks}</p>
      <p className="muted">Abgeschlossene Tage: {progress.completedDays.join(", ") || "keine"}</p>
      <h2>Buch I</h2>
      <p className="muted">
        Offene Zuordnungen: {coverage.totals.openAlignments}. Fehlende deutsche Stellen: {coverage.totals.missingAlignments}.
        Ungeprüfte Aufgaben: {coverage.totals.uncheckedExercises}. Absätze noch nicht in einer Lektion: {coverage.totals.uncoveredParagraphs}.
      </p>
      {coverage.chapters.map((chapter) => (
        <section key={chapter.chapter}>
          <p>
            Kapitel {chapter.chapter}: {chapter.ruParagraphs} Absätze, Zuordnung offen {chapter.openAlignments.length}, fehlend {chapter.alignedMissing}
          </p>
          <p className="muted">
            Ungeprüfte Aufgaben:{" "}
            {chapter.uncheckedExercises.length
              ? chapter.uncheckedExercises.map((item) => `Tag ${item.day}`).join(", ")
              : "keine"}
          </p>
          <p className="muted">Noch nicht in einer Lektion: {chapter.uncoveredParagraphs.length}</p>
        </section>
      ))}
      <h2>Import</h2>
      <p className="muted">Russische Ausgabe ist maßgeblich. Deutsche Ausgabe ist Hilfe.</p>
      {report.missing.map((item) => (
        <p key={`${item.edition}-${item.unit}`} className="muted">
          {item.edition === "de" ? "Deutsch" : "Russisch"}: {labelMissing(item.unit)}. {item.reason}.
        </p>
      ))}
    </div>
  );
}

function labelMissing(unit: string) {
  if (unit === "4:7") return "Buch 4, Kapitel 7";
  if (unit === "dedication") return "Widmung";
  return unit;
}
