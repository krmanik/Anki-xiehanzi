/**
 * The site's navigation, as data: the sidebar groups, the landing page's top
 * bar, and which entry a path belongs to. Pure — paths are given without the
 * GitHub Pages base, and `withBase` adds it at render time.
 */
import type { Hue } from './ui/styles';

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
	| 'mic';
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

export const HOME: NavItem = { label: 'Home', path: '/', icon: 'home', hue: 'rose' };
export const DICTIONARY: NavItem = { label: 'Dictionary', path: '/dictionary', icon: 'book', hue: 'mint' };
export const SHOP: NavItem = { label: 'Premium', path: '/shop', icon: 'star', hue: 'lavender' };

/** The tools, kept as their own list: their pages live under /tools. */
export const TOOLS: NavItem[] = [
	{ label: 'Reader', path: '/tools/reader', icon: 'reader', hue: 'sky', blurb: 'Paste text, tap any word' },
	{ label: 'HSK coverage', path: '/tools/coverage', icon: 'gauge', hue: 'mint', blurb: 'How much of a text you know' },
	{ label: 'Worksheets', path: '/tools/worksheets', icon: 'pencil', hue: 'apricot', blurb: 'Stroke practice to print' },
	{ label: 'Flashcards', path: '/tools/flashcards', icon: 'cards', hue: 'rose', blurb: 'Two-sided cards to print' }
];

/**
 * The top bar's three menus, one per way to study, which are also the three
 * things on sale: in the browser, in Anki, on paper. `path` is only the
 * menu's id; a menu lights when any of its pages is open.
 */
export const LEARN_MENU: NavItem = {
	label: 'Learn',
	path: '/learn',
	icon: 'route',
	hue: 'mint',
	children: [
		{ label: 'Learning path', path: '/learn', icon: 'route', hue: 'mint', blurb: 'HSK chapters, topic by topic' },
		{ label: 'Practice', path: '/learn/practice', icon: 'target', hue: 'rose', blurb: 'Drills on any words' },
		{ label: 'Grammar', path: '/learn/grammar', icon: 'layers', hue: 'mint', blurb: 'HSK 3.0 points and drills' },
		{ label: 'Listening', path: '/learn/listening', icon: 'headphones', hue: 'sky', blurb: 'Dictation and shadowing' },
		{ label: 'HSK tests', path: '/learn/tests', icon: 'pencil', hue: 'apricot', blurb: 'Exam or test mode' },
		{ label: 'Studied', path: '/learn/studied', icon: 'check', hue: 'sky', blurb: 'Every word you have learned' },
		TOOLS[0],
		TOOLS[1]
	]
};

export const ANKI_MENU: NavItem = {
	label: 'Anki decks',
	path: '/hsk',
	icon: 'layers',
	hue: 'sky',
	children: [
		// `/decks` is the older URL of the HSK landing page and renders the same page.
		{ label: 'HSK decks', path: '/hsk', icon: 'layers', hue: 'sky', aliases: ['/decks'], blurb: 'Ready-made decks for every level' },
		{ label: 'Radicals', path: '/radicals', icon: 'grid', hue: 'apricot', blurb: 'The 214 Kangxi radicals' },
		{ label: 'Create a deck', path: '/create', icon: 'plus', hue: 'lavender', blurb: 'A deck from any word list' },
		{ label: 'My words', path: '/words', icon: 'bookmark', hue: 'rose', blurb: 'Saved words, send to Anki' }
	]
};

export const PRINT_MENU: NavItem = {
	label: 'Print',
	path: '/books',
	icon: 'printer',
	hue: 'apricot',
	children: [
		{ label: 'Books', path: '/books', icon: 'library', hue: 'apricot', blurb: 'Workbooks in paperback' },
		TOOLS[2],
		TOOLS[3]
	]
};

/** The top bar on every page, from 1024px (the ☰ drawer below). Home is the logo. */
export const TOPBAR: NavItem[] = [LEARN_MENU, ANKI_MENU, PRINT_MENU, DICTIONARY];

/** The ☰ drawer: the same menus as groups, since there is no hover there. */
export const SIDEBAR: NavGroup[] = [
	{ label: '', items: [HOME, DICTIONARY] },
	...[LEARN_MENU, ANKI_MENU, PRINT_MENU].map((m) => ({ label: m.label, items: m.children! }))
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
 * `/learn/practice` lights Practice, not the path at `/learn`.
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
