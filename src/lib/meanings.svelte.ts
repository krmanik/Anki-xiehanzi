/**
 * The language word meanings are shown in, picked with the flag in the header
 * and kept in this browser. English is what every page has already; another
 * language is one file, fetched when it is picked (or was, on an earlier visit).
 */
import { base } from '$app/paths';
import { LANGUAGE_KEY, LANGUAGES, meaningOf, parseLanguage, readingMeaning, type Language, type MeaningTable, type Where } from './meanings';

const ENGLISH = LANGUAGES[0];

class Meanings {
	/** The one picked: its flag is in the header at once. */
	picked = $state.raw<Language>(ENGLISH);
	/** The one the words are in: `picked`, once its file is here. */
	language = $state.raw<Language>(ENGLISH);
	/** The picked language's file could not be fetched; picking it again tries again. */
	failed = $state(false);
	#table = $state.raw<MeaningTable>({});
	#started: Promise<void> | undefined;

	/** Whether the words are in another language than English. */
	get on(): boolean {
		return this.language !== ENGLISH;
	}

	/** Resolves when the language chosen on an earlier visit is in, or has failed. */
	ready(): Promise<void> {
		if (typeof localStorage === 'undefined') return Promise.resolve();
		return (this.#started ??= (() => {
			let raw: string | null = null;
			try {
				raw = localStorage.getItem(LANGUAGE_KEY);
			} catch {
				// Storage blocked: English.
			}
			this.picked = parseLanguage(raw);
			return this.#load();
		})());
	}

	pick(language: Language): Promise<void> {
		this.picked = language;
		try {
			localStorage.setItem(LANGUAGE_KEY, language.code);
		} catch {
			// The choice still holds for this visit.
		}
		return (this.#started = this.#load());
	}

	/** The words stay in the language they are in until the next one is here. */
	async #load(): Promise<void> {
		const want = this.picked;
		this.failed = false;
		let table: MeaningTable = {};
		if (want !== ENGLISH) {
			try {
				const r = await fetch(`${base}/data/meanings/${want.code}.json`);
				if (!r.ok) throw new Error(String(r.status));
				table = await r.json();
			} catch {
				if (this.picked === want) this.failed = true;
				return;
			}
		}
		if (this.picked !== want) return;
		this.#table = table;
		this.language = want;
	}

	/** What a word means in the picked language; '' in English, and where there is no text. */
	of(word: string, where?: Where): string {
		return this.on ? meaningOf(this.#table, this.language.code, word, where) : '';
	}

	/** The same for one reading of a dictionary entry; `lead` is its first. */
	reading(word: string, pinyin: string, lead: boolean): string {
		return this.on ? readingMeaning(this.#table, this.language.code, word, pinyin, lead) : '';
	}
}

export const meanings = new Meanings();
