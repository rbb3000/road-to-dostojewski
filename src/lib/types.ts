export type Span = {
  editionId: string;
  paragraphId: string;
  start: number;
  end: number;
};

export type Paragraph = {
  id: string;
  editionId: string;
  order: number;
  section?: number;
  unitId: string;
  kind: string;
  part: string | null;
  book: number | null;
  chapter: number | null;
  text: string;
  footnoteRefs?: { note: number; section: number }[];
  dialogue: boolean;
};

export type EditionFile = {
  editionId: string;
  language: string;
  role: string;
  title: string;
  paragraphs: Paragraph[];
  footnotes: { id: string; number?: number; text: string; paragraphId?: string; kind?: string; word?: string }[];
};

export type LearningText = {
  id: string;
  kind: "lerntext";
  text: string;
  note: string;
};

export type CloseCheck = {
  kind: "select" | "mark";
  promptDe: string;
  choices?: string[];
  answer: string;
  audioChoices?: string[];
  show?: "none" | "source" | "lerntext";
  learningTextId?: string;
  text?: string;
  targets?: string[];
  saveConfusions?: boolean;
};

export type Closing = {
  kind: "select" | "match" | "mark" | "checks";
  promptDe: string;
  choices?: string[];
  answer: string;
  evidence: Span[];
  explanationDe: string;
  hintDe?: string;
  status?: "draft" | "ready" | "review";
  hintLevel?: string;
  learningTextId?: string;
  extraPromptDe?: string;
  audioChoices?: string[];
  saveConfusions?: boolean;
  syllables?: string[];
  markParagraphId?: string;
  markText?: string;
  targets?: string[];
  miniChecks?: { textId: string; promptDe: string; answer: string }[];
  checks?: CloseCheck[];
};

export type ReviewItem = {
  prompt: string;
  answer: string;
  question?: string;
  choices?: string[];
};

export type PracticeItem = {
  promptDe: string;
  choices: string[];
  answer: string;
  speak: string;
  text?: string;
};

export type SessionDef = {
  day: number;
  module?: string;
  title: string;
  letters: string[];
  letterNotes?: Record<string, string>;
  introduce: string[];
  forms?: string[];
  formNotes?: Record<string, string>;
  openingSpans?: Span[];
  sourceSpans: Span[];
  practice?: PracticeItem[];
  audio?: string[];
  learningTextId?: string;
  learningTextIds?: string[];
  nameForms?: { form: string; role: string }[];
  reviewMeaningDe?: string;
  reviewItems?: ReviewItem[];
  sceneId?: string;
  closing: Closing;
};

export type Course = {
  courseVersion: number;
  sourceEditionId: string;
  helpEditionId: string;
  aidOrder: string[];
  learningTexts: LearningText[];
  glossary: Record<string, { lemma: string; meaning: string; pos: string }>;
  sessions: SessionDef[];
  figures: { id: string; name: string; forms: string[]; note: string }[];
};

export type Card = {
  id: string;
  prompt: string;
  answer: string;
  ask?: "sound" | "meaning" | "check";
  kind?: "select" | "mark";
  question?: string;
  choices?: string[];
  targets?: string[];
  due: string;
  intervalIndex: number;
  errorStreak: number;
};

export type ProgressState = {
  day: number;
  step: number;
  completedDays: number[];
  introduced: string[];
  translitOn: boolean;
  showTranslit: boolean;
  hintLevel: number;
  hintLog: { day: number; step: number; hint: string; at: string }[];
  cards: Card[];
  confusions: string[];
  romanUnit: string;
  romanParagraphId: string | null;
  originalConfirmed: string[];
  scenesNoted: string[];
  independentChecks: number;
  attempts: {
    day: number;
    at: string;
    result: "correct" | "wrong";
    hints: string[];
    firstExposure: boolean;
  }[];
  lastAidReset: boolean;
  solvedDay: number | null;
  closeIndex: number;
  practiceIndex: number;
  reviewClearedOn: string | null;
};
