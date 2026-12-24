const LETTER_PAIR = /^([А-Яа-яЁё])\s+([А-Яа-яЁё])$/;

export type VoiceLike = {
  name: string;
  lang: string;
  localService?: boolean;
  voiceURI?: string;
  default?: boolean;
};

export function listenUtterance(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  const pair = LETTER_PAIR.exec(trimmed);
  if (pair && pair[1].toLocaleLowerCase("ru-RU") === pair[2].toLocaleLowerCase("ru-RU")) {
    return pair[2];
  }
  return trimmed;
}

export function pickRussianVoice<T extends VoiceLike>(voices: T[]): T | undefined {
  const russian = voices.filter((voice) => isRussianVoice(voice));
  if (!russian.length) return undefined;
  return [...russian].sort((left, right) => scoreVoice(right) - scoreVoice(left))[0];
}

export function readVoices(synth: { getVoices?: () => VoiceLike[] } | null | undefined): VoiceLike[] {
  if (!synth?.getVoices) return [];
  try {
    return synth.getVoices() ?? [];
  } catch {
    return [];
  }
}

export function waitForVoices(
  synth: {
    getVoices?: () => VoiceLike[];
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  },
  timeoutMs = 1200,
): Promise<VoiceLike[]> {
  const current = readVoices(synth);
  if (current.length) return Promise.resolve(current);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", finish);
      resolve(readVoices(synth));
    };
    try {
      synth.addEventListener?.("voiceschanged", finish);
    } catch {
      finish();
      return;
    }
    setTimeout(finish, timeoutMs);
  });
}

function isRussianVoice(voice: VoiceLike): boolean {
  const lang = normalizeLang(voice.lang);
  if (lang === "ru" || lang.startsWith("ru-")) return true;
  const uri = `${voice.voiceURI ?? ""} ${voice.name}`.toLowerCase();
  return uri.includes("ru-ru") || uri.includes(".ru.") || /\brussian\b|\bmilena\b|\bkatya\b|\byuri\b/.test(uri);
}

function scoreVoice(voice: VoiceLike): number {
  const lang = normalizeLang(voice.lang);
  const label = `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
  let score = 0;
  if (lang === "ru-ru" || lang === "ru") score += 4;
  else if (lang.startsWith("ru-")) score += 2;
  if (label.includes("premium")) score += 10;
  else if (label.includes("enhanced") || label.includes("erweitert")) score += 8;
  if (voice.localService) score += 3;
  if (label.includes("compact")) score -= 2;
  if (!voice.name.includes("+")) score += 1;
  return score;
}

function normalizeLang(lang: string): string {
  return lang.toLowerCase().replace("_", "-");
}
