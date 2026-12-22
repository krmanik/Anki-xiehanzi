/** A file opened in the reader, whatever it was: sections of plain-text blocks. Pure. */

export type BookKind = 'epub' | 'pdf' | 'text' | 'subtitle';

export interface Block {
	/** The text; empty for a picture. */
	t: string;
	/** A heading. */
	h?: true;
	/** A picture: its key in `OpenedBook.images`. */
	img?: string;
	/** A subtitle line: when it starts, in seconds. */
	at?: number;
}

export interface Section {
	title: string;
	blocks: Block[];
}

export interface TocEntry {
	title: string;
	/** Index of the section it opens. */
	at: number;
}

export interface OpenedBook {
	title: string;
	author?: string;
	kind: BookKind;
	sections: Section[];
	toc: TocEntry[];
	images?: Map<string, Blob>;
	cover?: Blob;
}

/** What a parser throws when the reader should tell the user why. */
export class BookError extends Error {}

export const HANZI = /[㐀-鿿豈-﫿\u{20000}-\u{323af}]/u;

/** About three phone screens with pinyin: more, and a page of tappable words takes too long to draw. */
export const SECTION_CHARS = 2400;
const SECTION_BLOCKS = 160;

/** Cuts one long block at sentence ends, so that a text without line breaks still pages. */
function splitBlock(b: Block, max: number): Block[] {
	if (b.t.length <= max) return [b];
	const out: Block[] = [];
	let cur = '';
	for (const s of b.t.match(/[^。！？!?\n]*[。！？!?\n]+[”’」』）)]*|[^。！？!?\n]+$/gu) ?? [b.t]) {
		if (cur && cur.length + s.length > max) {
			out.push({ ...b, t: cur });
			cur = '';
		}
		cur += s;
		while (cur.length > max) {
			out.push({ ...b, t: cur.slice(0, max) });
			cur = cur.slice(max);
		}
	}
	if (cur) out.push({ ...b, t: cur });
	return out;
}

/**
 * Splits long sections into parts of about `max` characters. The parts keep the
 * section's title, and the contents still point at its first part. Empty
 * sections go; a contents entry for one opens the next section with text.
 */
export function paginate(sections: Section[], toc: TocEntry[], max = SECTION_CHARS): { sections: Section[]; toc: TocEntry[] } {
	const out: Section[] = [];
	const first: number[] = [];
	for (const s of sections) {
		first.push(out.length);
		let part: Block[] = [];
		let size = 0;
		const flush = () => {
			if (part.length) out.push({ title: s.title, blocks: part });
			part = [];
			size = 0;
		};
		for (const b of s.blocks.flatMap((x) => splitBlock(x, max))) {
			if (size && (size + b.t.length > max || part.length >= SECTION_BLOCKS)) flush();
			part.push(b);
			size += b.t.length;
		}
		// A few words left over read better at the end of the part before.
		if (size < max / 8 && out.length > first.at(-1)!) out.at(-1)!.blocks.push(...part);
		else flush();
	}
	const last = Math.max(0, out.length - 1);
	return { sections: out, toc: toc.map((e) => ({ title: e.title, at: Math.min(first[e.at] ?? last, last) })) };
}
