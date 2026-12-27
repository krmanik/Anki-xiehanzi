/**
 * The Learn path's spaced repetition: FSRS-5 (the scheduler Anki uses), kept
 * in the browser. Pure, so the schedule is unit-tested.
 *
 * Each word keeps a memory stability `s` (days until recall drops to 90%) and
 * a difficulty `k` (1–10). A review updates both from how long it has been and
 * the rating, and the next review is set where recall is expected to fall to
 * the target. A miss is due again now, so the session asks it again.
 *
 * `b` is kept as a 0–5 strength for the word lists and the account copy:
 * 0 is "not started", 4 and up counts as mastered. It is worked out from the
 * stability, so older progress (saved as Leitner boxes) still reads.
 */

import { tr, trn } from '../tr';

export const DAY_MS = 86_400_000;

export const MAX_BOX = 5;
export const MASTERED_BOX = 4;
/** Stability (days) at which a word reaches each strength box 2–5. */
const BOX_STABILITY = [4, 10, 30, 90] as const;
/** Leitner intervals, for reading progress saved before FSRS. */
const LEGACY_DAYS = [0, 1, 3, 7, 16, 35] as const;

/** Recall wanted at review time. */
export const RETENTION = 0.9;
const MAX_DAYS = 36_500;
/** FSRS-5 default parameters. */
export const W = [
	0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698,
	0.2315, 2.9898, 0.51655, 0.6621
] as const;
const DECAY = -0.5;
const FACTOR = 19 / 81;

export interface CardState {
	/** Strength box 0–5, from the stability. */
	b: number;
	/** Next review, epoch ms. */
	d: number;
	/** Right answers. */
	r: number;
	/** Misses. */
	x: number;
	/** FSRS stability, days. */
	s?: number;
	/** FSRS difficulty, 1–10. */
	k?: number;
	/** Last review, epoch ms. */
	l?: number;
}

/** Flashcard ratings; a quiz answer is `good` or `again`. */
export type Rating = 'again' | 'hard' | 'good' | 'easy';
const GRADE: Record<Rating, number> = { again: 1, hard: 2, good: 3, easy: 4 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Chance of recall `t` days after a review, for stability `s`. */
export const retrievability = (t: number, s: number): number => Math.pow(1 + (FACTOR * t) / s, DECAY);

/** Days until recall falls to the target. */
export const intervalDays = (s: number): number =>
	clamp(Math.round((s / FACTOR) * (Math.pow(RETENTION, 1 / DECAY) - 1)), 1, MAX_DAYS);

const initDifficulty = (g: number) => W[4] - Math.exp(W[5] * (g - 1)) + 1;

function nextDifficulty(d: number, g: number): number {
	const delta = -W[6] * (g - 3);
	const damped = d + (delta * (10 - d)) / 9;
	return clamp(W[7] * initDifficulty(4) + (1 - W[7]) * damped, 1, 10);
}

function recallStability(d: number, s: number, r: number, g: number): number {
	const hard = g === 2 ? W[15] : 1;
	const easy = g === 4 ? W[16] : 1;
	return s * (Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy + 1);
}

function forgetStability(d: number, s: number, r: number): number {
	const f = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
	return Math.min(f, s);
}

/** A review the same day: FSRS-5's short-term update. */
const sameDayStability = (s: number, g: number) => s * Math.exp(W[17] * (g - 3 + W[18]));

/** Strength box for a stability. */
export function boxOf(s: number): number {
	let b = 1;
	for (const t of BOX_STABILITY) if (s >= t) b++;
	return b;
}

/** The FSRS memory of a card, reading Leitner-era cards as best it can. */
function memory(c: CardState): { s: number; k: number; l: number } | null {
	if (c.s && c.k) return { s: c.s, k: c.k, l: c.l ?? c.d - intervalDays(c.s) * DAY_MS };
	if (!c.b || (!c.r && !c.x)) return null;
	const s = Math.max(0.5, LEGACY_DAYS[clamp(c.b, 1, 5)]);
	return { s, k: 5, l: c.d - LEGACY_DAYS[clamp(c.b, 1, 5)] * DAY_MS };
}

export function rate(card: CardState | undefined, rating: Rating, now: number): CardState {
	const c: CardState = card ? { ...card } : { b: 0, d: 0, r: 0, x: 0 };
	const g = GRADE[rating];
	const m = memory(c);
	let s: number;
	let k: number;
	if (!m) {
		s = W[g - 1];
		k = clamp(initDifficulty(g), 1, 10);
	} else {
		const days = Math.max(0, (now - m.l) / DAY_MS);
		k = nextDifficulty(m.k, g);
		if (days < 1) s = sameDayStability(m.s, g);
		else {
			const r = retrievability(days, m.s);
			s = g === 1 ? forgetStability(m.k, m.s, r) : recallStability(m.k, m.s, r, g);
		}
	}
	s = clamp(s, 0.01, MAX_DAYS);
	c.s = Math.round(s * 100) / 100;
	c.k = Math.round(k * 100) / 100;
	c.l = now;
	if (g === 1) {
		c.x++;
		c.b = 1;
		c.d = now;
	} else {
		c.r++;
		c.b = boxOf(s);
		c.d = now + intervalDays(s) * DAY_MS;
	}
	return c;
}

/** The wait each rating would give, for the buttons: "today", "~3 days", "~2 mo". */
export function previewWait(card: CardState | undefined, rating: Rating, now: number): string {
	const c = rate(card, rating, now);
	const days = Math.round((c.d - now) / DAY_MS);
	if (days < 1) return tr('today');
	// "~": the schedule is an estimate, and the real date moves with later answers
	if (days === 1) return `~${trn(1, '{n} day', '{n} days')}`;
	if (days < 30) return `~${trn(days, '{n} day', '{n} days')}`;
	if (days < 365) return `~${tr('{n} mo', { n: Math.round(days / 30) })}`;
	return `~${tr('{n} yr', { n: Math.round(days / 36.5) / 10 })}`;
}

export const isLearned = (c: CardState | undefined): boolean => !!c && c.b > 0;
export const isDue = (c: CardState | undefined, now: number): boolean => !!c && c.b > 0 && c.d <= now;
export const isMastered = (c: CardState | undefined): boolean => !!c && c.b >= MASTERED_BOX;
