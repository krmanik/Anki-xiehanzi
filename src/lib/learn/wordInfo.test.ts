import { describe, expect, it } from 'vitest';
import { frequencyChip, measurePhrase, measureWord, posChips, senses } from './wordInfo';

describe('wordInfo', () => {
	it('maps list parts of speech to one coloured chip per label', () => {
		expect(posChips(['Verbal Noun', 'Verb', 'Noun'])).toEqual([
			{ label: 'Verb', family: 'verb' },
			{ label: 'Noun', family: 'noun' }
		]);
		expect(posChips(['名'])).toEqual([{ label: 'Noun', family: 'noun' }]);
		expect(posChips(['Unknown thing'])).toEqual([]);
		expect(posChips(undefined)).toEqual([]);
	});
	it('bands the frequency rank', () => {
		expect(frequencyChip(930)).toBe('Top 1k');
		expect(frequencyChip(12)).toBe('Top 100');
		expect(frequencyChip(50_000)).toBe('');
		expect(frequencyChip(undefined)).toBe('');
	});
	it('reads a measure word simplified-first with tone marks', () => {
		expect(measureWord('個|个[ge4]')).toEqual({ s: '个', y: 'gè' });
		expect(measureWord('位[wei4]')).toEqual({ s: '位', y: 'wèi' });
		expect(measureWord('junk')).toBeNull();
	});
	it('cleans a CEDICT definition into plain senses', () => {
		expect(senses('to thank; thanks; Thanks')).toEqual(['to thank', 'thanks']);
		expect(senses('(bound form) bull\'s-eye; target; CL:個|个[ge4]; also pr. [di4]')).toEqual(["bull's-eye", 'target']);
		expect(senses('one made of leather 皮革的[pi2 ge2 de5] or 跑堂兒的|跑堂儿的[pao3 tang2 r5 de5]')).toEqual(['one made of leather 皮革的 or 跑堂儿的']);
	});
	it('puts a measure word to use for nouns only', () => {
		expect(measurePhrase('个', '人', ['Noun'])).toBe('一个人');
		expect(measurePhrase('个', '跑', ['Verb'])).toBe('');
	});
});

import { glossOverlap, meaningOptions, pickWords } from './quiz';

describe('fair choices', () => {
	const w = (s: string, m: string) => ({ s, m, y: '', p: '', level: '1' });
	it('spots glosses that could pass for each other', () => {
		expect(glossOverlap('child; children', 'children')).toBe(true);
		expect(glossOverlap('to call; to be named', 'to be; is')).toBe(false);
	});
	it('keeps two same-meaning words out of one match round', () => {
		const scope = [w('孩子', 'child; children'), w('小朋友', 'children'), w('猫', 'cat'), w('狗', 'dog')];
		for (let k = 0; k < 20; k++) {
			const round = pickWords('match', scope, {}).slice(0, 3);
			expect(round.some((x) => x.s === '孩子') && round.some((x) => x.s === '小朋友')).toBe(false);
		}
	});
	it('never offers a same-meaning distractor', () => {
		const pool = [w('孩子', 'child; children'), w('小朋友', 'children'), w('猫', 'cat'), w('狗', 'dog'), w('鱼', 'fish')];
		for (let k = 0; k < 20; k++) expect(meaningOptions(pool[0], pool)).not.toContain('children');
	});
});
