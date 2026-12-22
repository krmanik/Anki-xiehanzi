<!--
  A section as text whose words can be tapped. Words are spans, not buttons:
  a button is one box, so a line could break before a comma, and a page of them
  would be two thousand stops for the Tab key. The words panel is the
  keyboard's way to every word on the page.
-->
<script lang="ts">
	import { HANZI, type Block } from '$lib/reader/book';
	import { LEADING, prefs, PX, type ReaderFont } from '$lib/reader/prefs.svelte';
	import { clock } from '$lib/reader/subtitles';
	import type { PageToken } from '$lib/reader/words';
	import BookImage from './BookImage.svelte';

	interface Props {
		id: string;
		blocks: Block[];
		/** The same blocks as words; empty until the dictionary has loaded. */
		lines: PageToken[][];
		/** How many blocks are drawn so far: the ones on screen first. */
		limit: number;
		/** The word whose popup is open: block and token. */
		open: { b: number; i: number } | null;
		saved: Set<string>;
		/** The sentence being read aloud. */
		speaking: { b: number; from: number; to: number } | null;
		/** A book's paragraphs: indented, close together, even on both sides. */
		book: boolean;
		/** Letters this much bigger than the chosen size: a picture story has few of them. */
		scale?: number;
		onword: (token: PageToken, at: { b: number; i: number }, rect: DOMRect) => void;
	}
	let { id, blocks, lines, limit, open, saved, speaking, book, scale = 1, onword }: Props = $props();

	const FONT: Record<ReaderFont, string> = {
		sans: 'font-zh',
		song: "font-['Songti_SC','STSong','Noto_Serif_SC','Noto_Serif_CJK_SC','SimSun',serif]",
		kai: "font-['Kaiti_SC','STKaiti','KaiTi','BiauKai','Noto_Serif_SC',serif]"
	};
	const { pinyin, colorize, size, font } = $derived(prefs.data);
	/** New words are underlined once some words are known: before that it would be all of them. */
	const marks = $derived(prefs.level > 0);

	function click(e: MouseEvent) {
		const el = (e.target as Element).closest<HTMLElement>('[data-i]');
		// A drag that selected text is not a tap.
		if (!el || getSelection()?.toString()) return;
		const b = Number(el.closest<HTMLElement>('[data-b]')!.dataset.b);
		const i = Number(el.dataset.i);
		// A word broken over two lines has two boxes: open at the one tapped.
		const boxes = [...el.getClientRects()];
		const rect = boxes.find((r) => e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left - 2 && e.clientX <= r.right + 2) ?? el.getBoundingClientRect();
		onword(lines[b][i], { b, i }, rect);
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="touch-manipulation {FONT[font]} text-ink [-webkit-tap-highlight-color:transparent]" style="font-size: {PX[size] * scale}px; line-height: {LEADING[pinyin === 'off' ? 'plain' : 'pinyin']}" lang="zh-Hans" onclick={click}>
	{#each limit < blocks.length ? blocks.slice(0, limit) : blocks as b, bi (bi)}
		{#if b.img}
			<div data-b={bi} class="[break-inside:avoid]"><BookImage {id} path={b.img} /></div>
		{:else}
			<svelte:element
				this={b.h ? 'h2' : 'p'}
				data-b={bi}
				class="m-0 [overflow-wrap:anywhere] whitespace-pre-line {b.h ? 'mt-[0.4em] mb-[0.7em] text-[1.2em] leading-[1.9] font-bold [break-after:avoid]' : book ? `mb-[0.3em] indent-[2em] ${HANZI.test(b.t) ? 'text-justify' : ''}` : 'mb-[0.55em]'} {b.at !== undefined ? 'flex items-baseline gap-4' : ''}"
			>
				{#if b.at !== undefined}<span class="w-11 shrink-0 text-right font-sans text-[13px] text-muted tabular-nums select-none">{clock(b.at)}</span>{/if}
				<span>{#each lines[bi] ?? [] as t, i (t.at)}{@const said = speaking?.b === bi && t.at >= speaking.from && t.at < speaking.to}{#if t.w && t.info}{@const known = prefs.knows(t.info)}{@const shown = pinyin === 'all' || (pinyin === 'new' && !known)}<span
								data-i={i}
								data-said={said || undefined}
								class="cursor-pointer rounded-[0.2em] transition-colors duration-150 hover:bg-ok-soft {open?.b === bi && open.i === i ? 'bg-ok-soft ring-2 ring-ok/50' : said ? 'bg-gold-soft' : saved.has(t.w) ? 'bg-warn-soft' : ''} {marks && !known && t.info.entry ? 'underline decoration-edge/60 decoration-dotted decoration-from-font underline-offset-[0.28em]' : ''}"
								>{#each [...t.t] as ch, j (j)}{@const p = t.py?.[j]}{#if shown && p?.s}<ruby class={colorize ? `tone${p.tone}` : ''}>{ch}<rt class="px-[0.18em] font-sans text-[0.5em] leading-none font-medium select-none {colorize ? '' : 'text-muted'}">{p.s}</rt></ruby>{:else}<span class={colorize && p?.s ? `tone${p.tone}` : ''}>{ch}</span>{/if}{/each}</span
							>{:else}<span class={said ? 'bg-gold-soft' : ''} data-said={said || undefined}>{t.t}</span>{/if}{:else}{b.t}{/each}</span>
			</svelte:element>
		{/if}
	{/each}
</div>
