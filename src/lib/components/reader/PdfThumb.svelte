<!-- A small picture of a PDF page, drawn when it comes into view. -->
<script lang="ts">
	import type { PdfDoc } from '$lib/reader/pdf';

	let { doc, index }: { doc: PdfDoc; index: number } = $props();
	let drawn = $state(false);

	function draw(canvas: HTMLCanvasElement) {
		let off: AbortController | undefined;
		const io = new IntersectionObserver(
			([e]) => {
				off?.abort();
				if (!e.isIntersecting || drawn) return;
				const mine = (off = new AbortController());
				setTimeout(async () => {
					if (mine.signal.aborted) return;
					try {
						const { drawPage } = await import('$lib/reader/pdf');
						await drawPage(await doc.getPage(index + 1), canvas, 120, Math.min(2, devicePixelRatio || 1), mine.signal);
						drawn = true;
					} catch {
						// Scrolled past before it was done.
					}
				}, 80);
			},
			{ rootMargin: '200px' }
		);
		io.observe(canvas);
		return {
			destroy() {
				io.disconnect();
				off?.abort();
			}
		};
	}
</script>

<span class="grid aspect-[5/7] w-full place-items-center overflow-hidden rounded-md bg-white shadow-object">
	<canvas use:draw width="5" height="7" aria-hidden="true" class="max-h-full w-full transition-opacity duration-200 dark:brightness-90 {drawn ? '' : 'opacity-0'}"></canvas>
</span>
