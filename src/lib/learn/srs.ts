/**
 * The Learn path's spaced repetition: a five-box Leitner schedule, kept in the
 * browser. Pure, so the schedule is unit-tested.
 *
 * Box 0 is "not started". A right answer moves a word up a box and pushes its
 * next review out to that box's interval; a miss drops it back to box 1, due
 * now. Box 4 and up counts as mastered.
 */

export const DAY_MS = 86_400_000;

/** Days until the next review, by box. Box 0 is never scheduled. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35] as const;
export const MAX_BOX = 5;
export const MASTERED_BOX = 4;

export interface CardState {
	/** Leitner box, 0–5. */
	b: number;
	/** Next review, epoch ms. */
	d: number;
	/** Right answers. */
	r: number;
	/** Misses. */
	x: number;
}

/** Flashcard ratings; a quiz answer is `good` or `again`. */
export type Rating = 'again' | 'hard' | 'good' | 'easy';

export function rate(card: CardState | undefined, rating: Rating, now: number): CardState {
	const c: CardState = card ? { ...card } : { b: 0, d: 0, r: 0, x: 0 };
	if (rating === 'again') {
		c.b = 1;
		c.x++;
		c.d = now;
		return c;
	}
	c.r++;
	if (rating === 'hard') {
		c.b = Math.max(1, c.b);
		c.d = now + Math.max(1, INTERVAL_DAYS[c.b] / 2) * DAY_MS;
		return c;
	}
	c.b = Math.min(MAX_BOX, c.b + (rating === 'easy' ? 2 : 1));
	c.d = now + INTERVAL_DAYS[c.b] * DAY_MS;
	return c;
}

export const isLearned = (c: CardState | undefined): boolean => !!c && c.b > 0;
export const isDue = (c: CardState | undefined, now: number): boolean => !!c && c.b > 0 && c.d <= now;
export const isMastered = (c: CardState | undefined): boolean => !!c && c.b >= MASTERED_BOX;
