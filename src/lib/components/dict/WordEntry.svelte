<script lang="ts">
	/**
	 * One dictionary entry: the word itself, every reading with its senses, and
	 * the characters it is made of — each drawn stroke by stroke, and each of
	 * which opens the full character panel below, the way the slide deck drills
	 * from a word into a glyph.
	 *
	 * An HSK 1–3 word is shown from its small list file first and filled in when
	 * cedict.db arrives: a word link is often opened cold, on a phone.
	 */
	import { tick, type Snippet } from 'svelte';
	import StrokeAnimation from './StrokeAnimation.svelte';
	import CharacterPanel from './CharacterPanel.svelte';
	import {
		characterBreakdown,
		getSmartSentences,
		lookup,
		posDisplay,
		wordsContaining,
		type CedictEntry,
		type CharInfo,
		type ExampleSentence
	} from '$lib/dict/cedict';
	import {
		frequencyBand,
		hanziOf,
		leadReading,
		levelLabels,
		orderReadings,
		plainZhuyin,
		senses,
		type SearchHit
	} from '$lib/dictionary';
	import { prepareRecording, speak } from '$lib/dict/audio';
	import { findHskEntry, listMeaning, rowMeaning, type HskEntry } from '$lib/hsk';
	import { currentTheme } from '$lib/theme.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { meanings } from '$lib/meanings.svelte';
	import { buttonClass } from '$lib/ui';
	import { toneColor } from '$lib/ui/cssVar';
	import { preloadSyllables } from '$lib/dict/syllableAudio';
	import { colorizePinyinString, colorizeSentenceHanzi, toneOfPinyin } from '$lib/tone';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { tr } from '$lib/tr';

	let {
		word,
		onOpenWord,
		actions
	}: {
		word: string;
		onOpenWord?: (word: string) => void;
		/** Buttons beside Listen. */
		actions?: Snippet;
	} = $props();

	let full = $state<CedictEntry | null>(null);
	/** The word as its HSK list prints it — up before the dictionary is. */
	let listed = $state<{ entry: HskEntry; level: string } | null>(null);
	let panelEl = $state<HTMLElement>();
	let chars = $state<CharInfo[]>([]);
	let sentences = $state<ExampleSentence[]>([]);
	let compounds = $state<SearchHit[]>([]);
	let loading = $state(true);
	let openChar = $state<string | null>(null);

	const SENTENCE_STEP = 5;
	let sentenceLimit = $state(SENTENCE_STEP);
	let loadingSentences = $state(false);
	/** A full page came back, so the corpus may hold more. */
	let mayHaveMore = $state(false);

	const entry = $derived(full ?? (listed ? fromList(listed.entry, listed.level) : null));

	function fromList(e: HskEntry, level: string): CedictEntry {
		const rs = e.r?.length ? e.r : [{ p: e.p, y: e.y, z: e.z, d: e.m }];
		return {
			simplified: e.s,
			traditional: e.t,
			commonMeaning: '',
			// Display names already, not cedict's codes; see `posNames`.
			pos: e.o ?? [],
			dominantPos: '',
			classifiers: e.c ?? [],
			level: `new-${level}`,
			rank: e.f ?? null,
			readings: rs.map((r) => ({
				syllable: r.p,
				pinyin: r.y,
				pinyinPlain: r.y,
				zhuyin: r.z,
				definition: r.d
			}))
		};
	}

	/** Readings with the common one first — cedict's own order is not that. */
	const readings = $derived(
		leadReading(orderReadings(entry?.readings ?? []), listed?.entry.p ?? '')
	);
	/** Only for an entry with no senses of its own; otherwise it repeats them. */
	const meaning = $derived(readings.length ? '' : rowMeaning([entry?.commonMeaning]));
	const posNames = $derived([
		...new Set(full ? full.pos.map(posDisplay).filter(Boolean) : (entry?.pos ?? []))
	]);
	const glyphs = $derived(hanziOf(entry?.simplified ?? word));

	/** Tone of the nth syllable of the main reading, for the big hanzi. */
	const tones = $derived(
		(readings[0]?.pinyinPlain ?? '')
			.split(/\s+/)
			.filter(Boolean)
			.map((syl) => toneOfPinyin(syl))
	);

	const levels = $derived(levelLabels(entry?.level ?? null));
	/** The site's tone colours, read again on a theme switch. */
	const inks = $derived((currentTheme(), tones.map((t) => toneColor(t))));
	const band = $derived(frequencyBand(entry?.rank ?? null));

	// The offsets table is ~60 KB and answers "can this be spoken"; the 3 MB
	// sprite itself still waits for an actual click.
	$effect(() => {
		preloadSyllables();
	});

	$effect(() => {
		const w = word;
		let cancelled = false;
		loading = true;
		full = null;
		listed = null;
		chars = [];
		sentences = [];
		compounds = [];
		openChar = null;
		sentenceLimit = SENTENCE_STEP;
		mayHaveMore = false;

		void findHskEntry(w).then((hit) => {
			if (cancelled || !hit) return;
			listed = hit;
			prepareRecording(w);
		});

		(async () => {
			const [found, breakdown] = await Promise.all([lookup(w), characterBreakdown(w)]);
			if (cancelled) return;
			full = found;
			chars = breakdown;
			loading = false;
			// A one-character word opens its character panel straight away — that
			// is the whole entry, not an extra step.
			if (breakdown.length === 1) openChar = breakdown[0].character;

			void showSentences(w, SENTENCE_STEP, () => cancelled);
			if ([...w].length > 1) {
				void wordsContaining(w, 8).then(
					(r) => !cancelled && (compounds = r.filter((c) => c.simplified !== w))
				);
			}
		})();

		return () => {
			cancelled = true;
		};
	});

	/**
	 * Fetch and show `limit` sentences. The ranker re-ranks the whole pool for
	 * each limit, so asking for more re-fetches rather than appending — the
	 * easiest examples stay at the top either way.
	 */
	async function showSentences(w: string, limit: number, cancelled: () => boolean): Promise<void> {
		loadingSentences = true;
		try {
			const found = await getSmartSentences(w, { limit, maxChars: 28 });
			if (cancelled()) return;
			sentences = found;
			sentenceLimit = limit;
			mayHaveMore = found.length >= limit;
		} finally {
			if (!cancelled()) loadingSentences = false;
		}
	}

	async function showChar(ch: string): Promise<void> {
		openChar = openChar === ch ? null : ch;
		await tick();
		panelEl?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	}

	const label = 'text-[13px] text-muted font-semibold';
	const chip = 'rounded-full bg-sunk px-2.5 py-0.5 text-xs text-muted font-semibold';
	const panel = 'rounded-[24px] bg-surface p-5 shadow-object sm:rounded-tile sm:p-6';
</script>

{#if loading && !entry}
	<p class="text-sm text-muted">{tr('Looking up {word}…', { word })}</p>
{:else if !entry}
	<p class="text-sm text-muted">{tr('Nothing found for “{word}”.', { word })}</p>
{:else}
	<article class="grid grid-cols-1 gap-4">
		<!-- Header: the word, its readings, what it is -->
		<header class="rounded-[24px] bg-surface p-5 shadow-object sm:rounded-tile sm:p-7">
			<div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
				<div class="-mx-1 flex flex-wrap items-baseline gap-1" lang="zh-Hans">
					{#each [...entry.simplified] as ch, i (i)}
						<button
							type="button"
							onclick={() => showChar(ch)}
							class="rounded-lg px-1 text-6xl leading-none transition hover:bg-sunk tone{tones[i] ??
								5}"
							title={tr('Show {ch} in full', { ch })}
						>
							{ch}
						</button>
					{/each}
				</div>
				{#if entry.traditional !== entry.simplified}
					<p class="m-0 flex items-baseline gap-2">
						<span class={label}>{tr('traditional')}</span>
						<span class="text-2xl" lang="zh-Hant">{entry.traditional}</span>
					</p>
				{/if}
			</div>
			{#if meaning}
				<p class="mt-2 text-[15px] text-muted">{meaning}</p>
			{/if}
			<div class="mt-3 flex flex-wrap gap-1.5">
				{#each levels as lvl (lvl)}
					<span class="rounded-full bg-sunk px-2.5 py-0.5 text-xs font-medium text-ink">{lvl}</span>
				{/each}
				{#if band}<span class={chip}>{tr(band)}</span>{/if}
				{#each posNames as pos (pos)}
					<span class={chip}>{tr(pos)}</span>
				{/each}
			</div>
			<div class="mt-4 flex flex-wrap gap-2">
				<button
					type="button"
					onclick={() => speak(entry!.simplified, { pinyin: readings[0]?.syllable })}
					class={buttonClass('primary')}
				>
					<Volume2 size={17} /> {tr('Listen')}
				</button>
				{#if actions}{@render actions()}{/if}
			</div>

			<!-- Readings: one block per pronunciation, its senses under it -->
			<div class="mt-5 grid gap-4">
				{#each readings as reading, k (reading.syllable)}
					{@const own = meanings.reading(entry.simplified, reading.syllable, k === 0)}
					<div class="border-t border-line pt-3 first:border-0 first:pt-0">
						<p class="flex flex-wrap items-baseline gap-3">
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							<span class="text-2xl font-semibold"
								>{@html colorizePinyinString(reading.pinyinPlain)}</span
							>
							{#if reading.zhuyin}
								<span class="text-sm text-muted">{plainZhuyin(reading.zhuyin)}</span>
							{/if}
							<!-- This reading, not the word's most common one: the sprite can say
							     either, so the button beside fèn must not play fēn. -->
							<button
								type="button"
								onclick={() =>
									speak(entry!.simplified, {
										pinyin: reading.syllable,
										skipRecording: reading.syllable !== readings[0]?.syllable
									})}
								aria-label={tr('Play {pinyinPlain}', { pinyinPlain: reading.pinyinPlain })}
								class="text-muted/70 transition hover:text-ink"
							>
								<Volume2 size={14} />
							</button>
						</p>
						{#if own}<p class="mt-1 mb-0 text-[17px] font-medium text-ink"><bdi lang={meanings.language.code}>{own}</bdi></p>{/if}
						<ol class="mt-1.5 grid gap-1 text-[15px] {own ? 'text-muted' : 'text-ink'}">
							{#each senses(reading.definition).map(listMeaning).filter(Boolean) as sense, i (i)}
								<li class="flex gap-2">
									<span class="font-mono text-xs leading-6 text-muted/70">{i + 1}</span>
									<span>{sense}</span>
								</li>
							{/each}
						</ol>
					</div>
				{/each}
			</div>

			{#if entry.classifiers.length}
				<p class="mt-4 flex flex-wrap items-baseline gap-2 text-sm">
					<span class={label}>{tr('measure word')}</span>
					{#each entry.classifiers as cl (cl)}
						<span class="text-lg" lang="zh-Hans">{cl}</span>
					{/each}
				</p>
			{/if}
		</header>

		<!-- How it is written: every character, stroke by stroke -->
		{#if glyphs.length}
			<section class={panel}>
				<h2 class={label}>{tr('Stroke order')}</h2>
				<div class="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-5 sm:justify-start">
					<!-- Keyed by position, not by character: 妈妈 and 星星 repeat one. -->
					{#each glyphs as glyph, i (i)}
						{#if glyphs.length === 1}
							<div class="w-full">
								<StrokeAnimation char={glyph} size={200} color={inks[0]} />
							</div>
						{:else}
							{@const info = chars[i]}
							<div class="flex w-[132px] flex-col gap-2.5">
								<StrokeAnimation char={glyph} size={132} color={inks[i]} compact />
								<button
									type="button"
									aria-expanded={openChar === glyph}
									onclick={() => showChar(glyph)}
									class="mt-auto flex w-full cursor-pointer items-center gap-1.5 rounded-card border px-2.5 py-2 text-start transition
									{openChar === glyph ? 'border-transparent bg-sunk' : 'border-line hover:border-accent'}"
								>
									<span class="text-xl leading-none" lang="zh-Hans">{glyph}</span>
									<span class="min-w-0 flex-1 truncate text-xs text-muted"><Meaning word={glyph} english={info?.definition ?? ''} /></span>
									<ChevronDown
										size={14}
										class="shrink-0 text-muted/70 {openChar === glyph ? 'rotate-180' : ''}"
									/>
								</button>
							</div>
						{/if}
					{/each}
				</div>
			</section>
		{/if}

		<!-- The expanded character -->
		{#if openChar}
			{#key openChar}
				<section
					bind:this={panelEl}
					class="scroll-mt-[190px] rounded-[24px] bg-sunk p-4 sm:rounded-tile sm:p-6"
				>
					<div class="mb-4 flex items-baseline gap-3">
						<h2 class={label}>{tr('Character')}</h2>
						<span class="text-xl" lang="zh-Hans">{openChar}</span>
					</div>
					<CharacterPanel
						char={openChar}
						{onOpenWord}
						onOpenChar={(c) => showChar(c)}
						showSentences={openChar !== entry.simplified}
						showWriting={!glyphs.includes(openChar)}
					/>
				</section>
			{/key}
		{/if}

		<!-- Sentences for the whole word -->
		{#if sentences.length}
			<section class={panel}>
				<h2 class={label}>{tr('Example sentences')}</h2>
				<ul class="mt-3 grid gap-3">
					{#each sentences as sentence, i (i)}
						<li class="flex gap-3 border-s-2 border-line ps-3">
							<span class="font-mono text-xs leading-7 text-muted/70">{i + 1}</span>
							<div class="min-w-0">
								<button
									type="button"
									onclick={() =>
										speak(sentence.simplified, {
											pinyin: sentence.pinyin,
											spacing: 0.055,
											skipRecording: true
										})}
									class="text-start text-lg leading-snug"
									lang="zh-Hans"
								>
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html colorizeSentenceHanzi(sentence.simplified, sentence.pinyin)}
								</button>
								{#if sentence.pinyin}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									<p class="text-xs text-muted" lang="zh-Latn">
										{@html colorizePinyinString(sentence.pinyin)}
									</p>
								{/if}
								<p class="text-sm text-muted" lang="en">{sentence.translation}</p>
							</div>
						</li>
					{/each}
				</ul>
				{#if mayHaveMore}
					<button
						type="button"
						disabled={loadingSentences}
						onclick={() => showSentences(word, sentenceLimit + SENTENCE_STEP, () => false)}
						class="mt-3 rounded-full bg-sunk px-3 py-1.5 text-[13px] text-muted transition hover:text-ink disabled:opacity-40 font-semibold"
					>
						{loadingSentences ? tr('Loading…') : tr('Load more sentences')}
					</button>
				{/if}
			</section>
		{/if}

		<!-- Longer words built on this one -->
		{#if compounds.length}
			<section class={panel}>
				<h2 class={label}>{tr('Words containing {simplified}', { simplified: entry.simplified })}</h2>
				<ul class="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
					{#each compounds as c (c.simplified)}
						<li>
							<button
								type="button"
								onclick={() => onOpenWord?.(c.simplified)}
								class="flex w-full items-baseline gap-2 rounded-lg px-2 py-1.5 text-start transition hover:bg-sunk"
							>
								<span class="text-lg" lang="zh-Hans">{c.simplified}</span>
								<span class="text-xs text-muted">{c.pinyin}</span>
								<span class="min-w-0 flex-1 truncate text-xs text-muted"><Meaning word={c.simplified} english={c.meaning} /></span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</article>
{/if}
