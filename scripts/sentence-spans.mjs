export function spanSlice(paragraph, start, end) {
  if (start < 0 || end > paragraph.text.length || start >= end) {
    throw new Error(`Ungültige Stelle in ${paragraph.id}`);
  }
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start,
    end,
  };
}

export function sentenceSpans(paragraph) {
  const text = paragraph.text;
  const spans = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (!/[.!?…]/.test(text[i])) continue;
    let end = i + 1;
    while (end < text.length && /[.!?…"»)]/.test(text[end])) end += 1;
    const slice = text.slice(start, end).trim();
    if (slice) {
      const localStart = text.indexOf(slice, start);
      spans.push(spanSlice(paragraph, localStart, localStart + slice.length));
    }
    start = end;
    i = end - 1;
  }
  const rest = text.slice(start).trim();
  if (rest) {
    const localStart = text.indexOf(rest, start);
    spans.push(spanSlice(paragraph, localStart, localStart + rest.length));
  }
  return spans;
}

export function pickSentences(paragraph, indexes) {
  const sentences = sentenceSpans(paragraph);
  return indexes.map((index) => {
    const found = sentences[index];
    if (!found) throw new Error(`Satz ${index + 1} fehlt in ${paragraph.id}`);
    return found;
  });
}

export function sliceSpan(paragraph, span) {
  return paragraph.text.slice(span.start, span.end);
}

export function wordsIn(text) {
  return [...text.matchAll(/[А-Яа-яЁё]+/g)].map((match) => match[0]);
}

export function normalizeKey(word) {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}
