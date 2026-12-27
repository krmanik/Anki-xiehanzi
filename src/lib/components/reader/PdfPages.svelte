<!--
  A PDF as one long strip of its pages, any size. Only the pages near the
  window exist: the others are space of the right height, so a book of a
  thousand pages scrolls like one of ten.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { PdfDoc } from '$lib/reader/pdf';
	import PdfPage from './PdfPage.svelte';
	import { tr } from '$lib/tr';

	interface Props {
		doc: PdfDoc;
		count: number;
		/** The page to open at, from 0. */
		start: number;
		zoom: number;
		popped: boolean;
		onzoom: (zoom: number) => void;
		/** Another page is on screen. */
		onpage: (index: number) => void;
		onword: (word: string, rect: DOMRect) => void;
		onstir: () => void;
		onblank: () => void;
	}
	let { doc, count, start, zoom, popped, onzoom, onpage, onword, onstir, onblank }: Props = $props();

	let view = $state<HTMLElement>();
	let W = $state(0);
	let H = $state(0);
	let top = $state(0);
	/** Height over width, page by page; the first page's until a page is read. */
	let usual = $state(1.414);
	let ratios = $state.raw(new Map<number, number>());

	const EDGE = $derived(W < 640 ? 8 : 20);
	const GAP = 12;
	const pageW = $derived(Math.max(80, Math.round(Math.min(W - 2 * EDGE, 860) * zoom)));
	const height = (i: number) => Math.round(pageW * (ratios.get(i) ?? usual));
	const tops = $derived.by(() => {
		let y = EDGE;
		return Array.from({ length: count }, (_, i) => {
			const at = y;
			y += height(i) + GAP;
			return at;
		});
	});
	const total = $derived((tops[count - 1] ?? 0) + height(count - 1) + EDGE);
	const pageAt = (y: number) => {
		let lo = 0;
		let hi = count - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (tops[mid] <= y) lo = mid;
			else hi = mid - 1;
		}
		return lo;
	};
	const from = $derived(pageAt(top - H * 0.7));
	const to = $derived(pageAt(top + H * 1.7));
	const near = $derived(Array.from({ length: to - from + 1 }, (_, k) => from + k));

	/** What stays put when a size changes: a page's top after a jump, else the point in the middle of the window. */
	let hold: { i: number; f: number | null } = { i: untrack(() => start), f: null };
	let shown = untrack(() => start);
	let own = 0;

	function rest() {
		if (!view || !H) return;
		own = performance.now();
		const { i, f } = hold;
		view.scrollTop = f === null ? tops[i] - EDGE : tops[i] + f * height(i) - H / 2;
		top = view.scrollTop;
	}
	// A size changed (window, zoom, a page of another shape): keep the place before it is painted.
	$effect(() => {
		void [tops, H];
		untrack(rest);
	});
	let wide = 0;
	$effect(() => {
		const over = pageW + 2 * EDGE - W;
		untrack(() => {
			if (view && over > 0) view.scrollLeft = wide > 0 ? ((view.scrollLeft + W / 2) * (over + W)) / (wide + W) - W / 2 : over / 2;
			wide = Math.max(0, over);
		});
	});

	let settle: ReturnType<typeof setTimeout> | undefined;
	function onscroll() {
		if (!view) return;
		top = view.scrollTop;
		const mid = top + H / 2;
		const i = pageAt(mid);
		if (performance.now() - own > 120) {
			hold = { i, f: (mid - tops[i]) / height(i) };
			onstir();
		}
		const now = hold.f === null ? hold.i : i;
		clearTimeout(settle);
		if (now !== shown) settle = setTimeout(() => ((shown = now), onpage(now)), 60);
	}

	export function toPage(i: number, smooth = false) {
		if (!view) return;
		if (smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches) return view.scrollTo({ top: tops[i] - EDGE, behavior: 'smooth' });
		hold = { i, f: null };
		shown = i;
		rest();
	}

	function ratio(i: number, r: number) {
		if (Math.abs((ratios.get(i) ?? usual) - r) > 0.002) ratios = new Map(ratios).set(i, r);
	}
	onMount(() => {
		void doc
			.getPage(1)
			.then((p) => p.getViewport({ scale: 1 }))
			.then((v) => (usual = v.height / v.width))
			.catch(() => {});
		return () => clearTimeout(settle);
	});

	/** Ctrl and the wheel, which is also what a trackpad pinch sends. */
	function wheel(node: HTMLElement) {
		const on = (e: WheelEvent) => {
			if (!e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			onzoom(zoom * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * 0.01));
		};
		node.addEventListener('wheel', on, { passive: false });
		return { destroy: () => node.removeEventListener('wheel', on) };
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<div
	bind:this={view}
	bind:clientWidth={W}
	bind:clientHeight={H}
	use:wheel
	{onscroll}
	onclick={() => !popped && onblank()}
	role="region"
	aria-label={tr('Pages of the PDF')}
	tabindex="-1"
	data-view
	class="absolute inset-0 overflow-auto overscroll-contain outline-none [overflow-anchor:none]"
>
	{#if W && H}
		<div class="relative mx-auto" style="height:{total}px; width:{pageW + 2 * EDGE > W ? pageW + 2 * EDGE : W}px">
			{#each near as i (i)}
				<div class="absolute" style="top:{tops[i]}px; left:{Math.max(EDGE, (W - pageW) / 2)}px; width:{pageW}px; height:{height(i)}px">
					<PdfPage {doc} index={i} width={pageW} {popped} onratio={ratio} {onword} {onblank} />
				</div>
			{/each}
		</div>
	{/if}
</div>
