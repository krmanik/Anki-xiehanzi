<!-- What a question prints: its lines, its gap and the question under them. -->
<script lang="ts">
	import { plain, type TestQuestion, type Zh } from '$lib/learn/hskTest';
	import ZhLine from './ZhLine.svelte';

	let { q, pinyin = true, fill, spoken = false }: { q: TestQuestion; pinyin?: boolean; fill?: Zh; /** Print what the recording says. */ spoken?: boolean } = $props();
	const lines = $derived(q.text ?? (spoken ? q.script : undefined) ?? []);
</script>

{#each lines as l, i (i)}
	<p class="m-0 mb-1 flex gap-2 text-[22px] leading-[1.9] text-ink">
		{#if q.dialogue}<span class="pt-1 text-[15px] font-semibold text-muted">{i % 2 ? 'B' : 'A'}</span>{/if}
		<span><ZhLine zh={l} {pinyin} fill={fill ? plain(fill) : undefined} /></span>
	</p>
{/each}
{#if q.ask}<p class="m-0 mt-1 text-[20px] leading-[1.9] font-semibold text-ink"><ZhLine zh={q.ask} {pinyin} /></p>{/if}
