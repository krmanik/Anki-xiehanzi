<!-- The practice modes as tiles. Each tile shows what the mode does instead of saying it. -->
<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import type { Mode } from '$lib/learn/quiz';
	import { SENTENCES_LIVE } from '$lib/learn/examples';
	import { LEARN_TILE } from '$lib/ui/styles';
	import { msg, tr } from '$lib/tr';

	let {
		onpick,
		disabled = false,
		note
	}: {
		onpick: (mode: Mode) => void;
		/** Nothing to practise: tiles stay visible but inert. */
		disabled?: boolean;
		/** A short line under each tile, e.g. how many questions it asks. */
		note?: (mode: Mode) => string;
	} = $props();

	const ALL: { id: Mode; name: string; sub: string; hue: string }[] = [
		{ id: 'learn', name: msg('Flashcards'), sub: msg('See, hear, rate'), hue: '#74dabd' },
		{ id: 'meaning', name: msg('Meaning'), sub: msg('Pick what it means'), hue: '#7cc6f6' },
		{ id: 'listen', name: msg('Listening'), sub: msg('Hear it, pick the word'), hue: '#fbcf47' },
		{ id: 'tones', name: msg('Tones'), sub: msg('Pick the right pinyin'), hue: '#f7a27c' },
		{ id: 'cloze', name: msg('Fill the gap'), sub: msg('The word in a sentence'), hue: '#b9a6f5' },
		{ id: 'write', name: msg('Writing'), sub: msg('Draw it stroke by stroke'), hue: '#f79aa0' },
		{ id: 'match', name: msg('Match'), sub: msg('Pair six, against the clock'), hue: '#f3a0c8' }
	];
	const MODES = SENTENCES_LIVE ? ALL : ALL.filter((m) => m.id !== 'cloze');
</script>

<!-- columns follow the grid's own width (container query): it sits in narrow columns too.
     Each tile is a row: the mode shown small on the left, its name and line on the right. -->
<div class="@container">
	<div class="grid grid-cols-1 gap-2 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
		{#each MODES as m (m.id)}
			<button type="button" {disabled} onclick={() => onpick(m.id)} class="{LEARN_TILE} group flex items-center gap-3 p-2.5 pe-3 text-start disabled:opacity-45">
				<span class="flex h-12 w-[68px] shrink-0 items-center justify-center gap-0.5 rounded-lg text-[#1c1c1c]" style="background: {m.hue}" aria-hidden="true">
					{#if m.id === 'learn'}<span class="font-zh text-[22px] font-bold ">你</span><span class="text-[12px] font-semibold">nǐ</span>
					{:else if m.id === 'meaning'}<span class="font-zh text-[22px] font-bold">家</span><span class="text-[12px] font-semibold">=</span>
					{:else if m.id === 'listen'}<Volume2 class="size-6" />
					{:else if m.id === 'tones'}<span class="text-[15px] font-bold">ā á ǎ à</span>
					{:else if m.id === 'cloze'}<span class="font-zh text-[18px] font-bold">我<span class="mx-0.5 inline-block w-4 border-b-[2.5px] border-current align-[-2px]"></span>你</span>
					{:else if m.id === 'write'}<span class="font-zh text-[22px] font-bold"><span class="opacity-35">写</span>写</span>
					{:else}<Shuffle class="size-5" />{/if}
				</span>
				<span class="min-w-0 flex-1">
					<span class="flex flex-wrap items-baseline gap-x-2">
						<b class="text-[15px] leading-tight text-ink">{tr(m.name)}</b>
						{#if note}<span class="ms-auto shrink-0 text-[12px] font-semibold text-muted tabular-nums">{note(m.id)}</span>{/if}
					</span>
					<span class="line-clamp-2 text-[12.5px] leading-snug text-muted">{tr(m.sub)}</span>
				</span>
			</button>
		{/each}
	</div>
</div>
