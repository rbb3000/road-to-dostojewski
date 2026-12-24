"use client";

import { useProgress } from "@/components/ProgressProvider";

export function ProgressClient({
  report,
  chapterParagraphs,
  novelParagraphs,
}: {
  report: {
    missing: { edition: string; unit: string; reason: string }[];
    notes: string[];
    editions: Record<string, { editionId: string }>;
  };
  chapterParagraphs: string[];
  novelParagraphs: number;
}) {
  const { progress, ready } = useProgress();
  if (!ready) return <p className="muted">Laden …</p>;
  const confirmed = chapterParagraphs.filter((id) => progress.originalConfirmed.includes(id)).length;
  return (
    <div className="stack">
      <h1>Fortschritt</h1>
      <p>Erzählte Szenen: {progress.scenesNoted.length}</p>
      <p>Gelesener Originaltext: {confirmed} / {chapterParagraphs.length} Absätze in Buch I, Kapitel 1</p>
      <p className="muted">Romanabsätze insgesamt: {novelParagraphs}. Bestätigung gilt nur nach ausdrücklicher Angabe, nicht durch Scrollen.</p>
      <p>Selbstständig: {progress.independentChecks}</p>
      <p className="muted">Abgeschlossene Einstiegstage: {progress.completedDays.join(", ") || "keine"}</p>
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
