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

// ─── gentle streak ──────────────────────────────────────────────────────

/** Days studied that earn one rest day, and how many can be saved up. */
export const REST_EVERY = 7;
export const MAX_REST = 2;

export interface StreakInfo {
	/** Days in the current run, rest days not counted. */
	days: number;
	/** Rest days saved up for the next missed day. */
	rest: number;
	/** Missed days a rest day covered, inside the current run. */
	rested: string[];
}

/**
 * A streak that forgives: every `REST_EVERY` days studied earn a rest day (up
 * to `MAX_REST`), and a missed day spends one instead of ending the run. A
 * missed day with none saved ends it. Today never breaks it: the day is not
 * over yet.
 */
export function streakInfo(hist: History, today: string): StreakInfo {
	const studied = Object.keys(hist).filter((k) => hist[k] > 0 && k <= today).sort();
	if (!studied.length) return { days: 0, rest: 0, rested: [] };
	let days = 0;
	let rest = 0;
	let total = 0;
	let rested: string[] = [];
	for (let day = studied[0]; day <= today; day = shiftDay(day, -1)) {
		if (hist[day] > 0) {
			days++;
			total++;
			if (total % REST_EVERY === 0) rest = Math.min(MAX_REST, rest + 1);
		} else if (day !== today) {
			if (rest > 0 && days > 0) {
				rest--;
				rested.push(day);
			} else {
				days = 0;
				rested = [];
			}
		}
	}
	return { days, rest, rested };
}

// ─── today's plan ───────────────────────────────────────────────────────

/** Reviews a day asks at most; the rest wait for tomorrow, oldest first. */
export const REVIEW_CAP = 30;
/** New words a day. */
export const NEW_PER_DAY = 10;
/** With more reviews than this waiting, new words take a day off. */
export const BACKLOG_PAUSE = 60;
/** Rough seconds an answer takes, for the minutes shown before starting. */
const SECONDS_PER_REVIEW = 8;
const SECONDS_PER_NEW = 15;

export interface TodayPlan {
	/** Due words to review now, oldest due first. */
	reviews: string[];
	/** Due words left for another day by the cap. */
	later: number;
	/** New words to start now. */
	fresh: LearnWord[];
	/** New words held back because the reviews piled up. */
	paused: boolean;
	minutes: number;
}

/**
 * One session's worth for today: the due reviews, capped so a missed week
 * does not become a wall, then new words from the topic, up to the day's
 * allowance less those already started today. A big pile gives the day to
 * reviews only.
 */
export function todayPlan(cards: Cards, topicWords: LearnWord[], now: number, startedToday = 0, newPerDay = NEW_PER_DAY): TodayPlan {
	const due = dueWords(cards, now);
	const reviews = due.slice(0, REVIEW_CAP);
	const paused = due.length > BACKLOG_PAUSE;
	const room = Math.max(0, newPerDay - startedToday);
	const fresh = paused ? [] : topicWords.filter((w) => !isLearned(cards[w.s])).slice(0, room);
	const seconds = reviews.length * SECONDS_PER_REVIEW + fresh.length * SECONDS_PER_NEW;
	return { reviews, later: due.length - reviews.length, fresh, paused, minutes: seconds ? Math.max(1, Math.round(seconds / 60)) : 0 };
}

/**
 * Reviews falling due on each of the `days` local days after `today`, by
 * calendar day (not 24-hour windows), so a forecast row matches its labels.
 * Words due today or earlier are today's, not counted here.
 */
export function dueByDay(cards: Cards, today: string, days: number): number[] {
	const out = new Array<number>(days).fill(0);
	const ahead = Array.from({ length: days }, (_, k) => shiftDay(today, -(k + 1)));
	for (const c of Object.values(cards)) {
		if (c.b <= 0) continue;
		const k = ahead.indexOf(dayKey(new Date(c.d)));
		if (k >= 0) out[k]++;
	}
	return out;
}

/** Monday-first days of the week holding `today`. */
export function weekDays(today: string): string[] {
	const [y, m, d] = today.split('-').map(Number);
	const back = (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
	return Array.from({ length: 7 }, (_, k) => shiftDay(today, back - k));
}

/** The same word all day, a new one each day: `words[day number mod length]`. */
export function wordOfTheDay<T>(words: readonly T[], today: string): T | undefined {
	if (!words.length) return undefined;
	const [y, m, d] = today.split('-').map(Number);
	const day = Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
	// A stride coprime with most list lengths walks the list out of order.
	return words[(day * 7919) % words.length];
}
