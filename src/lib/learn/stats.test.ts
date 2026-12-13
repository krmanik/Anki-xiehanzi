import { describe, expect, it } from 'vitest';
import { DAY_MS } from './srs';
import { forecast, hardestWords, memoryNow, monthSummary, strengthSpread } from './stats';

const NOW = new Date(2026, 11, 13, 12).getTime();

describe('stats', () => {
	const cards = {
		a: { b: 1, d: NOW, r: 1, x: 2, s: 2, k: 8, l: NOW - 2 * DAY_MS },
		b: { b: 4, d: NOW + 3 * DAY_MS, r: 5, x: 0, s: 40, k: 3, l: NOW },
		c: { b: 0, d: 0, r: 0, x: 0 }
	};
	it('counts words per strength box', () => {
		expect(strengthSpread(cards)).toEqual([1, 0, 0, 1, 0]);
	});
	it('averages FSRS recall now: 90% at a stability-long wait, 100% just reviewed', () => {
		expect(memoryNow(cards, NOW)).toBe(95);
		expect(memoryNow({}, NOW)).toBeNull();
	});
	it('spreads due reviews over the coming days', () => {
		expect(forecast(cards, NOW, '2026-12-13', 7).map((d) => d.count)).toEqual([1, 0, 0, 1, 0, 0, 0]);
	});
	it('ranks the hardest words by difficulty, then misses', () => {
		expect(hardestWords(cards)).toEqual(['a']);
	});
	it('sums this month', () => {
		expect(monthSummary({ '2026-12-01': 4, '2026-12-13': 6, '2026-11-30': 9 }, '2026-12-13')).toEqual({ days: 2, answers: 10, sofar: 13 });
	});
});
