<!-- What a question prints: its lines, its gap and the question under them. -->
<script lang="ts">
	import { base } from '$app/paths';
	import { plain, type TestQuestion, type Zh } from '$lib/learn/hskTest';
	import ZhLine from './ZhLine.svelte';
	import { tr } from '$lib/tr';

	let { paper, q, pinyin = true, fill, spoken = false }: { paper: string; q: TestQuestion; pinyin?: boolean; fill?: Zh; /** Print what the recording says. */ spoken?: boolean } = $props();
	const lines = $derived(q.text ?? (spoken ? q.script : undefined) ?? []);
</script>

{#if q.pics}
	<div class="mb-3 grid gap-2 {q.pics.length > 1 ? 'grid-cols-2' : 'max-w-[300px]'}">
		{#each q.pics as p, i (p)}<img src="{base}/data/tests/{paper}/{p}.webp" alt={tr('Picture {n}', { n: i + 1 })} class="max-h-56 w-full rounded-xl border border-line bg-white object-contain p-1" />{/each}
	</div>
{/if}
{#if q.en}<p class="m-0 mb-2 text-[17px] leading-relaxed text-ink" lang="en">{q.en}</p>{/if}
{#each lines as l, i (i)}
	<p class="m-0 mb-1 flex gap-2 text-[22px] leading-[1.9] text-ink">
		{#if q.dialogue}<span class="pt-1 text-[15px] font-semibold text-muted">{i % 2 ? 'B' : 'A'}</span>{/if}
		<span><ZhLine zh={l} {pinyin} fill={fill ? plain(fill) : undefined} /></span>
	</p>
{/each}
{#if q.ask}<p class="m-0 mt-1 text-[20px] leading-[1.9] font-semibold text-ink"><ZhLine zh={q.ask} {pinyin} /></p>{/if}
