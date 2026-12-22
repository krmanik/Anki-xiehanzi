/** Text → words to tap: segmentation laid back over the original text, and which reading each word has here. Pure. */
import { droppedFromLevel } from '$lib/dict/corrections';
import { HANZI } from './book';

export interface Token {
	/** As printed, traditional text included. */
	t: string;
	/** The word in simplified characters, to look up; absent for everything that is not Chinese. */
	w?: string;
	/** Where it starts in its block, in characters. */
	at: number;
}

/**
 * Lays the cut (made on simplified text) over the text as printed: both have
 * the same number of characters, so a traditional book stays traditional.
 */
export function layTokens(text: string, simplified: string, cut: string[]): Token[] {
	const shown = [...text];
	const plain = [...simplified];
	const same = shown.length === plain.length;
	const out: Token[] = [];
	let at = 0;
	for (const c of cut) {
		const n = [...c].length;
		const t = same ? shown.slice(at, at + n).join('') : c;
		const last = out.at(-1);
		if (HANZI.test(c)) out.push({ t, w: c, at });
		// Runs of anything else are one piece, so a line can break where the browser wants.
		else if (last && !last.w) last.t += t;
		else out.push({ t, at });
		at += n;
	}
	return out;
}

const COUNTED = /^[一二三四五六七八九十百千万亿两半几每这那哪某第各]/;

/**
 * Splits a piece the dictionary does not have (十个, 看到了, 每一天) into the
 * longest words it does have. Null when it is better left whole: a name.
 */
export function splitUnknown(word: string, has: (w: string) => boolean): string[] | null {
	const chars = [...word];
	const out: string[] = [];
	for (let i = 0; i < chars.length; ) {
		let n = Math.min(chars.length - i, chars.length - 1);
		while (n > 1 && !has(chars.slice(i, i + n).join(''))) n--;
		out.push(chars.slice(i, i + n).join(''));
		i += n;
	}
	return out.length > 1 && (COUNTED.test(word) || out.some((w) => [...w].length > 1)) ? out : null;
}

/**
 * The reading a few common characters have in this place, numbered, where the
 * dictionary's first one is often wrong: 慢慢地 de, 我得走 děi, 三只猫 zhī.
 */
export function readingHere(word: string, prev: string | undefined): string | undefined {
	if (word === '地') return prev && [...prev].length > 1 && !/[个块片的这那]$/.test(prev) ? 'de5' : 'di4';
	if (word === '得') return prev && /^(?:我|你|他|她|它|您|咱|我们|你们|他们|她们|咱们|大家|谁|还|都|就|也|总|又|必|非|可|现在|今天|明天)$/.test(prev) ? 'dei3' : 'de5';
	if (word === '只') return prev && /[一二三四五六七八九十百千两几每这那哪半\d]$/.test(prev) ? 'zhi1' : 'zhi3';
	return undefined;
}

/** Cuts a paragraph where a voice would pause: `[from, to)` in characters. */
export function sentences(text: string): [number, number][] {
	const out: [number, number][] = [];
	let at = 0;
	for (const s of text.match(/[^。！？!?；;…\n]*(?:[。！？!?；;…\n]+[”’」』）)"]*|$)/gu) ?? []) {
		const n = [...s].length;
		if (n && /[\p{L}\p{N}]/u.test(s)) out.push([at, at + n]);
		else if (n && out.length) out.at(-1)![1] = at + n;
		at += n;
	}
	return out;
}

/** `new-2,new-3` → 2: the first list a word is on. */
export function hskLevel(raw: string | null, word: string): number | null {
	for (const token of (raw ?? '').split(',')) {
		const m = /^new-(\d)/.exec(token);
		if (m && !droppedFromLevel(token, word)) return Number(m[1]);
	}
	return null;
}
