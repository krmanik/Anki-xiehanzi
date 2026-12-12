/**
 * Learn progress, saved in this browser (localStorage). No account needed:
 * the learner can download a JSON backup, or sign in to sync it between
 * devices (`$lib/learn/cloud.svelte`).
 */

import { base } from '$app/paths';
import { dayKey } from './progress';
import { emptyProgress, parseProgress, type SavedProgress } from './saved';
import { rate, type Rating } from './srs';
import { parseTopics, type Chapter, type LearnWord, type Topic, type TopicsFile } from './types';

export { emptyProgress, parseProgress, type SavedProgress };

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

	answer(word: string, rating: Rating, now = Date.now()) {
		const today = dayKey(new Date(now));
		if (!this.data.cards[word]?.b) this.data.started[today] = (this.data.started[today] ?? 0) + 1;
		this.data.cards[word] = rate(this.data.cards[word], rating, now);
		this.data.hist[today] = (this.data.hist[today] ?? 0) + 1;
		this.save();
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

/** The loaded path, shared by every /learn page. Raw state: the word lists never change. */
class PathData {
	chapters = $state.raw<Chapter[] | null>(null);
	error = $state<string | null>(null);
	#index = new Map<string, LearnWord & { topic: Topic }>();

	async ensure() {
		if (this.chapters) return;
		try {
			const chapters = await loadChapters();
			this.#index = wordIndex(chapters);
			this.chapters = chapters;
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
