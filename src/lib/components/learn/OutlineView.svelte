<!-- The words of a Learn page until the path is loaded (`$lib/learn/outline`). -->
<script lang="ts">
	import { base } from '$app/paths';
	import type { Outline } from '$lib/learn/outline';
	import { tr } from '$lib/tr';

	let { outline }: { outline: Outline } = $props();
</script>

<h1 class="mt-0 mb-1 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{tr(outline.title)}</h1>
{#if outline.lead}<p class="mt-0 mb-4 text-[15px] text-muted">{tr(outline.lead)}</p>{/if}
{#if outline.links}
	<ul class="m-0 grid list-none gap-1 rounded-card border border-line bg-surface p-2 shadow-object sm:p-3">
		{#each outline.links as l (l.href)}
			<li><a href="{base}{l.href}" class="flex min-h-12 items-baseline justify-between gap-4 rounded-card px-3 py-3 text-ink no-underline"><b class="font-semibold">{tr(l.label)}</b>{#if l.note}<span class="text-end text-[14px] text-muted">{tr(l.note)}</span>{/if}</a></li>
		{/each}
	</ul>
{/if}
{#if outline.words}
	<ul class="m-0 grid list-none rounded-card border border-line bg-surface px-4 py-2 shadow-object sm:px-6">
		{#each outline.words as [hanzi, pinyin, meaning] (hanzi + pinyin)}
			<li class="flex flex-wrap items-baseline gap-x-4 border-b border-line py-3 last:border-b-0"><b class="font-zh text-[22px] text-ink" lang="zh-Hans">{hanzi}</b><span class="font-semibold text-ink">{pinyin}</span><span class="text-muted">{meaning}</span></li>
		{/each}
	</ul>
{/if}
{#if !outline.links && !outline.words}<div class="h-72 animate-pulse rounded-card border border-line bg-surface" aria-busy="true"></div>{/if}
