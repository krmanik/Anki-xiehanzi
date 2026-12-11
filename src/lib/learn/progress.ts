/**
 * Numbers the Learn dashboard shows, computed from saved progress. Pure: dates
 * come in as local `YYYY-MM-DD` keys so the tests pin the calendar.
 */

import { DAY_MS, isDue, isLearned, MAX_BOX, type CardState } from './srs';
import type { LearnWord, Topic } from './types';

export type Cards = Record<string, CardState>;
/** Answers given per local day, `YYYY-MM-DD` → count. */
export type History = Record<string, number>;

/** A date's local calendar day as `YYYY-MM-DD` (not UTC: a streak follows the learner's clock). */
export function dayKey(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

/** The day `n` days before `key` (negative `n` goes forward). Noon avoids DST edges. */
export function shiftDay(key: string, n: number): string {
	const [y, m, d] = key.split('-').map(Number);
	return dayKey(new Date(y, m - 1, d - n, 12));
}

/** Days in a row with any answers, ending today — or yesterday, so a streak survives until tonight. */
export function streak(hist: History, today: string): number {
	let day = hist[today] ? today : shiftDay(today, 1);
	let n = 0;
	while (hist[day]) {
		n++;
		day = shiftDay(day, 1);
	}
	return n;
}

export function bestStreak(hist: History): number {
	const days = Object.keys(hist).filter((k) => hist[k] > 0).sort();
	let best = 0;
	let run = 0;
	let prev = '';
	for (const k of days) {
		run = prev && shiftDay(k, 1) === prev ? run + 1 : 1;
		best = Math.max(best, run);
		prev = k;
	}
	return best;
}

export interface HeatCell {
	key: string;
	count: number;
	/** 0 (none) … 4 (busiest), for the cell's shade. */
	level: number;
	future: boolean;
}

/**
 * A GitHub-style calendar: `weeks` columns of seven days, Sunday first, the
 * last column holding today. Days after today are placeholders.
 */
export function heatmap(hist: History, today: string, weeks: number): HeatCell[] {
	const [y, m, d] = today.split('-').map(Number);
	const weekday = new Date(y, m - 1, d, 12).getDay();
	const start = shiftDay(today, (weeks - 1) * 7 + weekday);
	const cells: HeatCell[] = [];
	for (let i = 0; i < weeks * 7; i++) {
		const key = shiftDay(start, -i);
		const count = hist[key] ?? 0;
		const future = key > today;
		cells.push({ key, count, future, level: future || !count ? 0 : Math.min(4, 1 + Math.floor(count / 15)) });
	}
	return cells;
}

/** The last `n` days, oldest first, with their answer counts. */
export function lastDays(hist: History, today: string, n: number): { key: string; count: number }[] {
	return Array.from({ length: n }, (_, i) => {
		const key = shiftDay(today, n - 1 - i);
		return { key, count: hist[key] ?? 0 };
	});
}

export interface TopicStats {
	total: number;
	learned: number;
	/** Average box over the topic, 0–1. */
	strength: number;
	/** Words not started yet. */
	fresh: number;
}

export function topicStats(words: Pick<LearnWord, 's'>[], cards: Cards): TopicStats {
	let learned = 0;
	let boxes = 0;
	for (const w of words) {
		const c = cards[w.s];
		if (isLearned(c)) learned++;
		boxes += c?.b ?? 0;
	}
	const total = words.length;
	return { total, learned, fresh: total - learned, strength: total ? boxes / (total * MAX_BOX) : 0 };
}

export type TopicStatus = 'new' | 'learning' | 'ready' | 'done';

/** A topic is done once its check passed; ready for the check once every word is started. */
export function topicStatus(stats: TopicStats, checkScore: number | undefined): TopicStatus {
	if (checkScore !== undefined && checkScore >= PASS_SCORE) return 'done';
	if (stats.learned === stats.total && stats.total > 0) return 'ready';
	return stats.learned ? 'learning' : 'new';
}

/** Questions in a topic check, and right answers that pass it. */
export const CHECK_LENGTH = 10;
export const PASS_SCORE = 8;

/** The topic to carry on with: the first one not done, after the current one if that is done. */
export function nextTopic(topics: Topic[], cards: Cards, checks: Record<string, number>, from = 0): Topic | undefined {
	const open = (t: Topic) => topicStatus(topicStats(t.words, cards), checks[`${t.level}-${t.index}`]) !== 'done';
	return topics.slice(from).find(open) ?? topics.find(open);
}

export function dueWords(cards: Cards, now: number): string[] {
	return Object.keys(cards)
		.filter((s) => isDue(cards[s], now))
		.sort((a, b) => cards[a].d - cards[b].d);
}

/** Learned words missed at least once, most-missed and weakest first. */
export function weakWords(cards: Cards, limit = Infinity): string[] {
	return Object.keys(cards)
		.filter((s) => isLearned(cards[s]) && cards[s].x > 0)
		.sort((a, b) => cards[b].x - cards[a].x || cards[a].b - cards[b].b || a.localeCompare(b))
		.slice(0, limit);
}

/** Share of answers that were right, 0–100, or null before any answer. */
export function accuracy(cards: Cards): number | null {
	let r = 0;
	let x = 0;
	for (const c of Object.values(cards)) {
		r += c.r;
		x += c.x;
	}
	return r + x ? Math.round((r / (r + x)) * 100) : null;
}

/** Learned words due within `days` days from `now`. */
export function dueWithin(cards: Cards, now: number, days: number): number {
	const until = now + days * DAY_MS;
	return Object.values(cards).filter((c) => c.b > 0 && c.d <= until).length;
}
