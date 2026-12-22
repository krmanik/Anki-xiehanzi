/**
 * Page numbers for a book that has none. A text's pages depend on the window and
 * the letters, and only the open section is laid out, so the others are counted
 * by lines; a section seen once keeps its real count. Pure.
 */
import type { Block } from './book';

export interface Grid {
	/** Characters on a line. */
	chars: number;
	/** Lines on a page (both columns, when there are two). */
	lines: number;
}

export function guessPages(blocks: Block[], { chars, lines }: Grid): number {
	let n = 0;
	for (const b of blocks) {
		if (b.img) n += lines * 0.45;
		else if (b.h) n += 1.8 * Math.ceil((b.t.length * 1.2) / chars);
		else n += Math.ceil((b.t.length + 1) / chars) + 0.15;
	}
	return Math.max(1, Math.ceil(n / Math.max(1, lines)));
}

export interface PageCount {
	/** The number of each section's first page, from 0. */
	starts: number[];
	total: number;
}
export function countPages(guesses: number[], real: ReadonlyMap<number, number>): PageCount {
	let total = 0;
	const starts = guesses.map((g, i) => {
		const at = total;
		total += real.get(i) ?? g;
		return at;
	});
	return { starts, total: Math.max(1, total) };
}

/** The section that page `n` of the book is in, and the page's number there. */
export function findPage(starts: number[], n: number): { s: number; page: number } {
	let lo = 0;
	let hi = starts.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (starts[mid] <= n) lo = mid;
		else hi = mid - 1;
	}
	return { s: lo, page: Math.max(0, n - (starts[lo] ?? 0)) };
}
