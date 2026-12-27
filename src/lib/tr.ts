/**
 * The site's own words in the reader's language. A text is written in English
 * where it is used and looked up by that English, so one without a translation
 * is simply read in English:
 *
 *   tr('Download deck')
 *   tr('Topic {n} of {all}', { n: 3, all: 25 })
 *   trn(count, '{n} word', '{n} words')
 *
 * Call them where the text is drawn (markup, `$derived`, a handler), not in a
 * constant that is made once: that one would keep its first language. A
 * constant takes `msg('…')`, and `tr(item.label)` where it is drawn.
 *
 * Pure: the picked language's texts are put here by `language.svelte.ts`
 * (`useTexts`), and without it, as in a test or a script, everything is
 * English. How to add a text: `docs/claude/languages.md`.
 */

export type Holes = Record<string, string | number>;

/** Gives an English text in some language: `tr`, or the like for a deck's. */
export type Say = (english: string) => string;

/** One language's texts, by their English. */
export type TextTable = Record<string, string>;

let table: () => { code: string; words: TextTable } = () => ({ code: 'en', words: {} });

/** Says where the texts of the picked language are read from. */
export const useTexts = (from: typeof table): void => void (table = from);

/** "Clear^card" is "Clear": what follows ^ only tells two uses of a word apart. */
export const plain = (key: string): string => key.replace(/\^[^\s^~]*$/, '');

/** A number as the language writes it, in the digits the page uses. */
export const numberIn = (code: string, n: number): string => n.toLocaleString(code === 'en' ? 'en' : `${code}-u-nu-latn`);

/** Puts the values into a text's {holes}. One that is not given stays, and is seen. */
export function fill(text: string, holes: Holes | undefined, code: string): string {
	if (!holes) return text;
	return text.replace(/\{(\w+)\}/g, (hole, name: string) => {
		const v = holes[name];
		return v === undefined ? hole : typeof v === 'number' ? numberIn(code, v) : v;
	});
}

/** A text as its runs and its holes, for one that has a link or a bold word in it. */
export const runs = (text: string): (string | { hole: string })[] =>
	text.split(/(\{\w+\})/).filter(Boolean).map((s) => (/^\{\w+\}$/.test(s) ? { hole: s.slice(1, -1) } : s));

/** How many forms each language counts with; the rest have two, one and more. */
export const FORMS: Record<string, readonly Intl.LDMLPluralRule[]> = {
	ru: ['one', 'few', 'many'],
	uk: ['one', 'few', 'many'],
	ar: ['one', 'two', 'few', 'many'],
	...Object.fromEntries(['vi', 'th', 'id', 'ko', 'ja', 'zh-Hans', 'zh-Hant'].map((c) => [c, ['other']]))
};
export const formsOf = (code: string): readonly Intl.LDMLPluralRule[] => FORMS[code] ?? ['one', 'other'];

const rules = new Map<string, Intl.PluralRules>();

/** "{n} слово~{n} слова~{n} слов" and 3 → "{n} слова". */
export function counted(forms: string, n: number, code: string): string {
	const all = forms.split('~');
	if (!rules.has(code)) rules.set(code, new Intl.PluralRules(code));
	const at = formsOf(code).indexOf(rules.get(code)!.select(n));
	return all[at < 0 ? all.length - 1 : Math.min(at, all.length - 1)];
}

/**
 * Marks a text that is written down in one place and shown in another, so
 * `scripts/build-text.mjs` finds it: `{ label: msg('Path') }`, then
 * `tr(item.label)` where it is drawn. Gives the English back.
 */
export const msg = (english: string): string => english;

export function tr(english: string, holes?: Holes): string {
	const { code, words } = table();
	return fill(Object.hasOwn(words, english) ? words[english] : plain(english), holes, code);
}

/** The form for `n`, which is also the text's {n}. */
export function trn(n: number, one: string, many: string, holes?: Holes): string {
	const { code, words } = table();
	const key = `${one}~${many}`;
	const found = Object.hasOwn(words, key) ? counted(words[key], n, code) : n === 1 ? one : many;
	return fill(found, { n, ...holes }, code);
}

/** A bare number, grouped as the language does it: 11,000 or 11.000. */
export const num = (n: number): string => numberIn(table().code, n);

/** What dates are written in: the picked language, or for English the reader's own way of it. */
export const dateLocale = (): string | undefined => {
	const { code } = table();
	return code === 'en' ? undefined : `${code}-u-nu-latn`;
};

/** A day of the week in short, Sunday being 0. */
export const weekday = (day: number): string => new Date(2023, 0, 1 + day, 12).toLocaleDateString(dateLocale() ?? 'en', { weekday: 'short' });
