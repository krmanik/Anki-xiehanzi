/**
 * What a search engine or a shared link shows for each page: title, description
 * and address. One list for the whole site, so nothing is missing or said twice
 * (`seo.test.ts` checks it), and the sitemap is made from it. Pages with
 * parameters return their own `seo` from `load`; see docs/claude/seo.md.
 */
import { msg } from './tr';

/** Where the site is published. Moving to an own domain changes this line and `paths.base`. */
export const SITE = 'https://krmanik.github.io/Anki-xiehanzi';
export const BRAND = 'Anki-xiehanzi';

export interface PageSeo {
	/** Without the site's name, which `fullTitle` adds. */
	title: string;
	description: string;
	/** A page about the visitor's own data: kept out of search results. */
	hidden?: true;
	/** This page's content lives at another path. */
	canonical?: string;
	/** Picture for a shared link, a path under the site. */
	image?: string;
	/** The pages above it: name and path. */
	crumbs?: [name: string, path: string][];
	/** Extra schema.org data. */
	ld?: Record<string, unknown>;
}

export const PAGES: Record<string, PageSeo> = {
	'/': {
		title: msg('Learn Chinese free: HSK lessons, stories and Anki decks'),
		description: 'Learn to read, write and speak Chinese for free: an HSK 1–6 path, stories read aloud, tone drills, mock tests, a dictionary and Anki decks with stroke order.'
	},
	'/learn': {
		title: msg('Learn Chinese online, HSK 1 to 6, topic by topic'),
		description: 'A free Chinese course in your browser: 5,000 HSK words in short topics with audio, flashcards, writing and spaced reviews. No account needed.'
	},
	'/learn/practice': {
		title: msg('Chinese word drills: meaning, tones and writing'),
		description: 'Drill HSK vocabulary your way: pick the words, then practise meaning, pinyin, tones, listening or writing characters by hand. Free in the browser.'
	},
	'/learn/sounds': {
		title: msg('Pinyin chart with audio and tone practice'),
		description: 'Hear every pinyin syllable in all four tones, train your ear with tone drills, then say them and see your own pitch. Free Mandarin pronunciation practice.'
	},
	'/learn/grammar': {
		title: msg('Chinese grammar by HSK level, with drills'),
		description: 'The grammar points of HSK 1 to 6, each with a short note, example sentences with audio and pinyin, and a drill where you order words and fill gaps.'
	},
	'/learn/listening': {
		title: msg('Chinese listening practice: dictation and shadowing'),
		description: 'Listen to Chinese sentences at your HSK level, type or build what you hear, then repeat it aloud. Slow the audio down as much as you need.'
	},
	'/learn/tests': {
		title: msg('Free HSK mock tests online, levels 1 to 9'),
		description: 'Take full HSK 3.0 practice papers in your browser: listening, reading and writing, timed like the exam or at your own pace, with answers and a score.'
	},
	'/learn/tests/level': {
		title: msg('What is my HSK level? A 2-minute Chinese test'),
		description: 'Find your HSK level in about two minutes. The free test adapts to your answers and tells you which HSK word list to start with. No sign-up.'
	},
	'/learn/studied': { title: msg('Studied words'), description: 'Every word you have learned, kept in this browser.', hidden: true },
	'/learn/stats': { title: msg('Stats'), description: 'Your streak, reviews and weak words.', hidden: true },
	'/stories': {
		title: msg('Chinese stories with audio, pinyin and English'),
		description: 'Free Chinese stories written by people: picture books read aloud in Mandarin and short classics by Lu Xun and others. Tap any word for its pinyin and meaning.'
	},
	'/tools/reader': {
		title: msg('Chinese reader: open an EPUB or PDF, tap any word'),
		description: 'Open a Chinese EPUB, PDF, text or subtitle file and tap any word for its pinyin, meaning and HSK level. Free, and your files stay on your device.'
	},
	'/tools/coverage': {
		title: msg('HSK level checker: how hard is a Chinese text?'),
		description: 'Paste a Chinese text and see how many of its words are on each HSK list, which words are above your level, and whether you can read it.'
	},
	'/tools/worksheets': {
		title: msg('Chinese character worksheet generator (free PDF)'),
		description: 'Make printable Chinese writing worksheets from any words: stroke order, tracing boxes, pinyin and meaning on a Tianzige or Mizige grid. Free PDF download.'
	},
	'/tools/flashcards': {
		title: msg('Printable Chinese flashcards (free PDF)'),
		description: 'Turn any Chinese word list or HSK level into two-sided flashcards that line up on a duplex printer. Pick what goes on the front and back, then print.'
	},
	'/tools': {
		title: msg('Free tools for learning Chinese'),
		description: 'Study tools for Mandarin learners: a book reader, an HSK level checker, stroke practice worksheets and printable flashcards.'
	},
	'/dictionary': {
		title: msg('Chinese dictionary with stroke order and audio'),
		description: 'Look up Chinese words by character, pinyin or English: readings, meanings, stroke order, components, word origins, audio and example sentences.'
	},
	'/hsk': {
		title: msg('HSK word lists and free Anki decks (2025 and 2012)'),
		description: 'All HSK 3.0 (2025) and HSK 2.0 (2012) vocabulary with pinyin, zhuyin and meanings. Download each level as PDF, Excel, CSV or Word, or as a free Anki deck.'
	},
	'/decks': {
		title: msg('Free HSK Anki decks'),
		description: 'Ready-made Anki decks for every HSK level, with audio and stroke order.',
		canonical: '/hsk'
	},
	'/radicals': {
		title: msg('The 214 Kangxi radicals: list, meanings, stroke order'),
		description: 'All 214 Chinese radicals with meaning, pinyin, stroke order animation, oracle bone to modern forms, and the characters each one builds. Free Anki deck.'
	},
	'/create': {
		title: msg('Chinese Anki deck maker with audio and stroke order'),
		description: 'Paste Chinese words and get an Anki deck: pinyin, meaning, audio, example sentences and stroke order writing cards. Free, made in your browser.'
	},
	'/words': { title: msg('My words'), description: 'The decks you built and the words you saved, kept in this browser.', hidden: true },
	'/books': {
		title: msg('HSK workbooks and Chinese writing practice books'),
		description: 'Printed Chinese workbooks for HSK 1 to 6, picture dictionaries and a book of the 214 Kangxi radicals, with stroke order and writing space. On Amazon.'
	},
	'/shop': {
		title: msg('Premium Chinese Anki decks'),
		description: 'Premium Anki decks for Mandarin: HSK decks with recognition and writing cards, a sentence deck, the 214 Kangxi radicals, and print-ready PDFs.'
	},
	'/signin': { title: msg('Sign in'), description: 'Sign in to sync your progress between devices.', hidden: true },
	'/account': { title: msg('Profile'), description: 'Your profile and synced progress.', hidden: true },
	'/docs': { title: 'Help: Chinese Anki decks and card templates', description: 'How to use the Anki-xiehanzi decks and card templates to learn to read and write Chinese characters in Anki on desktop, iPhone and Android.' },
	'/docs/contributing': { title: 'Contributing', description: 'How to report a wrong pinyin or meaning, improve the word lists, translate, or add a card design to the Anki-xiehanzi project.' },
	'/docs/export-deck': { title: 'How to make a Chinese Anki deck', description: 'Step by step: paste your Chinese words, choose the card design and fields, and export an Anki deck with pinyin, audio and stroke order.' },
	'/docs/faq': { title: 'Questions about learning Chinese with Anki', description: 'Answers about the Anki-xiehanzi decks: importing them, writing characters on the card, audio, tone colours, updates and using them on a phone.' },
	'/docs/features': { title: 'What is on each Chinese Anki card', description: 'What the free Chinese Anki decks hold: simplified and traditional characters, pinyin, zhuyin, meaning, audio, stroke order and writing practice.' },
	'/docs/privacy': { title: 'Privacy policy', description: 'What Anki-xiehanzi stores in your browser, what is synced when you sign in, and how to delete it.' },
	'/docs/send-to-anki': { title: 'Send Chinese words to Anki with AnkiConnect', description: 'Set up AnkiConnect once, then send Chinese words and decks from the browser straight into Anki, without files to import.' },
	'/docs/studying': { title: 'How to study Chinese characters in Anki', description: 'How the reading and writing cards work in Anki: drawing strokes, hints, audio, tone colours, and which cards to start with.' },
	'/docs/terms': { title: 'Terms of use', description: 'The terms for using Anki-xiehanzi, its free decks and its premium decks.' }
};

export const fullTitle = (s: PageSeo): string => `${s.title} · ${BRAND}`;

/** A site path as its one public address: no trailing slash except the homepage's. */
export const absolute = (path: string): string => `${SITE}${path === '/' ? '/' : path.replace(/\/+$/, '')}`;

/** Cuts at a word or a comma, so a description never ends inside one. */
export function clip(text: string, max = 158): string {
	if (text.length <= max) return text;
	const cut = text.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('，'), cut.lastIndexOf('。'), max / 2)).replace(/[\s,;:，；。]+$/, '')}…`;
}

/** The page's schema.org data, ready for a script tag (no `<` can close it early). */
export function jsonLd(path: string, s: PageSeo): string | null {
	const graph: Record<string, unknown>[] = [];
	if (path === '/')
		graph.push({ '@type': 'WebSite', name: BRAND, url: absolute('/'), description: s.description, inLanguage: 'en' });
	if (s.crumbs)
		graph.push({
			'@type': 'BreadcrumbList',
			itemListElement: [...s.crumbs, [s.title, path] as const].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(p) }))
		});
	if (s.ld) graph.push({ url: absolute(path), ...s.ld });
	return graph.length ? JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') : null;
}
