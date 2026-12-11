<!-- A topic's words: play, hanzi, pinyin, meaning, strength, stroke order. -->
<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import { playHskWord } from '$lib/hskAudio';
	import { MAX_BOX, MASTERED_BOX } from '$lib/learn/srs';
	import { progress } from '$lib/learn/store.svelte';
	import type { LearnWord } from '$lib/learn/types';
	import { ICON_BUTTON } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import StrokeDialog from './StrokeDialog.svelte';

	let { words, note }: { words: LearnWord[]; note?: (w: LearnWord) => string } = $props();
	let strokes = $state<LearnWord | null>(null);
</script>

<!-- sized by its own width (a container query), not the window: it sits in narrow columns too -->
<div class="@container">
<ul class="m-0 grid list-none grid-cols-1 p-0">
	{#each words as w (w.s)}
		{@const box = progress.data.cards[w.s]?.b ?? 0}
		<li
			class="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-card px-2 py-2 transition-colors hover:bg-sunk @2xl:grid-cols-[40px_96px_128px_minmax(0,1fr)_84px_40px]"
		>
			<button type="button" class={ICON_BUTTON} aria-label="Play {w.s}" onclick={() => playHskWord(w.s, w.p)}><Volume2 class="size-[18px]" /></button>
			<Hanzi s={w.s} p={w.p} class="text-[26px] leading-tight font-semibold" />
			<span class="hidden text-[15px] text-ink @2xl:block">{w.y}</span>
			<span class="col-span-1 col-start-2 row-start-2 truncate text-[14px] text-muted @2xl:col-start-auto @2xl:row-start-auto @2xl:text-[15px]"
				><span class="@2xl:hidden">{w.y}<span class="mx-1">·</span></span>{w.m}{#if note}<span class="text-muted/70"> · {note(w)}</span>{/if}</span
			>
			<span class="hidden gap-[3px] @2xl:flex" title="Strength {box} of {MAX_BOX}" aria-label="Strength {box} of {MAX_BOX}">
				{#each { length: MAX_BOX } as _, k (k)}
					<i class="h-1.5 w-3.5 rounded-full {box > k ? (box >= MASTERED_BOX ? 'bg-ok' : 'bg-ink/70') : 'bg-line'}"></i>
				{/each}
			</span>
			<button type="button" class="{ICON_BUTTON} row-span-2 @2xl:row-span-1" aria-label="Stroke order of {w.s}" onclick={() => (strokes = w)}
				><PenLine class="size-[18px]" /></button
			>
		</li>
	{/each}
</ul>
</div>

{#if strokes}
	<StrokeDialog word={strokes} onclose={() => (strokes = null)} />
{/if}
