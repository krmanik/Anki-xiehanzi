/** Plain text and Markdown files: their encoding, chapters and paragraphs. Pure. */
import type { Block, OpenedBook, Section, TocEntry } from './book';
import { paginate } from './book';
import { tr } from '../tr';

/** Common characters of each script: the right decoding of a file is full of them. */
const COMMON = new Set([...'的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作里這個們來為國說時會對過發後裡麼']);

const score = (s: string): number => {
	let n = 0;
	for (const ch of s) n += COMMON.has(ch) ? 2 : ch === '\ufffd' ? -10 : /[\ue000-\uf8ff]/.test(ch) ? -5 : 0;
	return n;
};

/** Chinese text files come as UTF-8, UTF-16, GB18030 (most novels) or Big5 (Taiwan). */
export function decodeText(bytes: Uint8Array): string {
	const as = (enc: string, fatal = false) => new TextDecoder(enc, { fatal }).decode(bytes);
	if (bytes[0] === 0xff && bytes[1] === 0xfe) return as('utf-16le');
	if (bytes[0] === 0xfe && bytes[1] === 0xff) return as('utf-16be');
	try {
		return as('utf-8', true);
	} catch {
		const gb = as('gb18030');
		const big5 = as('big5');
		return score(big5.slice(0, 20000)) > score(gb.slice(0, 20000)) ? big5 : gb;
	}
}

/** 第一章 …, 第12回 …, 序章, 尾声, Chapter 3: a line of its own that opens a chapter. */
const CHAPTER =
	/^(?:第\s*[零〇一二三四五六七八九十百千两兩\d０-９]+\s*[章回节節卷集部篇幕話话](?:[\s:：、.].*|[^。！？，,]{0,30})?|(?:序|序章|序言|前言|楔子|引子|尾声|尾聲|后记|後記|番外)(?:[\s:：].{0,30})?|chapter\s+[\divxlc]+\b.{0,60})$/iu;

export function parseText(raw: string, name: string, markdown = false): OpenedBook {
	const sections: Section[] = [];
	const toc: TocEntry[] = [];
	let cur: Section = { title: name, blocks: [] };
	const open = (title: string) => {
		if (cur.blocks.length) sections.push(cur);
		cur = { title, blocks: [{ t: title, h: true }] };
		toc.push({ title, at: sections.length });
	};
	for (const line of raw.replace(/^\ufeff/, '').split(/\r\n?|\n/)) {
		// Full-width spaces indent every paragraph of a Chinese novel; the page has its own spacing.
		const t = line.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '');
		if (!t) continue;
		const md = markdown ? /^(#{1,6})\s+(.*?)\s*#*$/.exec(t) : null;
		if (md) {
			if (md[1].length <= 2) open(md[2]);
			else cur.blocks.push({ t: md[2], h: true });
		} else if (t.length <= 60 && CHAPTER.test(t)) open(t);
		else cur.blocks.push({ t: markdown ? plainMarkdown(t) : t });
	}
	if (cur.blocks.length) sections.push(cur);
	return { title: name, kind: 'text', ...paginate(sections, toc) };
}

const plainMarkdown = (t: string): string =>
	t
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/^(?:[-*+]|>)\s+/, '')
		.replace(/(\*\*|__|`)(.+?)\1/g, '$2');

/** A pasted text's name in the library: its first words. */
export function pastedTitle(text: string): string {
	const line = text.trim().split(/\n/)[0].trim();
	const first = line.split(/[。！？!?，,；;]/)[0].trim() || line;
	return [...first].slice(0, 20).join('') || tr('Pasted text');
}

export const blockText = (blocks: Block[]): string => blocks.map((b) => b.t).filter(Boolean).join('\n');
