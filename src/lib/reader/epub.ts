/**
 * EPUB → text blocks and pictures. The book's own HTML and CSS are never put on
 * the page: only its text is kept, so nothing in a file can run here.
 */
import type JSZipType from 'jszip';
import { BookError, paginate, type Block, type OpenedBook, type Section, type TocEntry } from './book';
import { tr } from '../tr';

const BLOCK = new Set(
	'p div h1 h2 h3 h4 h5 h6 li ul ol dl dt dd blockquote section article aside header footer figure figcaption table tr td th pre hr nav main body'.split(' ')
);
const SKIP = new Set(['script', 'style', 'head', 'rt', 'rp', 'template']);

/** `OEBPS/text/` + `../img/a.png` → `OEBPS/img/a.png`. */
export function resolvePath(dir: string, href: string): string {
	let path = href.split(/[?#]/)[0];
	try {
		path = decodeURIComponent(path);
	} catch {
		// A bare % in a file name: use it as written.
	}
	const parts = path.startsWith('/') ? [] : dir.split('/').filter(Boolean);
	for (const p of path.split('/')) {
		if (p === '..') parts.pop();
		else if (p && p !== '.') parts.push(p);
	}
	return parts.join('/');
}
const dirOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);

/** One chapter file's blocks, and where each `id` in it falls (the contents may point inside a file). */
export function htmlBlocks(doc: Document, dir: string): { blocks: Block[]; marks: Map<string, number> } {
	const blocks: Block[] = [];
	const marks = new Map<string, number>();
	let text = '';
	let heading = false;
	const flush = () => {
		const t = text.replace(/[\s\u3000]+/g, ' ').trim();
		if (t) blocks.push(heading ? { t, h: true } : { t });
		text = '';
	};
	const walk = (el: Element) => {
		const tag = el.localName.toLowerCase();
		if (SKIP.has(tag)) return;
		const isBlock = BLOCK.has(tag);
		if (isBlock) flush();
		const id = el.getAttribute('id') ?? (tag === 'a' ? el.getAttribute('name') : null);
		if (id) marks.set(id, blocks.length);
		if (tag === 'br') return flush();
		if (tag === 'img' || tag === 'image') {
			const src = el.getAttribute('src') ?? el.getAttribute('href') ?? el.getAttribute('xlink:href');
			if (src && !/^(?:https?|data):/i.test(src)) {
				flush();
				blocks.push({ t: '', img: resolvePath(dir, src) });
			}
			return;
		}
		const was = heading;
		if (/^h[1-6]$/.test(tag)) heading = true;
		for (const n of el.childNodes) {
			if (n.nodeType === 3 || n.nodeType === 4) text += n.nodeValue ?? '';
			else if (n.nodeType === 1) walk(n as Element);
		}
		if (isBlock) flush();
		heading = was;
	};
	if (doc.body ?? doc.documentElement) walk(doc.body ?? doc.documentElement);
	flush();
	return { blocks, marks };
}

const byName = (root: Document | Element, name: string): Element[] => [...root.getElementsByTagNameNS('*', name)];

/** A chapter file is meant to be XML; one with a mistake in it is read as HTML instead. */
function parseMarkup(src: string, type: 'application/xml' | 'application/xhtml+xml'): Document {
	const parser = new DOMParser();
	const doc = parser.parseFromString(src, type);
	return type === 'application/xhtml+xml' && doc.getElementsByTagName('parsererror').length
		? parser.parseFromString(src, 'text/html')
		: doc;
}

interface TocLink {
	title: string;
	path: string;
	id: string;
}

export async function parseEpub(bytes: ArrayBuffer | Uint8Array, name: string): Promise<OpenedBook> {
	const JSZip = (await import('jszip')).default;
	let zip: JSZipType;
	try {
		zip = await JSZip.loadAsync(bytes);
	} catch {
		throw new BookError(tr('This file is damaged: it does not open as an EPUB.'));
	}
	const read = async (path: string) => (await zip.file(path)?.async('string')) ?? '';
	const xml = async (path: string) => parseMarkup(await read(path), 'application/xml');

	const opfPath = byName(await xml('META-INF/container.xml'), 'rootfile')[0]?.getAttribute('full-path');
	if (!opfPath || !zip.file(opfPath)) throw new BookError(tr('This file is damaged: it does not open as an EPUB.'));
	const opf = await xml(opfPath);
	const root = dirOf(opfPath);

	const items = new Map<string, { path: string; type: string; props: string }>();
	for (const it of byName(opf, 'item'))
		items.set(it.getAttribute('id') ?? '', {
			path: resolvePath(root, it.getAttribute('href') ?? ''),
			type: it.getAttribute('media-type') ?? '',
			props: it.getAttribute('properties') ?? ''
		});
	const spineEl = byName(opf, 'spine')[0];
	const spine = byName(opf, 'itemref')
		.map((r) => items.get(r.getAttribute('idref') ?? ''))
		.filter((it) => it && zip.file(it.path) && !it.props.split(' ').includes('nav'))
		.map((it) => it!.path);

	// Contents: the EPUB 3 nav page, else the EPUB 2 NCX.
	const links: TocLink[] = [];
	const link = (dir: string, href: string | null | undefined, title: string | null | undefined) => {
		const t = (title ?? '').replace(/\s+/g, ' ').trim();
		if (href && t) links.push({ title: t, path: resolvePath(dir, href), id: decodeURIComponent(href.split('#')[1] ?? '') });
	};
	const nav = [...items.values()].find((it) => it.props.split(' ').includes('nav'));
	if (nav) {
		const doc = parseMarkup(await read(nav.path), 'application/xhtml+xml');
		const navs = byName(doc, 'nav');
		const toc = navs.find((n) => [...n.attributes].some((a) => a.localName === 'type' && a.value === 'toc')) ?? navs[0];
		if (toc) for (const a of byName(toc, 'a')) link(dirOf(nav.path), a.getAttribute('href'), a.textContent);
	}
	const ncx = items.get(spineEl?.getAttribute('toc') ?? '') ?? [...items.values()].find((it) => it.type === 'application/x-dtbncx+xml');
	if (!links.length && ncx)
		for (const p of byName(await xml(ncx.path), 'navPoint'))
			link(dirOf(ncx.path), byName(p, 'content')[0]?.getAttribute('src'), byName(p, 'text')[0]?.textContent);

	const sections: Section[] = [];
	const toc: TocEntry[] = [];
	const used = new Set<string>();
	let title = '';
	for (const path of spine) {
		const { blocks, marks } = htmlBlocks(parseMarkup(await read(path), 'application/xhtml+xml'), dirOf(path));
		if (!blocks.length) continue;
		for (const b of blocks) if (b.img) used.add(b.img);
		// Every contents entry in this file starts a section at its anchor.
		const cuts = links
			.filter((l) => l.path === path)
			.map((l) => ({ title: l.title, at: Math.min(marks.get(l.id) ?? 0, blocks.length - 1) }))
			.sort((a, b) => a.at - b.at);
		if (!cuts.length || cuts[0].at > 0)
			sections.push({ title: cuts.length ? title : (blocks.find((b) => b.h)?.t ?? title), blocks: blocks.slice(0, cuts[0]?.at) });
		cuts.forEach((c, i) => {
			toc.push({ title: c.title, at: sections.length });
			title = c.title;
			sections.push({ title, blocks: blocks.slice(c.at, cuts[i + 1]?.at) });
		});
	}
	if (!sections.some((s) => s.blocks.some((b) => b.t))) {
		throw new BookError(
			zip.file('META-INF/encryption.xml') ? tr('This book is copy-protected, so its text cannot be read.') : tr('There is no text in this book.')
		);
	}

	const images = new Map<string, Blob>();
	const types = new Map([...items.values()].map((it) => [it.path, it.type]));
	const picture = async (path: string): Promise<Blob | undefined> => {
		const data = await zip.file(path)?.async('uint8array');
		return data && new Blob([data as Uint8Array<ArrayBuffer>], { type: types.get(path) || 'image/jpeg' });
	};
	for (const path of used) {
		const blob = await picture(path);
		if (blob) images.set(path, blob);
	}
	const coverId = byName(opf, 'meta').find((m) => m.getAttribute('name') === 'cover')?.getAttribute('content');
	const cover = [...items.values()].find((it) => it.props.split(' ').includes('cover-image')) ?? items.get(coverId ?? '');
	return {
		title: byName(opf, 'title')[0]?.textContent?.trim() || name,
		author: byName(opf, 'creator')[0]?.textContent?.trim() || undefined,
		kind: 'epub',
		...paginate(sections, toc),
		images,
		cover: cover?.type.startsWith('image/') ? await picture(cover.path) : undefined
	};
}
