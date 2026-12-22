import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chart, INITIALS, nextWord, pattern, printed, toneWords } from './sounds';
import { parseTopics } from './types';

const index = JSON.parse(readFileSync('static/data/audio/syllables.json', 'utf8')).syllables;
const words = parseTopics(JSON.parse(readFileSync('static/data/learn/topics.json', 'utf8'))).flatMap((c) => c.topics.flatMap((t) => t.words));

describe('pinyin chart', () => {
	const c = chart(index);
	it('puts each syllable under its initial once', () => {
		expect([...c.keys()]).toEqual([...INITIALS]);
		const all = [...c.values()].flat().map((s) => s.syl);
		expect(all.length).toBeGreaterThan(390);
		expect(new Set(all).size).toBe(all.length);
		expect(c.get('zh')!.every((s) => s.syl.startsWith('zh'))).toBe(true);
		expect(c.get('z')!.some((s) => s.syl.startsWith('zh'))).toBe(false);
		expect(c.get('')!.map((s) => s.syl)).toContain('yuan');
	});
	it('prints ü', () => expect(printed('lv')).toBe('lü'));
});

describe('tone words', () => {
	it('keeps words said as written', () => {
		const two = toneWords(words, 2);
		expect(two.length).toBeGreaterThan(1500);
		expect(two.map((w) => w.s)).not.toContain('你好');
		// 4 first tones × 5 second (with neutral), without 3–3.
		expect(new Set(two.map(pattern)).size).toBe(19);
		expect(new Set(toneWords(words, 1).map(pattern))).toEqual(new Set(['1', '2', '3', '4']));
	});
	it('asks missed patterns more often and never repeats a word at once', () => {
		const one = toneWords(words, 1);
		const stats = { '1': [20, 20], '2': [0, 20], '3': [20, 20], '4': [20, 20] } as Record<string, [number, number]>;
		let n = 0;
		for (let i = 0; i < 400; i++) if (pattern(nextWord(one, stats, undefined)) === '2') n++;
		expect(n).toBeGreaterThan(170);
		for (let i = 0; i < 50; i++) expect(nextWord(one.slice(0, 2), {}, one[0].s).s).toBe(one[1].s);
	});
});
