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

function openingFor(session, ru) {
  const author = paraById(ru, "ru-ca608a634523f1e2:p:4");
  const p = (n) => paraById(ru, `ru-ca608a634523f1e2:p:${n}`);
  switch (session.day) {
    case 1:
      return pickSentences(author, [0]);
    case 2:
      return pickSentences(p(11), [0]);
    case 3:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(14), [12])];
    case 4:
      return pickSentences(p(10), [0, 2]);
    case 5:
      return pickSentences(p(10), [0]);
    case 6:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0])];
    case 7:
      return pickSentences(p(11), [0, 1]);
    case 8:
      return [...pickSentences(author, [0]), ...pickSentences(p(22), [1])];
    case 9:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0]), ...pickSentences(p(15), [18])];
    case 10:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(11), [1])];
    case 11:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(11), [0, 1])];
    case 12:
      return [...pickSentences(p(10), [0]), ...pickSentences(p(15), [2])];
    case 13:
      return pickSentences(p(11), [0]);
    case 14:
      return pickSentences(p(12), [7]);
    case 15:
      return pickSentences(p(13), [0, 2]);
    case 16:
      return pickSentences(p(15), [2, 18]);
    case 17:
      return pickSentences(p(22), [0, 1]);
    case 18:
      return [...pickSentences(p(10), [2]), ...pickSentences(p(14), [8])];
    case 19:
      return [...pickSentences(p(11), [0]), ...pickSentences(p(15), [18]), ...pickSentences(p(13), [2])];
    case 20:
      return pickSentences(p(16), [0, 4]);
    case 21:
      return pickSentences(p(17), [0, 4]);
    case 22:
      return [...pickSentences(p(18), [3]), ...pickSentences(p(19), [0])];
    case 23:
      return [...pickSentences(p(20), [0]), ...pickSentences(p(21), [0, 4])];
    case 24:
      return pickSentences(p(23), [0, 1]);
    case 25:
      return pickSentences(p(24), [0, 2]);
    case 26:
      return [...pickSentences(p(25), [6, 10]), ...pickSentences(p(26), [16])];
    case 27:
      return [...pickSentences(p(27), [0]), ...pickSentences(p(28), [0])];
    case 28:
      return [...pickSentences(p(29), [0]), whole(p(30)), ...pickSentences(p(31), [0])];
    case 29:
      return [...pickSentences(p(33), [1]), ...pickSentences(p(34), [1])];
    case 30:
      return [...pickSentences(p(35), [10]), ...pickSentences(p(36), [0, 2])];
    case 31:
      return [...pickSentences(p(38), [0]), ...pickSentences(p(39), [0, 7])];
    default:
      throw new Error(`Eröffnung fehlt: Tag ${session.day}`);
  }
}

export function attachOpeningSpans(sessions, ru) {
  for (const session of sessions) {
    const spans = openingFor(session, ru);
    if (!spans?.length) throw new Error(`Eröffnung fehlt: Tag ${session.day}`);
    session.openingSpans = spans;
  }
}
