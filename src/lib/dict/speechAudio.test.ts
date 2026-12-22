import { describe, expect, it } from 'vitest';
import { clauses, toWav, trimSilence } from './speechAudio';

describe('where the voice pauses', () => {
	const said = (t: string) => clauses(t).map((c) => c.text);
	it('pauses longer the stronger the mark', () => {
		const [list, comma, semi, end] = clauses('我买了苹果、两斤香蕉，还有牛奶；他没有买。').map((c) => c.pause);
		expect(list).toBeLessThan(comma);
		expect(comma).toBeLessThan(semi);
		expect(semi).toBeLessThan(end);
	});
	it('makes one pause of several marks, and drops the silent ones', () => {
		expect(said('“你说什么？！”他问我……')).toEqual(['你说什么？', '他问我…']);
	});
	it('keeps numbers whole', () => expect(said('一共3.5公斤，1,000块，8:30见。')).toEqual(['一共3.5公斤，', '1,000块，', '8:30见。']));
	it('says a very short piece with the next one', () => expect(said('好，我们走吧。')).toEqual(['好，我们走吧。']));
	it('has nothing to say for marks alone', () => expect(clauses('……。')).toEqual([]));
});

describe('the sound', () => {
	const tone = (n: number, a: number) => Float32Array.from({ length: n }, (_, i) => a * Math.sin(i / 3));
	it('cuts the silence at both ends and starts from zero', () => {
		const pcm = new Float32Array(30000);
		pcm.set(tone(10000, 0.5), 10000);
		const out = trimSilence(pcm, 20000);
		expect(out.length).toBeGreaterThan(10000);
		expect(out.length).toBeLessThan(12000);
		expect(out[0]).toBeCloseTo(0);
		expect(trimSilence(new Float32Array(500), 20000).length).toBe(0);
	});
	it('brings a quiet and a loud sentence to one level, with the pause in the length', () => {
		const top = (a: number) => {
			const wav = toWav([{ pcm: tone(4000, a), pause: 500 }], 8000);
			expect(wav.byteLength).toBe(44 + (4000 + 4000) * 2);
			return new Int16Array(wav, 44).reduce((m, s) => Math.max(m, s), 0);
		};
		expect(Math.abs(top(0.05) - top(0.9))).toBeLessThan(40);
	});
});
