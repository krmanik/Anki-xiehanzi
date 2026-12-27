/**
 * The script of a card finds a word's meaning on its own, without the site's code:
 * both are run here over every word, in every language, and must agree.
 */
import { createContext, runInContext } from 'node:vm';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cardLanguageMedia, languageJs } from './cardLanguages';
import { CARD_JS } from './contants';
import { CARD_FILES } from './cardFiles';
import { LANGUAGES, meaningOf, readingMeaning, type MeaningTable } from '../meanings';
import { cardTexts } from '../../../scripts/build-card-texts.mjs';

const json = <T>(path: string): T => JSON.parse(readFileSync(`static/data/${path}`, 'utf8'));

interface CardScript {
	xhzTexts: Record<string, { words: MeaningTable; card: Record<string, string> }>;
	soundOf(pinyin: string): string;
	readingMeaning(code: string, word: string, pinyin: string, lead: boolean): string;
	meaningOf(code: string, word: string, pinyin: string): string;
	deviceLanguage(): string;
	navigator: { languages: string[] };
}
const page = createContext({ navigator: { languages: ['en'] }, onComputer: false }) as never as CardScript;
(page as never as Record<string, unknown>).window = page;
runInContext(CARD_JS + languageJs(), page as never);

interface Entry {
	s: string;
	p: string;
	y: string;
	/** Left out where there is one. */
	r?: { p: string; y: string }[];
}
const entries = ['new-1', 'new-2', 'new-3', 'new-4', 'new-5', 'new-6', 'new-7-9', 'old-1', 'old-2', 'old-3', 'old-4', 'old-5', 'old-6'].flatMap((l) =>
	json<Entry[]>(`hsk/${l}.json`).map((e) => ({ s: e.s, r: e.r ?? [e] }))
);

describe('the meanings on a card', () => {
	it('knows the pinyin on it for the numbered pinyin of the files', () => {
		const wrong = entries.flatMap((e) => e.r).filter((r) => page.soundOf(r.y) !== page.soundOf(r.p));
		expect(wrong).toEqual([]);
		expect(['lánqiú', 'lán qiú', 'lan2 qiu2'].map(page.soundOf)).toEqual(['lanqiu22', 'lanqiu22', 'lanqiu22']);
		expect(page.soundOf('nǚ ér')).toBe(page.soundOf('nu:3 er2'));
		expect(page.soundOf('nǚ')).not.toBe(page.soundOf('nǔ'));
		expect(page.soundOf('de')).toBe(page.soundOf('de5'));
		expect(page.soundOf('Gāo míng')).not.toBe(page.soundOf('gao1 ming2'));
	});

	it.each(LANGUAGES.slice(1).map((l) => l.code))('are the site\'s, in %s', (code) => {
		const words = json<MeaningTable>(`meanings/${code}.json`);
		page.xhzTexts[code] = { words, card: {} };
		const wrong: string[] = [];
		for (const e of entries)
			for (const r of e.r) {
				const p = page.soundOf(r.y);
				for (const lead of [true, false])
					if (page.readingMeaning(code, e.s, p, lead) !== readingMeaning(words, code, e.s, r.p, lead)) wrong.push(`${e.s} ${r.p} ${lead}`);
				if (page.meaningOf(code, e.s, p) !== meaningOf(words, code, e.s, { pinyin: r.p })) wrong.push(`${e.s} ${r.p}`);
			}
		expect(wrong).toEqual([]);
	});
});

describe('the language a card starts in', () => {
	it.each([
		[['fr-CA', 'en'], 'fr'],
		[['zh-TW'], 'zh-Hant'],
		[['zh-Hant-HK'], 'zh-Hant'],
		[['zh-CN'], 'zh-Hans'],
		[['pl-PL', 'uk-UA'], 'uk'],
		[['pl-PL'], 'en'],
		[['en-GB', 'de'], 'en']
	])('%j is %s', (languages, code) => {
		page.navigator.languages = languages;
		expect(page.deviceLanguage()).toBe(code);
	});
});

describe('the files of a deck with languages', () => {
	it('are the current texts, under a name that changes with them', () => {
		const { files, module } = cardTexts();
		for (const [code, text] of Object.entries(files)) expect(readFileSync(`static/data/cards/${code}.json`, 'utf8') === text, `${code}: run npm run build:text`).toBe(true);
		expect(readFileSync('src/lib/dict/cardFiles.ts', 'utf8')).toBe(module);
		expect(Object.keys(CARD_FILES)).toEqual(LANGUAGES.slice(1).map((l) => l.code));
	});

	it('have every text of the card in every language', () => {
		const keys = LANGUAGES.slice(1).map((l) => Object.keys(json<object>(`cards/${l.code}.json`)).length);
		expect(new Set(keys).size).toBe(1);
		expect(keys[0]).toBeGreaterThan(300);
	});

	it('are on the site where the deck takes them from', () => {
		const media = cardLanguageMedia();
		expect(media).toHaveLength(36);
		for (const { name, path } of media) {
			expect(name).toMatch(/^_xhz-(words|card)-[a-zA-Z-]+-[0-9a-f]{8}\.json$/);
			expect(existsSync(`static/data/${path}`), path).toBe(true);
			expect(statSync(`static/data/${path}`).size).toBeGreaterThan(1000);
		}
	});
});
