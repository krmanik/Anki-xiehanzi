/** How the reader looks, and which words the learner knows. Saved in this browser. */
import { isMastered } from '$lib/learn/srs';
import { progress } from '$lib/learn/store.svelte';
import type { WordInfo } from './words';

export type PinyinMode = 'off' | 'new' | 'all';
export type TextSize = 'sm' | 'md' | 'lg' | 'xl';
/** The letters' size in pixels, and a line's height in letters, with and without room for pinyin. */
export const PX: Record<TextSize, number> = { sm: 19, md: 23, lg: 28, xl: 34 };
export const LEADING = { plain: 1.9, pinyin: 2.35 };
export type ReaderTheme = 'light' | 'paper' | 'dark';
export type ReaderFont = 'sans' | 'song' | 'kai';
interface Saved {
	pinyin: PinyinMode;
	colorize: boolean;
	size: TextSize;
	/** Words up to this HSK level count as known; null until set or tested. */
	known: number | null;
	/** Words marked known one by one. */
	words: string[];
	/** A PDF as its pages or as running text; null: by screen width. */
	pdf: 'page' | 'text' | null;
	/** Pages to turn, or one long scroll. */
	layout: 'pages' | 'scroll';
	/** Null: the site's theme. */
	theme: ReaderTheme | null;
	font: ReaderFont;
	/** A PDF page's size, 1 = as wide as the window allows. */
	zoom: number;
	/** The panels beside the text on a wide screen. */
	dockContents: boolean;
	dockWords: boolean;
}
const KEY = 'xhz.reader.prefs';
const START: Saved = { pinyin: 'new', colorize: true, size: 'md', known: null, words: [], pdf: null, layout: 'pages', theme: null, font: 'sans', zoom: 1, dockContents: false, dockWords: false };

/** Older saves have pinyin as on/off. */
export function parsePrefs(raw: unknown): Saved {
	const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const one = <T>(v: unknown, of: readonly T[], or: T): T => (of.includes(v as T) ? (v as T) : or);
	return {
		pinyin: p.pinyin === false ? 'off' : p.pinyin === true ? 'all' : one(p.pinyin, ['off', 'new', 'all'] as const, START.pinyin),
		colorize: typeof p.colorize === 'boolean' ? p.colorize : START.colorize,
		size: one(p.size, ['sm', 'md', 'lg', 'xl'] as const, START.size),
		known: Number.isInteger(p.known) && (p.known as number) >= 0 && (p.known as number) <= 7 ? (p.known as number) : null,
		words: Array.isArray(p.words) ? p.words.map(String) : [],
		pdf: one(p.pdf, ['page', 'text'] as const, null as never),
		layout: one(p.layout, ['pages', 'scroll'] as const, START.layout),
		theme: one(p.theme, ['light', 'paper', 'dark'] as const, null as never),
		font: one(p.font, ['sans', 'song', 'kai'] as const, START.font),
		zoom: typeof p.zoom === 'number' && p.zoom >= 0.5 && p.zoom <= 4 ? p.zoom : 1,
		dockContents: p.dockContents === true,
		dockWords: p.dockWords === true
	};
}

class ReaderPrefs {
	data = $state<Saved>({ ...START });
	loaded = false;
	#words = $derived(new Set(this.data.words));

	load() {
		if (this.loaded || typeof localStorage === 'undefined') return;
		this.loaded = true;
		progress.load();
		try {
			this.data = parsePrefs(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
			// The level test has already said which level to start at: the ones below are known.
			if (this.data.known === null) {
				const start = JSON.parse(localStorage.getItem('xhz-hsk-tests') ?? 'null')?.level?.start;
				if (start) this.data.known = start === 'done' ? 6 : Math.max(0, parseInt(start, 10) - 1) || 0;
				// Else the level the learner is on in Learn.
				else this.data.known = Math.max(0, parseInt(progress.data.current.level, 10) - 1) || null;
			}
		} catch {
			// Unreadable: start clean.
		}
	}
	set(part: Partial<Saved>) {
		this.data = { ...this.data, ...part };
		try {
			localStorage.setItem(KEY, JSON.stringify($state.snapshot(this.data)));
		} catch {
			// Private mode: lasts for this visit.
		}
	}
	/** The learner's level: words at or under it need no help. */
	get level(): number {
		return this.data.known ?? 0;
	}
	marked(word: string): boolean {
		return this.#words.has(word);
	}
	mark(word: string, on: boolean) {
		const rest = this.data.words.filter((w) => w !== word);
		this.set({ words: on ? [...rest, word] : rest });
	}
	/** By level, marked by hand, or learned in Learn. */
	knows(info: Pick<WordInfo, 'word' | 'level' | 'partsLevel'>): boolean {
		const level = info.level ?? info.partsLevel;
		return (level !== null && level <= this.level) || this.#words.has(info.word) || isMastered(progress.data.cards[info.word]);
	}
}
export const prefs = new ReaderPrefs();
