<!-- Stroke order for every character of a word, in a dialog. -->
<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import StrokeAnimation from '$lib/components/dict/StrokeAnimation.svelte';
	import { DIALOG, ICON_BUTTON, SCRIM } from '$lib/ui/styles';
	import { playHskWord } from '$lib/hskAudio';
	import type { LearnWord } from '$lib/learn/types';
	import Hanzi from './Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { tr } from '$lib/tr';

	let { word, onclose }: { word: LearnWord; onclose: () => void } = $props();
	const chars = $derived([...word.s]);

	$effect(() => {
		void playHskWord(word.s, word.p);
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="fixed inset-0 z-[60] grid place-items-center p-4">
	<button type="button" class="absolute inset-0 border-0 {SCRIM}" aria-label={tr('Close')} tabindex="-1" onclick={onclose}></button>
	<div role="dialog" aria-modal="true" aria-label={tr('Stroke order of {s}', { s: word.s })} class="relative max-h-[92vh] w-auto overflow-y-auto p-6 sm:p-8 {DIALOG}">
		<button type="button" class="{ICON_BUTTON} absolute top-3 end-3" aria-label={tr('Close')} onclick={onclose}><X class="size-5" /></button>
		<div class="pe-10">
			<Hanzi s={word.s} p={word.p} class="text-[30px] leading-none font-bold" />
			<div class="mt-2 text-lg font-semibold text-ink">{word.y}</div>
			<div class="text-[15px] text-muted"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></div>
		</div>
		<div class="mt-5 flex flex-wrap justify-center gap-4">
			{#each chars as ch, i (i)}
				<StrokeAnimation char={ch} size={chars.length > 2 ? 150 : 190} compact={chars.length > 2} />
			{/each}
		</div>
	</div>
</div>
