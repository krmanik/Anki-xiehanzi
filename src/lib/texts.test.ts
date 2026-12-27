import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { textKeys } from '../../scripts/text-keys.mjs';
import { LANGUAGES } from './meanings';
import { counted, fill, msg, plain, runs, tr, trn, useTexts, type TextTable } from './tr';

const others = LANGUAGES.filter((l) => l.code !== 'en');
const tableOf = (code: string): TextTable => JSON.parse(readFileSync(`static/data/text/${code}.json`, 'utf8'));
const speak = (code: string, words: TextTable) => useTexts(() => ({ code, words }));
afterEach(() => speak('en', {}));

describe('static/data/text', () => {
	const asked = [...textKeys(process.cwd()).keys()].sort();

	// A text that is new or reworded: add its row in data/languages, then npm run build:text.
	it.each(others.map((l) => [l.code]))('%s has every text of the site, and no other', (code) => {
		expect(Object.keys(tableOf(code)).sort()).toEqual(asked);
	});
	it('never shows how a sheet is written', () => {
		for (const { code } of others) for (const [english, text] of Object.entries(tableOf(code))) if (!english.includes('~')) expect(text, `${code}: ${english}`).not.toMatch(/[~^|]/);
	});
});

describe('tr', () => {
	it('is English without a table, and where a text has no row', () => {
		expect(tr('Word list')).toBe('Word list');
		speak('de', {});
		expect(tr('Word list')).toBe('Word list');
	});
	it('leaves out what tells two uses apart', () => {
		expect(tr('Clear^card')).toBe('Clear');
		expect(plain('dead ^ end')).toBe('dead ^ end');
		speak('de', { 'Clear^card': 'Einfach', Clear: 'Leeren' });
		expect([tr('Clear^card'), tr('Clear')]).toEqual(['Einfach', 'Leeren']);
	});
	it('does not find what every object has', () => {
		speak('de', {});
		expect(tr('constructor')).toBe('constructor');
	});
	it('fills the holes and writes numbers as the language does', () => {
		expect(fill('{n} of {all}, {who}', { n: 3, all: 11000 }, 'de')).toBe('3 of 11.000, {who}');
		// Arabic too: the digits are the ones the rest of the page uses.
		expect(fill('{n}', { n: 12 }, 'ar')).toBe('12');
		expect(runs('Read {link} first')).toEqual(['Read ', { hole: 'link' }, ' first']);
	});
	it('gives a marked text back', () => expect(msg('Path')).toBe('Path'));
});

describe('trn', () => {
	it('counts in English', () => {
		expect([0, 1, 2].map((n) => trn(n, '{n} word', '{n} words'))).toEqual(['0 words', '1 word', '2 words']);
	});
	it('counts as each language does', () => {
		speak('ru', { '{n} word~{n} words': '{n} слово~{n} слова~{n} слов' });
		expect([1, 3, 5, 21].map((n) => trn(n, '{n} word', '{n} words'))).toEqual(['1 слово', '3 слова', '5 слов', '21 слово']);
		expect([1, 2, 5, 30].map((n) => counted('a~b~c~d', n, 'ar'))).toEqual(['a', 'b', 'c', 'd']);
		expect(counted('{n} 个词', 1, 'zh-Hans')).toBe('{n} 个词');
		// Spanish and French have a third form for a million, which no sheet writes.
		expect(counted('a~b', 1_000_000, 'es')).toBe('b');
	});
});
