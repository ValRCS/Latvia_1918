// Which language the game speaks. The words themselves are in data/lang/<language>/common.json, and those of the chapters beside it.
// Whoever starts the game calls speak() first; from then on every sentence is looked up at the moment in which it is needed.

export const LANGUAGES = ['en', 'lv'];
let code = 'en';
let book = {};
let forms = new Map();
let plural = new Intl.PluralRules('en');

/** words: common.json of that language. */
export function speak(language, words) {
  code = language; book = words;
  forms = new Map(Object.entries(words.forms ?? {}).map(([name, list]) => [name.toLowerCase(), list]));
  plural = new Intl.PluralRules(language);
}
export const language = () => code;

/** A sentence, or a whole table of them, by its name: 'saving.failed'. */
export const words = (key) => key.split('.').reduce((x, k) => x?.[k], book);
/** A sentence with its blanks filled in. */
export function tr(key, map) {
  const text = words(key);
  if (typeof text !== 'string') throw new Error(`No wording for ${key}`);
  return map ? fill(text, map) : text;
}
/** “3 decisions”: how many of something there are. */
export const count = (key, n) => tr(`counts.${key}`, { n });
/** A table that can be kept in a constant: it always answers in the present language. */
export const table = (key) => new Proxy({}, {
  get: (_, k) => (typeof k === 'string' ? words(key)?.[k] : undefined),
  has: (_, k) => k in words(key),
  ownKeys: () => Object.keys(words(key)),
  getOwnPropertyDescriptor: (_, k) => (k in words(key) ? { value: words(key)[k], enumerable: true, configurable: true } : undefined),
});

// ------------------------------------------------------------ blanks

const CASES = ['gen', 'dat', 'acc', 'loc', 'near', 'to'];
const first = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Names that were asked for in a case for which there are no forms. The tests look at it. */
export const formless = new Set();
const upper = (t) => t.length > 1 && t === t.toUpperCase() && t !== t.toLowerCase();
/** A name in the case that a sentence asks for. The forms are in the table `forms`: word by word, so that lists and dates work as well. */
export function inCase(text, which) {
  if (which === 'low') return upper(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
  const at = CASES.indexOf(which); // “near” begins with a small word of its own: pie Cēsīm. “to” is the accusative, except for names in the plural: uz Cēsīm
  const one = (word) => { const list = forms.get(word.toLowerCase()); const f = list?.[at] ?? (which === 'to' ? list?.[CASES.indexOf('acc')] : undefined); return f === undefined ? null : upper(word) ? f.toUpperCase() : /^\p{Lu}/u.test(word) && which !== 'near' ? first(f) : f; };
  const whole = one(text); if (whole !== null) return whole;
  let known = 0; const said = text.replace(/\p{L}+/gu, (w) => { const f = one(w); known += f !== null; return f ?? w; });
  if (!known) formless.add(`${text}, ${which}`);
  return said;
}
/** After a full stop a capital, but not after an abbreviation such as “g.”. */
const opens = (before) => /[.!?] $/.test(before) && !/(^|[^\p{L}])\p{L}{1,2}\. $/u.test(before);

/**
 * Fills the blanks of a sentence. {region} is the name as it is, {region.loc} the name in a case (gen, dat, acc, loc, near, to), {title.low} with a small letter,
 * {n:seat,seats} the word that goes with a number: one, several and, in Latvian, none. What is not in the map is left alone.
 * A blank at the beginning of a sentence gets a capital letter.
 */
export function fill(text, map = {}) {
  const sentence = /[.!?][”"]?$/.test(text);
  return text.replace(/\{(\w+)(?:\.(\w+))?(?::([^{}]*))?\}/g, (all, name, which, list, at) => {
    const value = map[name];
    if (value === undefined) return all;
    if (list !== undefined) { const [one, other, zero = other] = list.split(','); return { one, zero }[plural.select(Number(value))] ?? other; }
    const said = which ? inCase(String(value), which) : String(value);
    return (at === 0 && sentence) || opens(text.slice(0, at)) ? first(said) : said;
  });
}
/** Fills the blanks in everything that is written in a thing: a dispatch with its answers, for example. */
export const fillAll = (x, map) => (typeof x === 'string' ? fill(x, map) : Array.isArray(x) ? x.map((y) => fillAll(y, map)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, fillAll(y, map)])) : x);

/** “a, b and c”. */
export const listing = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')}${book.and}${list.at(-1)}`);

// ------------------------------------------------------------ figures

/** 3.2, or 3,2 where that is the custom. */
export const decimal = (x, digits = 0) => x.toFixed(digits).replace('.', book.point);
/** 62%, or 62 % with a space that does not break. */
export const percentSign = (t) => `${t}${book.percent}`;
/** 12 400, with a space that does not break. */
export const thousands = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, book.thousands);
