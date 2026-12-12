import { describe, expect, it } from 'vitest';
import { classifyTone, judge, pitchTrack, spokenUnits, syllableSpans, yin } from './pitch';

const RATE = 48_000;

/** A voice-like tone (a few harmonics) whose pitch follows `hz(t)` for t in 0–1, with fade in/out. */
function voice(hz: (t: number) => number, seconds = 0.4): Float32Array {
	const n = Math.round(RATE * seconds);
	const out = new Float32Array(n);
	let phase = 0;
	for (let i = 0; i < n; i++) {
		const t = i / n;
		phase += (2 * Math.PI * hz(t)) / RATE;
		const env = Math.min(1, i / (RATE * 0.02), (n - i) / (RATE * 0.02));
		out[i] = env * 0.3 * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase));
	}
	return out;
}

const silence = (s: number) => new Float32Array(Math.round(RATE * s));
function join(...parts: Float32Array[]): Float32Array {
	const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
}
const lerp = (a: number, b: number) => (t: number) => a + (b - a) * t;
const T1 = () => 220;
const T2 = lerp(170, 250);
const T3 = (t: number) => (t < 0.55 ? 185 - 45 * (t / 0.55) : 140 + 70 * ((t - 0.55) / 0.45));
const T4 = lerp(290, 160);

describe('pitch', () => {
	it('finds the pitch of a steady voice', () => {
		const x = voice(() => 200, 0.1).subarray(0, 640 * 3);
		const f = yin(x.filter((_, i) => i % 3 === 0), 16_000)!;
		expect(f).toBeGreaterThan(195);
		expect(f).toBeLessThan(205);
	});
	it('reads each of the four tones from its shape', () => {
		for (const [tone, f] of [[1, T1], [2, T2], [3, T3], [4, T4]] as const) {
			const v = judge(pitchTrack(join(silence(0.1), voice(f), silence(0.1)), RATE), [{ label: 'x', syllable: 'x', tone, said: tone }]);
			expect(v[0].heard, `tone ${tone}`).toBe(tone);
			expect(v[0].ok).toBe(true);
		}
	});
	it('works for a low and a high voice alike', () => {
		const low = (t: number) => T4(t) / 2;
		const v = judge(pitchTrack(voice(low), RATE), [{ label: 'x', syllable: 'x', tone: 4, said: 4 }]);
		expect(v[0].heard).toBe(4);
	});
	it('splits a word into its syllables, with or without a pause', () => {
		const gap = pitchTrack(join(voice(T2, 0.3), silence(0.08), voice(T3, 0.4)), RATE);
		expect(syllableSpans(gap, 2)).toHaveLength(2);
		const joined = pitchTrack(join(voice(T1, 0.3), voice(T4, 0.3)), RATE);
		expect(syllableSpans(joined, 2)).toHaveLength(2);
	});
	it('judges 你好 said with the 3–3 change as right, and said flat as wrong', () => {
		const units = spokenUnits('你好', 'ni3 hao3');
		const good = judge(pitchTrack(join(voice(T2, 0.3), silence(0.06), voice(T3, 0.45)), RATE), units);
		expect(good.map((v) => v.ok)).toEqual([true, true]);
		const flat = judge(pitchTrack(join(voice(T1, 0.3), silence(0.06), voice(T1, 0.4)), RATE), units);
		expect(flat[0].ok).toBe(false);
	});
	it('does not judge neutral tones', () => {
		const v = judge(pitchTrack(join(voice(T4, 0.3), silence(0.06), voice(T1, 0.2)), RATE), spokenUnits('谢谢', 'xie4 xie5'));
		expect(v.map((x) => x.ok)).toEqual([true, null]);
	});
	it('hears nothing in silence', () => {
		const v = judge(pitchTrack(silence(0.5), RATE), spokenUnits('好', 'hao3'));
		expect(v[0]).toMatchObject({ heard: null, ok: false });
	});
	it('classifies plain contours', () => {
		expect(classifyTone([0, 0.2, 0, -0.1, 0])).toBe(1);
		expect(classifyTone([-2, -1, 0, 1, 2])).toBe(2);
		expect(classifyTone([0, -2, -3, -1, 1])).toBe(3);
		expect(classifyTone([3, 1, -1, -3, -5])).toBe(4);
		expect(classifyTone([-3, -3.2, -3, -3.4], true)).toBe(3);
	});
});

describe('tone changes', () => {
	const said = (h: string, p: string) => spokenUnits(h, p).map((u) => u.said);
	it('3–3 becomes 2–3, and a run of 3rds rises until the last', () => {
		expect(said('你好', 'ni3 hao3')).toEqual([2, 3]);
		expect(said('展览馆', 'zhan3 lan3 guan3')).toEqual([2, 2, 3]);
	});
	it('不 rises before a 4th tone only', () => {
		expect(said('不要', 'bu4 yao4')).toEqual([2, 4]);
		expect(said('不好', 'bu4 hao3')).toEqual([4, 3]);
		expect(said('步行', 'bu4 xing2')).toEqual([4, 2]);
	});
	it('一 is 2nd before a 4th, 4th before others, 1st alone', () => {
		expect(said('一半', 'yi1 ban4')).toEqual([2, 4]);
		expect(said('一些', 'yi1 xie1')).toEqual([4, 1]);
		expect(said('一', 'yi1')).toEqual([1]);
		expect(said('衣服', 'yi1 fu5')).toEqual([1, 5]);
	});
	it('erhua joins the syllable before', () => {
		const u = spokenUnits('一点儿', 'yi1 dian3 r5');
		expect(u.map((x) => x.label)).toEqual(['一', '点儿']);
		expect(u.map((x) => x.said)).toEqual([4, 3]);
	});
});
