import { describe, expect, it } from 'vitest';
import {
	correctTraditional,
	noteSeed,
	hasStaleGloss,
	hsk2025Reading,
	wordsByCorrectedTraditional
} from './corrections';
import { cleanGloss, leadSenses, pickSimpleMeaning } from './simpleMeaning';

describe('traditional forms', () => {
	it('replaces the variant cedict.db carries and leaves the rest alone', () => {
		expect(correctTraditional('个', '箇')).toBe('個');
		expect(correctTraditional('是', '昰')).toBe('是');
		expect(correctTraditional('学习', '學習')).toBe('學習');
		expect(correctTraditional('constructor', 'constructor')).toBe('constructor');
	});

	it('seeds a corrected word with the form old decks were seeded with', () => {
		expect(noteSeed('个', '個')).toEqual(['个', '箇']);
		expect(noteSeed('学习', '學習')).toEqual(['学习', '學習']);
		// Shipped as 着名: the update has to land on that note.
		expect(noteSeed('著名', '著名')).toEqual(['着名', '著名']);
	});

	it('finds a word by its corrected form', () => {
		expect(wordsByCorrectedTraditional('個')).toContain('个');
	});
});

describe('HSK 2025 readings', () => {
	it.each([
		['大学', 'da4 xue2'],
		['雨', 'yu3'],
		['血', 'xie3'],
		['了', 'le5'],
		['和', 'he2'],
		['说法', 'shuo1 fa5']
	])('%s is read %s', (word, reading) => expect(hsk2025Reading(word)).toBe(reading));

	it('drops a gloss written for another reading, not for a neutral tone', () => {
		expect(hasStaleGloss('吐')).toBe(true);
		expect(hasStaleGloss('过去')).toBe(false);
	});
});

describe('simple meaning', () => {
	it('unwraps CSV quotes and drops the placeholder', () => {
		expect(cleanGloss('#')).toBe('');
		expect(cleanGloss('"to fan/fan"')).toBe('to fan; fan');
		expect(cleanGloss('will ""future""/')).toBe('will "future"');
	});

	it('skips classifiers and cross references', () => {
		expect(leadSenses('variant of 晃[huang3]; to dazzle; to flash past; CL:個|个[ge4]')).toBe(
			'to dazzle; to flash past'
		);
		expect(leadSenses('see 血[xue4]')).toBe('');
	});

	it('prefers the curated gloss, then the reading the card leads with', () => {
		const base = { curated: '', common: 'frequently', leadDefinition: 'number; figure', readingCount: 3 };
		expect(pickSimpleMeaning({ ...base, curated: 'number' })).toBe('number');
		expect(pickSimpleMeaning(base)).toBe('number; figure');
		expect(pickSimpleMeaning({ ...base, readingCount: 1 })).toBe('frequently');
		expect(pickSimpleMeaning({ ...base, common: '', readingCount: 1 })).toBe('number; figure');
		expect(pickSimpleMeaning({ ...base, leadDefinition: 'see 血[xue4]' })).toBe('frequently');
	});
});
