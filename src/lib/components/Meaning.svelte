<!--
  What a word means, in the language picked in the header, or in English where
  that has no text for it. A run of its own, so Arabic keeps its brackets and
  full stops in place inside an English page.
-->
<script lang="ts">
	import { meanings } from '$lib/meanings.svelte';

	let {
		word,
		level,
		pinyin,
		english
	}: {
		word: string;
		/** New HSK level and numbered pinyin, where the page knows them: 长 is two words. */
		level?: string;
		pinyin?: string;
		english: string;
	} = $props();

	const own = $derived(meanings.of(word, { level, pinyin }));
</script>

{#if own}<bdi lang={meanings.language.code}>{own}</bdi>{:else}{english}{/if}
