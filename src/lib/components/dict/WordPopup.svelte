<script lang="ts">
	/**
	 * A tiny, anchored lookup popup — a small tinted box next to the word you
	 * clicked, not a centered dialog: simplified + traditional, tone-colored
	 * pinyin, every reading's numbered senses, measure word, character count.
	 * No stroke order, no example sentences, no compounds — "More info" hands
	 * off to the full `WordEntry` in a real modal for that. Deliberately
	 * doesn't import `WordEntry`/`CharacterPanel`: this has to feel instant on
	 * every click, not pull in the stroke-order pipeline.
	 *
	 * A span jieba cut that isn't itself a dictionary word (十个 = 十 + 个, two
	 * words glued by segmentation, not one) falls back to a per-character
	 * breakdown instead of a bare "no entry" — each character is its own real
	 * word here, so the fallback is usually exactly what "十个" should have
	 * shown as two words to begin with.
	 */
	import { listReadingOf, lookup, type CedictEntry } from '$lib/dict/cedict';
	import { leadReading, orderReadings, senses } from '$lib/dictionary';
	import { listMeaning } from '$lib/hsk';
	import { meanings } from '$lib/meanings.svelte';
	import { hskLevel } from '$lib/reader/segment';
	import { levelChip } from '$lib/ui/styles';
	import { toneOfPinyin } from '$lib/tone';
	import { speak } from '$lib/dict/audio';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
	import Check from '@lucide/svelte/icons/check';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { tr, trn } from '$lib/tr';

	let {
		word,
		anchor,
		onclose,
		onMore,
		onOpenWord,
		saved = false,
		onToggleSave,
		known,
		onToggleKnown,
		reading,
		colorize = true
	}: {
		word: string;
		/** Viewport rect of the clicked word, from `getBoundingClientRect()`. */
		anchor: DOMRect;
		onclose: () => void;
		onMore: () => void;
		/** Drill into a character from the no-entry fallback list. */
		onOpenWord?: (word: string) => void;
		saved?: boolean;
		onToggleSave?: () => void;
		/** The reader's "I know it" mark; the button shows only with `onToggleKnown`. */
		known?: boolean;
		onToggleKnown?: () => void;
		/** The reading the word has where it was tapped, numbered: shown first. */
		reading?: string;
		/** Mirrors the reader's own Colorize toggle — off means plain black/grey. */
		colorize?: boolean;
	} = $props();

	interface CharHit {
		ch: string;
		entry: CedictEntry | null;
	}

	let entry = $state<CedictEntry | null>(null);
	let charFallback = $state<CharHit[] | null>(null);
	let loading = $state(true);
	let el = $state<HTMLDivElement | undefined>(undefined);
	let top = $state(-9999);
	let left = $state(-9999);
	let ready = $state(false);

	const readings = $derived(leadReading(orderReadings(entry?.readings ?? []), reading ?? listReadingOf(word) ?? ''));
	const level = $derived(hskLevel(entry?.level ?? null, word));

	/** Tone per character of `entry.simplified`, from the main reading's syllables. */
	function tonesOf(pinyinPlain: string): number[] {
		return pinyinPlain
			.split(/\s+/)
			.filter(Boolean)
			.map((syl) => toneOfPinyin(syl));
	}
	const tones = $derived(tonesOf(readings[0]?.pinyinPlain ?? ''));

	/** `pinyinPlain` split into tone-colored syllable spans (live `.toneN`, not the dead `.ex-toneN` set used only inside exported Anki cards). */
	function pinyinParts(pinyinPlain: string): { syl: string; tone: number }[] {
		return pinyinPlain
			.split(/\s+/)
			.filter(Boolean)
			.map((syl) => ({ syl, tone: toneOfPinyin(syl) }));
	}

	const charCount = $derived([...word].length);

	$effect(() => {
		const w = word;
		loading = true;
		entry = null;
		charFallback = null;
		ready = false;
		lookup(w).then(async (found) => {
			if (found || [...w].length < 2) {
				entry = found;
				loading = false;
				return;
			}
			const chars = [...w];
			const hits = await Promise.all(chars.map((c) => lookup(c).catch(() => null)));
			charFallback = chars.map((ch, i) => ({ ch, entry: hits[i] }));
			loading = false;
		});
	});

	// Position after content renders (so real height is known), clamped inside
	// the viewport — a popup opened near the bottom/right edge flips to the
	// other side of the anchor instead of running off-screen.
	$effect(() => {
		if (!el || loading) return;
		const rect = el.getBoundingClientRect();
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const margin = 8;
		let t = anchor.bottom + 6;
		let l = anchor.left;
		if (l + rect.width > vw - margin) l = vw - rect.width - margin;
		if (l < margin) l = margin;
		if (t + rect.height > vh - margin) t = anchor.top - rect.height - 6;
		if (t < margin) t = margin;
		top = t;
		left = l;
		ready = true;
	});

	// Outside-click dismiss that doesn't swallow the click: the listener only
	// starts acting after this tick, so the very click that opened the popup
	// (still bubbling to `window` when this mounts) doesn't close it again —
	// and clicking a *different* word closes this one while still reaching
	// that word's own click handler underneath.
	let armed = false;
	$effect(() => {
		const id = setTimeout(() => (armed = true), 0);
		return () => clearTimeout(id);
	});
	function onWindowClick(e: MouseEvent) {
		// The path, not `contains`: Save swaps its icon, so the tapped one is already out of the page.
		if (armed && el && !e.composedPath().includes(el)) onclose();
	}
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
	}
</script>

<svelte:window onclick={onWindowClick} onscroll={onclose} {onkeydown} />

<div
	bind:this={el}
	style="top:{top}px; left:{left}px; visibility:{ready ? 'visible' : 'hidden'}"
	class="{ready ? 'opacity-100' : 'opacity-0'} max-h-[calc(100dvh-16px)] overflow-y-auto transition-opacity duration-150 fixed z-50 w-72 pointer-coarse:w-80 max-w-[calc(100vw-16px)] rounded-card bg-surface p-3.5 text-sm text-ink shadow-raised"
	lang="zh-Hans"
>
	{#if loading}
		<p class="text-muted">…</p>
	{:else if entry}
		<div class="flex items-start justify-between gap-2">
			<p class="flex items-baseline gap-2">
				<span class="text-xl font-semibold">
					{#each [...entry.simplified] as ch, i (i)}<span
							class={colorize ? `tone${tones[i] ?? 5}` : ''}>{ch}</span
						>{/each}
				</span>
				{#if entry.traditional !== entry.simplified}
					<span class="text-base text-muted" lang="zh-Hant">{entry.traditional}</span>
				{/if}
			</p>
			<div class="flex shrink-0 items-center gap-1">
				<button
					type="button"
					onclick={() => speak(entry!.simplified, { pinyin: readings[0]?.syllable })}
					class="grid size-8 place-items-center rounded-lg pointer-coarse:size-10 text-muted transition hover:bg-sunk hover:text-ink"
					aria-label={tr('Listen')}
				>
					<Volume2 size={16} />
				</button>
				{#if onToggleSave}
					<button
						type="button"
						onclick={onToggleSave}
						class="grid size-8 place-items-center rounded-lg pointer-coarse:size-10 transition hover:bg-sunk {saved
							? 'text-ok-ink'
							: 'text-muted hover:text-ink'}"
						aria-label={saved ? tr('Remove from saved words') : tr('Save word')}
					>
						{#if saved}<BookmarkCheck size={16} />{:else}<Bookmark size={16} />{/if}
					</button>
				{/if}
			</div>
		</div>

		<div class="mt-1.5 grid gap-2">
			{#each readings as reading, k (reading.syllable)}
				{@const own = meanings.reading(entry.simplified, reading.syllable, k === 0)}
				<div>
					<p class="font-medium">
						{#each pinyinParts(reading.pinyinPlain) as p, i (i)}{i
								? ' '
								: ''}<span class={colorize ? `tone${p.tone}` : ''}>{p.syl}</span>{/each}
					</p>
					{#if own}<p class="mt-0.5 text-[15px] font-medium text-ink"><bdi lang={meanings.language.code}>{own}</bdi></p>{/if}
					<ol class="mt-0.5 grid gap-0.5 {own ? 'text-muted' : 'text-ink'}">
						{#each senses(reading.definition) as sense, i (i)}
							<li class="flex gap-1.5">
								<span class="text-muted">{i + 1}.</span>
								<span>{listMeaning(sense)}</span>
							</li>
						{/each}
					</ol>
				</div>
			{:else}
				{#if entry.commonMeaning && entry.commonMeaning !== '#'}<p class="text-ink">{entry.commonMeaning}</p>{/if}
			{/each}
		</div>

		{#if entry.classifiers.length}
			<p class="mt-2 flex flex-wrap items-baseline gap-1.5 text-xs text-muted">
				<span class="text-muted font-semibold">{tr('measure word')}</span>
				{#each entry.classifiers as cl (cl)}<span lang="zh-Hans">{cl}</span>{/each}
			</p>
		{/if}

		<div class="mt-2 flex items-center justify-between border-t border-line pt-2">
			<span class="flex items-center gap-2 text-xs text-muted">
				{#if level}<span class="rounded-full px-2 py-0.5 font-semibold {levelChip(level === 7 ? '7-9' : String(level), false)}">HSK {level === 7 ? '7–9' : level}</span>{:else if !onToggleKnown}{trn(charCount, '{n} character', '{n} characters')}{/if}
				{#if onToggleKnown}
					<button type="button" onclick={onToggleKnown} aria-pressed={known} class="-my-2 flex items-center gap-1 py-2 font-medium transition pointer-coarse:text-sm hover:text-ink {known ? 'text-ok-ink' : 'text-muted'}">
						<Check size={12} />{known ? tr('Known') : tr('I know it')}
					</button>
				{/if}
			</span>
			<button
				type="button"
				onclick={onMore}
				class="-my-2 flex items-center gap-1 py-2 text-xs font-medium text-accent pointer-coarse:text-sm hover:text-ink"
			>
				{tr('More info')} <ArrowRight size={12} />
			</button>
		</div>
	{:else if charFallback?.some((c) => c.entry)}
		<p class="mb-2 text-xs text-muted">
			{tr('“{word}” is not a word of its own. Its characters:', { word })}
		</p>
		<div class="grid gap-2">
			{#each charFallback as hit (hit.ch)}
				{@const hitReadings = orderReadings(hit.entry?.readings ?? [])}
				{@const hitTone = hitReadings[0] ? toneOfPinyin(hitReadings[0].pinyinPlain.trim()) : 5}
				{#if hit.entry}
					<button
						type="button"
						onclick={() => onOpenWord?.(hit.ch)}
						class="flex items-baseline gap-2 rounded px-1 py-0.5 text-start transition hover:brightness-95"
					>
						<span class="text-lg font-semibold {colorize ? `tone${hitTone}` : ''}">{hit.ch}</span>
						{#if hitReadings[0]}<span
								class="text-xs text-muted {colorize ? `tone${hitTone}` : ''}"
								>{hitReadings[0].pinyinPlain}</span
							>{/if}
						<span class="min-w-0 flex-1 truncate text-xs text-muted"
							><bdi>{meanings.of(hit.ch) || senses(hitReadings[0]?.definition ?? '')[0] ||
								(hit.entry.commonMeaning !== '#' ? hit.entry.commonMeaning : '')}</bdi></span
						>
					</button>
				{:else}
					<p class="flex items-baseline gap-2 px-1 text-muted">
						<span class="text-lg">{hit.ch}</span>
						<span class="text-xs">{tr('no entry')}</span>
					</p>
				{/if}
			{/each}
		</div>
	{:else}
		<p class="text-muted">{tr('No entry for "{word}"', { word })}</p>
	{/if}
</div>
