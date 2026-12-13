<!-- The practice modes as tiles. Each tile shows what the mode does instead of saying it. -->
<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import type { Mode } from '$lib/learn/quiz';
	import { SENTENCES_LIVE } from '$lib/learn/examples';

	let {
		onpick,
		compact = false,
		disabled = false,
		note
	}: {
		onpick: (mode: Mode) => void;
		compact?: boolean;
		/** Nothing to practise: tiles stay visible but inert. */
		disabled?: boolean;
		/** A short line under each tile, e.g. how many questions it asks. */
		note?: (mode: Mode) => string;
	} = $props();

	const ALL: { id: Mode; name: string; sub: string }[] = [
		{ id: 'learn', name: 'Flashcards', sub: 'See, hear, rate' },
		{ id: 'meaning', name: 'Meaning', sub: 'Pick what it means' },
		{ id: 'listen', name: 'Listening', sub: 'Hear it, pick the word' },
		{ id: 'tones', name: 'Tones', sub: 'Pick the right pinyin' },
		{ id: 'cloze', name: 'Fill the gap', sub: 'The word in a sentence' },
		{ id: 'write', name: 'Writing', sub: 'Draw it stroke by stroke' },
		{ id: 'match', name: 'Match', sub: 'Pair six, against the clock' }
	];
	const MODES = SENTENCES_LIVE ? ALL : ALL.filter((m) => m.id !== 'cloze');
</script>

<!-- columns follow the grid's own width (container query): it sits in narrow columns too -->
<div class="@container">
<div class="grid grid-cols-2 gap-2.5 @lg:grid-cols-4 {compact ? (MODES.length === 7 ? '@5xl:grid-cols-7' : '@5xl:grid-cols-6') : ''}">
	{#each MODES as m (m.id)}
		<button
			type="button"
			{disabled}
			onclick={() => onpick(m.id)}
			class="group flex cursor-pointer flex-col items-start rounded-card border-0 bg-sunk p-4 text-left transition-[transform,background-color,opacity] duration-300 ease-spring hover:-translate-y-0.5 hover:bg-line/70 active:scale-[0.97] disabled:cursor-default disabled:opacity-45 disabled:hover:translate-y-0 disabled:hover:bg-sunk"
		>
			<span class="flex h-10 items-center gap-1 text-ink" aria-hidden="true">
				{#if m.id === 'learn'}<span class="font-zh text-[28px] font-bold text-tone-3">你</span><span class="text-sm font-semibold text-muted">→ nǐ</span>
				{:else if m.id === 'meaning'}<span class="font-zh text-[28px] font-bold">家</span><span class="text-sm font-semibold text-muted">= home</span>
				{:else if m.id === 'listen'}<Volume2 class="size-7" />
				{:else if m.id === 'tones'}<span class="text-[22px] font-bold"><span class="text-tone-1">ā</span> <span class="text-tone-2">á</span> <span class="text-tone-3">ǎ</span> <span class="text-tone-4">à</span></span>
				{:else if m.id === 'cloze'}<span class="font-zh text-[24px] font-bold">我<span class="mx-0.5 inline-block w-7 border-b-[3px] border-ink/70 align-[-2px]"></span>你</span>
				{:else if m.id === 'write'}<span class="font-zh text-[28px] font-bold"><span class="text-line">写</span>写</span>
				{:else}<Shuffle class="size-6" />{/if}
			</span>
			<b class="mt-2 text-[15px] text-ink">{m.name}</b>
			<span class="text-[13px] leading-snug text-muted">{m.sub}</span>
			{#if note}<span class="mt-2 text-[12px] font-semibold text-ink/70">{note(m.id)}</span>{/if}
		</button>
	{/each}
</div>
</div>
