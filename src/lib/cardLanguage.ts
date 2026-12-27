/**
 * A deck's words with their meanings in the language the deck asks for
 * (`cardMeaning.ts`), pure. The texts are the ones the site shows
 * (`static/data/meanings/`); a word without one stays in English. `withOwn` puts
 * them on the words, and `buildNoteFields`, the previews and the CSV read them
 * from there, so a deck in English is built exactly as it always was.
 */
import { toNumberedSyllable } from './syllables';
import { meaningOf, readingMeaning, type MeaningTable } from './meanings';
import type { CardMeaning } from './cardMeaning';
import { commonReadingIndex, type OwnMeaning, type Word } from './noteFields';
import { posDisplay } from './dict/cedict';
import type { TextTable } from './tr';

/** The files a language's cards need. */
export interface CardTexts {
	code: string;
	meanings: MeaningTable;
	/** The site's own words, for the parts of speech. */
	site: TextTable;
}

/** Numbered pinyin as the meaning files spell it: "nu:3", "de5". */
const spelled = (syllable: string): string => syllable.replace(/v/g, 'u:').replace(/0/g, '5').trim();

/** What a word means in the texts' language, undefined when they do not have it. */
export function ownMeaning(word: Word, texts: CardTexts, both: boolean): OwnMeaning | undefined {
	const { code, meanings, site } = texts;
	const lead = commonReadingIndex(word.readings ?? [], word.listSyllable);
	const readings = word.readings.map((r, i) =>
		readingMeaning(meanings, code, word.Simplified, spelled(r.syllable), i === lead)
	);
	const simple =
		readings[lead] || meaningOf(meanings, code, word.Simplified, { pinyin: spelled(word.readings[lead]?.syllable ?? '') });
	if (!simple) return undefined;
	// The hero's reading always says something: the card leads with it.
	readings[lead] = simple;
	return {
		code,
		both,
		simple,
		readings,
		characters: word.breakdown.map((c) =>
			meaningOf(meanings, code, c.character, { pinyin: spelled(toNumberedSyllable(c.pinyin)) })
		),
		pos: word.pos.map((p) => site[posDisplay(p)] ?? posDisplay(p))
	};
}

/** The words with their meanings in the texts' language; the same words when the deck is in English. */
export function withOwn(words: Word[], texts: CardTexts | null, choice: CardMeaning): Word[] {
	if (choice.show === 'en' || !texts || texts.code !== choice.language) return words;
	return words.map((word) => {
		const own = ownMeaning(word, texts, choice.show === 'both');
		return own ? { ...word, own } : word;
	});
}

/** The common meaning as plain text, for a CSV cell. */
export function plainMeaning(word: Word): string {
	const english = word.SimpleMeaning ?? '';
	if (!word.own) return english;
	return word.own.both ? [word.own.simple, english].filter(Boolean).join(' | ') : word.own.simple;
}

/** Every reading's definition as plain text, ' │ ' between readings as `Word.Definitions` has it. */
export function plainDefinitions(word: Word): string {
	const { own } = word;
	if (!own) return word.Definitions ?? '';
	return word.Definitions.split(' │ ')
		.map((english, i) => (own.both ? [own.readings[i], english].filter(Boolean).join(' | ') : own.readings[i] || english))
		.join(' │ ');
}
