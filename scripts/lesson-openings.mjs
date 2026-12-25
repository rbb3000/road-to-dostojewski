/**
 * Opening passages for every lesson day.
 * Each span is copied from the Russian edition, never rewritten.
 */

function paraById(ru, id) {
  const found = ru.paragraphs.find((item) => item.id === id);
  if (!found) throw new Error(`Absatz fehlt: ${id}`);
  return found;
}

function spanSlice(paragraph, start, end) {
  if (start < 0 || end > paragraph.text.length || start >= end) {
    throw new Error(`Ungültige Eröffnung in ${paragraph.id}`);
  }
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start,
    end,
  };
}

function spanNeedle(paragraph, needle) {
  const start = paragraph.text.indexOf(needle);
  if (start < 0) throw new Error(`Stelle nicht gefunden: ${needle} in ${paragraph.id}`);
  return spanSlice(paragraph, start, start + needle.length);
}

function sentenceSpans(paragraph) {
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

function pickSentences(paragraph, indexes) {
  const sentences = sentenceSpans(paragraph);
  return indexes.map((index) => {
    const found = sentences[index];
    if (!found) throw new Error(`Satz ${index + 1} fehlt in ${paragraph.id}`);
    return found;
  });
}

function whole(paragraph) {
  return spanSlice(paragraph, 0, paragraph.text.length);
}

export function attachOpeningSpans(sessions, ru) {
  const title = paraById(ru, "ru-ca608a634523f1e2:title");
  const author = paraById(ru, "ru-ca608a634523f1e2:p:4");
  const p = (n) => paraById(ru, `ru-ca608a634523f1e2:p:${n}`);

  const openings = {
    1: [spanNeedle(p(10), "Алексей Федорович Карамазов")],
    2: [spanNeedle(p(10), "Алексей Федорович Карамазов"), spanNeedle(p(11), "Иван и Алексей")],
    3: [spanNeedle(title, "Братья Карамазовы"), ...pickSentences(p(10), [0])],
    4: pickSentences(p(10), [0]),
    5: [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])],
    6: [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])],
    7: pickSentences(p(11), [0, 1]),
    8: [...pickSentences(author, [0]), ...pickSentences(p(22), [1])],
    9: [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])],
    10: pickSentences(p(10), [0]),
    11: [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])],
    12: [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])],
    13: pickSentences(p(11), [0]),
    14: pickSentences(p(12), [7]),
    15: pickSentences(p(13), [0, 2]),
    16: pickSentences(p(15), [2, 18]),
    17: pickSentences(p(22), [0, 1]),
    18: [...pickSentences(p(10), [2]), ...pickSentences(p(14), [8])],
    19: [...pickSentences(p(11), [0]), ...pickSentences(p(15), [18]), ...pickSentences(p(13), [2])],
    20: pickSentences(p(16), [0, 4]),
    21: pickSentences(p(17), [0, 4]),
    22: [...pickSentences(p(18), [3]), ...pickSentences(p(19), [0])],
    23: [...pickSentences(p(20), [0]), ...pickSentences(p(21), [0, 4])],
    24: pickSentences(p(23), [0, 1]),
    25: pickSentences(p(24), [0, 2]),
    26: [...pickSentences(p(25), [6, 10]), ...pickSentences(p(26), [16])],
    27: [...pickSentences(p(27), [0]), ...pickSentences(p(28), [0])],
    28: [...pickSentences(p(29), [0]), whole(p(30)), ...pickSentences(p(31), [0])],
    29: [...pickSentences(p(33), [1]), ...pickSentences(p(34), [1])],
    30: [...pickSentences(p(35), [10]), ...pickSentences(p(36), [0, 2])],
    31: [...pickSentences(p(38), [0]), ...pickSentences(p(39), [0, 7])],
  };

  for (const session of sessions) {
    const spans = openings[session.day];
    if (!spans?.length) throw new Error(`Eröffnung fehlt: Tag ${session.day}`);
    session.openingSpans = spans;
  }
}
