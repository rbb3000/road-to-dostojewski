const LETTER_PAIR = /^([А-Яа-яЁё])\s+([А-Яа-яЁё])$/;
const SINGLE_LETTER = /^[А-Яа-яЁё]$/;

export const SPEECH_LANG = "ru-RU";
export const PRE_ROLL_MS = 220;
export const POST_ROLL_MS = 180;
export const SPEECH_RATE = 1;
export const OPENING_SPEECH_RATE = SPEECH_RATE * 0.5;

export type VoiceLike = {
  name: string;
  lang: string;
  localService?: boolean;
  voiceURI?: string;
  default?: boolean;
};

export type SpeechEnv = {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
};

export function listenUtterance(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  const pair = LETTER_PAIR.exec(trimmed);
  if (pair && pair[1].toLocaleLowerCase("ru-RU") === pair[2].toLocaleLowerCase("ru-RU")) {
    return pair[2];
  }
  // A lone capital is announced as the character name ("Cyrillic capital letter …").
  // The lowercase form is spoken as the letter itself.
  if (SINGLE_LETTER.test(trimmed)) {
    return trimmed.toLocaleLowerCase("ru-RU");
  }
  return trimmed;
}

export function usesSystemLanguageVoice(env: SpeechEnv = readSpeechEnv()): boolean {
  const ua = env.userAgent ?? "";
  const platform = env.platform ?? "";
  const touches = env.maxTouchPoints ?? 0;
  if (/iP(hone|ad|od)/.test(ua)) return true;
  if (platform === "MacIntel" && touches > 1) return true;
  return false;
}

export function pickRussianVoice<T extends VoiceLike>(voices: T[]): T | undefined {
  const russian = voices.filter((voice) => isRussianVoice(voice));
  if (!russian.length) return undefined;
  return [...russian].sort((left, right) => scoreVoice(right) - scoreVoice(left))[0];
}

export function liveRussianVoice<T extends VoiceLike>(
  voices: T[],
  chosen: VoiceLike | undefined,
): T | undefined {
  if (!chosen) return undefined;
  return (
    voices.find((voice) => chosen.voiceURI && voice.voiceURI === chosen.voiceURI) ??
    voices.find((voice) => voice.name === chosen.name && voice.lang === chosen.lang) ??
    pickRussianVoice(voices)
  );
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
  ready: (voices: VoiceLike[]) => boolean = (voices) => voices.length > 0,
): Promise<VoiceLike[]> {
  const current = readVoices(synth);
  if (ready(current)) return Promise.resolve(current);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", onChange);
      resolve(readVoices(synth));
    };
    const onChange = () => {
      if (ready(readVoices(synth))) finish();
    };
    try {
      synth.addEventListener?.("voiceschanged", onChange);
    } catch {
      finish();
      return;
    }
    setTimeout(finish, timeoutMs);
  });
}

export function waitForRussianVoices(
  synth: {
    getVoices?: () => VoiceLike[];
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  },
  timeoutMs = 1200,
): Promise<VoiceLike[]> {
  return waitForVoices(synth, timeoutMs, (voices) => Boolean(pickRussianVoice(voices)));
}

function readSpeechEnv(): SpeechEnv {
  if (typeof navigator === "undefined") return {};
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
  };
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
