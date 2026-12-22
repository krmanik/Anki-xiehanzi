/** Words saved while reading: with the book, and in My words (`/words`), where they can go to Anki. */
import { setPendingWords } from '$lib/hskHandoff';
import { loadBag, storeBag } from '$lib/myWords';
import type { BookMeta } from './library';

/** The book with words added to its list or taken out, and My words changed the same way. */
export function withSaved(book: BookMeta, words: string[], on: boolean): BookMeta {
	const change = new Set(words);
	const rest = (list: string[]) => list.filter((w) => !change.has(w));
	const next = (list: string[]) => (on ? [...new Set([...list, ...words])] : rest(list));
	storeBag(next(loadBag()));
	return { ...book, words: next(book.words) };
}

/** Hands the book's saved words to the deck creator. */
export function toCreator(book: BookMeta): void {
	const n = book.words.length;
	setPendingWords({
		label: `${book.title} · ${n} word${n === 1 ? '' : 's'}`,
		words: [...book.words],
		options: { audio: true, examples: true },
		then: 'export'
	});
}
