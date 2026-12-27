import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { useTexts } from '../tr';
import { drill, isAnswer, patternOf, pieces, pointId, sentenceOf, type GrammarPoint } from './grammar';

const points: GrammarPoint[] = JSON.parse(readFileSync('static/data/learn/grammar.json', 'utf8'));

describe('grammar data', () => {
	it('has every level, no point twice, and at least three sentences each', () => {
		expect([...new Set(points.map((p) => p.level))]).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(new Set(points.map(pointId)).size).toBe(points.length);
		for (const p of points) expect(p.examples.length, p.pattern).toBeGreaterThanOrEqual(3);
	});
	it('names the slots of a pattern in the reader\'s language', () => {
		const p = points.find((x) => x.pattern === 'place + verb + 着 + thing')!;
		expect(patternOf(p)).toBe(p.pattern);
		useTexts(() => ({ code: 'de', words: { 'place^slot': 'Ort', 'verb^slot': 'Verb', 'thing^slot': 'Sache' } }));
		expect(patternOf(p)).toBe('Ort + Verb + 着 + Sache');
		useTexts(() => ({ code: 'en', words: {} }));
	});
	it('marks the pattern inside each sentence', () => {
		for (const p of points)
			for (const e of p.examples) {
				const cut = pieces(e);
				expect(cut.join(''), p.pattern).toBe(sentenceOf(e));
				expect(cut.filter((_, i) => i % 2), sentenceOf(e)).toEqual(e.gap);
				expect(e.gap.length, sentenceOf(e)).toBeGreaterThan(0);
			}
	});
	it('takes every sentence from the sentence database', () => {
		// The builder only reads the database; here only its shape is checked.
		for (const p of points) for (const e of p.examples) expect(sentenceOf(e)).toMatch(/^[\p{Script=Han}，、。？！：；]+$/u);
	});
});

describe('drill', () => {
	it('asks each sentence of one point once, the right answer always among the choices', () => {
		for (const p of points) {
			const qs = drill([p], points, p.examples.length);
			expect(qs.length, p.pattern).toBeGreaterThanOrEqual(3);
			expect(new Set(qs.map((q) => sentenceOf(q.e))).size).toBe(qs.length);
			for (const q of qs) {
				if (q.kind === 'gap') expect(q.options.filter((o) => isAnswer(q, o))).toHaveLength(1);
				else expect([...q.options].sort().join('')).toBe(q.e.t.map((t) => t.replace(/[，。？！、：；]/g, '')).sort().join(''));
			}
		}
	});
	it('judges an order by its words, not its punctuation', () => {
		const q = drill(points.filter((p) => p.level === '1'), points, 10).find((x) => x.kind === 'order')!;
		expect(isAnswer(q, q.e.t.join(''))).toBe(true);
		expect(isAnswer(q, [...q.e.t].reverse().join(''))).toBe(false);
	});
	it('mixes points in a level round', () => {
		const qs = drill(points.filter((p) => p.level === '2'), points, 10);
		expect(qs).toHaveLength(10);
		expect(new Set(qs.map((q) => q.point)).size).toBe(10);
	});
});
