import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { HskEntry } from './hsk';
import { LANGUAGES, meaningOf, parseLanguage, readingMeaning, splitMeanings, type MeaningTable } from './meanings';

const json = (path: string) => JSON.parse(readFileSync(`static/data/${path}`, 'utf8'));
const others = LANGUAGES.filter((l) => l.code !== 'en');
const tables = new Map<string, MeaningTable>(others.map((l) => [l.code, json(`meanings/${l.code}.json`)]));
const de = tables.get('de')!;

describe('the languages', () => {
	it('are English and the eighteen of the app, each with a flag', () => {
		expect(LANGUAGES).toHaveLength(19);
		for (const l of LANGUAGES) expect(existsSync(`static/img/flags/${l.flag}.svg`), l.en).toBe(true);
	});
	it('reads a stored choice, and English for anything else', () => {
		expect(parseLanguage('vi').own).toBe('Tiếng Việt');
		for (const raw of [null, undefined, '', 'xx']) expect(parseLanguage(raw).code).toBe('en');
	});
});

describe('the files', () => {
	it.each(others.map((l) => [l.code]))('%s has every word of the New HSK, at its level', (code) => {
		const table = tables.get(code)!;
		for (const level of ['1', '2', '3', '4', '5', '6', '7-9']) {
			for (const e of json(`hsk/new-${level}.json`) as HskEntry[]) {
				const hit = table[e.s];
				if (typeof hit !== 'string') expect(hit?.some((r) => r[0].split(',').includes(level)), `${e.s} at ${level}`).toBe(true);
				expect(meaningOf(table, code, e.s, { level, pinyin: e.p }), e.s).not.toBe('');
			}
		}
	});
	it('list the same words', () => {
		const words = Object.keys(de);
		for (const [code, table] of tables) expect(Object.keys(table), code).toEqual(words);
	});
});

describe('meaningOf', () => {
	it('tells the two words written 长 and 还 apart', () => {
		expect(meaningOf(de, 'de', '长', { level: '2', pinyin: 'chang2' })).toBe('lang');
		expect(meaningOf(de, 'de', '长', { level: '3', pinyin: 'zhang3' })).toBe('wachsen');
		expect(meaningOf(de, 'de', '还', { pinyin: 'huan2' })).toBe('zurückgeben');
	});
	it('keeps to the reading a list prints: 得 at HSK 3 is děi, not dé', () => {
		expect(meaningOf(de, 'de', '得', { level: '3', pinyin: 'dei3' })).toBe('müssen');
	});
	it('gives all of them when nothing says which', () => {
		expect(splitMeanings(meaningOf(de, 'de', '长'))).toEqual(expect.arrayContaining(['lang', 'wachsen']));
	});
	it('is empty for a word without a text, and for names an object has anyway', () => {
		for (const w of ['凹凸不平', 'constructor', '']) expect(meaningOf(de, 'de', w)).toBe('');
	});
});

describe('a character taught in one narrow use', () => {
	it('is that at its level and what it means on its own elsewhere: 白 is not "in vain" in the old HSK 2', () => {
		expect(meaningOf(de, 'de', '白', { level: '5', pinyin: 'bai2' })).toBe('umsonst, vergeblich');
		expect(meaningOf(de, 'de', '白', { pinyin: 'bai2' })).toBe('weiß');
		expect(readingMeaning(de, 'de', '白', 'bai2', true)).toBe('weiß');
		expect(readingMeaning(de, 'de', '子', 'zi3', true)).toMatch(/^Kind/);
	});
	it('is what it means on its own at a level that lists it and teaches nothing new', () => {
		expect(meaningOf(de, 'de', '多', { level: '1', pinyin: 'duo1' })).toMatch(/^wie/);
		expect(meaningOf(de, 'de', '多', { level: '2', pinyin: 'duo1' })).toMatch(/^viel/);
	});
});

describe('readingMeaning', () => {
	it('says nothing for a reading it has no text for', () => {
		expect(readingMeaning(de, 'de', '还', 'hai2', true)).toBe('auch noch, außerdem');
		expect(readingMeaning(de, 'de', '还', 'xuan2', false)).toBe('');
	});
	it('puts a text without a reading under the first', () => {
		expect(readingMeaning(de, 'de', '朋友', 'peng2 you5', true)).toBe('Freund');
		expect(readingMeaning(de, 'de', '朋友', 'x', false)).toBe('');
	});
});

describe('splitMeanings', () => {
	it('leaves what stands in brackets whole', () => {
		expect(splitMeanings('verbringen, feiern; (Besitz: von; -s); vorbeigehen')).toEqual(['verbringen, feiern', '(Besitz: von; -s)', 'vorbeigehen']);
		expect(splitMeanings('拿到；赢')).toEqual(['拿到', '赢']);
	});
});
