/**
 * A Learn page's words while the path (280 KB) is still loading, and for search
 * engines, which never load it: its heading, one line, and its topics or words.
 */
export interface Outline {
	title: string;
	lead?: string;
	links?: { href: string; label: string; note?: string }[];
	/** Hanzi, pinyin, meaning. */
	words?: [string, string, string][];
}
