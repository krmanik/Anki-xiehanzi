<!--
  A word's full breakdown, opened under a Learn card or a studied-words row:
  meanings, how each character is built (and where else it shows up), measure
  words, the characters on a writing grid, and links out. The character data
  loads only when this opens.
-->
<script module lang="ts">
	import { loadHskLevel, type HskEntry } from '$lib/hsk';

	/** One-character words and every word, from the first four levels: for "built from" and "also in". */
	let lists: Promise<HskEntry[]> | null = null;
	function firstLevels(): Promise<HskEntry[]> {
		lists ??= Promise.all(['1', '2', '3', '4'].map((l) => loadHskLevel('new', l).catch(() => [] as HskEntry[]))).then((ls) => ls.flat());
		return lists;
	}
</script>

<script lang="ts">
	import { base } from '$app/paths';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { hanziTones } from '$lib/hsk';
	import { playHskWord } from '$lib/hskAudio';
	import type { Etymology } from '$lib/dictionary';
	import { loadEtymology } from '$lib/dict/chardata';
	import type { LearnWord } from '$lib/learn/types';
	import { measurePhrase, measureWord, senses } from '$lib/learn/wordInfo';
	import { toneText } from '$lib/ui/styles';
	import { splitMeanings } from '$lib/meanings';
	import { meanings } from '$lib/meanings.svelte';
	import StrokeDialog from './StrokeDialog.svelte';
	import { msg, tr } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	let { word, entry }: { word: LearnWord; entry: HskEntry | undefined } = $props();

	let ety = $state<Record<string, Etymology>>({});
	let all = $state<HskEntry[]>([]);
	let strokes = $state(false);
	$effect(() => {
		void loadEtymology().then((e) => (ety = e));
		void firstLevels().then((l) => (all = l));
	});

	const TONE_BG = ['', 'bg-tone-1', 'bg-tone-2', 'bg-tone-3', 'bg-tone-4', 'bg-tone-5'];
	const KIND: Record<string, string> = { pictographic: msg('Picture'), ideographic: msg('Idea'), pictophonetic: msg('Meaning + sound') };

	const tones = $derived(hanziTones(word.s, word.p));
	const syl = $derived(word.y.split(/\s+/));
	const english = $derived(senses(entry?.m ?? word.en ?? word.m));
	/** In the learner's language, with the English under it: the list entry says more. */
	const own = $derived(splitMeanings(meanings.of(word.s, { level: word.level, pinyin: word.p })));
	/** Other readings of the same hanzi, with what each means. */
	const readings = $derived((entry?.r ?? []).filter((r) => r.p !== entry?.p).slice(0, 3));
	const parts = $derived.by(() => {
		if ([...word.s].length < 2 && !ety[word.s]) return [];
		const seen = new Set<string>();
		return tones
			.map((t, k) => {
				const self = all.find((e) => e.s === t.ch);
				const also = all.filter((e) => e.s !== word.s && e.s.length > 1 && e.s.includes(t.ch)).slice(0, 3);
				return { ch: t.ch, tone: Number(t.tone) || 5, y: tones.length === syl.length ? syl[k] : '', m: meanings.of(t.ch, { pinyin: self?.p }) || (self ? senses(self.m, 2).join(', ') : ''), e: ety[t.ch], also };
			})
			.filter((x) => /\p{Script=Han}/u.test(x.ch) && !seen.has(x.ch) && seen.add(x.ch));
	});
	const mws = $derived((entry?.c ?? []).map(measureWord).filter((m) => m !== null).slice(0, 3));
	const trad = $derived(entry?.t && entry.t !== word.s ? entry.t : '');

	const LABEL = 'm-0 mb-2 text-[11.5px] font-bold tracking-[0.14em] text-muted uppercase';
	const LINK =
		'inline-flex h-9 items-center gap-1.5 rounded-full bg-sunk px-3.5 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-line';
</script>

<div class="grid gap-5 text-start">
	<section>
		<h3 class={LABEL}>{tr('Meaning')}</h3>
		<ol class="m-0 grid list-none gap-1.5 p-0">
			{#each own.length ? own : english as s, k (k)}
				<li class="flex gap-2.5 text-[15.5px] leading-snug text-ink">
					<span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok-soft text-[11px] font-bold text-ok-ink">{k + 1}</span>{#if own.length}<bdi lang={meanings.language.code}>{s}</bdi>{:else}{s}{/if}
				</li>
			{/each}
		</ol>
		{#if own.length}<p class="mt-2 mb-0 text-[14px] leading-snug text-muted">{english.join('; ')}</p>{/if}
		{#if readings.length || trad}
			<div class="mt-2.5 flex flex-wrap gap-1.5">
				{#if trad}
					<span class="inline-flex h-8 items-center gap-2 rounded-full bg-sunk px-3 text-[13px] text-muted">{tr('Traditional')} <b class="font-zh text-[16px] text-ink" lang="zh-TW">{trad}</b></span>
				{/if}
				{#each readings as r (r.p)}
					<span class="inline-flex h-8 max-w-full items-center gap-2 truncate rounded-full bg-sunk px-3 text-[13px] text-muted">{tr('Also')} <b class="text-ink">{r.y}</b><bdi>{meanings.reading(word.s, r.p, false) || (senses(r.d, 1)[0] ?? '')}</bdi></span>
				{/each}
			</div>
		{/if}
	</section>

	{#if parts.length}
		<section>
			<h3 class={LABEL}>{tr('Built from')}</h3>
			<div class="grid gap-2.5">
				{#each parts as x (x.ch)}
					<div class="flex items-start gap-3">
						<span class="grid size-14 shrink-0 place-items-center rounded-2xl font-zh text-[32px] leading-none text-white {TONE_BG[x.tone]}" lang="zh-CN">{x.ch}</span>
						<div class="min-w-0 flex-1 pt-0.5">
							<div class="flex flex-wrap items-baseline gap-x-2.5">
								{#if x.y}<b class="text-[17px] {toneText(x.tone)}">{x.y}</b>{/if}
								{#if x.m}<bdi class="text-[15px] text-ink">{x.m}</bdi>{/if}
								{#if x.e?.t && KIND[x.e.t]}<span class="rounded-full bg-sunk px-2 py-0.5 text-[11px] font-semibold text-muted">{tr(KIND[x.e.t])}</span>{/if}
							</div>
							{#if x.e?.s || x.e?.p}
								<div class="mt-0.5 text-[14px] text-muted">
									{#if x.e.s}<T k={'{part} gives the meaning'}>{#snippet part()}<b class="font-zh text-[17px] text-ink" lang="zh-CN">{x.e.s}</b>{/snippet}</T>{/if}{#if x.e.s && x.e.p}<span class="mx-1.5">·</span>{/if}{#if x.e.p}<T k={'{part} gives the sound'}>{#snippet part()}<b class="font-zh text-[17px] text-ink" lang="zh-CN">{x.e.p}</b>{/snippet}</T>{/if}
								</div>
							{:else if x.e?.h}
								<div class="mt-0.5 line-clamp-2 text-[14px] text-muted">{x.e.h}</div>
							{/if}
							{#if x.also.length}
								<div class="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
									{tr('Also in')}
									{#each x.also as a (a.s)}
										<button type="button" class="cursor-pointer rounded-full border-0 bg-sunk px-2.5 py-0.5 font-zh text-[15px] text-ink hover:bg-line" title="{a.y} · {meanings.of(a.s, { pinyin: a.p }) || (senses(a.m, 1)[0] ?? '')}" onclick={() => playHskWord(a.s, a.p)} lang="zh-CN">{a.s}</button>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	{#if mws.length}
		<section>
			<h3 class={LABEL}>{tr('Measure words')}</h3>
			<div class="flex flex-wrap gap-2">
				{#each mws as m (m.s)}
					{@const phrase = measurePhrase(m.s, word.s, entry?.o)}
					<button type="button" class="flex cursor-pointer items-center gap-3 rounded-2xl border-0 bg-sunk px-4 py-2.5 text-start transition-transform active:scale-95" onclick={() => playHskWord(phrase || m.s, m.y)}>
						<span class="font-zh text-[34px] leading-none text-tone-4" lang="zh-CN">{m.s}</span>
						<span class="flex flex-col leading-tight"><b class="text-[14px] text-tone-4">{m.y}</b>{#if phrase}<span class="font-zh text-[15px] text-muted" lang="zh-CN">{phrase}</span>{/if}</span>
					</button>
				{/each}
			</div>
		</section>
	{/if}

	<section>
		<h3 class={LABEL}>{tr('Write it')}</h3>
		<div class="flex flex-wrap items-end gap-2">
			{#each tones as t, k (k)}
				<button type="button" class="relative grid size-[84px] cursor-pointer place-items-center rounded-2xl border-2 border-line bg-surface p-0" aria-label={tr('Stroke order of {ch}', { ch: t.ch })} onclick={() => (strokes = true)}>
					<svg class="absolute inset-0 size-full text-line" viewBox="0 0 84 84" aria-hidden="true"
						><path d="M42 6V78M6 42H78M10 10L74 74M74 10L10 74" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4" fill="none" /></svg
					>
					<span class="relative font-zh text-[54px] leading-none {toneText(t.tone)}" lang="zh-CN">{t.ch}</span>
				</button>
			{/each}
			<button type="button" class={LINK} onclick={() => (strokes = true)}><PenLine class="size-4" />{tr('Stroke order')}</button>
			<button type="button" class={LINK} onclick={() => playHskWord(word.s, word.p)}><Volume2 class="size-4" />{tr('Play')}</button>
		</div>
	</section>

	<div class="flex flex-wrap gap-1.5">
		<a class={LINK} href="{base}/dictionary?w={encodeURIComponent(word.s)}" target="_blank" rel="noopener">{tr('Dictionary')}<ExternalLink class="size-3.5 opacity-60" /></a>
		<a class={LINK} href="https://hanzicraft.com/character/{encodeURIComponent(word.s)}" target="_blank" rel="noopener noreferrer">HanziCraft<ExternalLink class="size-3.5 opacity-60" /></a>
		<a class={LINK} href="https://en.wiktionary.org/wiki/{encodeURIComponent(word.s)}#Chinese" target="_blank" rel="noopener noreferrer">Wiktionary<ExternalLink class="size-3.5 opacity-60" /></a>
	</div>
</div>

{#if strokes}
	<StrokeDialog {word} onclose={() => (strokes = false)} />
{/if}
