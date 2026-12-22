import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

/**
 * Draws one page of a PDF on a canvas. A blob-URL `<iframe>` only shows a PDF if
 * the browser's own viewer is on: off in some browsers, never there in headless
 * Chromium, and it fails without an error. pdf.js has no such dependency. It is
 * loaded on first use: it cannot run while the site is prerendered.
 */
export async function renderPdfPreview(bytes: Uint8Array, canvas: HTMLCanvasElement, pageNumber = 1): Promise<void> {
	const { GlobalWorkerOptions, getDocument } = await import('pdfjs-dist');
	GlobalWorkerOptions.workerSrc = workerUrl;
	const task = getDocument({ data: bytes.slice() });
	try {
		const pdf = await task.promise;
		const page = await pdf.getPage(Math.min(pageNumber, pdf.numPages));
		const viewport = page.getViewport({ scale: 2 });
		canvas.width = viewport.width;
		canvas.height = viewport.height;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		await page.render({ canvasContext: ctx, viewport, canvas }).promise;
	} finally {
		await task.destroy();
	}
}
