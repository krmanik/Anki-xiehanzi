/**
 * Pitch and tone maths for the tone trainer. Pure: samples in, numbers out,
 * so it runs (and is tested) without a browser. Audio never leaves the device.
 *
 * Pitch is YIN (de Cheveigné & Kawahara 2002) on 16 kHz audio, one estimate
 * every 10 ms. Tones are judged on shape, in semitones relative to the
 * speaker's own median, so any voice works: flat → 1st, rising → 2nd,
 * dipping (or low, in a longer word) → 3rd, falling → 4th. Neutral tones are
 * not judged.
 */

export const FRAME_MS = 10;
const RATE = 16_000;
const WINDOW = 512; // 32 ms: two periods of a 62 Hz voice
const MIN_HZ = 60;
const MAX_HZ = 500;
/** Fallback periodicity limit when no dip clears the YIN threshold. */
const LOOSE = 0.35;
// Tone thresholds in semitones, tuned on native recordings (`npm run check:tones`).
const FALL_ALONE = 3.5;
const FALL_IN_WORD = 2.5;
const LOW_LAST = 1.2;
const TAIL_TRIM = 0.14;

export interface PitchTrack {
	/** Hz per 10 ms frame; null where unvoiced. */
	hz: (number | null)[];
	/** Loudness per frame (RMS). */
	rms: number[];
}

/** Box-filter then linear resample to 16 kHz: enough for pitch below 500 Hz. */
export function downsample(x: Float32Array, rate: number): Float32Array {
	if (rate <= RATE) return x;
	const ratio = rate / RATE;
	const box = Math.max(1, Math.round(ratio));
	const smooth = new Float32Array(x.length);
	let acc = 0;
	for (let i = 0; i < x.length; i++) {
		acc += x[i];
		if (i >= box) acc -= x[i - box];
		smooth[i] = acc / Math.min(i + 1, box);
	}
	const out = new Float32Array(Math.floor(x.length / ratio));
	for (let i = 0; i < out.length; i++) {
		const p = i * ratio;
		const j = Math.floor(p);
		const f = p - j;
		out[i] = smooth[j] * (1 - f) + (smooth[Math.min(j + 1, smooth.length - 1)] ?? 0) * f;
	}
	return out;
}

/** One YIN estimate for a frame at `rate`; null when the frame is not periodic enough. */
export function yin(frame: Float32Array, rate: number, threshold = 0.15): number | null {
	const maxTau = Math.min(Math.floor(rate / MIN_HZ), Math.floor(frame.length / 2));
	const minTau = Math.max(2, Math.floor(rate / MAX_HZ));
	const w = frame.length - maxTau;
	const d = new Float32Array(maxTau + 1);
	for (let tau = 1; tau <= maxTau; tau++) {
		let sum = 0;
		for (let i = 0; i < w; i++) {
			const v = frame[i] - frame[i + tau];
			sum += v * v;
		}
		d[tau] = sum;
	}
	// Cumulative mean normalised difference.
	let running = 0;
	const cmnd = new Float32Array(maxTau + 1);
	cmnd[0] = 1;
	for (let tau = 1; tau <= maxTau; tau++) {
		running += d[tau];
		cmnd[tau] = running ? (d[tau] * tau) / running : 1;
	}
	let tau = -1;
	for (let t = minTau; t <= maxTau; t++) {
		if (cmnd[t] < threshold) {
			while (t + 1 <= maxTau && cmnd[t + 1] < cmnd[t]) t++;
			tau = t;
			break;
		}
	}
	if (tau < 0) {
		// No clear dip: take the best one if the frame is still fairly periodic (breathy or compressed speech).
		for (let t = minTau; t <= maxTau; t++) if (tau < 0 || cmnd[t] < cmnd[tau]) tau = t;
		if (cmnd[tau] > LOOSE) return null;
	}
	// Parabolic interpolation around the dip.
	const a = cmnd[tau - 1] ?? cmnd[tau];
	const b = cmnd[tau];
	const c = cmnd[tau + 1] ?? cmnd[tau];
	const den = a + c - 2 * b;
	const shift = den ? (a - c) / (2 * den) : 0;
	return rate / (tau + Math.max(-1, Math.min(1, shift)));
}

const rmsOf = (x: Float32Array): number => {
	let s = 0;
	for (const v of x) s += v * v;
	return Math.sqrt(s / (x.length || 1));
};

/** Pitch every 10 ms over a whole recording. Quiet frames are unvoiced; octave slips are dropped. */
export function pitchTrack(samples: Float32Array, rate: number): PitchTrack {
	const x = downsample(samples, rate);
	const hop = (RATE * FRAME_MS) / 1000;
	const hz: (number | null)[] = [];
	const rms: number[] = [];
	for (let start = 0; start + WINDOW <= x.length; start += hop) {
		const frame = x.subarray(start, start + WINDOW);
		rms.push(rmsOf(frame));
		hz.push(yin(frame, RATE));
	}
	const loud = Math.max(0, ...rms);
	const floor = Math.max(0.004, loud * 0.12);
	for (let i = 0; i < hz.length; i++) if (rms[i] < floor) hz[i] = null;
	return { hz: cleanOctaves(hz), rms };
}

const median = (xs: number[]): number => {
	if (!xs.length) return 0;
	const s = [...xs].sort((a, b) => a - b);
	const m = s.length >> 1;
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Drops frames far off the voice's median (octave errors), then a 5-frame median filter. */
function cleanOctaves(hz: (number | null)[]): (number | null)[] {
	const voiced = hz.filter((h): h is number => h !== null);
	const mid = median(voiced);
	const kept = hz.map((h) => (h !== null && h < mid * 2 && h > mid * 0.5 ? h : null));
	return kept.map((h, i) => {
		if (h === null) return null;
		const near = kept.slice(Math.max(0, i - 2), i + 3).filter((v): v is number => v !== null);
		return median(near);
	});
}

/** Semitones relative to the track's median voiced pitch: the same scale for every voice. */
export function semitones(hz: (number | null)[]): (number | null)[] {
	const mid = median(hz.filter((h): h is number => h !== null));
	return hz.map((h) => (h === null || !mid ? null : 12 * Math.log2(h / mid)));
}

/** A frame range, end exclusive. */
export type Span = [number, number];

/**
 * Splits the voiced part into `n` syllables: voiced runs first (short gaps
 * bridged, blips dropped), then the closest runs merged or the longest split
 * at its quietest point until there are `n`.
 */
export function syllableSpans(track: PitchTrack, n: number): Span[] {
	const { hz, rms } = track;
	let runs: Span[] = [];
	let start = -1;
	let gap = 0;
	for (let i = 0; i <= hz.length; i++) {
		const voiced = i < hz.length && hz[i] !== null;
		if (voiced) {
			if (start < 0) start = i;
			gap = 0;
		} else if (start >= 0 && (++gap > 4 || i === hz.length)) {
			runs.push([start, i - gap + 1]);
			start = -1;
			gap = 0;
		}
	}
	runs = runs.filter(([a, b]) => b - a >= 6);
	if (!runs.length || n < 1) return [];
	const len = ([x, y]: Span) => y - x;
	while (runs.length > n) {
		// A blip (breath, click, echo) goes before any two syllables are joined.
		const shortest = runs.reduce((k, r, i) => (len(r) < len(runs[k]) ? i : k), 0);
		if (len(runs[shortest]) < 12) {
			runs.splice(shortest, 1);
			continue;
		}
		let k = 0;
		for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1][0] - runs[i][1] < runs[k + 1][0] - runs[k][1]) k = i;
		runs.splice(k, 2, [runs[k][0], runs[k + 1][1]]);
	}
	const loud = Math.max(...rms) || 1;
	while (runs.length < n) {
		const k = runs.reduce((m, r, i) => (len(r) > len(runs[m]) ? i : m), 0);
		const [a, b] = runs[k];
		const L = b - a;
		if (L < 12) break;
		// Cut where it is quietest (or briefly unvoiced), not far from an even split.
		const target = a + L / (n - runs.length + 1);
		let cut = -1;
		let best = Infinity;
		for (let i = Math.round(a + L * 0.15); i <= Math.round(b - L * 0.15); i++) {
			const cost = rms[i] / loud - (hz[i] === null ? 0.25 : 0) + (0.3 * Math.abs(i - target)) / L;
			if (cost < best) [best, cut] = [cost, i];
		}
		runs.splice(k, 1, [a, cut], [cut, b]);
	}
	return runs;
}

/**
 * The voiced pitch of one syllable, gaps filled in, onset and tail trimmed,
 * lightly smoothed. A syllable with another after it loses more of its tail:
 * that is where the voice already glides toward the next tone.
 */
export function contour(st: (number | null)[], [a, b]: Span, last = true): number[] {
	const raw = st.slice(a, b);
	const head = Math.floor(raw.length * 0.12);
	const tail = Math.floor(raw.length * (last ? 0.08 : TAIL_TRIM));
	const core = raw.slice(head, raw.length - tail);
	const known = core.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
	if (known.length < 3) return [];
	const filled: number[] = [];
	for (let i = known[0][0]; i <= known[known.length - 1][0]; i++) {
		const after = known.findIndex(([j]) => j >= i);
		const [j1, v1] = known[after];
		if (j1 === i || after === 0) filled.push(v1);
		else {
			const [j0, v0] = known[after - 1];
			filled.push(v0 + ((v1 - v0) * (i - j0)) / (j1 - j0));
		}
	}
	return filled.map((_, i) => {
		const w = filled.slice(Math.max(0, i - 1), i + 2);
		return w.reduce((s, v) => s + v, 0) / w.length;
	});
}

export interface Shape {
	start: number;
	end: number;
	low: number;
	/** Where the lowest point falls, 0–1. */
	lowAt: number;
	mean: number;
}

export function shapeOf(c: number[]): Shape {
	const q = Math.max(1, Math.round(c.length / 4));
	const avg = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
	let k = 0;
	for (let i = 1; i < c.length; i++) if (c[i] < c[k]) k = i;
	return { start: avg(c.slice(0, q)), end: avg(c.slice(-q)), low: c[k], lowAt: k / Math.max(1, c.length - 1), mean: avg(c) };
}

/**
 * The tone a syllable's shape sounds like. `inWord` says the semitone scale
 * is shared with other syllables, so a low syllable can be read as a 3rd
 * tone; alone, only the shape counts. `last`: the word's final syllable,
 * where a 3rd is usually said low and level rather than dipping.
 */
export function classifyTone(c: number[], inWord = false, last = true): 1 | 2 | 3 | 4 | null {
	if (c.length < 3) return null;
	const s = shapeOf(c);
	const dip = Math.min(s.start, s.end) - s.low;
	if (dip > 1.2 && s.lowAt > 0.2 && s.lowAt < 0.85 && s.end - s.low > 1.2) return 3;
	const delta = s.end - s.start;
	if (delta > 1.8) return 2;
	if (delta < (inWord ? -FALL_IN_WORD : -FALL_ALONE)) {
		if (inWord && !last && s.start < -1 && delta > -5) return 3; // a fall that starts low: a half 3rd
		return 4;
	}
	if (inWord && s.mean < (last ? -LOW_LAST : -2)) return 3;
	return 1;
}

export interface Unit {
	/** The hanzi this syllable covers (erhua 儿 joins the one before). */
	label: string;
	/** Numbered pinyin, as written. */
	syllable: string;
	/** Tone in the dictionary. */
	tone: number;
	/** Tone as said: after 3–3, 不 and 一 changes. */
	said: number;
}

/** A word's syllables with the tone changes spoken Mandarin makes. */
export function spokenUnits(hanzi: string, numbered: string): Unit[] {
	const chars = [...hanzi];
	const sylls = numbered.trim().split(/\s+/);
	const units: Unit[] = [];
	sylls.forEach((syl, i) => {
		const tone = Number(/([1-5])$/.exec(syl)?.[1] ?? 5);
		const label = chars[i] ?? '';
		if (/^r5?$/i.test(syl) && units.length) {
			units[units.length - 1].label += label;
			units[units.length - 1].syllable += 'r';
			return;
		}
		units.push({ label, syllable: syl, tone, said: tone });
	});
	for (let i = 0; i < units.length - 1; i++) {
		const next = units[i + 1].tone;
		if (units[i].tone === 3 && next === 3) units[i].said = 2;
		if (units[i].label === '不' && units[i].tone === 4 && next === 4) units[i].said = 2;
		if (units[i].label === '一' && units[i].tone === 1 && next !== 5) units[i].said = next === 4 ? 2 : 4;
	}
	return units;
}

export interface Verdict {
	unit: Unit;
	/** The tone the learner's pitch sounded like (null: not heard clearly). */
	heard: number | null;
	/** Null for a neutral tone: not judged. */
	ok: boolean | null;
	/** Semitone contour of this syllable, for drawing. */
	contour: number[];
}

/** Judge a recording of `units`. Lenient where speakers really vary: a non-final 3rd may be any low pitch. */
export function judge(track: PitchTrack, units: Unit[]): Verdict[] {
	const st = semitones(track.hz);
	const spans = syllableSpans(track, units.length);
	const inWord = units.length > 1;
	return units.map((unit, i) => {
		const last = i === units.length - 1;
		const c = spans[i] ? contour(st, spans[i], last) : [];
		const heard = classifyTone(c, inWord, last);
		let ok: boolean | null = unit.said === 5 ? null : heard === unit.said;
		if (!ok && ok !== null && unit.said === 3 && c.length) {
			const s = shapeOf(c);
			if (inWord && i < units.length - 1 && s.mean < -0.5 && s.end - s.start < 1.5) ok = true;
		}
		if (unit.said !== 5 && heard === null) ok = false;
		return { unit, heard, ok, contour: c };
	});
}

/** Textbook pitch (Chao 1–5) of each tone, as drawn behind the learner's line. A non-final 3rd is the half 3rd. */
export function chaoShape(tone: number, final = true): number[] {
	switch (tone) {
		case 1:
			return [5, 5];
		case 2:
			return [3, 4, 5];
		case 3:
			return final ? [2, 1, 1.5, 4] : [2, 1, 1];
		case 4:
			return [5, 3, 1];
		default:
			return [3, 2.6];
	}
}

/** Semitones (about ±6 around the median) onto the Chao 1–5 scale, so lines and bands share an axis. */
export const chao = (st: number): number => Math.max(0.6, Math.min(5.4, 3 + st / 2.6));
