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

export function soundChoices(letter: string): string[] {
  const answer = LETTER_SOUNDS[letter] ?? "Laut folgt";
  const pool = ["a", "k", "m", "o", "r", "n", "i", "s", "t", "w", "l", "e"];
  const distractors = pool.filter((item) => item !== answer).slice(0, 2);
  return [answer, ...distractors];
}
