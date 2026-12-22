/**
 * Which tone a syllable sounds like, by a very small neural net trained on
 * recorded words (`scripts/build-tone-model.mjs`). Pure: runs on the device.
 */
import { contour, semitones, syllableSpans, type PitchTrack, type Span, type Unit } from './pitch';
import net from './toneModel.json';

const POINTS = 12;
/** Its numbers: the contour's points, then: how long, how much of it had no pitch (a creaky 3rd), where in the word, its neighbours' pitch. */

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** One row of numbers per syllable of a word of `n`; null for a syllable that was not heard. */
export function toneFeatures(track: PitchTrack, n: number): (number[] | null)[] {
	const st = semitones(track.hz);
	const spans = syllableSpans(track, n);
	const floor = Math.max(0.004, Math.max(0, ...track.rms) * 0.06);
	const curves = spans.map((s, i) => contour(st, s, i === spans.length - 1));
	return Array.from({ length: n }, (_, i) => {
		const c = curves[i];
		if (!c || c.length < 4) return null;
		const [a, b] = spans[i] as Span;
		// A 3rd often creaks: sound without a pitch, inside or right after the voiced part.
		const end = Math.min(spans[i + 1]?.[0] ?? track.hz.length, b + 25);
		let creak = 0;
		for (let k = a; k < end; k++) if (track.hz[k] === null && track.rms[k] > floor) creak++;
		const line = Array.from({ length: POINTS }, (_, k) => {
			const x = (k / (POINTS - 1)) * (c.length - 1);
			const j = Math.floor(x);
			return c[j] + ((c[j + 1] ?? c[j]) - c[j]) * (x - j);
		});
		return [...line, c.length / 20, creak / 10, n === 1 ? 1 : 0, i === n - 1 ? 1 : 0, i ? mean(curves[i - 1]) : 0, curves[i + 1] ? mean(curves[i + 1]) : 0, line[POINTS - 1] - line[0]];
	});
}

/** The four tones' likelihoods for one row of features. */
export function toneShares(x: number[]): number[] {
	const { mu, sd, w1, b1, w2, b2 } = net;
	const h = b1.map((b, j) => Math.tanh(x.reduce((s, v, k) => s + ((v - mu[k]) / sd[k]) * w1[j * x.length + k], b)));
	const o = b2.map((b, j) => h.reduce((s, v, k) => s + v * w2[j * h.length + k], b));
	const top = Math.max(...o);
	const e = o.map((v) => Math.exp(v - top));
	const sum = e.reduce((a, b) => a + b, 0);
	return e.map((v) => v / sum);
}

/** Below this the tone was not said. Measured on words it never trained on: 3% of right tones refused, 5% of wrong ones passed. */
const PASS = 0.2;

export interface Heard {
	unit: Unit;
	/** The tone it sounded like; null when the syllable was not heard. */
	tone: number | null;
	/** Null for a neutral tone: not judged. */
	ok: boolean | null;
	/** Semitones around the voice's median, for drawing. */
	contour: number[];
}
/** Listens to a recording of `units`. */
export function hearTones(track: PitchTrack, units: Unit[]): Heard[] {
	const rows = toneFeatures(track, units.length);
	const st = semitones(track.hz);
	const spans = syllableSpans(track, units.length);
	return units.map((unit, i) => {
		const row = rows[i];
		if (!row) return { unit, tone: null, ok: unit.said === 5 ? null : false, contour: [] };
		const p = toneShares(row);
		const best = p.indexOf(Math.max(...p)) + 1;
		const ok = unit.said === 5 ? null : p[unit.said - 1] >= PASS;
		return { unit, tone: ok ? unit.said : best, ok, contour: contour(st, spans[i], i === units.length - 1) };
	});
}
