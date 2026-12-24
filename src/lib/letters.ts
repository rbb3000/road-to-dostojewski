export const LETTER_SOUNDS: Record<string, string> = {
  А: "a",
  К: "k",
  М: "m",
  О: "o",
  Р: "r",
  З: "stimmhaftes s",
  В: "deutsches w",
  Л: "l",
  Е: "je oder e",
  С: "stimmloses s",
  Й: "kurzes j",
  И: "i",
  Н: "n",
  Б: "b",
  Т: "t",
  Ы: "dumpfes i",
  Д: "d",
  Ь: "kein eigener Laut",
  Я: "ja",
  Ф: "f",
  Ё: "jo",
  П: "p",
  Ч: "tsch",
  У: "u",
  Г: "g",
  Ж: "stimmhaftes sch",
  Ш: "sch",
  Ц: "z",
  Х: "ch",
  Э: "e",
  Ю: "ju",
  Щ: "langes sch",
  Ъ: "Trennzeichen, kein Vokal",
};

export function letterNote(letter: string): string {
  const sound = LETTER_SOUNDS[letter] ?? "Laut folgt";
  return `${letter} klingt wie ${sound}.`;
}

const SIMILAR_SOUNDS: Record<string, string[]> = {
  a: ["o", "ja"],
  k: ["g", "ch"],
  m: ["n", "b"],
  o: ["a", "u"],
  r: ["l", "stimmhaftes s"],
  "stimmhaftes s": ["stimmloses s", "sch"],
  "deutsches w": ["f", "b"],
  l: ["r", "n"],
  "je oder e": ["i", "dumpfes i"],
  "stimmloses s": ["stimmhaftes s", "sch"],
  "kurzes j": ["i", "je oder e"],
  i: ["kurzes j", "dumpfes i"],
  n: ["m", "i"],
  b: ["deutsches w", "p"],
  t: ["d", "k"],
  "dumpfes i": ["i", "je oder e"],
  d: ["t", "b"],
  "kein eigener Laut": ["dumpfes i", "i"],
  ja: ["a", "je oder e"],
};

export function soundChoices(letter: string): string[] {
  const answer = LETTER_SOUNDS[letter] ?? "Laut folgt";
  const similar = SIMILAR_SOUNDS[answer] ?? [];
  const pool = ["a", "o", "i", "n", "m", "r", "l", "k", "t", "je oder e", "stimmhaftes s", "stimmloses s"];
  const distractors = [...similar, ...pool].filter((item, index, list) => item !== answer && list.indexOf(item) === index).slice(0, 2);
  return [answer, ...distractors];
}
