/** What the HSK words mean in the picked language (`language.svelte.ts`). */
import { ENGLISH, languages, meaningTable } from './language.svelte';
import { meaningOf, readingMeaning, type Language, type Where } from './meanings';

export const meanings = {
	/** The language the words are in now: the picked one, once its file is here. */
	get language(): Language {
		return meaningTable.language;
	},
	/** Whether that is another language than English. */
	get on(): boolean {
		return meaningTable.language !== ENGLISH;
	},
	/** Resolves when the language chosen on an earlier visit is in, or has failed. */
	ready: (): Promise<void> => languages.ready(),
	/** What a word means in the picked language; '' in English, and where there is no text. */
	of(word: string, where?: Where): string {
		return this.on ? meaningOf(meaningTable.words, meaningTable.language.code, word, where) : '';
	},
	/** The same for one reading of a dictionary entry; `lead` is its first. */
	reading(word: string, pinyin: string, lead: boolean): string {
		return this.on ? readingMeaning(meaningTable.words, meaningTable.language.code, word, pinyin, lead) : '';
	}
};
