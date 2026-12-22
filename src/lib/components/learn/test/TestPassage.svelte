<!-- The text a part's questions share. -->
<script lang="ts">
	import type { Zh } from '$lib/learn/hskTest';
	import { LEARN_CARD } from '$lib/ui/styles';
	import ZhLine from './ZhLine.svelte';

	let { lines, pinyin = true }: { lines: Zh[]; pinyin?: boolean } = $props();
</script>

<div class="{LEARN_CARD} mb-3 p-4 sm:p-6">
	{#each lines as l, i (i)}<p class="m-0 mb-2 indent-[2em] text-[18px] leading-[1.9] text-ink last:mb-0"><ZhLine zh={l} {pinyin} /></p>{/each}
</div>
