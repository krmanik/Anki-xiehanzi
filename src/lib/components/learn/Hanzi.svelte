<!-- A word's hanzi, each character in its tone colour. -->
<script lang="ts">
	import { hanziTones } from '$lib/hsk';
	import { toneText } from '$lib/ui/styles';

	let { s, p, class: extra = '' }: { s: string; p: string; class?: string } = $props();
	const parts = $derived(hanziTones(s, p));
</script>

<span class="font-zh {extra}" lang="zh-CN">{#each parts as c, i (i)}<span class={toneText(c.tone)}>{c.ch}</span>{/each}</span>
