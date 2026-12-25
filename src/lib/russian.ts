const CYRILLIC = /[А-Яа-яЁё]/;
const SENTENCE_END = /[.!?…]/;

export function hasCyrillic(text: string): boolean {
  return CYRILLIC.test(text);
}

export function splitRussianSentences(text: string): string[] {
  const source = text.trim();
  if (!source) return [];
  const sentences: string[] = [];
  let current = "";
  for (const ch of source) {
    current += ch;
    if (SENTENCE_END.test(ch)) {
      const trimmed = current.trim();
      if (trimmed) sentences.push(trimmed);
      current = "";
    }
  }
  const rest = current.trim();
  if (rest) sentences.push(rest);
  return sentences;
}

export function speakableWord(token: string): string {
  const bare = token.replace(/^[^А-Яа-яЁё]+|[^А-Яа-яЁё]+$/g, "");
  if (bare) return bare;
  return hasCyrillic(token) ? token.trim() : "";
}

export function isIsolatedLetter(text: string): boolean {
  return /^[А-Яа-яЁё]$/.test(text.trim());
}
