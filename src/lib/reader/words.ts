/** The dictionary behind the page: each word's reading, short meaning and HSK level, looked up once. */
import { initJieba, segmentOrdered } from '$lib/deck';
import { listReadingOf, loadCedict, lookup, type CedictEntry, type Reading } from '$lib/dict/cedict';
import { cleanGloss, leadSenses } from '$lib/dict/simpleMeaning';
import { toSimplified } from '$lib/dict/simplify';
import { leadReading, orderReadings } from '$lib/dictionary';
import { listMeaning } from '$lib/hsk';
import { toneDigits } from '$lib/tone';
import { HANZI, type Block } from './book';
import { hskLevel, layTokens, readingHere, splitUnknown, type Token } from './segment';

export interface Syllable {
	s: string;
	tone: number;
}
export interface WordInfo {
	word: string;
	/** Main reading, a syllable per character. Empty for a word the dictionary lacks. */
	py: Syllable[];
	gloss: string;
	/** HSK 3.0 level, 7 for 7–9, null when on no list. */
	level: number | null;
	/**
	 * For a word on no list, the highest level among its characters when each is
	 * a listed word itself (不是: 1), else null. Someone who knows them all can
	 * read it, so it is not a new word.
	 */
	partsLevel: number | null;
	entry: CedictEntry | null;
}
/** A word on the page, with the reading it has there. */
export interface PageToken extends Token {
	info?: WordInfo;
	py?: Syllable[];
}

const cache = new Map<string, Promise<WordInfo>>();
let ready: Promise<unknown> | undefined;

/** Loads the segmenter and the dictionary (about 7 MB the first time, then cached by the browser). */
export function wakeWords(): Promise<unknown> {
	ready ??= Promise.all([initJieba(), loadCedict()]).catch((e) => {
		ready = undefined;
		throw e;
	});
	return ready;
}

const syllables = (r: { pinyinPlain: string; syllable: string } | undefined): Syllable[] => {
	if (!r) return [];
	const tones = toneDigits(r.syllable);
	return r.pinyinPlain.trim().split(/\s+/).map((s, i) => ({ s, tone: tones[i] ?? 5 }));
};

export function wordInfo(word: string): Promise<WordInfo> {
	let hit = cache.get(word);
	if (!hit) {
		hit = lookup(word)
			.catch(() => null)
			.then(async (entry) => {
				const level = hskLevel(entry?.level ?? null, word);
				const chars = [...word];
				const parts = level === null && chars.length > 1 ? (await Promise.all(chars.map(wordInfo))).map((i) => i.level) : [];
				const list = listReadingOf(word);
				const ordered = orderReadings<Reading>(entry?.readings ?? []);
				const readings = list ? leadReading(ordered, list) : ordered;
				return {
					word,
					py: syllables(readings[0]),
					gloss: listMeaning(leadSenses(readings[0]?.definition, 3)) || cleanGloss(entry?.commonMeaning),
					level,
					partsLevel: parts.length && parts.every((l) => l !== null) ? Math.max(...(parts as number[])) : null,
					entry: entry && { ...entry, readings }
				};
			});
		cache.set(word, hit);
	}
	return hit;
}

const numbered = (s: string) => s.replace(/0/g, '5');

/** One paragraph as words. */
async function readText(text: string): Promise<PageToken[]> {
	if (!HANZI.test(text)) return [{ t: text, at: 0 }];
	const simplified = toSimplified(text);
	let cut = segmentOrdered(simplified);
	const infos = new Map(await Promise.all([...new Set(cut)].filter((w) => HANZI.test(w)).map(async (w) => [w, await wordInfo(w)] as const)));

	// 十个, 每一天: the segmenter's piece is not a word, but its parts are.
	const unknown = [...infos.values()].filter((i) => !i.entry && [...i.word].length > 1).map((i) => i.word);
	if (unknown.length) {
		const parts = new Set(unknown.flatMap((w) => slices(w)));
		const known = new Map(await Promise.all([...parts].map(async (w) => [w, await wordInfo(w)] as const)));
		const split = new Map(unknown.map((w) => [w, splitUnknown(w, (p) => !!known.get(p)?.entry)]));
		cut = cut.flatMap((w) => split.get(w) ?? [w]);
		for (const [w, i] of known) if (i.entry || [...w].length === 1) infos.set(w, i);
	}

	const out: PageToken[] = layTokens(text, simplified, cut);
	let prev: string | undefined;
	for (const t of out) {
		if (!t.w) {
			// A comma or a full stop: what came before no longer decides a reading.
			if (/[\d]$/.test(t.t)) prev = t.t;
			else if (t.t.trim()) prev = undefined;
			continue;
		}
		t.info = infos.get(t.w) ?? (await wordInfo(t.w));
		const here = readingHere(t.w, prev);
		const reading = here && t.info.entry?.readings.find((r) => numbered(r.syllable) === here);
		t.py = reading ? syllables(reading) : t.info.py;
		// A name: no entry, but every character has a sound.
		if (!t.info.entry) t.py = (await Promise.all([...t.w].map((c) => wordInfo(c)))).map((i) => i.py[0] ?? { s: '', tone: 5 });
		prev = t.w;
	}
	return out;
}

/** Every run of two or more characters inside a word, and its characters. */
function slices(word: string): string[] {
	const c = [...word];
	const out: string[] = [];
	for (let i = 0; i < c.length; i++) for (let j = i + 1; j <= c.length; j++) if (j - i < c.length) out.push(c.slice(i, j).join(''));
	return out;
}

/**
 * A section's paragraphs as words, in order. It lets the page breathe every few
 * milliseconds: a full page of lookups in one go froze a slow phone for seconds.
 */
export async function readBlocks(blocks: Block[]): Promise<PageToken[][]> {
	await wakeWords();
	const out: PageToken[][] = [];
	let since = performance.now();
	for (const b of blocks) {
		out.push(b.t ? await readText(b.t) : []);
		if (performance.now() - since > 10) {
			await new Promise((ok) => setTimeout(ok));
			since = performance.now();
		}
	}
	return out;
}

/** The word around character `at` of a line: for a tap on a PDF page. */
export async function wordAt(text: string, at: number): Promise<{ word: string; from: number; to: number } | null> {
	await wakeWords();
	const tokens = await readText(text);
	const hit = tokens.find((t) => t.w && at >= t.at && at < t.at + [...t.t].length);
	return hit ? { word: hit.w!, from: hit.at, to: hit.at + [...hit.t].length } : null;
}

export interface PageWord {
	info: WordInfo;
	/** Times on the page. */
	n: number;
}
/** The dictionary words of a page once each, most frequent first, then in reading order. */
export function pageWords(page: PageToken[][]): PageWord[] {
	const seen = new Map<string, PageWord>();
	for (const line of page)
		for (const t of line) {
			if (!t.info?.entry) continue;
			const had = seen.get(t.w!);
			if (had) had.n++;
			else seen.set(t.w!, { info: t.info, n: 1 });
		}
	return [...seen.values()].sort((a, b) => b.n - a.n);
}
