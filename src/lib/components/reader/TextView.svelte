<!--
  The window on a section's text: as pages to turn (CSS columns in a strip that
  scrolls sideways and snaps, so a finger drags the page itself), two side by
  side when there is room, or as one long scroll.
-->
<script lang="ts" module>
	/** A place in the text: a block, and a word in it. */
	export interface Spot {
		b: number;
		i?: number;
	}
</script>

<script lang="ts">
	import { flushSync, onMount, tick, untrack, type Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import type { Block } from '$lib/reader/book';
	import type { Grid } from '$lib/reader/pages';
	import { LEADING, prefs, PX } from '$lib/reader/prefs.svelte';
	import type { PageToken } from '$lib/reader/words';
	import ReaderText from './ReaderText.svelte';
	import { tr } from '$lib/tr';

	interface Props {
		id: string;
		/** Changes with the section: the new text fades in. */
		section: number;
		blocks: Block[];
		lines: PageToken[][];
		limit: number;
		paged: boolean;
		book: boolean;
		open: { b: number; i: number } | null;
		saved: Set<string>;
		speaking: { b: number; from: number; to: number } | null;
		onword: (token: PageToken, at: { b: number; i: number }, rect: DOMRect) => void;
		/** Turned past the last page (1) or before the first (-1). */
		onedge: (step: 1 | -1) => void;
		/** The place changed. */
		onmove: () => void;
		/** The reader moved, by hand or by key: the popup goes. */
		onstir: () => void;
		/** A tap on nothing, in the middle. */
		onblank: () => void;
		/** A popup is open: the tap that closes it does nothing else. */
		popped: boolean;
		foot?: Snippet;
	}
	let { id, section, blocks, lines, limit, paged, book, open, saved, speaking, onword, onedge, onmove, onstir, onblank, popped, foot }: Props = $props();

	let view = $state<HTMLElement>();
	let W = $state(0);
	let H = $state(0);
	/** The page on screen, and how many this section has (counted from 0 and 1). */
	let page = $state(0);
	let pages = $state(1);
	/** Whose pages these are, and whether the whole section is laid out. */
	let counted = $state.raw({ section: -1, full: false });
	const TOP = $derived(W < 640 ? 8 : 28);
	const BOTTOM = $derived(W < 640 ? 4 : 20);
	const cols = $derived(paged && W >= 960 ? 2 : 1);
	const margin = $derived(Math.round(Math.max(W < 640 ? 22 : 52, (W - cols * (cols > 1 ? 620 : 700)) / (2 * cols))));
	const colW = $derived(W / cols - 2 * margin);
	const pageH = $derived(H - TOP - BOTTOM);
	/** A count and a width: with a count of one alone, Safari makes no pages at all. */
	const columns = $derived(`column-count: ${cols}; column-width: ${Math.floor(colW) - 1}px`);

	const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const blockEl = (b: number) => view?.querySelector<HTMLElement>(`[data-b="${b}"]`);
	const wordEl = (s: Spot) => (s.i === undefined ? null : blockEl(s.b)?.querySelector<HTMLElement>(`[data-i="${s.i}"]`)) ?? blockEl(s.b);

	export function measure() {
		if (!view || !W) return;
		if (paged) {
			// The last box of the last block: a paragraph over two pages has a box on each.
			const last = [...(view.querySelector('article')?.querySelectorAll<HTMLElement>('[data-b]') ?? [])].at(-1);
			const boxes = last?.getClientRects();
			const left = boxes?.length ? boxes[boxes.length - 1].left - view.getBoundingClientRect().left + view.scrollLeft : 0;
			pages = Math.max(1, Math.floor((left + 1) / W) + 1);
		} else pages = Math.max(1, Math.ceil((view.scrollHeight - 8) / Math.max(1, view.clientHeight)));
		counted = { section, full: limit >= blocks.length && lines.length > 0 };
		where();
	}
	function where() {
		if (!view || !W) return;
		page = Math.min(pages - 1, Math.max(0, paged ? Math.round(view.scrollLeft / W) : atEnd() ? pages - 1 : Math.floor(view.scrollTop / Math.max(1, view.clientHeight))));
	}
	const atEnd = () => !!view && view.scrollTop + view.clientHeight >= view.scrollHeight - 8;

	/** What is first on screen. */
	export function spot(): Spot {
		const els = view?.querySelectorAll<HTMLElement>('[data-b]');
		if (!view || !els?.length) return { b: 0 };
		const box = view.getBoundingClientRect();
		const past = (el: Element) => {
			const r = el.getBoundingClientRect();
			return paged ? r.right > box.left + 1 : r.bottom > box.top + TOP;
		};
		const first = <T extends Element>(list: ArrayLike<T>): T => {
			let lo = 0;
			let hi = list.length - 1;
			while (lo < hi) {
				const mid = (lo + hi) >> 1;
				if (past(list[mid])) hi = mid;
				else lo = mid + 1;
			}
			return list[lo];
		};
		const el = first(els);
		const inside = el.querySelectorAll<HTMLElement>('[data-i]');
		const r = el.getBoundingClientRect();
		const b = Number(el.dataset.b);
		// The word matters only when the paragraph began on an earlier page.
		const whole = paged ? r.left >= box.left - 1 : r.top >= box.top;
		return whole || !inside.length ? { b } : { b, i: Number(first(inside).dataset.i) };
	}

	/** The spot to come back to when the size of anything changes. */
	let hold: Spot = { b: 0 };
	let moving = false;
	/** The page being turned to: quick turns add up instead of being lost in the animation. */
	let goal: number | null = null;

	/** When this moved the text itself, not the reader. */
	let own = 0;
	function toLeft(p: number, smooth: boolean) {
		if (!view) return;
		goal = p;
		halt();
		if (smooth && !still() && !document.hidden) return slide(p * W);
		own = performance.now();
		view.scrollTo({ left: p * W, behavior: 'instant' });
		where();
	}
	/**
	 * The page turn. The browser's own smooth scroll drops a turn when the next one
	 * comes before it is done, and takes a different time in every browser.
	 */
	let frame = 0;
	function slide(left: number) {
		const node = view!;
		const from = node.scrollLeft;
		const began = performance.now();
		node.style.scrollSnapType = 'none';
		const step = (now: number) => {
			const k = Math.min(1, Math.max(0, now - began) / 260);
			node.scrollLeft = from + (left - from) * (1 - (1 - k) ** 3);
			if (k < 1) frame = requestAnimationFrame(step);
			else halt();
		};
		frame = requestAnimationFrame(step);
	}
	function halt() {
		cancelAnimationFrame(frame);
		if (view) view.style.scrollSnapType = '';
	}
	export function toSpot(s: Spot, smooth = false) {
		if (!view) return;
		// The places a page can rest must be there before it is sent to one.
		measure();
		flushSync();
		const el = wordEl(s);
		hold = s;
		if (!smooth) own = performance.now();
		if (!el || (!s.b && !s.i)) return paged ? toLeft(0, smooth) : view.scrollTo({ top: 0, behavior: 'instant' });
		const r = el.getClientRects()[0] ?? el.getBoundingClientRect();
		const box = view.getBoundingClientRect();
		if (paged) toLeft(Math.floor((r.left - box.left + view.scrollLeft + 1) / W), smooth);
		else view.scrollTo({ top: view.scrollTop + r.top - box.top - TOP - 6, behavior: smooth && !still() ? 'smooth' : 'instant' });
	}
	/** Page `n` of this section; -1 is the last. */
	export function toPage(n: number) {
		measure();
		flushSync();
		own = performance.now();
		const p = n < 0 ? pages - 1 : Math.min(n, pages - 1);
		if (paged) toLeft(p, false);
		else view?.scrollTo({ top: n < 0 ? view.scrollHeight : p * view.clientHeight, behavior: 'instant' });
		hold = spot();
	}
	export function turn(step: 1 | -1) {
		if (!view) return;
		if (!paged) {
			if (step > 0 ? atEnd() : view.scrollTop < 8) return onedge(step);
			return view.scrollBy({ top: step * (view.clientHeight - TOP - BOTTOM - 30), behavior: still() ? 'instant' : 'smooth' });
		}
		const to = (goal ?? page) + step;
		if (to < 0 || to >= pages) return onedge(step);
		toLeft(to, true);
	}
	/** Turns to the sentence being read, if it is not on screen. */
	export function follow() {
		const el = view?.querySelector('[data-said]');
		if (!el || !view) return;
		const r = el.getClientRects()[0] ?? el.getBoundingClientRect();
		const box = view.getBoundingClientRect();
		if (paged ? r.left < box.left - 1 || r.left >= box.right - 1 : r.top < box.top + TOP || r.bottom > box.bottom - 90) {
			if (paged) toLeft(Math.floor((r.left - box.left + view.scrollLeft + 1) / W), true);
			else view.scrollTo({ top: view.scrollTop + r.top - box.top - box.height * 0.25, behavior: still() ? 'instant' : 'smooth' });
		}
	}
	export const count = () => ({ page, pages, ...counted });
	/** Characters on a line and lines on a page, for counting the sections not laid out. */
	export function grid(): Grid | null {
		if (!W || !H) return null;
		const font = PX[prefs.data.size];
		const pinyin = prefs.data.pinyin;
		return {
			chars: Math.max(4, Math.floor(((paged ? colW : W - 2 * margin) / font) * (pinyin === 'all' ? 0.9 : 1))),
			lines: (Math.max(1, Math.floor((paged ? pageH : H) / (font * LEADING[pinyin === 'off' ? 'plain' : 'pinyin']))) || 1) * cols
		};
	}

	/** The place to come back to: it stays the same word however often the window changes. */
	export const held = () => hold;

	let byHand = false;
	let settle: ReturnType<typeof setTimeout> | undefined;
	function onscroll() {
		where();
		if (performance.now() - own > 250) {
			byHand = true;
			onstir();
		}
		moving = true;
		clearTimeout(settle);
		settle = setTimeout(() => {
			moving = false;
			goal = null;
			if (byHand) hold = spot();
			byHand = false;
			onmove();
		}, 130);
	}

	// More of the section drawn: only the page count changes.
	$effect(() => {
		void [limit, lines, blocks];
		void tick().then(measure);
	});
	// The window, the letters or the pinyin changed size: stay at the same word.
	let shape = '';
	$effect(() => {
		const now = [W, H, paged, prefs.data.size, prefs.data.pinyin, prefs.data.font, prefs.level, lines.length > 0].join();
		if (!W || !H) return;
		if (now === shape) return;
		shape = now;
		untrack(() => {
			void tick().then(() => {
				toSpot(hold);
				onmove();
			});
		});
	});
	onMount(() => {
		// The hanzi font arrives in pieces, and the text moves a little with each.
		const fonts = document.fonts;
		const again = () => {
			if (moving) return;
			toSpot(hold);
		};
		fonts?.addEventListener?.('loadingdone', again);
		return () => {
			fonts?.removeEventListener?.('loadingdone', again);
			clearTimeout(settle);
			halt();
		};
	});

	// ─── hands ──────────────────────────────────────────────────────────────

	function click(e: MouseEvent) {
		if (popped || (e.target as Element).closest('[data-i], button, a') || getSelection()?.toString()) return;
		const x = (e.clientX - view!.getBoundingClientRect().left) / W;
		if (paged && x < 0.2) turn(-1);
		else if (paged && x > 0.8) turn(1);
		else onblank();
	}
	let touch: { x: number; y: number; t: number; first: boolean; last: boolean } | null = null;
	function ontouchstart(e: TouchEvent) {
		halt();
		const p = e.touches[0];
		// Two fingers zoom, the screen's edge is the browser's back swipe, and a
		// zoomed-in page is being moved around, not turned.
		const ours = e.touches.length === 1 && p.clientX > 20 && p.clientX < innerWidth - 20 && (visualViewport?.scale ?? 1) < 1.05;
		touch = ours ? { x: p.clientX, y: p.clientY, t: e.timeStamp, first: !paged || page === 0, last: !paged || page >= pages - 1 } : null;
	}
	function ontouchend(e: TouchEvent) {
		const from = touch;
		touch = null;
		if (!from || getSelection()?.toString()) return;
		const p = e.changedTouches[0];
		const dx = p.clientX - from.x;
		if (Math.abs(dx) < 50 || Math.abs(dx) < 2 * Math.abs(p.clientY - from.y) || e.timeStamp - from.t > 900) return;
		// Inside a section the strip follows the finger by itself.
		if (dx < 0 && from.last) onedge(1);
		else if (dx > 0 && from.first) onedge(-1);
	}
	/** One notch or one flick of a trackpad is one page, however long it glides: a glide only gets weaker. */
	let glide = 0;
	let push = 0;
	let turnedAt = 0;
	function wheel(node: HTMLElement) {
		const on = (e: WheelEvent) => {
			if (!paged || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
			e.preventDefault();
			const force = Math.abs(e.deltaY);
			const again = e.timeStamp - glide > 140 || (force > 30 && force >= push && e.timeStamp - turnedAt > 450);
			glide = e.timeStamp;
			push = force;
			if (force < 4 || !again) return;
			turnedAt = e.timeStamp;
			turn(e.deltaY > 0 ? 1 : -1);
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
	{ontouchstart}
	{ontouchend}
	onclick={click}
	role="region"
	aria-label={tr('Text')}
	tabindex="-1"
	data-view
	style="--page-h: {pageH - 40}px"
	class="absolute inset-0 overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden {paged ? 'snap-x snap-mandatory overflow-x-auto overflow-y-hidden' : 'overflow-x-hidden overflow-y-auto'}"
>
	{#if W && H}
		{#key section}
			<article
				in:fade={{ duration: 160 }}
				style={paged
					? `margin: ${TOP}px ${margin}px 0; height: ${pageH}px; width: ${cols * colW + (cols - 1) * 2 * margin}px; ${columns}; column-gap: ${2 * margin}px; column-fill: auto;`
					: `padding: ${TOP + 6}px ${margin}px ${BOTTOM + 30}px;`}
			>
				<ReaderText {id} {blocks} {lines} {limit} {open} {saved} {speaking} {book} {onword} />
				{#if !paged}{@render foot?.()}{/if}
			</article>
		{/key}
		<!-- Where a page may come to rest; they also give a last page with one column its full width. -->
		{#if paged}{#each { length: pages }, i (i)}<i aria-hidden="true" class="absolute top-0 h-px snap-start snap-always" style="left:{i * W}px; width:{W}px"></i>{/each}{/if}
	{/if}
</div>
