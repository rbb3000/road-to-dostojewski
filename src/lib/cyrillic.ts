const MAP: Record<string, string> = {
  а: "a", б: "b", в: "w", г: "g", д: "d", е: "e", ё: "jo", ж: "sch", з: "s",
  и: "i", й: "j", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "ch", ц: "z", ч: "tsch", ш: "sch",
  щ: "schtsch", ъ: "", ы: "y", ь: "", э: "e", ю: "ju", я: "ja",
};

export function transliterate(text: string): string {
  return [...text]
    .map((ch) => {
      const lower = ch.toLowerCase();
      const mapped = MAP[lower];
      if (mapped == null) return ch;
      if (ch !== lower && mapped) return mapped[0].toUpperCase() + mapped.slice(1);
      return mapped;
    })
    .join("");
}

export function normalizeKey(word: string): string {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}

export function isCyrillicLetter(ch: string): boolean {
  return /[А-Яа-яЁё]/.test(ch);
}

export function introducedSet(letters: string[]): Set<string> {
  const set = new Set<string>();
  for (const item of letters) {
    for (const ch of item) {
      if (isCyrillicLetter(ch)) {
        set.add(ch.toUpperCase());
        set.add(ch.toLowerCase());
      }
    }
  }
  return set;
}

export const ALL_LETTERS = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split("");
