import { describe, expect, it, vi } from 'vitest';

vi.mock('@kingdanx/edge-tts-browser', () => ({ default: class {} }));
vi.mock('jieba-wasm', () => ({ default: async () => {}, cut: () => [] }));

import { plainDefinitions, plainMeaning, withOwn, type CardTexts } from './cardLanguage';
import { carriedMeaning, defaultCardMeaning, ENGLISH_CARDS, meaningLabel, parseCardMeaning, type CardMeaning } from './cardMeaning';
import { DEFAULT_TEMPLATE } from './deckTemplate';
import { LANGUAGES, type MeaningTable } from './meanings';
import { buildNoteFields, type Word } from './noteFields';

const site = (code: string) => LANGUAGES.find((l) => l.code === code)!;
const french: CardTexts = {
	code: 'fr',
	meanings: {
		学习: 'apprendre, étudier',
		长: [
			['2', 'chang2', 'long'],
			['3', 'zhang3', 'grandir ; aîné']
		],
		白: [
			['2', 'bai2', 'en vain', 1],
			['', 'bai2', 'blanc']
		],
		学: 'étudier',
		女: [['1', 'nu:3', 'femme']]
	} as MeaningTable,
	site: { Verb: 'Verbe' }
};
const fr = (show: CardMeaning['show']): CardMeaning => ({ language: 'fr', show });

function word(simplified: string, readings: [syllable: string, definition: string][], extra: Partial<Word> = {}): Word {
	const r = readings.map(([syllable, definition]) => ({ syllable, pinyin: syllable, pinyinPlain: syllable, zhuyin: '', definition }));
	return {
		Simplified: simplified,
		Traditional: simplified,
		Pinyin: r.map((x) => x.pinyin).join(', '),
		Zhuyin: r.map((x) => x.zhuyin).join(', '),
		Definitions: r.map((x) => x.definition).join(' │ '),
		Syllable: r.map((x) => x.syllable).join(', '),
		SimpleMeaning: 'to study',
		commonMeaning: '',
		pos: ['v'],
		dominantPos: 'v',
		classifiers: [],
		level: null,
		rank: null,
		readings: r,
		breakdown: [],
		...extra
	};
}
const learn = word('学习', [['xue2 xi2', 'to learn; to study']], {
	breakdown: [
		{ character: '学', pinyin: 'xué', definition: 'to learn', radical: '', decomposition: '' },
		{ character: '习', pinyin: 'xí', definition: 'to practice', radical: '', decomposition: '' }
	]
});
const long = word('长', [
	['zhang3', 'chief; to grow'],
	['chang2', 'length; long; CL:条|条[tiao2]']
], { listSyllable: 'cháng' });
const fields = (w: Word, show: CardMeaning['show'], opts = {}) =>
	buildNoteFields(withOwn([w], french, fr(show))[0], DEFAULT_TEMPLATE, [], opts);

describe('the choice', () => {
	it('starts in English, or in the language of the site with English', () => {
		expect(defaultCardMeaning(site('en'))).toEqual(ENGLISH_CARDS);
		expect(defaultCardMeaning(site('fr'))).toEqual(fr('both'));
	});
	it('reads as one label', () => {
		expect([meaningLabel(ENGLISH_CARDS), meaningLabel(fr('en')), meaningLabel(fr('own')), meaningLabel(fr('both'))]).toEqual([
			'English',
			'English',
			'Français',
			'Français + English'
		]);
	});
	it('is read back from storage, and nothing else is', () => {
		expect(parseCardMeaning(fr('own'))).toEqual(fr('own'));
		expect(parseCardMeaning({ language: 'en', show: 'both' })).toEqual(ENGLISH_CARDS);
		for (const bad of [undefined, null, 'fr', { language: 'xx', show: 'own' }, { language: 'fr', show: 'yes' }])
			expect(parseCardMeaning(bad)).toBeUndefined();
	});
	it('goes on to the next deck, unless the site has changed its language', () => {
		expect(carriedMeaning(fr('own'), site('fr'))).toEqual(fr('own'));
		expect(carriedMeaning(fr('own'), site('en'))).toEqual(fr('own'));
		expect(carriedMeaning(fr('own'), site('de'))).toBeUndefined();
		expect(carriedMeaning(ENGLISH_CARDS, site('fr'))).toBeUndefined();
		expect(carriedMeaning(undefined, site('fr'))).toBeUndefined();
	});
});

describe('withOwn', () => {
	it('leaves the words alone in English, and until the right texts are in', () => {
		const words = [learn];
		expect(withOwn(words, french, fr('en'))).toBe(words);
		expect(withOwn(words, null, fr('own'))).toBe(words);
		expect(withOwn(words, french, { language: 'de', show: 'own' })).toBe(words);
	});
	it('keeps a word the language has no text for in English', () => {
		const other = word('噪点', [['zao4 dian3', 'image noise']]);
		expect(withOwn([other], french, fr('own'))[0]).toBe(other);
	});
	it('gives every reading its own meaning, and leads with the reading of the card', () => {
		const { own } = withOwn([long], french, fr('own'))[0];
		expect(own).toMatchObject({ simple: 'long', readings: ['grandir ; aîné', 'long'] });
	});
	it('says what a character means on its own, not the one use a course teaches', () => {
		expect(withOwn([word('白', [['bai2', 'white; in vain']])], french, fr('own'))[0].own?.simple).toBe('blanc');
	});
	it('finds readings with ü however they are spelled', () => {
		expect(withOwn([word('女', [['nv3', 'female']])], french, fr('own'))[0].own?.simple).toBe('femme');
	});
});

describe('the fields of a card', () => {
	it('replaces English by the language', () => {
		const f = fields(learn, 'own', { keepCommonMeaning: true });
		expect(f.SimpleMeaning).toContain('<div class="simple-content" lang="fr">apprendre, étudier</div>');
		expect(f.Definitions).toContain('<div class="meaning" lang="fr">apprendre, étudier</div>');
		expect(f.Definitions + f.SimpleMeaning).not.toMatch(/to learn|to study/);
		expect(f.PartOfSpeech).toContain('>Verbe<');
	});
	it('prints English under it when both are asked for', () => {
		const f = fields(learn, 'both');
		expect(f.Definitions.indexOf('apprendre')).toBeLessThan(f.Definitions.indexOf('to learn'));
		expect(f.SimpleMeaning.indexOf('apprendre')).toBeLessThan(f.SimpleMeaning.indexOf('to study'));
		expect(f.Definitions).toContain('lang="en"');
	});
	it('leaves out a common meaning that only repeats the definitions beside it', () => {
		expect(fields(learn, 'own').SimpleMeaning).toBe('');
		expect(fields(long, 'own').SimpleMeaning).toContain('long');
	});
	it('says a word once that is the same in both', () => {
		const f = fields({ ...long, SimpleMeaning: 'long' }, 'both');
		expect(f.SimpleMeaning.match(/long/g)).toHaveLength(1);
	});
	it('numbers the senses of a text and keeps the measure words', () => {
		const f = fields(long, 'own');
		expect(f.Definitions).toContain('<span class="def-num">2.</span> aîné');
		expect(f.Definitions).toContain('cl-chip');
		expect(f.Definitions).not.toContain('length');
	});
	it('names a character in the language where it can, in English where it cannot', () => {
		const { Breakdown } = fields(learn, 'own');
		expect(Breakdown).toContain('<span class="bd-def" lang="fr">étudier</span>');
		expect(Breakdown).not.toContain('to learn');
		expect(Breakdown).toContain('<span class="bd-def">to practice</span>');
	});
	it('runs Arabic from the right', () => {
		const arabic: CardTexts = { code: 'ar', meanings: { 学习: 'يتعلّم' }, site: {} };
		const f = buildNoteFields(withOwn([learn], arabic, { language: 'ar', show: 'own' })[0], DEFAULT_TEMPLATE, []);
		expect(f.Definitions).toContain('lang="ar" dir="rtl"');
	});
	it('leaves an English card as it was', () => {
		const before = buildNoteFields(learn, DEFAULT_TEMPLATE, []);
		expect(fields(learn, 'en')).toEqual(before);
		expect(before.Definitions).toContain('<div class="meaning"><span class="def-num">1.</span> to learn<br>');
		expect(before.Breakdown).toContain('<span class="bd-def">to learn</span>');
		expect(Object.values(before).join()).not.toContain('lang=');
	});
});

describe('the CSV', () => {
	it('has the same meanings as the card', () => {
		const [own] = withOwn([long], french, fr('own'));
		const [both] = withOwn([learn], french, fr('both'));
		expect(plainMeaning(learn)).toBe('to study');
		expect(plainMeaning(own)).toBe('long');
		expect(plainMeaning(both)).toBe('apprendre, étudier | to study');
		expect(plainDefinitions(learn)).toBe('to learn; to study');
		expect(plainDefinitions(own)).toBe('grandir ; aîné │ long');
		expect(plainDefinitions(both)).toBe('apprendre, étudier | to learn; to study');
	});
});
