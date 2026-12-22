/**
 * The level test: which HSK level to start at, from a short word quiz.
 *
 * Each answer updates a belief over the learner's level (a plain Bayes grid),
 * and the next word comes from the level that belief says is half known, where
 * an answer tells the most. "Not sure" counts as unknown with no luck in it; a
 * picked answer allows for a one-in-four guess. Pure.
 */
import { shuffle, type Rng } from './quiz';
import { LEVELS, type Chapter, type LearnWord } from './types';

export const MIN_ASKED = 12;
export const MAX_ASKED = 24;
/** Stop early once the level is known to about this many levels. */
const SURE = 0.45;
/** Know this share of a level's words and the path starts after it. */
const KNOWN = 0.6;
const GUESS = 0.25;
const SLOPE = 2;

/** 0 knows nothing, 7 knows all six levels. */
const GRID = Array.from({ length: 71 }, (_, i) => i / 10);

export type LevelAnswer = 'right' | 'wrong' | 'unsure';
export interface LevelStep {
	level: number;
	answer: LevelAnswer;
}

/** Chance that someone at `ability` knows a word of `level`. */
const knows = (ability: number, level: number) => 1 / (1 + Math.exp(-SLOPE * (ability - level)));

export interface Estimate {
	ability: number;
	/** Standard deviation, in levels. */
	spread: number;
}
export function estimate(steps: LevelStep[]): Estimate {
	const belief = GRID.map((a) =>
		steps.reduce((p, s) => {
			const k = knows(a, s.level);
			return p * (s.answer === 'right' ? k + (1 - k) * GUESS : s.answer === 'wrong' ? (1 - k) * (1 - GUESS) : 1 - k);
		}, 1)
	);
	const sum = belief.reduce((x, y) => x + y, 0);
	const ability = GRID.reduce((x, a, i) => x + a * belief[i], 0) / sum;
	const spread = Math.sqrt(GRID.reduce((x, a, i) => x + (a - ability) ** 2 * belief[i], 0) / sum);
	return { ability, spread };
}

/** The level the next word comes from. The first word is easy: nobody should start with a miss. */
export function nextLevel(steps: LevelStep[]): number {
	if (!steps.length) return 1;
	return Math.min(LEVELS.length, Math.max(1, Math.round(estimate(steps).ability)));
}

/** Nothing known in the first words: a beginner, no need to ask more. */
const BEGINNER = 5;

export const isOver = (steps: LevelStep[]): boolean =>
	(steps.length === BEGINNER && steps.every((s) => s.answer !== 'right')) ||
	steps.length >= MAX_ASKED || (steps.length >= MIN_ASKED && estimate(steps).spread < SURE);

/** The level to study next; `null` when even HSK 6 is known. */
export function startLevel(steps: LevelStep[]): string | null {
	const { ability } = estimate(steps);
	return LEVELS.find((l) => knows(ability, Number(l)) < KNOWN) ?? null;
}

/** Share of a level's words the learner probably knows, 0–100. */
export const knownShare = (steps: LevelStep[], level: string): number => Math.round(knows(estimate(steps).ability, Number(level)) * 100);

/** One word queue per level, in random order. */
export function wordQueues(chapters: Chapter[], rng: Rng = Math.random): Map<number, LearnWord[]> {
	return new Map(chapters.map((c) => [Number(c.level), shuffle(c.topics.flatMap((t) => t.words), rng)]));
}
