/** PDF files, with pdf.js. Loaded only when a PDF is opened. */
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { BookError, type OpenedBook, type TocEntry } from './book';
import { pdfLines, type PdfLine } from './pdfText';
import { tr } from '../tr';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Character maps for PDFs that name a Chinese encoding (GBK-EUC-H, UniGB-…)
 * without spelling it out: without them the text comes out empty. The two
 * decoders are for scans, whose pages are JPEG 2000 or JBIG2 pictures.
 */
const FILES = import.meta.glob<string>(
	['/node_modules/pdfjs-dist/cmaps/*.bcmap', '/node_modules/pdfjs-dist/wasm/{jbig2,openjpeg}.wasm'],
	{ query: '?url&no-inline', import: 'default', eager: true }
);
const byName = new Map(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));

class BundledFiles {
	async fetch({ filename }: { kind: string; filename: string }): Promise<Uint8Array> {
		const url = byName.get(filename);
		if (!url) throw new Error(`Not bundled: ${filename}`);
		const r = await fetch(url);
		if (!r.ok) throw new Error(`${filename}: ${r.status}`);
		return new Uint8Array(await r.arrayBuffer());
	}
}

export type PdfDoc = pdfjs.PDFDocumentProxy;
export type PdfPageProxy = pdfjs.PDFPageProxy;
type TextContent = Awaited<ReturnType<PdfPageProxy['getTextContent']>>;

export async function openPdf(data: ArrayBuffer): Promise<PdfDoc> {
	try {
		return await pdfjs.getDocument({
			// pdf.js hands the buffer to its worker, which empties the caller's copy.
			data: new Uint8Array(data.slice(0)),
			BinaryDataFactory: BundledFiles,
			useWorkerFetch: false,
			cMapUrl: 'bundled/',
			cMapPacked: true,
			wasmUrl: 'bundled/'
		}).promise;
	} catch (e) {
		if ((e as Error)?.name === 'PasswordException') throw new BookError(tr('This PDF is locked with a password.'));
		throw new BookError(tr('This PDF is damaged and does not open.'));
	}
}

export async function pageLines(page: PdfPageProxy): Promise<PdfLine[]> {
	const view = page.getViewport({ scale: 1 });
	// Read by hand: pdf.js's own `getTextContent` loops over the stream in a way iOS Safari cannot.
	const reader = page.streamTextContent().getReader();
	const items: TextContent['items'] = [];
	for (let part = await reader.read(); !part.done; part = await reader.read()) items.push(...part.value.items);
	return pdfLines(
		items.flatMap((it) => {
			if (!('str' in it)) return [];
			const m = pdfjs.Util.transform(view.transform, it.transform);
			return [{ str: it.str, x: m[4], y: m[5], w: it.width, size: Math.hypot(m[2], m[3]), em: Math.hypot(m[0], m[1]) }];
		})
	);
}

/** Draws a page `width` CSS pixels wide, as sharp as the screen up to 2400 pixels. Returns page units → pixels. */
export async function drawPage(page: PdfPageProxy, canvas: HTMLCanvasElement, width: number, dpr = Math.min(devicePixelRatio || 1, 2400 / width), signal?: AbortSignal): Promise<number> {
	const scale = width / page.getViewport({ scale: 1 }).width;
	const viewport = page.getViewport({ scale: scale * dpr });
	canvas.width = Math.round(viewport.width);
	canvas.height = Math.round(viewport.height);
	const task = page.render({ canvas, viewport });
	signal?.addEventListener('abort', () => task.cancel());
	await task.promise;
	return scale;
}

/**
 * The library's entry for a PDF. Its pages are read one at a time when they are
 * opened, so a 500-page book opens at once; `sections` only names them.
 */
export async function parsePdf(data: ArrayBuffer, name: string): Promise<OpenedBook> {
	const doc = await openPdf(data);
	try {
		// A scan has no text at all: say so now, not on every page.
		let text = 0;
		for (let i = 1; i <= Math.min(12, doc.numPages) && text < 20; i++)
			for (const l of await pageLines(await doc.getPage(i))) text += l.chars.length;
		if (text < 20) throw new BookError(tr('This PDF is made of pictures: there is no text in it to tap.'));

		const toc: TocEntry[] = [];
		const walk = async (items: Awaited<ReturnType<PdfDoc['getOutline']>>, depth = 0) => {
			for (const it of items ?? []) {
				const dest = typeof it.dest === 'string' ? await doc.getDestination(it.dest) : it.dest;
				if (dest?.[0]) {
					const at = typeof dest[0] === 'object' ? await doc.getPageIndex(dest[0]).catch(() => -1) : Number(dest[0]);
					if (at >= 0 && it.title.trim()) toc.push({ title: it.title.trim(), at });
				}
				if (depth < 2) await walk(it.items, depth + 1);
			}
		};
		await walk(await doc.getOutline().catch(() => []));

		const canvas = document.createElement('canvas');
		await drawPage(await doc.getPage(1), canvas, 320, 1);
		const cover = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.8));
		return {
			title: name,
			kind: 'pdf',
			sections: Array.from({ length: doc.numPages }, (_, i) => ({ title: `Page ${i + 1}`, blocks: [] })),
			toc,
			cover: cover ?? undefined
		};
	} finally {
		await doc.loadingTask.destroy();
	}
}
