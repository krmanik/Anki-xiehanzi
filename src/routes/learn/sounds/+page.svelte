<!-- Pinyin and tones: the syllable chart, an ear drill and a voice drill. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { sounds } from '$lib/learn/soundStore.svelte';
	import { chipClass, SEG } from '$lib/ui/styles';
	import SoundChart from '$lib/components/learn/SoundChart.svelte';
	import ToneDrill from '$lib/components/learn/ToneDrill.svelte';

	const TABS = [
		{ id: 'chart', name: 'Chart' },
		{ id: 'hear', name: 'Hear tones' },
		{ id: 'say', name: 'Say tones' }
	] as const;
	let tab = $state<(typeof TABS)[number]['id']>('chart');
	onMount(() => sounds.load());
</script>

<svelte:head><title>Pinyin & tones · Learn · Anki-xiehanzi</title></svelte:head>

<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">Pinyin & tones</h1>
<div class="{SEG} mb-4" role="group" aria-label="Mode">
	{#each TABS as t (t.id)}<button type="button" class={chipClass(t.id === tab)} aria-pressed={t.id === tab} onclick={() => (tab = t.id)}>{t.name}</button>{/each}
</div>
{#if tab === 'chart'}<SoundChart />{:else}{#key tab}<ToneDrill kind={tab} />{/key}{/if}
