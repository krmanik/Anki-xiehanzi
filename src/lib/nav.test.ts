import { describe, expect, it } from 'vitest';
import { activeChild, activeEntry, ANKI_MENU, HOME, HSK_MENU, isActive, LEARN_MENU, PRINT_MENU, READ_MENU, SHOP, searchHref, SIDEBAR, stripBase, TOOLS, TOPBAR, withBase } from './nav';
import { nextTheme, parsePref, resolveTheme } from './theme';

const hsk = HSK_MENU.children!.find((i) => i.path === '/hsk')!;
const home = HOME;

describe('stripBase / withBase', () => {
	it('drops the Pages base and a trailing slash', () => {
		expect(stripBase('/Anki-xiehanzi/hsk/new/3', '/Anki-xiehanzi')).toBe('/hsk/new/3');
		expect(stripBase('/Anki-xiehanzi/', '/Anki-xiehanzi')).toBe('/');
		expect(stripBase('/Anki-xiehanzi', '/Anki-xiehanzi')).toBe('/');
		expect(stripBase('/radicals/', '')).toBe('/radicals');
	});
	it('prefixes the base', () => {
		expect(withBase('/', '/Anki-xiehanzi')).toBe('/Anki-xiehanzi/');
		expect(withBase('/shop', '/Anki-xiehanzi')).toBe('/Anki-xiehanzi/shop');
		expect(withBase('/', '')).toBe('/');
	});
});

describe('isActive', () => {
	it('lights a section for its sub-pages', () => {
		expect(isActive('/hsk/new/3', hsk)).toBe(true);
		expect(isActive('/hsk', hsk)).toBe(true);
	});
	it('does not match a longer sibling path', () => {
		expect(isActive('/hskfoo', hsk)).toBe(false);
		expect(isActive('/tools/reader', TOOLS[0])).toBe(true);
	});
	it('matches home only on the root', () => {
		expect(isActive('/', home)).toBe(true);
		expect(isActive('/hsk', home)).toBe(false);
		expect(isActive('/shop', SHOP)).toBe(true);
	});
});

const MENUS = [LEARN_MENU, READ_MENU, HSK_MENU, ANKI_MENU, PRINT_MENU];
it('the top bar is one menu per job and the dictionary, home being the logo', () => {
	expect(TOPBAR.map((i) => i.label)).toEqual(['Learn', 'Read & listen', 'HSK', 'Anki decks', 'Print', 'Dictionary']);
	for (const m of MENUS) expect(m.children!.every((c) => c.blurb)).toBe(true);
});

it('every page and tool sits in exactly one menu', () => {
	const paths = MENUS.flatMap((m) => m.children!).map((c) => c.path);
	expect(new Set(paths).size).toBe(paths.length);
	for (const t of TOOLS) expect(paths).toContain(t.path);
});

it('the drawer lists the menus as groups after home and the dictionary', () => {
	expect(SIDEBAR.map((g) => g.label)).toEqual(['', ...MENUS.map((m) => m.label)]);
	expect(SIDEBAR[0].items.map((i) => i.path)).toEqual(['/', '/dictionary']);
});

it('one menu lights for a page', () => {
	const menuOf = (p: string) => MENUS.find((m) => m.children!.includes(activeEntry(p)!))?.label;
	expect(['/learn', '/learn/3/12', '/learn/stats'].map(menuOf)).toEqual(['Learn', 'Learn', 'Learn']);
	expect(['/learn/practice', '/learn/grammar', '/learn/sounds'].map(menuOf)).toEqual(['Learn', 'Learn', 'Learn']);
	expect(['/stories', '/stories/0001', '/tools/reader', '/learn/listening', '/tools/coverage'].map(menuOf)).toEqual(Array(5).fill('Read & listen'));
	expect(['/learn/tests', '/learn/tests/level', '/hsk/new/3'].map(menuOf)).toEqual(['HSK', 'HSK', 'HSK']);
	expect(['/decks', '/create', '/books'].map(menuOf)).toEqual(['Anki decks', 'Anki decks', 'Print']);
});

describe('activeChild', () => {
	const items = LEARN_MENU.children!;
	it('picks the longest match', () => {
		expect(activeChild('/learn/stats', items)?.label).toBe('Stats');
		expect(activeChild('/learn', items)?.label).toBe('Learning path');
		expect(activeChild('/learn/3/12', items)?.label).toBe('Learning path');
	});
	it('returns nothing off the menu', () => {
		expect(activeChild('/hsk', items)).toBeUndefined();
	});
});

it('searchHref encodes the query and ignores blanks', () => {
	expect(searchHref(' 你好 ', '/Anki-xiehanzi')).toBe('/Anki-xiehanzi/dictionary?q=%E4%BD%A0%E5%A5%BD');
	expect(searchHref('   ', '')).toBeNull();
});

describe('theme', () => {
	it('follows the OS until the reader picks a theme', () => {
		expect(parsePref(null)).toBe('system');
		expect(parsePref('purple')).toBe('system');
		expect(parsePref('dark')).toBe('dark');
	});
	it('resolves system against the OS setting', () => {
		expect(resolveTheme('system', true)).toBe('dark');
		expect(resolveTheme('system', false)).toBe('light');
		expect(resolveTheme('light', true)).toBe('light');
	});
	it('toggles between light and dark', () => {
		expect(nextTheme('light')).toBe('dark');
		expect(nextTheme('dark')).toBe('light');
	});
});
