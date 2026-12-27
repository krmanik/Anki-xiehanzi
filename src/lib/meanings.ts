/**
 * What an HSK word means in the reader's own language, pure half: the eighteen
 * languages, and how to find a word's text in one of their files
 * (`static/data/meanings/<code>.json`, from `scripts/build-meanings.mjs`).
 * The chosen language and the loading are in `meanings.svelte.ts`.
 */

export interface Language {
	/** BCP 47, as the `lang` attribute and the data file have it. */
	code: string;
	/** What it calls itself. */
	own: string;
	/** What English calls it. */
	en: string;
	/** Its picture in `static/img/flags/`: the country whose wording the texts use. */
	flag: string;
}

/** English, then by English name. */
export const LANGUAGES: readonly Language[] = [
	{ code: 'en', own: 'English', en: 'English', flag: 'gb' },
	{ code: 'ar', own: 'العربية', en: 'Arabic', flag: 'arabic' },
	{ code: 'zh-Hans', own: '简体中文', en: 'Chinese (Simplified)', flag: 'cn' },
	{ code: 'zh-Hant', own: '繁體中文', en: 'Chinese (Traditional)', flag: 'cn' },
	{ code: 'nl', own: 'Nederlands', en: 'Dutch', flag: 'nl' },
	{ code: 'fr', own: 'Français', en: 'French', flag: 'fr' },
	{ code: 'de', own: 'Deutsch', en: 'German', flag: 'de' },
	{ code: 'hi', own: 'हिन्दी', en: 'Hindi', flag: 'in' },
	{ code: 'id', own: 'Bahasa Indonesia', en: 'Indonesian', flag: 'id' },
	{ code: 'it', own: 'Italiano', en: 'Italian', flag: 'it' },
	{ code: 'ja', own: '日本語', en: 'Japanese', flag: 'jp' },
	{ code: 'ko', own: '한국어', en: 'Korean', flag: 'kr' },
	{ code: 'pt', own: 'Português', en: 'Portuguese', flag: 'br' },
	{ code: 'ru', own: 'Русский', en: 'Russian', flag: 'ru' },
	{ code: 'es', own: 'Español', en: 'Spanish', flag: 'es' },
	{ code: 'th', own: 'ไทย', en: 'Thai', flag: 'th' },
	{ code: 'tr', own: 'Türkçe', en: 'Turkish', flag: 'tr' },
	{ code: 'uk', own: 'Українська', en: 'Ukrainian', flag: 'ua' },
	{ code: 'vi', own: 'Tiếng Việt', en: 'Vietnamese', flag: 'vn' }
];

export const LANGUAGE_KEY = 'xhz.lang';

/** Which side its lines start at. */
export const directionOf = (code: string): 'ltr' | 'rtl' => (code === 'ar' ? 'rtl' : 'ltr');

/** A stored choice; anything unknown is English. */
export const parseLanguage = (raw: string | null | undefined): Language => LANGUAGES.find((l) => l.code === raw) ?? LANGUAGES[0];

/**
 * The New HSK levels a text is for ("3,4", or none), the reading it goes with,
 * the text, and a 1 when it is one narrow use that holds at those levels only:
 * 白 "in vain". Anywhere else its row without a 1 is the one to show.
 */
export type MeaningRow = [levels: string, pinyin: string, text: string, narrow?: 1];
/** One language's file. A word with a single text and a single reading is its text alone. */
export type MeaningTable = Record<string, string | MeaningRow[]>;

/** Between two meanings, as each sheet writes it. */
const BETWEEN = /\s*[;；؛]\s*/;
const joiner = (code: string): string => (code === 'ar' ? '؛ ' : code === 'fr' ? ' ; ' : code.startsWith('zh') ? '；' : '; ');

/** A text as its separate meanings; what stands in brackets stays whole. */
export function splitMeanings(text: string): string[] {
	const out: string[] = [''];
	let depth = 0;
	for (const c of text) {
		if ('(（['.includes(c)) depth++;
		else if (')）]'.includes(c)) depth = Math.max(0, depth - 1);
		if (!depth && BETWEEN.test(c)) out.push('');
		else out[out.length - 1] += c;
	}
	return out.map((s) => s.trim()).filter(Boolean);
}

/** Several texts as one, each meaning once. */
export const joinMeanings = (texts: string[], code: string): string =>
	texts.length === 1 ? texts[0] : [...new Set(texts.flatMap(splitMeanings))].join(joiner(code));

const together = (rows: MeaningRow[], code: string): string => joinMeanings(rows.map((r) => r[2]), code);

const sameReading = (a: string, b: string): boolean => a.replace(/0/g, '5') === b.replace(/0/g, '5');

export interface Where {
	/** New HSK level: '1' … '6', '7-9'. */
	level?: string;
	/** Numbered pinyin, "zhang3". */
	pinyin?: string;
}

/**
 * The text for a word where it stands in a list: of that level and reading if
 * there is one, else of the nearest thing to it. '' when the word has none.
 */
export function meaningOf(table: MeaningTable, code: string, word: string, where: Where = {}): string {
	const hit = Object.hasOwn(table, word) ? table[word] : undefined;
	if (!hit) return '';
	if (typeof hit === 'string') return hit;
	const { level, pinyin } = where;
	const at = level ? hit.filter((r) => r[0].split(',').includes(level)) : [];
	const read = (rows: MeaningRow[]) => (pinyin ? rows.filter((r) => sameReading(r[1], pinyin)) : []);
	const broad = hit.filter((r) => !r[3]);
	const rows = [read(at), at, read(broad), broad].find((r) => r.length);
	return rows ? together(rows, code) : '';
}

/**
 * The text for one reading of a dictionary entry, '' when that reading has
 * none: 得 as dé must not say what děi means. `lead` is the entry's first
 * reading, which is the one a text without a reading is about.
 */
export function readingMeaning(table: MeaningTable, code: string, word: string, pinyin: string, lead: boolean): string {
	const hit = Object.hasOwn(table, word) ? table[word] : undefined;
	if (!hit) return '';
	if (typeof hit === 'string') return lead ? hit : '';
	const rows = hit.filter((r) => !r[3] && (r[1] ? sameReading(r[1], pinyin) : lead));
	return rows.length ? together(rows, code) : '';
}
