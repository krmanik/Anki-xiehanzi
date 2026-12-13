/**
 * The account copy of Learn progress, written small: only what cannot be
 * worked out again, in short positional form, gzipped. Word data (pinyin,
 * meanings, sentences) is never in it: that comes from the site's own files.
 *
 * - a word is `[box, due hour, right, missed, stability ×100, difficulty ×100, last hour]`
 *   (hours since 2024, not ms); the last three are FSRS and absent on older copies
 * - history is a first day plus one count a day
 * - "started today" keeps only today and yesterday (nothing older is read)
 *
 * Measured: 1,000 words with four months of history is ~50 KB as saved in the
 * browser and ~7 KB here. Pure apart from (de)compression.
 */

import { shiftDay } from './progress';
import { emptyProgress, type SavedProgress } from './saved';

const EPOCH = Date.UTC(2024, 0, 1);
const HOUR = 3_600_000;

export interface Wire {
	v: 2;
	/** word → [box, due hour, right, missed, stability ×100?, difficulty ×100?, last hour?] */
	c: Record<string, number[]>;
	/** [first day, counts from that day on] */
	h: [string, number[]] | null;
	s: Record<string, number>;
	k: Record<string, number>;
	/** current topic: [level, index] */
	u: [string, number];
	g: number;
	t: number;
	/** prefs: [new words a day, tone colours 1/0] */
	p: [number, number];
}

const sorted = <T>(o: Record<string, T>): Record<string, T> =>
	Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

function packHistory(hist: Record<string, number>): Wire['h'] {
	const days = Object.keys(hist).filter((k) => hist[k] > 0).sort();
	if (!days.length) return null;
	const counts: number[] = [];
	for (let d = days[0]; d <= days[days.length - 1]; d = shiftDay(d, -1)) counts.push(hist[d] ?? 0);
	return [days[0], counts];
}

function unpackHistory(h: Wire['h']): Record<string, number> {
	const out: Record<string, number> = {};
	if (!h) return out;
	let d = h[0];
	for (const n of h[1]) {
		if (n) out[d] = n;
		d = shiftDay(d, -1);
	}
	return out;
}

export function toWire(p: SavedProgress, today: string): Wire {
	const c: Wire['c'] = {};
	for (const [w, x] of Object.entries(p.cards)) {
		if (x.b <= 0) continue;
		const row = [x.b, Math.round((x.d - EPOCH) / HOUR), x.r, x.x];
		if (x.s && x.k) row.push(Math.round(x.s * 100), Math.round(x.k * 100), Math.round(((x.l ?? x.d) - EPOCH) / HOUR));
		c[w] = row;
	}
	const yesterday = shiftDay(today, 1);
	const s: Wire['s'] = {};
	for (const day of [yesterday, today]) if (p.started[day]) s[day] = p.started[day];
	return {
		v: 2,
		c: sorted(c),
		h: packHistory(p.hist),
		s,
		k: sorted(p.checks),
		u: [p.current.level, p.current.index],
		g: p.goal,
		t: p.t,
		p: [p.prefs.newPerDay, p.prefs.tones ? 1 : 0]
	};
}

export function fromWire(w: Wire): SavedProgress {
	const base = emptyProgress();
	const cards: SavedProgress['cards'] = {};
	for (const [word, [b, hour, r, x, s, k, l]] of Object.entries(w.c ?? {})) {
		cards[word] = { b, d: EPOCH + hour * HOUR, r, x };
		if (s && k) Object.assign(cards[word], { s: s / 100, k: k / 100, l: EPOCH + l * HOUR });
	}
	return {
		...base,
		cards,
		hist: unpackHistory(w.h ?? null),
		started: { ...(w.s ?? {}) },
		checks: { ...(w.k ?? {}) },
		current: w.u ? { level: w.u[0], index: w.u[1] } : base.current,
		goal: w.g ?? base.goal,
		t: w.t ?? 0,
		prefs: w.p ? { newPerDay: w.p[0], tones: w.p[1] !== 0 } : base.prefs
	};
}

/** The same progress, as the account would hold it: whether a push has anything new. */
export const sameOnWire = (a: SavedProgress, b: SavedProgress, today: string): boolean =>
	JSON.stringify(toWire(a, today)) === JSON.stringify(toWire(b, today));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
	const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
	return new Uint8Array(await out.arrayBuffer());
}

export async function pack(p: SavedProgress, today: string): Promise<Uint8Array> {
	return pipe(new TextEncoder().encode(JSON.stringify(toWire(p, today))), new CompressionStream('gzip'));
}

/** Null when the bytes are not a packed progress (a broken or foreign copy starts over from this browser). */
export async function unpack(bytes: Uint8Array): Promise<SavedProgress | null> {
	try {
		const w = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip')))) as Wire;
		return w && w.v === 2 ? fromWire(w) : null;
	} catch {
		return null;
	}
}
