type Glossary = Record<string, { lemma: string; meaning: string; pos: string }>;

const NAME_ROLE = /^(Vorname|Vatersname|Familienname|Kurzform|Vollform|Anrede)\b/;

export function wordGloss(word: string, glossary: Glossary): string {
  const key = normalizeKey(word);
  if (!key) return "";
  const hit = glossary[key] || glossary[key.replace(/е/g, "ё")];
  if (!hit) return "";
  return interlinearMeaning(hit.meaning);
}

export function interlinearMeaning(meaning: string): string {
  const role = NAME_ROLE.exec(meaning.trim());
  if (role) return role[1];
  const clauses = meaning
    .split(/[;:.]/)
    .map((part) => cleanClause(part.split(",")[0] ?? ""))
    .filter(Boolean);
  return clauses[0] ?? "";
}

function cleanClause(text: string): string {
  return text
    .replace(/\([^)]*\)/g, " ")
    .replace(/[А-Яа-яЁё]+/g, " ")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .replace(/^[\s./,–-]+|[\s./,–-]+$/g, "")
    .trim();
}

function normalizeKey(word: string): string {
  return word.toLowerCase().replace(/ё/g, "е").replace(/[^а-яе]/gi, "");
}
