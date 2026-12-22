import { describe, expect, it } from 'vitest';
import { estimate, isOver, knownShare, MAX_ASKED, MIN_ASKED, nextLevel, startLevel, type LevelStep } from './levelTest';

/** A repeatable random source. */
function seeded(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};
}
/** A learner who knows every word up to `level` and none above; `guess` picks instead of saying "not sure". */
function sit(level: number, guess: boolean, rng = seeded(level + 1)): LevelStep[] {
	const steps: LevelStep[] = [];
	while (!isOver(steps)) {
		const at = nextLevel(steps);
		steps.push({ level: at, answer: at <= level ? 'right' : !guess ? 'unsure' : rng() < 0.25 ? 'right' : 'wrong' });
	}
	return steps;
}

describe('level test', () => {
	it('starts easy and stays within its length', () => {
		expect(nextLevel([])).toBe(1);
		expect(sit(0, false)).toHaveLength(5);
		for (let l = 1; l <= 6; l++) {
			const n = sit(l, true).length;
			expect(n).toBeGreaterThanOrEqual(MIN_ASKED);
			expect(n).toBeLessThanOrEqual(MAX_ASKED);
		}
	});

	it('sends an honest learner to the level after the last one known', () => {
		for (let l = 0; l < 6; l++) expect(startLevel(sit(l, false)), `knows ${l}`).toBe(String(l + 1));
		expect(startLevel(sit(6, false))).toBeNull();
	});

	it('is at most one level out for a guesser', () => {
		let exact = 0;
		let all = 0;
		for (let l = 0; l < 6; l++)
			for (let s = 1; s <= 50; s++) {
				const got = Number(startLevel(sit(l, true, seeded(s * 97))) ?? 7);
				expect(Math.abs(got - (l + 1))).toBeLessThanOrEqual(1);
				all++;
				if (got === l + 1) exact++;
			}
		expect(exact / all).toBeGreaterThan(0.8);
	});

	it('one slip does not drop a strong learner', () => {
		const steps = sit(5, false);
		steps[1] = { ...steps[1], answer: 'wrong' };
		expect(Number(startLevel(steps))).toBeGreaterThanOrEqual(5);
	});

	it('shares fall with the level', () => {
		const steps = sit(3, false);
		const shares = ['1', '2', '3', '4', '5', '6'].map((l) => knownShare(steps, l));
		expect([...shares].sort((a, b) => b - a)).toEqual(shares);
		expect(estimate(steps).spread).toBeLessThan(1);
	});
});
