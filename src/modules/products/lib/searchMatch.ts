/* Comparar lo escrito con un nombre sin tildes ni mayusculas.

   Letra a letra, para que las posiciones del texto plegado sean las del original
   y se pueda resaltar el trozo que coincide. */
const fold = (text: string): string =>
  [...text].map((letter) => letter.normalize('NFD')[0].toLowerCase()).join('');

export interface NameMatch {
  before: string;
  match: string;
  after: string;
}

/** Donde coincide el nombre con lo escrito; el comienzo de una palabra va antes. */
export const matchName = (name: string, term: string): NameMatch | null => {
  const letters = [...name];
  const text = fold(name);
  const words = fold(term.trim()).split(/\s+/).filter(Boolean);
  for (const word of words) {
    const start = ` ${text}`.indexOf(` ${word}`);
    const at = start >= 0 ? start : text.indexOf(word);
    if (at < 0) continue;
    const end = at + [...word].length;
    return {
      before: letters.slice(0, at).join(''),
      match: letters.slice(at, end).join(''),
      after: letters.slice(end).join(''),
    };
  }
  return null;
};

/** Menor es mejor: empieza por lo escrito, una palabra empieza por ello, lo contiene, no esta en el nombre. */
export const nameRank = (name: string, term: string): number => {
  const found = matchName(name, term);
  if (!found) return 3;
  if (!found.before) return 0;
  return /\s$/.test(found.before) ? 1 : 2;
};
