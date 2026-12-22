/**
 * What a PDF page says, from where its pieces of text sit: lines, then
 * paragraphs, and which character is under a tap. Pure; `pdf.ts` does the file.
 */
import { HANZI, type Block } from './book';

/** One piece of text as placed on the page: units of the page at scale 1, y downwards. */
export interface Piece {
	str: string;
	x: number;
	/** The baseline. */
	y: number;
	w: number;
	size: number;
	/** How wide a full-width character is, when the text is stretched or squeezed. */
	em?: number;
}

export interface PdfChar {
	ch: string;
	x: number;
	w: number;
}
export interface PdfLine {
	text: string;
	chars: PdfChar[];
	x: number;
	/** Right edge. */
	r: number;
	/** The baseline. */
	y: number;
	size: number;
	/** Where text starts again after a gap in the line: the text beside a label. */
	stops: number[];
}

/** Hanzi and full-width marks are as wide as the font size; other letters about half. */
const wide = (ch: string) => /[\u1100-\u11ff\u2e80-\uffef]/.test(ch) || ch.length > 1;

export function pdfLines(pieces: Piece[]): PdfLine[] {
	const lines: PdfLine[] = [];
	for (const p of pieces) {
		if (!p.str.trim() || !p.size) continue;
		const chars = [...p.str];
		// Full-width characters are one em; the others share what is left. A piece
		// that does not add up that way is shared out two to one.
		const em = p.em || p.size;
		const full = chars.filter(wide).length;
		const rest = chars.length - full;
		const unit = p.w / (full * 2 + rest);
		const narrow = rest ? (p.w - full * em) / rest : unit;
		const fits = rest > 0 && narrow > em * 0.15 && narrow < em * 1.1;
		let x = p.x;
		const placed = chars.map((ch) => {
			const w = fits ? (wide(ch) ? em : narrow) : unit * (wide(ch) ? 2 : 1);
			const c = { ch, x, w };
			x += w;
			return c;
		});
		const last = lines.at(-1);
		const gap = last ? p.x - last.r : 0;
		// The next piece of the same line: same baseline, just to the right. A wide gap is a table or a column.
		if (last && Math.abs(last.y - p.y) < last.size * 0.4 && gap > -last.size * 0.5 && gap < last.size * 2.5) {
			const between = last.chars.at(-1)!.ch + placed[0].ch;
			const apart = gap > last.size * 0.6;
			if ((apart || (gap > last.size * 0.18 && !HANZI.test(between))) && !/\s/.test(between)) last.chars.push({ ch: ' ', x: last.r, w: gap });
			if (apart) last.stops.push(p.x);
			last.chars.push(...placed);
			last.r = p.x + p.w;
			last.size = Math.max(last.size, p.size);
		} else lines.push({ text: '', chars: placed, x: p.x, r: p.x + p.w, y: p.y, size: p.size, stops: [] });
	}
	for (const l of lines) l.text = l.chars.map((c) => c.ch).join('');
	return lines;
}

/** Whether `next` starts a new paragraph after `prev`, on a page of text `right` wide. */
function breaks(prev: PdfLine, next: PdfLine, left: number, right: number): boolean {
	const drop = next.y - prev.y;
	if (Math.abs(next.size - prev.size) > prev.size * 0.15) return true;
	if (drop > prev.size * 2.4 || (drop >= 0 && drop < prev.size * 0.4)) return true;
	// Up the page: the next column goes on with a line that was full.
	if (prev.r < right - prev.size * 2.5) return true;
	// 能力  具备一定的…  : the lines under the text beside a label go on with it.
	if (prev.stops.some((x) => Math.abs(x - next.x) < next.size * 0.5)) return false;
	return drop > 0 && next.x > left + next.size * 1.2 && prev.x < next.x - next.size * 0.8;
}

const margins = (lines: PdfLine[]) => ({ left: Math.min(...lines.map((l) => l.x)), right: Math.max(...lines.map((l) => l.r)) });
const PAGE_NUMBER = /^[\s\-–—·•.]*(?:\d{1,4}|第\s*\d{1,4}\s*页)[\s\-–—·•.]*$/;

/** The page as paragraphs; the page number and drawn-out dots go. */
export function pdfBlocks(all: PdfLine[]): Block[] {
	const lines = all.filter((l, i) => !((i < 2 || i >= all.length - 2) && PAGE_NUMBER.test(l.text)));
	if (!lines.length) return [];
	const { left, right } = margins(lines);
	const sizes = lines.flatMap((l) => l.chars.map(() => l.size)).sort((a, b) => a - b);
	const body = sizes[Math.floor(sizes.length / 2)];
	const blocks: Block[] = [];
	lines.forEach((l, i) => {
		const text = l.text.replace(/[.·…]{6,}/g, ' … ').trim();
		if (!text) return;
		const prev = lines[i - 1];
		if (!prev || !blocks.length || breaks(prev, l, left, right)) {
			blocks.push(l.size > body * 1.25 && text.length <= 40 ? { t: text, h: true } : { t: text });
			return;
		}
		const b = blocks.at(-1)!;
		b.t += HANZI.test(b.t.slice(-1) + text[0]) || /[，。！？、；：”’）》]$/.test(b.t) ? text : ` ${text}`;
	});
	return blocks;
}

export interface PdfHit {
	/** The tapped line with a little of its neighbours, so a word cut by the line end is whole. */
	text: string;
	/** The tapped character's place in `text`, counted in characters. */
	at: number;
	/** `text[from]` is the line's first character. */
	from: number;
	line: PdfLine;
}

/** What is under a tap at (x, y), or null. */
export function pdfHit(lines: PdfLine[], x: number, y: number): PdfHit | null {
	let best: { i: number; c: number; d: number } | null = null;
	lines.forEach((l, i) => {
		const top = l.y - l.size;
		const bottom = l.y + l.size * 0.25;
		const pad = l.size * 0.3;
		if (y < top - pad || y > bottom + pad || x < l.x - pad || x > l.r + pad) return;
		const c = l.chars.findIndex((ch) => x < ch.x + ch.w);
		const d = Math.abs(y - (top + bottom) / 2);
		if (!best || d < best.d) best = { i, c: c < 0 ? l.chars.length - 1 : c, d };
	});
	if (!best) return null;
	const { i, c } = best as { i: number; c: number };
	const { left, right } = margins(lines);
	const line = lines[i];
	const prev = lines[i - 1];
	const next = lines[i + 1];
	const before = prev && !breaks(prev, line, left, right) ? prev.chars.slice(-6).map((p) => p.ch) : [];
	const after = next && !breaks(line, next, left, right) ? next.chars.slice(0, 6).map((p) => p.ch) : [];
	return { text: [...before, ...line.chars.map((p) => p.ch), ...after].join(''), at: before.length + c, from: before.length, line };
}
