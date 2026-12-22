import { describe, expect, it } from 'vitest';
import { absolute, clip, fullTitle, jsonLd, PAGES } from './seo';

const routes = Object.keys(import.meta.glob('../routes/**/+page.{svelte,md}')).map((f) => f.replace(/^\.\.\/routes/, '').replace(/\/\+page\.\w+$/, '') || '/');

describe('PAGES', () => {
	it('describes every page without parameters, and only those', () => {
		expect(Object.keys(PAGES).sort()).toEqual(routes.filter((r) => !r.includes('[')).sort());
	});
	it('fits in a search result and never repeats', () => {
		const shown = Object.entries(PAGES).filter(([, s]) => !s.hidden && !s.canonical);
		for (const [path, s] of shown) {
			expect(fullTitle(s).length, path).toBeLessThanOrEqual(74);
			expect(s.description.length, path).toBeGreaterThan(60);
			expect(s.description.length, path).toBeLessThanOrEqual(160);
		}
		expect(new Set(shown.map(([, s]) => s.title)).size).toBe(shown.length);
		expect(new Set(shown.map(([, s]) => s.description)).size).toBe(shown.length);
	});
});

it('gives each page one address', () => {
	expect(absolute('/')).toMatch(/xiehanzi\/$/);
	expect(absolute('/hsk/')).toBe(absolute('/hsk'));
});
it('clips between words', () => {
	expect(clip('short')).toBe('short');
	expect(clip('one two three four', 12)).toBe('one two…');
});
it('keeps a closing tag out of the script', () => {
	const s = jsonLd('/x', { title: '</script>', description: '', crumbs: [['Home', '/']] })!;
	expect(s).not.toContain('<');
	expect(JSON.parse(s)['@graph'][0].itemListElement).toHaveLength(2);
	expect(jsonLd('/hsk', PAGES['/hsk'])).toBeNull();
});
