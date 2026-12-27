/**
 * The reader's language, picked with the flag in the header and kept in this
 * browser. It changes the site's own words (`tr.ts`) and what the
 * Chinese words mean (`meanings.svelte.ts`). English is what every page has
 * already, prerendered; another language is two files, fetched when it is
 * picked (or was, on an earlier visit).
 */
import { base } from '$app/paths';
import { LANGUAGE_KEY, LANGUAGES, parseLanguage, type Language, type MeaningTable } from './meanings';
import { useTexts, type TextTable } from './tr';

export const ENGLISH = LANGUAGES[0];

const files = new Map<string, Promise<object>>();

/** A language's file, fetched once: `text` holds the site's own words, `meanings` the Chinese ones'. */
export function languageFile<T extends object>(folder: 'text' | 'meanings', code: string): Promise<T> {
	const path = `${base}/data/${folder}/${code}.json`;
	let file = files.get(path);
	if (!file) {
		file = fetch(path).then((r) => {
			if (!r.ok) throw new Error(String(r.status));
			return r.json();
		});
		files.set(path, file);
		// A failed one is asked for again the next time.
		file.catch(() => files.delete(path));
	}
	return file as Promise<T>;
}

/** One file a language. What it holds stays in the old language until the new file is here. */
class Table<T extends object> {
	language = $state.raw<Language>(ENGLISH);
	words = $state.raw<T>({} as T);
	failed = $state(false);
	#want = ENGLISH;
	#folder: 'text' | 'meanings';

	constructor(folder: 'text' | 'meanings') {
		this.#folder = folder;
	}

	async load(want: Language): Promise<void> {
		this.#want = want;
		this.failed = false;
		let words = {} as T;
		if (want !== ENGLISH) {
			try {
				words = await languageFile<T>(this.#folder, want.code);
			} catch {
				if (this.#want === want) this.failed = true;
				return;
			}
		}
		if (this.#want !== want) return;
		this.words = words;
		this.language = want;
	}
}

export const texts = new Table<TextTable>('text');
useTexts(() => ({ code: texts.language.code, words: texts.words }));
export const meaningTable = new Table<MeaningTable>('meanings');

class Languages {
	/** The one picked: its flag is in the header at once. */
	picked = $state.raw<Language>(ENGLISH);
	#started: Promise<void> | undefined;

	/** A file of the picked language could not be fetched; picking it again tries again. */
	get failed(): boolean {
		return texts.failed || meaningTable.failed;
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

	async #load(): Promise<void> {
		await Promise.all([texts.load(this.picked), meaningTable.load(this.picked)]);
	}
}

export const languages = new Languages();
