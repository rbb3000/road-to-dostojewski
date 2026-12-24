const LETTER_PAIR = /^([А-Яа-яЁё])\s+([А-Яа-яЁё])$/;

export function listenUtterance(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  const pair = LETTER_PAIR.exec(trimmed);
  if (pair && pair[1].toLocaleLowerCase("ru-RU") === pair[2].toLocaleLowerCase("ru-RU")) {
    return pair[2];
  }
  return trimmed;
}

export function pickRussianVoice<T extends { name: string; lang: string; localService?: boolean }>(
  voices: T[],
): T | undefined {
  const russian = voices.filter((voice) => {
    const lang = voice.lang.toLowerCase().replace("_", "-");
    return lang === "ru" || lang.startsWith("ru-");
  });
  if (!russian.length) return undefined;
  return [...russian].sort((left, right) => scoreVoice(right) - scoreVoice(left))[0];
}

function scoreVoice(voice: { name: string; lang: string; localService?: boolean }): number {
  const lang = voice.lang.toLowerCase().replace("_", "-");
  let score = 0;
  if (lang === "ru-ru" || lang === "ru") score += 4;
  if (!voice.name.includes("+")) score += 2;
  if (voice.localService) score += 1;
  return score;
}
