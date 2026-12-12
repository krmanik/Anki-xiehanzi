import { describe, expect, it } from 'vitest';
import { mergeProgress, pickCard, sameProgress } from './merge';
import { emptyProgress, type SavedProgress } from './saved';
import { FRESH_PULL_MS, PULL_EVERY_MS, safeNext, syncStep, syncWith, type SyncBackend } from './sync';
import { fromWire, pack, toWire, unpack } from './wire';

const TODAY = '2026-12-12';
const H = 3_600_000;
const AT = Date.UTC(2026, 11, 12, 9);

const card = (r: number, x: number, d: number, b = 1) => ({ b, d, r, x });
const prog = (p: Partial<SavedProgress>): SavedProgress => ({ ...emptyProgress(), ...p });

/** An in-memory account copy, stored packed like the real one, that counts pushes. */
function fakeBackend(initial: SavedProgress | null = null): SyncBackend & { bytes: Uint8Array | null; pushes: number } {
	return {
		bytes: null,
		pushes: 0,
		async pull() {
			if (!this.bytes && initial) this.bytes = await pack(initial, TODAY);
			return this.bytes ? unpack(this.bytes) : null;
		},
		async push(p) {
			this.bytes = await pack(p, TODAY);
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
		const local = prog({ cards: { 一: card(1, 0, AT) }, t: 1 });
		const r = await syncWith(local, be, TODAY);
		expect(r).toMatchObject({ pushed: true, changed: false });
		expect((await unpack(be.bytes!))!.cards).toEqual(local.cards);
	});
	it('brings another device\'s words in, and does not push when the account has it all', async () => {
		const phone = prog({ cards: { 一: card(1, 0, AT), 二: card(2, 0, AT) }, t: 5 });
		const be = fakeBackend(phone);
		const laptop = prog({ cards: { 一: card(1, 0, AT) }, t: 1 });
		const r = await syncWith(laptop, be, TODAY);
		expect(r).toMatchObject({ pushed: false, changed: true });
		expect(Object.keys(r.merged.cards)).toHaveLength(2);
		expect(be.pushes).toBe(0);
	});
	it('does not push again because the account rounds due times to the hour', async () => {
		const local = prog({ cards: { 一: card(3, 1, AT + 17 * 60_000) }, t: 3 });
		const be = fakeBackend(local);
		expect((await syncWith(local, be, TODAY)).pushed).toBe(false);
	});
	it('starts over from the local copy if the account holds something unreadable', async () => {
		const be = fakeBackend();
		be.bytes = new Uint8Array([1, 2, 3]);
		const local = prog({ cards: { 一: card(1, 0, AT) } });
		expect((await syncWith(local, be, TODAY)).pushed).toBe(true);
	});
});

describe('wire', () => {
	const full = prog({
		cards: { 一: card(4, 1, AT), 学习: card(2, 0, AT + 30 * H) },
		hist: { '2026-12-01': 12, '2026-12-05': 30, '2026-12-12': 4 },
		started: { '2026-11-01': 10, '2026-12-11': 7, '2026-12-12': 3 },
		checks: { '1-0': 9 },
		current: { level: '2', index: 3 },
		goal: 50,
		t: 99,
		prefs: { newPerDay: 15, tones: false }
	});
	it('round-trips everything the app reads', () => {
		const back = fromWire(toWire(full, TODAY));
		expect(back.cards).toEqual(full.cards);
		expect(back.hist).toEqual(full.hist);
		expect(back).toMatchObject({ checks: full.checks, current: full.current, goal: 50, t: 99, prefs: full.prefs });
	});
	it('keeps only today and yesterday of the words-started counts', () => {
		expect(fromWire(toWire(full, TODAY)).started).toEqual({ '2026-12-11': 7, '2026-12-12': 3 });
	});
	it('packs and unpacks, and is much smaller than the saved form', async () => {
		const cards = Object.fromEntries(Array.from({ length: 1000 }, (_, k) => [`词${k}`, card(3, 1, AT + k * H)]));
		const big = prog({ cards, hist: full.hist, t: 1 });
		const bytes = await pack(big, TODAY);
		expect((await unpack(bytes))!.cards).toEqual(cards);
		expect(bytes.length).toBeLessThan(JSON.stringify(big).length / 4);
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

describe('return path after sign-in', () => {
	it('keeps same-site paths', () => {
		expect(safeNext('/learn/practice?x=1')).toBe('/learn/practice?x=1');
		expect(safeNext('/')).toBe('/');
	});
	it('refuses anything that could leave the site', () => {
		for (const bad of ['//evil.com', '/\\evil.com', '/\\/evil.com', 'https://evil.com', 'javascript:alert(1)', 'evil.com', '', '/ok\\..', '/a b'])
			expect(safeNext(bad), bad).toBe('/learn');
	});
});
