/**
 * Learn progress, saved in this browser (localStorage). No account needed:
 * the learner can download a JSON backup, or sign in to sync it between
 * devices (`$lib/learn/cloud.svelte`).
 */

import { base } from '$app/paths';
import { meanings } from '$lib/meanings.svelte';
import { dayKey } from './progress';
import { emptyProgress, parseProgress, type SavedProgress } from './saved';
import { rate, type CardState, type Rating } from './srs';
import { parseTopics, type Chapter, type LearnWord, type Topic, type TopicsFile } from './types';

export { emptyProgress, parseProgress, type SavedProgress };

/** One answer's before-state, so Undo can put it back. */
export interface AnswerUndo {
	word: string;
	card: CardState | undefined;
	day: string;
	started: number | undefined;
	hist: number | undefined;
}

const KEY = 'xhz-learn-v1';

class LearnProgress {
	data = $state<SavedProgress>(emptyProgress());
	loaded = false;

	load() {
		if (this.loaded || typeof localStorage === 'undefined') return;
		this.loaded = true;
		try {
			this.data = parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
		} catch {
			this.data = emptyProgress();
		}
	}

	/** Called after every save: the account sync listens here. */
	onSave: (() => void) | null = null;

	save() {
		this.data.t = Date.now();
		this.persist();
		this.onSave?.();
	}

	/** Writes to this browser only: no new timestamp, no sync. For progress the sync itself brought in. */
	persist() {
		try {
			localStorage.setItem(KEY, JSON.stringify($state.snapshot(this.data)));
		} catch {
			// Private mode or a full quota: progress lasts for this visit only.
		}
	}

	/** Takes back one answer: the word's schedule and the day's counts as they were before it. */
	undo(u: AnswerUndo) {
		if (u.card) this.data.cards[u.word] = u.card;
		else delete this.data.cards[u.word];
		const set = (o: Record<string, number>, v: number | undefined) => {
			if (v) o[u.day] = v;
			else delete o[u.day];
		};
		set(this.data.started, u.started);
		set(this.data.hist, u.hist);
		this.save();
	}

	/** Answers a word and returns what it changed, for undo. */
	answer(word: string, rating: Rating, now = Date.now()): AnswerUndo {
		const today = dayKey(new Date(now));
		const before: AnswerUndo = {
			word,
			card: this.data.cards[word] ? { ...$state.snapshot(this.data.cards[word]) } : undefined,
			day: today,
			started: this.data.started[today],
			hist: this.data.hist[today]
		};
		if (!this.data.cards[word]?.b) this.data.started[today] = (this.data.started[today] ?? 0) + 1;
		this.data.cards[word] = rate(this.data.cards[word], rating, now);
		this.data.hist[today] = (this.data.hist[today] ?? 0) + 1;
		this.save();
		return before;
	}

	/**
	 * Puts a word into the reviews from outside a session (the dictionary's
	 * Learn button): box 1, due now, so today's session asks it. A word already
	 * started is left alone.
	 */
	addWord(word: string, now = Date.now()) {
		if (this.data.cards[word]?.b) return;
		this.data.cards[word] = { b: 1, d: now, r: 0, x: 0 };
		this.save();
	}

	recordCheck(key: string, score: number) {
		this.data.checks[key] = Math.max(this.data.checks[key] ?? 0, score);
		this.save();
	}

	setCurrent(level: string, index: number) {
		if (this.data.current.level === level && this.data.current.index === index) return;
		this.data.current = { level, index };
		this.save();
	}

	setGoal(goal: number) {
		this.data.goal = goal;
		this.save();
	}

	setPrefs(prefs: Partial<SavedProgress['prefs']>) {
		this.data.prefs = { ...this.data.prefs, ...prefs };
		this.save();
	}

	replace(next: SavedProgress) {
		this.data = next;
		this.save();
	}

	reset() {
		this.replace(emptyProgress());
	}
}

export const progress = new LearnProgress();

// ─── path data ──────────────────────────────────────────────────────────

let topicsCache: Promise<Chapter[]> | null = null;

export function loadChapters(): Promise<Chapter[]> {
	topicsCache ??= fetch(`${base}/data/learn/topics.json`)
		.then((r) => (r.ok ? (r.json() as Promise<TopicsFile>) : Promise.reject(new Error(`topics.json ${r.status}`))))
		.then(parseTopics)
		.catch((e) => {
			topicsCache = null;
			throw e;
		});
	return topicsCache;
}

/** Every word once (a word in two topics keeps its first), for lookups and distractors. */
export function wordIndex(chapters: Chapter[]): Map<string, LearnWord & { topic: Topic }> {
	const map = new Map<string, LearnWord & { topic: Topic }>();
	for (const c of chapters) for (const t of c.topics) for (const w of t.words) if (!map.has(w.s)) map.set(w.s, { ...w, topic: t });
	return map;
}

/** The path with every word's meaning in the picked language, which is what the quizzes ask in. */
function inLanguage(chapters: Chapter[]): Chapter[] {
	if (!meanings.on) return chapters;
	const told = (w: LearnWord): LearnWord => {
		const own = meanings.of(w.s, { level: w.level, pinyin: w.p });
		return own ? { ...w, m: own, en: w.m } : w;
	};
	return chapters.map((c) => ({ ...c, topics: c.topics.map((t) => ({ ...t, words: t.words.map(told) })) }));
}

/** The loaded path, shared by every /learn page. */
class PathData {
	/** As the file has it, in English. Raw state: the word lists never change. */
	#english = $state.raw<Chapter[] | null>(null);
	chapters = $derived(this.#english && inLanguage(this.#english));
	error = $state<string | null>(null);
	#index = $derived(wordIndex(this.chapters ?? []));

	async ensure() {
		if (this.#english) return;
		try {
			// Both, so a quiz does not start in English and go on in German.
			const [chapters] = await Promise.all([loadChapters(), meanings.ready()]);
			this.#english = chapters;
			this.error = null;
		} catch (e) {
			this.error = e instanceof Error ? e.message : String(e);
		}
	}

	word(s: string) {
		return this.#index.get(s);
	}

	chapter(level: string) {
		return this.chapters?.find((c) => c.level === level);
	}

	topic(level: string, index: number) {
		return this.chapter(level)?.topics[index];
	}
}

export const path = new PathData();
