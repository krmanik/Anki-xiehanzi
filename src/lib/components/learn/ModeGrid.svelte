<!-- The practice modes as tiles. Each tile shows what the mode does instead of saying it. -->
<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import type { Mode } from '$lib/learn/quiz';
	import { SENTENCES_LIVE } from '$lib/learn/examples';
	import { LEARN_TILE } from '$lib/ui/styles';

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

<!-- columns follow the grid's own width (container query): it sits in narrow columns too.
     Each tile is a row: the mode shown small on the left, its name and line on the right. -->
<div class="@container">
	<div class="grid grid-cols-1 gap-2 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
		{#each MODES as m (m.id)}
			<button type="button" {disabled} onclick={() => onpick(m.id)} class="{LEARN_TILE} group flex items-center gap-3 p-2.5 pr-3 text-left disabled:opacity-45">
				<span class="flex h-12 w-[68px] shrink-0 items-center justify-center gap-0.5 rounded-lg bg-sunk text-ink" aria-hidden="true">
					{#if m.id === 'learn'}<span class="font-zh text-[22px] font-bold text-tone-3">你</span><span class="text-[12px] font-semibold text-muted">nǐ</span>
					{:else if m.id === 'meaning'}<span class="font-zh text-[22px] font-bold">家</span><span class="text-[12px] font-semibold text-muted">=</span>
					{:else if m.id === 'listen'}<Volume2 class="size-6" />
					{:else if m.id === 'tones'}<span class="text-[15px] font-bold"><span class="text-tone-1">ā</span><span class="text-tone-2">á</span><span class="text-tone-3">ǎ</span><span class="text-tone-4">à</span></span>
					{:else if m.id === 'cloze'}<span class="font-zh text-[18px] font-bold">我<span class="mx-0.5 inline-block w-4 border-b-[2.5px] border-ink/70 align-[-2px]"></span>你</span>
					{:else if m.id === 'write'}<span class="font-zh text-[22px] font-bold"><span class="text-line">写</span>写</span>
					{:else}<Shuffle class="size-5" />{/if}
				</span>
				<span class="min-w-0 flex-1">
					<span class="flex items-baseline gap-2">
						<b class="text-[15px] leading-tight text-ink">{m.name}</b>
						{#if note}<span class="ml-auto shrink-0 text-[12px] font-semibold text-muted tabular-nums">{note(m.id)}</span>{/if}
					</span>
					<span class="block truncate text-[12.5px] leading-snug text-muted">{m.sub}</span>
				</span>
			</button>
		{/each}
	</div>
</div>
