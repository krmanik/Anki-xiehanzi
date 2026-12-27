<!-- The book's contents; for a PDF without any, its pages as small pictures. -->
<script lang="ts">
	import { tick } from 'svelte';
	import X from '@lucide/svelte/icons/x';
	import type { TocEntry } from '$lib/reader/book';
	import type { PdfDoc } from '$lib/reader/pdf';
	import { buttonClass, FIELD_INPUT, ICON_BUTTON } from '$lib/ui/styles';
	import Panel from './Panel.svelte';
	import PdfThumb from './PdfThumb.svelte';
	import { tr } from '$lib/tr';

	interface Props {
		entries: TocEntry[];
		/** The section on screen. */
		at: number;
		/** For a PDF: its file and number of pages. */
		doc?: PdfDoc;
		count: number;
		docked: boolean;
		onjump: (section: number) => void;
		onclose: () => void;
	}
	let { entries, at, doc, count, docked, onjump, onclose }: Props = $props();

	const here = $derived(entries.findLastIndex((c) => c.at <= at));
	const thumbs = $derived(!!doc && !entries.length);
	let list = $state<HTMLElement>();
	let n = $state('');

	// Opens at the place being read, and keeps it in sight as the reader goes on.
	let first = true;
	$effect(() => {
		void [here, thumbs && at];
		void tick().then(() => {
			const el = list?.querySelector<HTMLElement>('[aria-current]');
			if (!el || !list) return;
			const r = el.getBoundingClientRect();
			const box = list.getBoundingClientRect();
			if (first || r.top < box.top || r.bottom > box.bottom) list.scrollTop += r.top - box.top - box.height / 2 + r.height / 2;
			first = false;
		});
	});
</script>

<Panel label={tr('Contents')} side="left" {docked} {onclose}>
	<header class="flex items-center justify-between py-2 pe-2 ps-5">
		<h2 class="m-0 text-[19px] font-bold text-ink">{thumbs ? tr('Pages') : tr('Contents')}</h2>
		<button type="button" class="{ICON_BUTTON} size-11 sm:size-10" aria-label={tr('Close')} onclick={onclose}><X class="size-5" /></button>
	</header>
	{#if doc}
		<form
			class="flex items-center gap-2 px-4 pb-3"
			onsubmit={(e) => {
				e.preventDefault();
				const to = Math.round(Number(n));
				if (to >= 1 && to <= count) onjump(to - 1);
				n = '';
			}}
		>
			<label class="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-card bg-sunk px-4 text-muted">{tr('Page')}<input class="{FIELD_INPUT} !text-base" bind:value={n} inputmode="numeric" placeholder="1 – {count}" /></label>
			<button class={buttonClass('primary')}>{tr('Go')}</button>
		</form>
	{/if}
	<ol bind:this={list} class="m-0 flex-1 list-none overflow-y-auto overscroll-contain border-t border-line p-2.5 {thumbs ? 'grid grid-cols-2 content-start gap-x-4 gap-y-3 px-5 py-4' : ''}" style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom))" lang="zh-Hans">
		{#if thumbs && doc}
			{#each { length: count }, i (i)}
				<li>
					<button type="button" aria-label={tr('Page {n}', { n: i + 1 })} aria-current={i === at ? 'true' : undefined} onclick={() => onjump(i)} class="block w-full cursor-pointer rounded-lg border-0 bg-transparent p-1.5 text-center text-[13px] font-semibold tabular-nums transition-colors focus-visible:outline-3 focus-visible:outline-accent {i === at ? 'bg-ok-soft text-ok-ink ring-2 ring-ok' : 'text-muted hover:text-ink'}">
						<PdfThumb {doc} index={i} /><span class="mt-1 block">{i + 1}</span>
					</button>
				</li>
			{/each}
		{:else}
			{#each entries as c, i (i)}
				<li><button type="button" aria-current={i === here ? 'true' : undefined} onclick={() => onjump(c.at)} class="w-full cursor-pointer rounded-xl border-0 px-3 py-2.5 text-start text-[15.5px] leading-snug transition-colors focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-accent {i === here ? 'bg-ok-soft font-semibold text-ok-ink' : 'bg-transparent text-ink hover:bg-sunk'}">{c.title}</button></li>
			{/each}
		{/if}
	</ol>
</Panel>
