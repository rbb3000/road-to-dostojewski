import Link from "next/link";
import { loadRu } from "@/lib/server-content";

export default function RomanPage() {
  const ru = loadRu();
  const units = [];
  const seen = new Set<string>();
  for (const p of ru.paragraphs) {
    if (seen.has(p.unitId)) continue;
    seen.add(p.unitId);
    units.push(p);
  }
  return (
    <div className="stack">
      <h1>Roman</h1>
      <p className="muted">Russische Ausgabe. Deutsch nur als Hilfe in Buch I, Kapitel 1.</p>
      <ul className="list">
        {units.map((unit) => (
          <li key={unit.unitId}>
            <Link href={`/roman/${encodeURIComponent(unit.unitId)}`}>{label(unit)}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function label(unit: { kind: string; book: number | null; chapter: number | null; unitId: string; text: string }) {
  if (unit.kind === "title") return unit.text;
  if (unit.kind === "front") return "Widmung und Epigraph";
  if (unit.kind === "author-note") return "От автора";
  if (unit.book === 13) return `Эпилог ${unit.chapter ?? ""}`.trim();
  if (unit.book && unit.chapter) return `Buch ${unit.book}, Kapitel ${unit.chapter}`;
  return unit.unitId;
}
