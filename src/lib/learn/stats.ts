/**
 * Numbers for the Learn stats page, from saved progress. Pure: `now` and
 * `today` come in, so the tests pin the clock.
 */

import { DAY_MS, isLearned, MAX_BOX, retrievability, type CardState } from './srs';
import { shiftDay, type Cards, type History } from './progress';

/** Words per strength box 1–5 (index 0 is box 1). */
export function strengthSpread(cards: Cards): number[] {
	const out = Array<number>(MAX_BOX).fill(0);
	for (const c of Object.values(cards)) if (isLearned(c)) out[Math.min(MAX_BOX, c.b) - 1]++;
	return out;
}

/** What share of learned words you would recall right now, 0–100, from each word's FSRS memory; null with none. */
export function memoryNow(cards: Cards, now: number): number | null {
	let sum = 0;
	let n = 0;
	for (const c of Object.values(cards)) {
		const r = recallOf(c, now);
		if (r === null) continue;
		sum += r;
		n++;
	}
	return n ? Math.round((sum / n) * 100) : null;
}

function recallOf(c: CardState, now: number): number | null {
	if (!isLearned(c)) return null;
	if (c.s && c.l) return retrievability(Math.max(0, (now - c.l) / DAY_MS), c.s);
	// a box-only card: due means about 90%, overdue lower, early higher
	return Math.max(0.3, Math.min(1, 0.9 - ((now - c.d) / DAY_MS) * 0.02));
}

/** Reviews due on each of the next `days` days, today first (today includes overdue). */
export function forecast(cards: Cards, now: number, today: string, days = 7): { key: string; count: number }[] {
	const out = Array.from({ length: days }, (_, i) => ({ key: shiftDay(today, -i), count: 0 }));
	const [y, m, d] = today.split('-').map(Number);
	const startOfToday = new Date(y, m - 1, d).getTime();
	for (const c of Object.values(cards)) {
		if (!isLearned(c)) continue;
		const i = Math.max(0, Math.floor((c.d - startOfToday) / DAY_MS));
		if (i < days) out[i].count++;
	}
	return out;
}

/** The hardest learned words: highest FSRS difficulty, then most misses. */
export function hardestWords(cards: Cards, limit = 5): string[] {
	return Object.keys(cards)
		.filter((s) => isLearned(cards[s]) && (cards[s].x > 0 || (cards[s].k ?? 0) > 6))
		.sort((a, b) => (cards[b].k ?? 5) - (cards[a].k ?? 5) || cards[b].x - cards[a].x || a.localeCompare(b))
		.slice(0, limit);
}

/** This calendar month: days studied, answers given, and days in the month so far. */
export function monthSummary(hist: History, today: string): { days: number; answers: number; sofar: number } {
	const month = today.slice(0, 7);
	let days = 0;
	let answers = 0;
	for (const [k, n] of Object.entries(hist))
		if (k.startsWith(month) && k <= today && n > 0) {
			days++;
			answers += n;
		}
	return { days, answers, sofar: Number(today.slice(8, 10)) };
}
