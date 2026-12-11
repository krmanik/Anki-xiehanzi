/**
 * The printed books on `/books`.
 *
 * Books sell on Amazon, not here: the page shows each cover with a link to its
 * Amazon page. A book with no Amazon page yet (built, not published) keeps its
 * card and says "Coming soon on Amazon", so the series reads as a whole.
 * The catalog is one hand-edited file, `static/data/books.json`.
 */

import { base } from '$app/paths';

export interface Book {
	id: string;
	title: string;
	/** Sidebar label: "HSK 1", "Vol 1 · HSK 1–3". Falls back to the title. */
	short?: string;
	subtitle: string;
	/** Filename under `static/img/books/`. */
	cover: string;
	/** Short facts under the title: "300 words", "Paperback". */
	chips: string[];
	/** Amazon.com list price in USD; omitted when not yet priced. */
	price?: number;
	/** The book's Amazon page; null until it is published. */
	amazon: string | null;
}

export interface BookSeries {
	id: string;
	name: string;
	books: Book[];
}

export interface BookCatalog {
	series: BookSeries[];
}

/** The Amazon link, or null when the book is not on Amazon yet. */
export function amazonHref(book: Pick<Book, 'amazon'>): string | null {
	const url = book.amazon?.trim();
	return url && /^https:\/\/(www\.)?amazon\.[a-z.]+\//.test(url) ? url : null;
}

export function formatBookPrice(book: Pick<Book, 'price' | 'amazon'>): string | null {
	if (!amazonHref(book) || !book.price || book.price <= 0) return null;
	return `$${book.price.toFixed(2)}`;
}

export function coverSrc(book: Pick<Book, 'cover'>, root = base): string {
	return `${root}/img/books/${book.cover}`;
}

/** Keep only well-formed series that still hold a book. */
export function parseCatalog(raw: unknown): BookCatalog | null {
	const series = (raw as BookCatalog | null)?.series;
	if (!Array.isArray(series)) return null;
	return {
		series: series
			.filter((s) => s && typeof s.name === 'string' && Array.isArray(s.books))
			.map((s) => ({ ...s, books: s.books.filter((b) => b && b.id && b.title && b.cover) }))
			.filter((s) => s.books.length > 0)
	};
}

let cache: Promise<BookCatalog | null> | null = null;

export function loadBooks(): Promise<BookCatalog | null> {
	cache ??= fetch(`${base}/data/books.json`)
		.then((r) => (r.ok ? r.json() : null))
		.then(parseCatalog)
		.catch(() => null);
	return cache;
}
