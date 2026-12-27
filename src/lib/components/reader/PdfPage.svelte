<!-- A PDF page as it was printed; a tap finds the word under the finger. -->
<script lang="ts">
	import type { PdfDoc } from '$lib/reader/pdf';
	import { pdfHit, type PdfLine } from '$lib/reader/pdfText';
	import { wordAt } from '$lib/reader/words';
	import { tr } from '$lib/tr';

	interface Props {
		doc: PdfDoc;
		/** From 0. */
		index: number;
		width: number;
		/** Whether a popup is open: the marked word stays marked while it is. */
		popped: boolean;
		/** Height over width, once the page is read. */
		onratio: (index: number, ratio: number) => void;
		onword: (word: string, rect: DOMRect) => void;
		/** A tap on no word. */
		onblank: () => void;
	}
	let { doc, index, width, popped, onratio, onword, onblank }: Props = $props();

	let box = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let drawn = $state(false);
	let lines: PdfLine[] = [];
	/** Page units to pixels, and the width that was drawn: a zoom shows at once, stretched, and sharpens when it rests. */
	let unit = $state(1);
	const scale = $derived(width / unit);
	let mark = $state<{ x: number; y: number; w: number; h: number } | null>(null);

	$effect(() => {
		const w = width;
		const c = canvas;
		if (!w || !c) return;
		const off = new AbortController();
		// A page flying past is not worth drawing.
		const wait = setTimeout(async () => {
			try {
				const { drawPage, pageLines } = await import('$lib/reader/pdf');
				const page = await doc.getPage(index + 1);
				if (off.signal.aborted) return;
				const v = page.getViewport({ scale: 1 });
				unit = v.width;
				onratio(index, v.height / v.width);
				// Drawn off the page, then copied in one go: no half-drawn or blank page in between.
				const sheet = document.createElement('canvas');
				await drawPage(page, sheet, w, undefined, off.signal);
				if (off.signal.aborted) return;
				c.width = sheet.width;
				c.height = sheet.height;
				c.getContext('2d')?.drawImage(sheet, 0, 0);
				sheet.width = 0;
				drawn = true;
				if (!lines.length) lines = await pageLines(page);
			} catch {
				// Cancelled, or the book was closed under it.
			}
		}, 70);
		return () => {
			clearTimeout(wait);
			off.abort();
		};
	});
	// Safari keeps a canvas's memory until it is told to let go.
	$effect(() => {
		const c = canvas;
		return () => void (c && (c.width = 0));
	});

	async function tap(e: MouseEvent) {
		e.stopPropagation();
		if (!box || popped) return;
		const r = box.getBoundingClientRect();
		const s = r.width / unit;
		const hit = pdfHit(lines, (e.clientX - r.left) / s, (e.clientY - r.top) / s);
		const found = hit && (await wordAt(hit.text, hit.at));
		const on = found ? hit.line.chars.slice(Math.max(0, found.from - hit.from), Math.max(0, found.to - hit.from)) : [];
		if (!hit || !found || !on.length) {
			mark = null;
			return onblank();
		}
		const last = on.at(-1)!;
		const h = hit.line.size * 1.2;
		mark = { x: on[0].x, y: hit.line.y - h * 0.86, w: last.x + last.w - on[0].x, h };
		const now = box.getBoundingClientRect();
		onword(found.word, new DOMRect(now.left + mark.x * s, now.top + mark.y * s, mark.w * s, mark.h * s));
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div bind:this={box} onclick={tap} class="relative size-full cursor-pointer touch-manipulation overflow-hidden bg-white [-webkit-tap-highlight-color:transparent] shadow-object [[data-paper]_&]:bg-surface">
	<canvas bind:this={canvas} class="block size-full transition-opacity duration-200 dark:brightness-90 [[data-paper]_&]:mix-blend-multiply {drawn ? '' : 'opacity-0'}" aria-label={tr('Page {n}', { n: index + 1 })}></canvas>
	{#if mark && popped}<span class="pointer-events-none absolute rounded-[3px] bg-[#2f9e64]/25 ring-2 ring-[#2f9e64]/50" style="left:{mark.x * scale - 1}px;top:{mark.y * scale}px;width:{mark.w * scale + 2}px;height:{mark.h * scale}px"></span>{/if}
</div>
