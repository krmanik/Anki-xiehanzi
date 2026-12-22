import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { amazonHref, bookTags, coverSrc, formatBookPrice, insideSrc, parseCatalog, shelfBooks, allBooks } from './books';

describe('amazonHref', () => {
	it('passes an Amazon URL through', () => {
		expect(amazonHref({ amazon: 'https://www.amazon.com/dp/B0HRFRZ5RJ' })).toBe('https://www.amazon.com/dp/B0HRFRZ5RJ');
		expect(amazonHref({ amazon: 'https://amazon.co.uk/dp/X' })).toBe('https://amazon.co.uk/dp/X');
	});
	it('treats null, blank and non-Amazon links as not published', () => {
		expect(amazonHref({ amazon: null })).toBeNull();
		expect(amazonHref({ amazon: '  ' })).toBeNull();
		expect(amazonHref({ amazon: 'https://example.com/dp/x' })).toBeNull();
		expect(amazonHref({ amazon: 'http://www.amazon.com/dp/x' })).toBeNull();
	});
});

describe('formatBookPrice', () => {
	it('shows a price only for a published, priced book', () => {
		expect(formatBookPrice({ price: 16.99, amazon: 'https://www.amazon.com/dp/x' })).toBe('$16.99');
		expect(formatBookPrice({ price: 16.99, amazon: null })).toBeNull();
		expect(formatBookPrice({ amazon: 'https://www.amazon.com/dp/x' })).toBeNull();
	});
});

it('coverSrc sits under the base path', () => {
	expect(coverSrc({ cover: 'a.jpg' }, '/Anki-xiehanzi')).toBe('/Anki-xiehanzi/img/books/a.jpg');
});

it('insideSrc sits under the base path, null without a picture', () => {
	expect(insideSrc({ inside: 'inside/a.jpg' }, '/Anki-xiehanzi')).toBe('/Anki-xiehanzi/img/books/inside/a.jpg');
	expect(insideSrc({}, '/Anki-xiehanzi')).toBeNull();
});

describe('bookTags', () => {
	it('leads with the HSK range only when the title lacks it', () => {
		expect(bookTags({ title: 'Chinese Picture Dictionary, Volume 1', short: 'Vol 1 · HSK 1–3', chips: ['970 words'] })).toEqual(['HSK 1–3', '970 words']);
		expect(bookTags({ title: 'HSK 1 Vocabulary Workbook', short: 'HSK 1', chips: ['300 words'] })).toEqual(['300 words']);
		expect(bookTags({ title: 'Radicals', chips: ['214 radicals'] })).toEqual(['214 radicals']);
	});
});

it('shelfBooks takes the first book on Amazon from each series', () => {
	const b = (id: string, amazon: string | null) => ({ id, title: id, subtitle: '', cover: 'c.jpg', chips: [], amazon, about: '', has: [] });
	const shelf = shelfBooks({
		series: [
			{ id: 's1', name: 'S1', books: [b('soon', null), b('out', 'https://www.amazon.com/dp/x')] },
			{ id: 's2', name: 'S2', books: [b('only-soon', null)] }
		]
	});
	expect(shelf.map((x) => x.id)).toEqual(['out', 'only-soon']);
	expect(shelfBooks(null)).toEqual([]);
});

it('allBooks lists every book, the ones on Amazon first', () => {
	const b = (id: string, amazon: string | null) => ({ id, title: id, subtitle: '', cover: 'c.jpg', chips: [], amazon, about: '', has: [] });
	const all = allBooks({
		series: [
			{ id: 's1', name: 'S1', books: [b('a', 'https://www.amazon.com/dp/a'), b('soon', null)] },
			{ id: 's2', name: 'S2', books: [b('c', 'https://www.amazon.com/dp/c')] }
		]
	});
	expect(all.map((x) => x.id)).toEqual(['a', 'c', 'soon']);
});

describe('parseCatalog', () => {
	it('rejects a file without series', () => {
		expect(parseCatalog(null)).toBeNull();
		expect(parseCatalog({})).toBeNull();
	});
	it('drops broken books and empty series', () => {
		const c = parseCatalog({
			series: [
				{ id: 'a', name: 'A', books: [{ id: 'x', title: 'X', cover: 'x.jpg' }, { id: 'y' }] },
				{ id: 'b', name: 'B', books: [] }
			]
		});
		expect(c?.series.map((s) => s.books.map((b) => b.id))).toEqual([['x']]);
	});
});

describe('static/data/books.json', () => {
	const raw = JSON.parse(readFileSync('static/data/books.json', 'utf8'));
	const books = parseCatalog(raw)!.series.flatMap((s) => s.books);

	it('every book survives parsing, with a unique id', () => {
		const all = raw.series.flatMap((s: { books: unknown[] }) => s.books);
		expect(books.length).toBe(all.length);
		expect(new Set(books.map((b) => b.id)).size).toBe(books.length);
	});
	it('every cover file exists', () => {
		for (const b of books) expect(existsSync(`static/img/books/${b.cover}`), b.cover).toBe(true);
	});
	it('every inside-page file exists', () => {
		for (const b of books) if (b.inside) expect(existsSync(`static/img/books/${b.inside}`), b.inside).toBe(true);
	});
	it('every book has the facts for its own page', () => {
		for (const b of books) expect(b.about.length > 60 && b.has.length > 3, b.id).toBe(true);
	});
	it('every link given is a valid Amazon link', () => {
		for (const b of books) if (b.amazon !== null) expect(amazonHref(b), b.id).toBe(b.amazon);
	});
});
