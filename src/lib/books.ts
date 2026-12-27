/**
 * The printed books on `/books`.
 *
 * Books sell on Amazon, not here: the page shows each cover with a link to its
 * Amazon page. A book with no Amazon page yet (built, not published) keeps its
 * card and says "Coming soon on Amazon", so the series reads as a whole.
 * Each book also has its own page, `/books/<id>`.
 * The catalog is one hand-edited file, `static/data/books.json`.
 */

import { base } from '$app/paths';
import { tr, trn } from './tr';

export interface Book {
	id: string;
	title: string;
	/** Sidebar label: "HSK 1", "Vol 1 · HSK 1–3". Falls back to the title. */
	short?: string;
	subtitle: string;
	/** Filename under `static/img/books/`. */
	cover: string;
	/** A page from inside the book, under `static/img/books/`; shown beside the cover. */
	inside?: string;
	/** Short facts under the title: "300 words", "Paperback". */
	chips: string[];
	/** Amazon.com list price in USD; omitted when not yet priced. */
	price?: number;
	/** The book's Amazon page; null until it is published. */
	amazon: string | null;
	/** Its HSK chapter in the Learn path, for a workbook: the topics are the same. */
	level?: string;
	pages?: number;
	/** The book's own page: what it is, what each entry holds, what else is inside. */
	about: string;
	has: string[];
	also?: string[];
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

/** The inside-page picture, or null when the book has none. */
export function insideSrc(book: Pick<Book, 'inside'>, root = base): string | null {
	return book.inside ? `${root}/img/books/${book.inside}` : null;
}

/** "300 words", "214 radicals" or "Paperback" in the picked language. */
function chipText(chip: string): string {
	const [, count, what] = /^([\d,]+) (words|radicals)$/.exec(chip) ?? [];
	const n = Number(count?.replaceAll(',', ''));
	return what === 'words' ? trn(n, '{n} word', '{n} words') : what === 'radicals' ? trn(n, '{n} radical', '{n} radicals') : tr(chip);
}

/** The tags under a title, led by the HSK range when the title lacks it (picture dictionaries). */
export function bookTags(book: Pick<Book, 'title' | 'short' | 'chips'>): string[] {
	const hsk = book.short?.match(/HSK [\d–-]+/)?.[0];
	const chips = book.chips.map(chipText);
	return hsk && !book.title.includes(hsk) ? [hsk, ...chips] : chips;
}

/** One book per series for a shelf: the first on Amazon, else the first. */
export function shelfBooks(catalog: BookCatalog | null): Book[] {
	return (catalog?.series ?? []).map((s) => s.books.find((b) => amazonHref(b)) ?? s.books[0]).filter(Boolean);
}

/** Every book in catalog order, the ones on Amazon first. */
export function allBooks(catalog: BookCatalog | null): Book[] {
	const books = (catalog?.series ?? []).flatMap((s) => s.books);
	return [...books.filter((b) => amazonHref(b)), ...books.filter((b) => !amazonHref(b))];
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
