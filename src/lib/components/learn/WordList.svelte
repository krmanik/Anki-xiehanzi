<!--
  A list of words: play, hanzi, pinyin, meaning, strength. One tap on a row
  opens its full breakdown under it (meanings, characters, measure words,
  stroke order); another tap closes it.
-->
<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { slide } from 'svelte/transition';
	import { loadHskLevel, type HskEntry } from '$lib/hsk';
	import { playHskWord } from '$lib/hskAudio';
	import { MAX_BOX, MASTERED_BOX } from '$lib/learn/srs';
	import { progress } from '$lib/learn/store.svelte';
	import type { LearnWord } from '$lib/learn/types';
	import { ICON_BUTTON, levelChip } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import WordDetail from './WordDetail.svelte';
	import { tr } from '$lib/tr';

	let { words, showLevel = false }: { words: LearnWord[]; showLevel?: boolean } = $props();
	let open = $state<string | null>(null);
	let entries = $state<Record<string, HskEntry>>({});

	function toggle(w: LearnWord) {
		open = open === w.s ? null : w.s;
		if (open && !entries[w.s])
			loadHskLevel('new', w.level)
				.then((list) => {
					const e = list.find((x) => x.s === w.s);
					if (e) entries[w.s] = e;
				})
				.catch(() => {});
	}
</script>

<!-- sized by its own width (a container query), not the window: it sits in narrow columns too -->
<div class="@container">
	<ul class="m-0 grid list-none grid-cols-1 gap-0.5 p-0">
		{#each words as w (w.s)}
			{@const box = progress.data.cards[w.s]?.b ?? 0}
			{@const isOpen = open === w.s}
			<li class="rounded-2xl transition-colors {isOpen ? 'bg-sunk/60' : 'hover:bg-sunk/40'}">
				<div class="flex items-center gap-2 px-2 py-1.5">
					<button type="button" class={ICON_BUTTON} aria-label={tr('Play {s}', { s: w.s })} onclick={() => playHskWord(w.s, w.p)}><Volume2 class="size-[18px]" /></button>
					<button
						type="button"
						class="grid min-w-0 flex-1 cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border-0 bg-transparent p-1 text-start @xl:grid-cols-[96px_128px_minmax(0,1fr)_auto_84px_24px]"
						aria-expanded={isOpen}
						onclick={() => toggle(w)}
					>
						<Hanzi s={w.s} p={w.p} class="text-[26px] leading-tight font-semibold" />
						<span class="hidden text-[15px] text-ink @xl:block">{w.y}</span>
						<span class="col-start-1 row-start-2 truncate text-[14px] text-muted @xl:col-start-auto @xl:row-start-auto @xl:text-[15px] @xl:text-ink/80"
							><span class="@xl:hidden">{w.y}<span class="mx-1">·</span></span><Meaning word={w.s} level={w.level} pinyin={w.p} english={w.m} /></span
						>
						{#if showLevel}
							<span class="hidden h-6 items-center rounded-full px-2.5 text-[12px] font-semibold @xl:inline-flex {levelChip(w.level, false)}">HSK {w.level}</span>
						{:else}<span class="hidden @xl:block"></span>{/if}
						<span class="hidden gap-[3px] @xl:flex" title={tr('Strength {box} of {MAX_BOX}', { box, MAX_BOX })} aria-label={tr('Strength {box} of {MAX_BOX}', { box, MAX_BOX })}>
							{#each { length: MAX_BOX } as _, k (k)}
								<i class="h-1.5 w-3.5 rounded-full {box > k ? (box >= MASTERED_BOX ? 'bg-ok' : 'bg-ink/70') : 'bg-line'}"></i>
							{/each}
						</span>
						<ChevronDown class="row-span-2 size-5 text-muted transition-transform duration-300 @xl:row-span-1 {isOpen ? 'rotate-180' : ''}" />
					</button>
				</div>
				{#if isOpen}
					<div class="px-3 pt-1 pb-4 sm:px-5" transition:slide={{ duration: 220 }}>
						<WordDetail word={w} entry={entries[w.s]} />
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>
