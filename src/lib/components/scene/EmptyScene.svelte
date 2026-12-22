<!-- A page with nothing on it yet: one picture card in the middle, saying what goes here and how to start. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import CardArt, { type ArtId } from './CardArt.svelte';
	import SceneCard from './SceneCard.svelte';

	let { art, zh, pinyin, title, text, children }: { art: ArtId; zh: string; pinyin: string; title: string; text?: string; children?: Snippet } = $props();
</script>

{#snippet picture()}<CardArt id={art} />{/snippet}

<SceneCard {zh} {pinyin} art={picture} class="mx-auto w-full max-w-[440px]" artClass="h-[220px]">
	<h2 class="m-0 text-[24px] leading-tight font-bold tracking-[-0.03em] text-ink">{title}</h2>
	{#if text}<p class="mt-1.5 mb-0 text-[15.5px] text-muted">{text}</p>{/if}
	{#if children}<div class="mt-5 grid w-full auto-cols-fr grid-flow-col gap-2 max-[380px]:grid-flow-row">{@render children()}</div>{/if}
</SceneCard>
