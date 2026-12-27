<!-- The pinyin chart: pick an initial, tap a syllable, hear its four tones. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { loadSyllableIndex, speakSyllables, stopSyllables } from '$lib/dict/syllableAudio';
	import { chart, printed } from '$lib/learn/sounds';
	import { toToneMarked, type SyllableIndex } from '$lib/syllables';
	import { LEARN_CARD, LEARN_TILE, learnChipClass, toneText } from '$lib/ui/styles';
	import { tr } from '$lib/tr';

	let index = $state.raw<SyllableIndex | null>(null);
	let failed = $state(false);
	let initial = $state<string>('b');
	let open = $state('');
	const table = $derived(index ? chart(index.syllables) : null);
	const row = $derived(table?.get(initial) ?? []);
	const cur = $derived(row.find((s) => s.syl === open) ?? row[0]);

	onMount(() => {
		void loadSyllableIndex().then((i) => ((index = i), (failed = !i)));
		return stopSyllables;
	});
	/** The four tones one after the other. */
	function sayAll(syl: string, tones: number[]) {
		open = syl;
		void speakSyllables(tones.map((t) => syl + t).join(' '), { spacing: 0.35 });
	}
</script>

{#if failed}
	<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{tr('The chart could not load. Check the connection and reload.')}</p>
{:else if !table || !cur}
	<div class="h-72 animate-pulse rounded-card border border-line bg-surface" aria-busy="true"></div>
{:else}
	<div class="mb-4 flex flex-wrap gap-1.5" role="group" aria-label={tr('First sound')}>
		{#each table.keys() as i (i)}<button type="button" class="{learnChipClass(i === initial)} min-w-11 justify-center text-[16px]" aria-pressed={i === initial} onclick={() => ((initial = i), (open = ''))}>{i || tr('none')}</button>{/each}
	</div>
	<section class="{LEARN_CARD} mb-4 grid grid-cols-4 gap-2 p-3 sm:gap-3 sm:p-5" aria-label={tr('Tones of {printed}', { printed: printed(cur.syl) })}>
		{#each [1, 2, 3, 4] as t (t)}
			<button type="button" disabled={!cur.tones.includes(t)} class="{LEARN_TILE} flex flex-col items-center gap-0.5 px-1 py-3 disabled:opacity-35" aria-label={tr('{printed}, tone {t}', { printed: printed(cur.syl), t })} onclick={() => speakSyllables(cur.syl + t)}>
				<span class="text-[24px] font-bold sm:text-[32px] {toneText(t)}">{toToneMarked(cur.syl + t)}</span>
				<span class="font-zh text-[18px] text-muted" lang="zh-CN">{index!.spokenThrough[cur.syl + t] ?? ' '}</span>
			</button>
		{/each}
	</section>
	<div class="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8" role="group" aria-label={tr('Syllables')}>
		{#each row as s (s.syl)}
			<button type="button" class="min-h-12 cursor-pointer rounded-xl border-0 px-2 text-[17px] font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-accent {s === cur ? 'bg-fill text-on-fill' : 'bg-surface text-ink shadow-pop hover:bg-ok-soft'}" aria-pressed={s === cur} onclick={() => sayAll(s.syl, s.tones)}>{printed(s.syl)}</button>
		{/each}
	</div>
{/if}
