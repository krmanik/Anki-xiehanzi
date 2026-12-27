/**
 * The site's navigation, as data: the sidebar groups, the landing page's top
 * bar, and which entry a path belongs to. Pure — paths are given without the
 * GitHub Pages base, and `withBase` adds it at render time.
 */
import type { Hue } from './ui/styles';
import { msg } from './tr';

export type NavIcon =
	| 'home'
	| 'layers'
	| 'grid'
	| 'book'
	| 'plus'
	| 'wrench'
	| 'star'
	| 'bookmark'
	| 'library'
	| 'route'
	| 'target'
	| 'check'
	| 'printer'
	| 'headphones'
	| 'mic'
	| 'blocks'
	| 'chart'
	| 'stairs';
/** The tools' icons. */
export type ToolIcon = 'reader' | 'gauge' | 'pencil' | 'cards';

export interface NavItem {
	label: string;
	path: string;
	icon: NavIcon | ToolIcon;
	hue: Hue;
	/** Older paths that should light this entry too. */
	aliases?: string[];
	/** One line under the label, in a menu. */
	blurb?: string;
	/** A menu: the top bar opens these instead of following `path`. */
	children?: NavItem[];
}

export interface NavGroup {
	label: string;
	items: NavItem[];
}

export const HOME: NavItem = { label: msg('Home'), path: '/', icon: 'home', hue: 'rose' };
export const DICTIONARY: NavItem = { label: msg('Dictionary'), path: '/dictionary', icon: 'book', hue: 'mint' };
export const SHOP: NavItem = { label: msg('Premium'), path: '/shop', icon: 'star', hue: 'lavender' };

/** The tools, kept as their own list: their pages live under /tools. */
export const TOOLS: NavItem[] = [
	{ label: msg('Reader'), path: '/tools/reader', icon: 'reader', hue: 'sky', blurb: msg('Open a book, tap any word') },
	{ label: msg('HSK coverage'), path: '/tools/coverage', icon: 'gauge', hue: 'mint', blurb: msg('How much of a text you know') },
	{ label: msg('Worksheets'), path: '/tools/worksheets', icon: 'pencil', hue: 'apricot', blurb: msg('Stroke practice to print') },
	{ label: msg('Flashcards'), path: '/tools/flashcards', icon: 'cards', hue: 'rose', blurb: msg('Two-sided cards to print') }
];

export const STORIES: NavItem = { label: msg('Stories'), path: '/stories', icon: 'library', hue: 'apricot', blurb: msg('Written and read by people') };

/**
 * The top bar's menus, one per thing to do. A new page joins the menu of its
 * job: studying the language → Learn, a text or a recording → Read & listen,
 * exam prep → HSK, a file for Anki → Anki decks. There is no "Practice" menu:
 * everything is practice, so nobody could tell what belonged there.
 * `path` is only the menu's id; a menu lights when one of its pages is open.
 */
export const LEARN_MENU: NavItem = {
	label: msg('Learn'),
	path: '/learn',
	icon: 'route',
	hue: 'mint',
	children: [
		{ label: msg('Learning path'), path: '/learn', icon: 'route', hue: 'mint', blurb: msg('Words, topic by topic') },
		{ label: msg('Word drills'), path: '/learn/practice', icon: 'target', hue: 'rose', blurb: msg('Meaning, tones, writing') },
		{ label: msg('Pinyin & tones'), path: '/learn/sounds', icon: 'mic', hue: 'apricot', blurb: msg('Hear them, say them') },
		{ label: msg('Grammar'), path: '/learn/grammar', icon: 'blocks', hue: 'mint', blurb: msg('Order words, fill gaps') },
		{ label: msg('Studied words'), path: '/learn/studied', icon: 'check', hue: 'sky', blurb: msg('Every word you have learned') },
		{ label: msg('Stats'), path: '/learn/stats', icon: 'chart', hue: 'apricot', blurb: msg('Streak, reviews, weak words') }
	]
};
/** The pages about the learner's own path: they keep its sidebar, the rooms use the full width. */
export const PATH_PAGES: readonly string[] = ['/learn', '/learn/studied', '/learn/stats'];

export const READ_MENU: NavItem = {
	label: msg('Read & listen'),
	path: '/stories',
	icon: 'library',
	hue: 'apricot',
	children: [STORIES, TOOLS[0], { label: msg('Listening'), path: '/learn/listening', icon: 'headphones', hue: 'sky', blurb: msg('Dictation and shadowing') }, TOOLS[1]]
};

export const HSK_MENU: NavItem = {
	label: msg('HSK'),
	path: '/learn/tests',
	icon: 'pencil',
	hue: 'apricot',
	children: [
		{ label: msg('HSK tests'), path: '/learn/tests', icon: 'pencil', hue: 'apricot', blurb: msg('Full papers, HSK 1 to 9') },
		{ label: msg('Level test'), path: '/learn/tests/level', icon: 'stairs', hue: 'mint', blurb: msg('Find your level in 2 min') },
		{ label: msg('Word lists'), path: '/hsk', icon: 'layers', hue: 'sky', blurb: msg('Browse, print, download') }
	]
};

export const ANKI_MENU: NavItem = {
	label: msg('Anki decks'),
	path: '/decks',
	icon: 'layers',
	hue: 'sky',
	children: [
		// The same page as HSK → Word lists: `/decks` keeps this menu lit.
		{ label: msg('HSK decks'), path: '/decks', icon: 'layers', hue: 'sky', blurb: msg('Ready-made decks for every level') },
		{ label: msg('Radicals'), path: '/radicals', icon: 'grid', hue: 'apricot', blurb: msg('The 214 Kangxi radicals') },
		{ label: msg('Create a deck'), path: '/create', icon: 'plus', hue: 'lavender', blurb: msg('A deck from any word list') },
		{ label: msg('My words'), path: '/words', icon: 'bookmark', hue: 'rose', blurb: msg('Saved words, send to Anki') }
	]
};

export const PRINT_MENU: NavItem = {
	label: msg('Print'),
	path: '/books',
	icon: 'printer',
	hue: 'apricot',
	children: [
		{ label: msg('Books'), path: '/books', icon: 'library', hue: 'apricot', blurb: msg('Workbooks in paperback') },
		TOOLS[2],
		TOOLS[3]
	]
};

/** The top bar on every page, from 1024px (the ☰ drawer below). Home is the logo. */
export const TOPBAR: NavItem[] = [LEARN_MENU, READ_MENU, HSK_MENU, ANKI_MENU, PRINT_MENU, DICTIONARY];

/** The ☰ drawer: the same menus as groups, since there is no hover there. */
export const SIDEBAR: NavGroup[] = [
	{ label: '', items: [HOME, DICTIONARY] },
	...TOPBAR.filter((m) => m.children).map((m) => ({ label: m.label, items: m.children! }))
];

/** Drop the base path and any trailing slash: `/Anki-xiehanzi/hsk/` → `/hsk`. */
export function stripBase(pathname: string, base: string): string {
	let p = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
	return p || '/';
}

export function withBase(path: string, base: string): string {
	return path === '/' ? `${base}/` : `${base}${path}`;
}

/**
 * The entry of a menu that the current path belongs to: the longest match, so
 * `/learn/practice` lights Word drills, not the path at `/learn`.
 */
export function activeChild(current: string, items: NavItem[]): NavItem | undefined {
	let best: NavItem | undefined;
	let len = -1;
	for (const it of items)
		for (const p of [it.path, ...(it.aliases ?? [])])
			if (isActive(current, { path: p }) && p.length > len) {
				best = it;
				len = p.length;
			}
	return best;
}

/** The one menu entry that is open, over the whole bar: `/learn/tests` is HSK's, not also Learn's. */
export const activeEntry = (current: string): NavItem | undefined =>
	activeChild(current, TOPBAR.flatMap((m) => m.children ?? [m]));

export type Mood = 'day' | 'jade' | 'sunset' | 'autumn' | 'spring' | 'dusk' | 'night';

/**
 * The light in the landscape above a page, and the section's colour (scenes.css): one per menu,
 * the same as its picture on the homepage.
 */
export function moodOf(current: string): Mood {
	if (isActive(current, SHOP)) return 'night';
	const entry = activeEntry(current);
	const menu = TOPBAR.find((m) => m === entry || m.children?.includes(entry!));
	if (menu === READ_MENU) return 'jade';
	if (menu === HSK_MENU) return 'autumn';
	if (menu === ANKI_MENU) return 'sunset';
	if (menu === PRINT_MENU) return 'dusk';
	if (menu === DICTIONARY) return 'spring';
	return 'day';
}

/** Whether the current path sits under an entry (`/hsk/new/3` lights "HSK"). */
export function isActive(current: string, item: Pick<NavItem, 'path' | 'aliases'>): boolean {
	return [item.path, ...(item.aliases ?? [])].some((p) =>
		p === '/' ? current === '/' : current === p || current.startsWith(`${p}/`)
	);
}

/** The dictionary page reads its query from `?q=`. */
export function searchHref(query: string, base: string): string | null {
	const q = query.trim();
	return q ? `${base}/dictionary?q=${encodeURIComponent(q)}` : null;
}
