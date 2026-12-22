import { describe, expect, it } from 'vitest';
import { activeChild, ANKI_MENU, HOME, isActive, LEARN_MENU, PRINT_MENU, SHOP, searchHref, SIDEBAR, stripBase, TOOLS, TOPBAR, withBase } from './nav';
import { nextTheme, parsePref, resolveTheme } from './theme';

const hsk = ANKI_MENU.children!.find((i) => i.path === '/hsk')!;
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
	it('lights HSK for the old /decks URL', () => {
		expect(isActive('/decks', hsk)).toBe(true);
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

it('the top bar is three menus and the dictionary, home being the logo', () => {
	expect(TOPBAR.map((i) => i.label)).toEqual(['Learn', 'Anki decks', 'Print', 'Dictionary']);
	expect(LEARN_MENU.children!.map((c) => c.path)).toEqual(['/learn', '/learn/practice', '/learn/grammar', '/learn/listening', '/learn/tests', '/learn/studied', '/tools/reader', '/tools/coverage']);
	expect(ANKI_MENU.children!.map((c) => c.path)).toEqual(['/hsk', '/radicals', '/create', '/words']);
	expect(PRINT_MENU.children!.map((c) => c.path)).toEqual(['/books', '/tools/worksheets', '/tools/flashcards']);
	for (const m of [LEARN_MENU, ANKI_MENU, PRINT_MENU]) expect(m.children!.every((c) => c.blurb)).toBe(true);
});

it('every tool sits in exactly one menu', () => {
	const inMenus = [LEARN_MENU, ANKI_MENU, PRINT_MENU].flatMap((m) => m.children!);
	for (const t of TOOLS) expect(inMenus.filter((c) => c === t)).toHaveLength(1);
});

it('the drawer lists the menus as groups after home and the dictionary', () => {
	expect(SIDEBAR.map((g) => g.label)).toEqual(['', 'Learn', 'Anki decks', 'Print']);
	expect(SIDEBAR[0].items.map((i) => i.path)).toEqual(['/', '/dictionary']);
	expect(SIDEBAR[1].items).toBe(LEARN_MENU.children);
});

describe('activeChild', () => {
	const items = LEARN_MENU.children!;
	it('picks the longest match', () => {
		expect(activeChild('/learn/practice', items)?.label).toBe('Practice');
		expect(activeChild('/learn', items)?.label).toBe('Learning path');
		expect(activeChild('/learn/3/12', items)?.label).toBe('Learning path');
	});
	it('follows aliases and returns nothing off the menu', () => {
		expect(activeChild('/decks', ANKI_MENU.children!)?.label).toBe('HSK decks');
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
