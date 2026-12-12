/** The saved shape of Learn progress (localStorage and JSON backups). Pure. */

import type { Cards, History } from './progress';

export interface SavedProgress {
	v: 1;
	cards: Cards;
	hist: History;
	/** Best topic-check score per topic key. */
	checks: Record<string, number>;
	/** The topic the dashboard continues: level + 0-based index. */
	current: { level: string; index: number };
	/** Answers a day counted as the daily goal. */
	goal: number;
	/** Words started per local day, so today's new-word allowance is not offered twice. */
	started: History;
	/** Last change on this device, epoch ms: when two devices disagree on the topic or goal, the later wins. */
	t: number;
	prefs: LearnPrefs;
}

export interface LearnPrefs {
	/** New words a day in today's session. */
	newPerDay: number;
	/** Hanzi in tone colours. Off for learners who want the tones without the hint. */
	tones: boolean;
}

export const emptyProgress = (): SavedProgress => ({
	v: 1,
	cards: {},
	hist: {},
	checks: {},
	current: { level: '1', index: 0 },
	goal: 30,
	started: {},
	t: 0,
	prefs: { newPerDay: 10, tones: true }
});

/** Accepts a saved or backed-up object; anything unreadable starts fresh. */
export function parseProgress(raw: unknown): SavedProgress {
	const p = raw as Partial<SavedProgress> | null;
	if (!p || typeof p !== 'object' || p.v !== 1 || typeof p.cards !== 'object') return emptyProgress();
	const empty = emptyProgress();
	return { ...empty, ...p, prefs: { ...empty.prefs, ...(p.prefs ?? {}) } } as SavedProgress;
}
