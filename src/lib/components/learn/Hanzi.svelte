<!-- A word's hanzi, each character in its tone colour (unless the learner turned tone colours off). -->
<script lang="ts">
	import { hanziTones } from '$lib/hsk';
	import { toneText } from '$lib/ui/styles';
	import { progress } from '$lib/learn/store.svelte';

	let { s, p, class: extra = '' }: { s: string; p: string; class?: string } = $props();
	const parts = $derived(hanziTones(s, p));
</script>

<span class="font-zh {extra}" lang="zh-CN">{#each parts as c, i (i)}<span class={progress.data.prefs.tones ? toneText(c.tone) : ''}>{c.ch}</span>{/each}</span>
