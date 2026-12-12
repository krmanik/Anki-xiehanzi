/**
 * Joining two copies of Learn progress, from two devices. Pure, so the rules
 * are unit-tested. Every rule keeps the most-learned side, and merging the
 * result again changes nothing, so a sync can run any number of times.
 */

import type { CardState } from './srs';
import type { History } from './progress';
import type { SavedProgress } from './saved';

/** The copy of a word with more answers behind it; a tie goes to the later review date. */
export function pickCard(a: CardState | undefined, b: CardState | undefined): CardState | undefined {
	if (!a) return b;
	if (!b) return a;
	const na = a.r + a.x;
	const nb = b.r + b.x;
	if (na !== nb) return na > nb ? a : b;
	return b.d > a.d ? b : a;
}

/** Per day, the larger count. Max, not sum: the same day synced twice must not double. */
function maxDays(a: History, b: History): History {
	const out: History = { ...a };
	for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
	return out;
}

export function mergeProgress(a: SavedProgress, b: SavedProgress): SavedProgress {
	const cards: SavedProgress['cards'] = {};
	for (const k of new Set([...Object.keys(a.cards), ...Object.keys(b.cards)])) {
		const c = pickCard(a.cards[k], b.cards[k]);
		if (c) cards[k] = c;
	}
	const checks: SavedProgress['checks'] = { ...a.checks };
	for (const [k, v] of Object.entries(b.checks)) checks[k] = Math.max(checks[k] ?? 0, v);
	const later = b.t > a.t ? b : a;
	return {
		v: 1,
		cards,
		hist: maxDays(a.hist, b.hist),
		started: maxDays(a.started, b.started),
		checks,
		current: later.current,
		goal: later.goal,
		prefs: later.prefs,
		t: Math.max(a.t, b.t)
	};
}

/** Same progress, whatever the key order: whether a sync has anything to send. */
export function sameProgress(a: SavedProgress, b: SavedProgress): boolean {
	const norm = (p: SavedProgress) => JSON.stringify(p, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))) : v));
	return norm(a) === norm(b);
}
