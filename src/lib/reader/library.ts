/**
 * The reader's library: opened files kept in this browser (IndexedDB), never
 * uploaded. `books` holds what the shelf shows, `content` the text, `files` the
 * pictures and, for a PDF, the file itself.
 */
import { BookError, type BookKind, type OpenedBook, type Section, type TocEntry } from './book';
import { tr } from '../tr';

export interface Place {
	/** Section. */
	s: number;
	/** Block in it. */
	b: number;
	/** Word in the block, for a paragraph longer than a page. */
	i?: number;
}
export interface BookMeta {
	/** From the file's bytes, so opening the same file twice is one book. */
	id: string;
	title: string;
	author?: string;
	kind: BookKind;
	added: number;
	opened: number;
	sections: number;
	place: Place;
	/** How far in, 0 to 1. */
	read: number;
	/** Words saved while reading it. */
	words: string[];
	cover?: Blob;
}
export interface BookContent {
	sections: Section[];
	toc: TocEntry[];
}

const STORES = ['books', 'content', 'files'] as const;
type Store = (typeof STORES)[number];
/** Any file bigger than this would stall the browser. */
export const MAX_BYTES = 200 * 1024 * 1024;

let opening: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
	opening ??= new Promise<IDBDatabase>((ok, no) => {
		const r = indexedDB.open('xhz-reader', 1);
		r.onupgradeneeded = () => STORES.forEach((s) => r.result.createObjectStore(s));
		r.onsuccess = () => ok(r.result);
		r.onerror = () => no(r.error);
	}).catch((e) => {
		opening = undefined;
		throw e;
	});
	return opening;
}

/**
 * One transaction; resolves once it is written, with the request's result.
 * It is told to finish by itself, so that a page the phone freezes cannot leave
 * one open: that locks the shelf in every other tab. Seen once in iOS 26, where
 * reading then waited forever, so a read gives up and says what to do.
 */
async function run<T>(stores: Store[], mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
	const tx = (await db()).transaction(stores, mode);
	const req = work(tx);
	tx.commit?.();
	return new Promise((ok, no) => {
		tx.oncomplete = () => ok(req ? req.result : undefined);
		tx.onerror = tx.onabort = () => no(tx.error);
		if (mode === 'readonly') setTimeout(no, 8000, new BookError(tr('The shelf is busy in another tab. Close the other tabs of this site, then reload.')));
	});
}

export async function listBooks(): Promise<BookMeta[]> {
	const all = (await run(['books'], 'readonly', (tx) => tx.objectStore('books').getAll())) as BookMeta[];
	return all.sort((a, b) => b.opened - a.opened);
}
export const getBook = (id: string) => run(['books'], 'readonly', (tx) => tx.objectStore('books').get(id)) as Promise<BookMeta | undefined>;
export const getContent = (id: string) => run(['content'], 'readonly', (tx) => tx.objectStore('content').get(id)) as Promise<BookContent | undefined>;
export const getFile = (id: string, path: string) => run(['files'], 'readonly', (tx) => tx.objectStore('files').get(`${id}/${path}`)) as Promise<Blob | undefined>;

export async function saveBook(meta: BookMeta): Promise<void> {
	await run(['books'], 'readwrite', (tx) => void tx.objectStore('books').put(meta, meta.id));
}
export async function removeBook(id: string): Promise<void> {
	await run([...STORES], 'readwrite', (tx) => {
		tx.objectStore('books').delete(id);
		tx.objectStore('content').delete(id);
		tx.objectStore('files').delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`));
	});
}

async function hash(bytes: ArrayBuffer): Promise<string> {
	const sum = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
	return [...sum.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Puts an opened book on the shelf. */
async function shelve(id: string, book: OpenedBook, pdf?: ArrayBuffer): Promise<string> {
	const now = Date.now();
	const meta: BookMeta = {
		id,
		title: book.title,
		author: book.author,
		kind: book.kind,
		added: now,
		opened: now,
		sections: book.sections.length,
		place: { s: 0, b: 0 },
		read: 0,
		words: [],
		cover: book.cover
	};
	try {
		await run([...STORES], 'readwrite', (tx) => {
			tx.objectStore('books').put(meta, id);
			tx.objectStore('content').put({ sections: book.sections, toc: book.toc } satisfies BookContent, id);
			for (const [path, blob] of book.images ?? []) tx.objectStore('files').put(blob, `${id}/${path}`);
			if (pdf) tx.objectStore('files').put(new Blob([pdf], { type: 'application/pdf' }), `${id}/file.pdf`);
		});
	} catch (e) {
		if ((e as Error)?.name === 'QuotaExceededError') throw new BookError(tr('There is no room left for this file. Remove a book first.'));
		throw e;
	}
	// Ask the browser not to clear the shelf when the disk runs low.
	void navigator.storage?.persist?.().catch(() => {});
	return id;
}

export const FILE_TYPES = ['epub', 'pdf', 'txt', 'md', 'srt', 'vtt', 'ass', 'ssa'];

/** Reads a file and puts it on the shelf; a file already there just opens. Returns its id. */
export async function addFile(file: File): Promise<string> {
	const ext = file.name.toLowerCase().split('.').pop() ?? '';
	const name = file.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || tr('Untitled');
	if (file.size > MAX_BYTES) throw new BookError(tr('This file is over 200 MB, too big to open here.'));
	const bytes = await file.arrayBuffer();
	const head = new TextDecoder('latin1').decode(bytes.slice(0, 5));
	const isPdf = head === '%PDF-';
	if (!isPdf && !FILE_TYPES.includes(ext)) throw new BookError(tr('Open an EPUB, PDF, text or subtitle file.'));
	const id = await hash(bytes);
	if (await getBook(id)) return id;

	if (isPdf) return shelve(id, await (await import('./pdf')).parsePdf(bytes, name), bytes);
	if (ext === 'pdf') throw new BookError(tr('This PDF is damaged and does not open.'));
	if (ext === 'epub') return shelve(id, await (await import('./epub')).parseEpub(bytes, name));
	const { decodeText, parseText } = await import('./text');
	const text = decodeText(new Uint8Array(bytes));
	if (['srt', 'vtt', 'ass', 'ssa'].includes(ext)) return shelve(id, (await import('./subtitles')).parseSubtitles(text, name));
	const book = parseText(text, name, ext === 'md');
	if (!book.sections.length) throw new BookError(tr('This file is empty.'));
	return shelve(id, book);
}

export async function addText(text: string): Promise<string> {
	const { parseText, pastedTitle } = await import('./text');
	const book = parseText(text, pastedTitle(text));
	if (!book.sections.length) throw new BookError(tr('There is no text here.'));
	const id = await hash(new TextEncoder().encode(text).buffer as ArrayBuffer);
	return (await getBook(id)) ? id : shelve(id, book);
}

/** A classic from the story library, on the shelf like any other book, so its place is kept. */
export async function addStory(s: { id: string; title: string; author: string; lines?: string[] }, cover?: Blob): Promise<string> {
	const id = `story-${s.id}`;
	if (await getBook(id)) return id;
	const { paginate } = await import('./book');
	const { sections, toc } = paginate([{ title: s.title, blocks: [{ t: s.title, h: true }, { t: s.author }, ...(s.lines ?? []).map((t) => ({ t }))] }], []);
	return shelve(id, { title: s.title, author: s.author, kind: 'text', sections, toc, cover });
}
