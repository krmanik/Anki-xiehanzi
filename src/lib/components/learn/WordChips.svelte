<!--
  The coloured chips under a Learn card's word: part of speech (one colour per
  kind of word), how common it is, and its measure words (tap to hear).
-->
<script lang="ts">
	import type { HskEntry } from '$lib/hsk';
	import { frequencyChip, measureWord, posChips, type PosFamily } from '$lib/learn/wordInfo';
	import { tr } from '$lib/tr';

	let { entry, onsay }: { entry: HskEntry | undefined; onsay?: (s: string, y: string) => void } = $props();

	const TONE: Record<PosFamily, string> = {
		noun: 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
		verb: 'bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200',
		adj: 'bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200',
		adv: 'bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200',
		mw: 'bg-pink-100 text-pink-800 dark:bg-pink-400/15 dark:text-pink-200',
		num: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
		pron: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
		time: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-400/15 dark:text-indigo-200',
		func: 'bg-slate-100 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200'
	};
	const CHIP = 'inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold';

	const pos = $derived(posChips(entry?.o));
	const freq = $derived(frequencyChip(entry?.f));
	const mws = $derived((entry?.c ?? []).map(measureWord).filter((m) => m !== null).slice(0, 2));
</script>

{#if pos.length || freq || mws.length}
	<div class="flex flex-wrap items-center justify-center gap-1.5">
		{#each pos as c (c.label)}
			<span class="{CHIP} {TONE[c.family]}">{tr(c.label)}</span>
		{/each}
		{#if freq}
			<span class="{CHIP} bg-yellow-100 text-yellow-900 dark:bg-yellow-300/15 dark:text-yellow-100" title={tr('Among the most used words in Chinese')}>
				<svg viewBox="0 0 12 12" class="size-3" aria-hidden="true"><rect x="1" y="7" width="2.4" height="4" rx="1" fill="currentColor" /><rect x="4.8" y="4" width="2.4" height="7" rx="1" fill="currentColor" /><rect x="8.6" y="1" width="2.4" height="10" rx="1" fill="currentColor" /></svg>
				{tr(freq)}
			</span>
		{/if}
		{#each mws as m (m.s)}
			<button
				type="button"
				class="{CHIP} cursor-pointer border-0 bg-sunk text-ink ring-1 ring-line ring-inset transition-transform hover:bg-line active:scale-95"
				title={tr('Measure word: tap to hear')}
				onclick={() => onsay?.(m.s, m.y)}
			>
				<span class="font-zh text-[14px]" lang="zh-CN">{m.s}</span><span class="font-medium opacity-75">{m.y}</span>
			</button>
		{/each}
	</div>
{/if}
