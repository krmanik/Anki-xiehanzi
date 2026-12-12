import { describe, expect, it } from 'vitest';
import { mergeProgress, pickCard, sameProgress } from './merge';
import { emptyProgress, type SavedProgress } from './saved';
import { FRESH_PULL_MS, PULL_EVERY_MS, syncStep, syncWith, type SyncBackend } from './sync';

const card = (r: number, x: number, d: number, b = 1) => ({ b, d, r, x });
const prog = (p: Partial<SavedProgress>): SavedProgress => ({ ...emptyProgress(), ...p });

/** An in-memory account copy that counts pushes. */
function fakeBackend(initial: string | null = null): SyncBackend & { data: string | null; pushes: number } {
	return {
		data: initial,
		pushes: 0,
		async pull() {
			return this.data;
		},
		async push(json) {
			this.data = json;
			this.pushes++;
		}
	};
}

describe('merge', () => {
	it('keeps the copy of a word with more answers, a tie to the later date', () => {
		expect(pickCard(card(5, 1, 10), card(2, 0, 99))).toEqual(card(5, 1, 10));
		expect(pickCard(card(2, 0, 10), card(1, 1, 20))).toEqual(card(1, 1, 20));
		expect(pickCard(undefined, card(1, 0, 1))).toEqual(card(1, 0, 1));
	});
	it('joins words, days, checks, and takes the topic and goal from the later device', () => {
		const a = prog({ cards: { 一: card(3, 0, 5) }, hist: { '2026-12-10': 20 }, checks: { '1-0': 8 }, current: { level: '1', index: 3 }, goal: 30, t: 100 });
		const b = prog({ cards: { 二: card(1, 0, 5) }, hist: { '2026-12-10': 12, '2026-12-11': 4 }, checks: { '1-0': 10, '1-1': 9 }, current: { level: '2', index: 0 }, goal: 50, t: 200 });
		const m = mergeProgress(a, b);
		expect(Object.keys(m.cards).sort()).toEqual(['一', '二']);
		expect(m.hist).toEqual({ '2026-12-10': 20, '2026-12-11': 4 });
		expect(m.checks).toEqual({ '1-0': 10, '1-1': 9 });
		expect(m).toMatchObject({ current: { level: '2', index: 0 }, goal: 50, t: 200 });
	});
	it('changes nothing when merged again', () => {
		const a = prog({ cards: { 一: card(3, 0, 5) }, hist: { '2026-12-10': 20 }, t: 1 });
		const b = prog({ cards: { 一: card(1, 0, 9), 二: card(1, 0, 5) }, t: 2 });
		const m = mergeProgress(a, b);
		expect(sameProgress(mergeProgress(m, b), m)).toBe(true);
		expect(sameProgress(mergeProgress(m, m), m)).toBe(true);
	});
});

describe('sync', () => {
	it('uploads the first time', async () => {
		const be = fakeBackend();
		const local = prog({ cards: { 一: card(1, 0, 5) }, t: 1 });
		const r = await syncWith(local, be);
		expect(r).toMatchObject({ pushed: true, changed: false });
		expect(JSON.parse(be.data!).cards).toEqual(local.cards);
	});
	it('brings another device\'s words in, and does not push when the account has it all', async () => {
		const phone = prog({ cards: { 一: card(1, 0, 5), 二: card(2, 0, 5) }, t: 5 });
		const be = fakeBackend(JSON.stringify(phone));
		const laptop = prog({ cards: { 一: card(1, 0, 5) }, t: 1 });
		const r = await syncWith(laptop, be);
		expect(r).toMatchObject({ pushed: false, changed: true });
		expect(Object.keys(r.merged.cards)).toHaveLength(2);
		expect(be.pushes).toBe(0);
	});
	it('starts over from the local copy if the account holds something unreadable', async () => {
		const be = fakeBackend('not json');
		const local = prog({ cards: { 一: card(1, 0, 5) } });
		expect((await syncWith(local, be)).pushed).toBe(true);
	});
});

describe('sync step', () => {
	const base = { now: 1_000_000, localT: 5, pushedT: 5, wantPull: false };
	it('pulls first on the first sync and once the last pull is stale', () => {
		expect(syncStep({ ...base, lastPull: null })).toBe('full');
		expect(syncStep({ ...base, lastPull: base.now - FRESH_PULL_MS })).toBe('full');
	});
	it('only pushes after a recent pull, and only when something changed', () => {
		expect(syncStep({ ...base, lastPull: base.now - 1000, localT: 6 })).toBe('push');
		expect(syncStep({ ...base, lastPull: base.now - 1000 })).toBe('none');
	});
	it('pulls on returning to the tab, but not more often than the limit', () => {
		expect(syncStep({ ...base, lastPull: base.now - PULL_EVERY_MS, wantPull: true })).toBe('full');
		expect(syncStep({ ...base, lastPull: base.now - 1000, wantPull: true })).toBe('none');
	});
});
