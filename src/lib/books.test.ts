import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { amazonHref, coverSrc, formatBookPrice, parseCatalog } from './books';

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
	it('every link given is a valid Amazon link', () => {
		for (const b of books) if (b.amazon !== null) expect(amazonHref(b), b.id).toBe(b.amazon);
	});
});
