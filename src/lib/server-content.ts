import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Course, EditionFile } from "./types";

const root = process.cwd();

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(root, "content", name), "utf8")) as T;
}

export function loadCourse(): Course {
  return readJson<Course>("course.json");
}

export function loadRu(): EditionFile {
  return readJson<EditionFile>("ru.json");
}

export function loadDe(): EditionFile {
  return readJson<EditionFile>("de.json");
}

export function loadReport() {
  return readJson<{
    missing: { edition: string; unit: string; reason: string }[];
    duplicates: unknown[];
    notes: string[];
    structure: Record<string, number>;
    editions: Record<string, { editionId: string }>;
  }>("import-report.json");
}

export function loadAlignment() {
  return readJson<{
    note: string;
    passages: {
      id: string;
      chapter?: number;
      ru: { paragraphId: string }[];
      de: { paragraphId: string }[];
      alignment: string;
    }[];
  }>("alignment-book1.json");
}

export function loadCoverage() {
  return readJson<{
    note: string;
    book2Started: boolean;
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
  }>("book1-coverage.json");
}

export function paragraphMap(edition: EditionFile) {
  return Object.fromEntries(edition.paragraphs.map((p) => [p.id, p.text]));
}
