/** The story library (`/stories`): what `scripts/build-stories.mjs` wrote, and how far the reader is. */

export type StoryKind = 'picture' | 'classic';
/** A word, how often it comes, and its HSK level (8: on no list). */
export type StoryWord = [word: string, times: number, level: number];

export interface StoryCard {
	id: string;
	kind: StoryKind;
	title: string;
	en: string;
	author: string;
	level: number;
	/** Length of the recording. */
	seconds?: number;
	chars?: number;
	/** The first picture's width and height. */
	cover?: [number, number];
	year?: number;
	/** Written by a machine. No story is today; one that is must say so. */
	ai?: boolean;
	words: StoryWord[];
}
export interface Link {
	name: string;
	url?: string;
}
export interface Painting {
	title: string;
	artist: string;
	date: string;
	museum: string;
	licence: string;
	url: string;
}
export interface Credit {
	author: string;
	illustrator?: string;
	translator?: string;
	reader?: string;
	source: Link;
	original?: Link;
	licence: Link;
	/** What was changed in the text. */
	note?: string;
	cover?: Painting;
}
export interface StoryPage {
	/** `01`: also the name of its picture and recording. */
	n: string;
	t: string;
	en: string;
	/** What the picture shows. */
	alt: string;
	w: number;
	h: number;
}
export interface Story extends Omit<StoryCard, 'words'> {
	pages?: StoryPage[];
	lines?: string[];
	/** Lines of a poem. */
	verse?: boolean;
	credit: Credit;
}
export interface Library {
	hero: Painting;
	stories: StoryCard[];
}

const cache = new Map<string, Promise<unknown>>();
function json<T>(url: string): Promise<T> {
	let hit = cache.get(url);
	if (!hit) {
		hit = fetch(url).then((r) => {
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return r.json();
		});
		hit.catch(() => cache.delete(url));
		cache.set(url, hit);
	}
	return hit as Promise<T>;
}
export const storyFile = (base: string, path: string): string => `${base}/data/stories/${path}`;
export const loadLibrary = (base: string): Promise<Library> => json(storyFile(base, 'index.json'));
export const loadStory = (base: string, id: string): Promise<Story> => json(storyFile(base, `${id}.json`));
export const coverOf = (base: string, s: Pick<StoryCard, 'id' | 'kind'>): string => storyFile(base, s.kind === 'picture' ? `${s.id}/01.webp` : `${s.id}.webp`);

export const levelName = (level: number): string => (level >= 7 ? '7-9' : String(level));

/** Whole minutes to read it: the recording twice over, or a learner's 120 characters a minute. */
export function minutes(s: Pick<StoryCard, 'seconds' | 'chars'>): number {
	return Math.max(1, Math.round(s.seconds ? s.seconds / 60 : (s.chars ?? 0) / 120));
}

/** The share of a story's words the learner knows, 0 to 100. */
export function knownShare(words: StoryWord[], knows: (word: string, level: number) => boolean): number {
	let all = 0;
	let known = 0;
	for (const [w, n, level] of words) {
		all += n;
		if (knows(w, level)) known += n;
	}
	return all ? Math.round((100 * known) / all) : 0;
}

/**
 * The story to offer first: one begun and not finished (the last opened), else
 * the easiest unread one with a recording. `after` a story, the search goes on from
 * there, so the next one is about as hard.
 */
export function nextStory(stories: StoryCard[], read: Progress, after?: string): StoryCard | undefined {
	const from = stories.findIndex((s) => s.id === after);
	if (from > 0) stories = [...stories.slice(from), ...stories.slice(0, from)];
	const begun = stories.filter((s) => s.id !== after && read[s.id] && !read[s.id].done).sort((a, b) => read[b.id].at - read[a.id].at);
	const fresh = stories.filter((s) => s.id !== after && !read[s.id]);
	return begun[0] ?? fresh.find((s) => s.kind === 'picture') ?? fresh[0] ?? stories.find((s) => s.id !== after);
}

// ─── how far ────────────────────────────────────────────────────────────────

export interface Mark {
	/** The page last open, from 0. */
	page: number;
	done?: true;
	at: number;
}
export type Progress = Record<string, Mark>;
const KEY = 'xhz.stories';

export function parseProgress(raw: unknown): Progress {
	const out: Progress = {};
	if (raw && typeof raw === 'object' && !Array.isArray(raw))
		for (const [id, m] of Object.entries(raw as Record<string, Partial<Mark> | null>))
			if (m && Number.isInteger(m.page) && m.page! >= 0) out[id] = { page: m.page!, at: Number(m.at) || 0, ...(m.done === true && { done: true as const }) };
	return out;
}
export function loadProgress(): Progress {
	try {
		return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
	} catch {
		return {};
	}
}
/** Remembers the page; a finished story stays finished when it is read again. */
export function markStory(id: string, page: number, done = false): void {
	const all = loadProgress();
	all[id] = { page, at: Date.now(), ...((done || all[id]?.done) && { done: true as const }) };
	try {
		localStorage.setItem(KEY, JSON.stringify(all));
	} catch {
		// Private window: lasts for this visit only.
	}
}
