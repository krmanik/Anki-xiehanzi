<!--
  One HSK level as a word list: filter, part-of-speech chips, row checkboxes.
  A selection goes to the deck creator (`hskHandoff`) or to a file export; the
  whole list's Anki deck is the prebuilt download for the list.
-->
<script lang="ts">
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import HskExportModal from '$lib/components/HskExportModal.svelte';
	import HskDeckModal from '$lib/components/HskDeckModal.svelte';
	import {
		entryKey,
		entrySearchText,
		hanziTones,
		levelLabel,
		listMeaning,
		loadHskLevel,
		pinyinTones,
		sortEntries,
		SORT_MODES,
		type HskEntry,
		type SortMode
	} from '$lib/hsk';
	import { findDeck, formatBytes, loadHskDecks, type HskDeckManifest } from '$lib/hskDecks';
	import { setPendingWords, type PendingThen } from '$lib/hskHandoff';
	import { playHskWord } from '$lib/hskAudio';
	import Meaning from '$lib/components/Meaning.svelte';
	import { meanings } from '$lib/meanings.svelte';
	import { Button, DataTable, ICON_BUTTON, ISLAND_GHOST, ISLAND_PRIMARY, PAGE, toneText } from '$lib/ui';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Download from '@lucide/svelte/icons/download';
	import FileDown from '@lucide/svelte/icons/file-down';
	import Send from '@lucide/svelte/icons/send';
	import SquarePlus from '@lucide/svelte/icons/square-plus';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { tr, trn } from '$lib/tr';

	let { data } = $props();
	const listId = $derived(page.params.list ?? 'new');
	const level = $derived(page.params.level ?? '1');

	const lists = $derived(data.lists);
	let full = $state<HskEntry[]>([]);
	let loading = $state(true);
	let error = $state('');
	/** The page comes with its first words; the whole list follows. */
	const entries = $derived(loading ? data.first : full);

	let sort = $state<SortMode>('list');
	let selected = $state<string[]>([]);
	/** What the export modal writes: the whole level, or the selection. */
	let exporting = $state<{ entries: HskEntry[]; filtered: boolean } | null>(null);
	let showDeck = $state(false);
	let deckManifest = $state<HskDeckManifest | null>(null);

	/** One .apkg per list, every level a subdeck — there is no per-level file. */
	const prebuilt = $derived(findDeck(deckManifest, listId));

	$effect(() => {
		loadHskDecks().then((m) => (deckManifest = m));
	});

	const meta = $derived(lists.find((l) => l.id === listId) ?? null);
	const listName = $derived(
		meta ? `${meta.name} (${meta.year})` : listId === 'old' ? tr('Old HSK') : tr('New HSK')
	);
	const label = $derived(levelLabel(level));
	const ctx = $derived({ listName, levelLabel: label });

	const sorted = $derived(sortEntries(entries, sort));
	const byKey = $derived(new Map(entries.map((e) => [entryKey(e), e])));
	/** Only the New HSK's levels say which meaning of a word they list. */
	const place = (e: HskEntry) => ({ level: listId === 'new' ? level : undefined, pinyin: e.p });
	const searchText = (e: HskEntry) => `${entrySearchText(e)} ${meanings.of(e.s, place(e))}`;
	const pick = (keys: string[]) => keys.map((k) => byKey.get(k)).filter((e): e is HskEntry => !!e);

	$effect(() => {
		const id = listId;
		const lvl = level;
		loading = true;
		error = '';
		selected = [];
		loadHskLevel(id, lvl)
			.then((words) => {
				// A slow fetch for a level the reader has already left must not
				// overwrite the current one.
				if (id !== listId || lvl !== level) return;
				full = words;
				loading = false;
			})
			.catch((e) => {
				if (id !== listId || lvl !== level) return;
				error = e instanceof Error ? e.message : String(e);
				loading = false;
			});
	});

	const otherList = $derived(lists.find((l) => l.id !== listId) ?? null);
	/** Same level in the other list when it exists, else that list's first level. */
	const switchHref = $derived.by(() => {
		if (!otherList) return null;
		const target = otherList.levels.find((l) => l.level === level) ?? otherList.levels[0];
		return `${base}/hsk/${otherList.id}/${target.level}`;
	});

	/**
	 * The creator loads the words and goes straight to Export with the standard
	 * card (`then: 'export'`); Send also presses Send to Anki there.
	 */
	function addToDeck(keys: string[], then: PendingThen = 'export', ownLanguage = false) {
		const words = pick(keys).map((e) => e.s);
		if (!words.length) return;
		setPendingWords({
			label: `${listName} · ${label}`,
			words,
			options: { audio: true, examples: true, ownLanguage },
			then
		});
		goto(`${base}/create`);
	}

	// Word · pinyin · meaning · (part of speech) · actions. On a phone the row
	// stacks: word and pinyin, the meaning under them, actions on the right.
	const GRID =
		'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[8rem_8.5rem_minmax(0,1fr)_5.5rem] lg:grid-cols-[8.75rem_8.75rem_minmax(0,1fr)_11.5rem_5.5rem]';
	const iconBtn = ICON_BUTTON;
	const selectClass =
		'min-h-12 rounded-card border-0 bg-sunk py-0 pe-9 ps-4 text-[15px] font-semibold text-ink focus:ring-2 focus:ring-accent';
</script>

<div class={PAGE} data-level={level}>
	<header class="flex flex-wrap items-end justify-between gap-6 pt-9 pb-6 sm:pt-[60px] sm:pb-[26px]">
		<div class="min-w-0">
			<a href="{base}/hsk#decks" class="font-semibold text-muted no-underline hover:text-ink"
				>{meta ? `${tr(meta.name)} · ${meta.year}` : listName}</a
			>
			<h1 class="m-0 text-[60px] leading-[0.9] font-bold tracking-[-0.05em] text-ink sm:text-[84px]">{label}</h1>
			<p class="mt-2.5 mb-0 text-[17px] text-muted">
				{trn(data.count, '{n} word', '{n} words')}
			</p>
			<div class="mt-4 flex flex-wrap items-center gap-2">
				{#if prebuilt && deckManifest}
					<Button size="sm" onclick={() => (showDeck = true)}>
						<Download class="size-4" />{tr('Download deck')}
						<span class="font-medium opacity-60">{formatBytes(prebuilt.bytes)}</span>
					</Button>
				{/if}
				<Button
					size="sm"
					variant="secondary"
					disabled={loading}
					onclick={() => (exporting = { entries: sorted, filtered: false })}
				>
					<FileDown class="size-4" />{tr('Export list')}
				</Button>
				{#if switchHref && otherList}
					<a
						href={switchHref}
						class="inline-flex min-h-9 items-center gap-1 px-2 text-sm font-semibold text-muted no-underline hover:text-ink"
						>{tr(otherList.name)}<ArrowRight class="size-4" /></a
					>
				{/if}
			</div>
		</div>
		{#if meta}
			<div class="lg:w-[430px]">
			<LevelArt {level} class="mb-4 h-[190px] rounded-2xl shadow-raised max-lg:hidden" />
			<nav aria-label={tr('Levels')} data-sveltekit-noscroll class="flex flex-wrap gap-2 lg:justify-between">
				{#each meta.levels as l (l.level)}
					<a
						href="{base}/hsk/{meta.id}/{l.level}"
						class="xhz-key"
						aria-label={`${levelLabel(l.level)}, ${trn(l.count, '{n} word', '{n} words')}`}
						aria-current={l.level === level ? 'page' : undefined}
						>{l.level.replace('-', '–')}<small>{l.count.toLocaleString()}</small></a
					>
				{/each}
			</nav>
			</div>
		{/if}
	</header>

	{#if error}
		<p class="rounded-card bg-err-soft p-4 text-err-ink">{tr('Could not load {label}: {error}', { label, error })}</p>
	{:else}
		{#key `${listId}/${level}`}
			<DataTable
				rows={sorted}
				key={entryKey}
				total={loading ? data.count : undefined}
				text={searchText}
				facets={(e) => e.o ?? []}
				rowLabel={(e) => e.s}
				maxFacets={6}
				label={`${tr('Words')}: ${label}`}
				placeholder={tr('Filter words')}
				bind:selected
			>
				{#snippet tools()}
					<label class="sr-only" for="hsk-sort">{tr('Sort')}</label>
					<select id="hsk-sort" bind:value={sort} class={selectClass}>
						{#each SORT_MODES as m (m.value)}
							<option value={m.value}>{tr(m.label)}</option>
						{/each}
					</select>
				{/snippet}

				{#snippet head()}
					<div class={GRID}>
						<span>{tr('Word')}</span>
						<span>{tr('Pinyin')}</span>
						<span>{tr('Meaning')}</span>
						<span class="hidden lg:block">{tr('Part of speech')}</span>
						<span></span>
					</div>
				{/snippet}

				{#snippet row(e: HskEntry)}
					{@const pinyin = pinyinTones(e.y, e.p)}
					<div class={GRID}>
						<div class="flex min-w-0 flex-wrap items-baseline gap-x-3 sm:contents">
							<span class="font-zh text-[28px] leading-[1.05] font-semibold sm:text-[32px]" lang="zh-Hans"
								>{#each hanziTones(e.s, e.p) as c, ci (ci)}<span class={toneText(c.tone)}
										>{c.ch}</span
									>{/each}</span
							>
							<span class="text-[16.5px] font-semibold"
								>{#each pinyin as py, pi (pi)}<span class={toneText(py.tone)}>{py.text}</span
									>{#if pi < pinyin.length - 1}{' '}{/if}{/each}</span
							>
						</div>
						<div class="row-span-2 flex items-center justify-end gap-0.5 sm:order-last sm:row-span-1">
							<button
								type="button"
								class={iconBtn}
								aria-label={tr('Play {s}', { s: e.s })}
								onclick={() => playHskWord(e.s, e.p)}
							>
								<Volume2 class="size-[18px]" />
							</button>
							<a
								href="{base}/dictionary?q={encodeURIComponent(e.s)}"
								class={iconBtn}
								aria-label={tr('Look up {s} in the dictionary', { s: e.s })}
								title={tr('Every reading, characters and examples')}
							>
								<BookOpen class="size-[18px]" />
							</a>
						</div>
						<p class="m-0 line-clamp-2 min-w-0 text-[15px] text-muted sm:text-base sm:text-ink"><Meaning word={e.s} {...place(e)} english={listMeaning(e.m)} /></p>
						<p class="m-0 hidden text-sm text-muted lg:block">{(e.o ?? []).slice(0, 2).map((o) => tr(o)).join(' · ')}</p>
					</div>
				{/snippet}

				{#snippet bulk(keys, clear)}
					<button type="button" class={ISLAND_PRIMARY} onclick={() => addToDeck(keys)}>
						<SquarePlus class="size-4" />{tr('Add to my deck')}
					</button>
					<!-- Desktop only: phones have no AnkiConnect. -->
					<button type="button" class="{ISLAND_GHOST} max-sm:hidden" onclick={() => addToDeck(keys, 'send')}>
						<Send class="size-4" />{tr('Send to Anki')}
					</button>
					<button
						type="button"
						class={ISLAND_GHOST}
						onclick={() => (exporting = { entries: pick(keys), filtered: true })}
					>
						<FileDown class="size-4" /><span class="max-sm:sr-only">{tr('Export')}</span>
					</button>
					<button type="button" class={ISLAND_GHOST} onclick={clear}>{tr('Clear')}</button>
				{/snippet}
			</DataTable>
		{/key}
	{/if}
</div>

{#if exporting}
	<HskExportModal
		entries={exporting.entries}
		{ctx}
		title={meta ? `${tr(meta.name)} (${meta.year})` : listName}
		filtered={exporting.filtered}
		onClose={() => (exporting = null)}
	/>
{/if}

{#if showDeck && meta && deckManifest && prebuilt}
	<HskDeckModal
		list={meta}
		manifest={deckManifest}
		deck={prebuilt}
		onmake={loading ? undefined : () => addToDeck(sorted.map(entryKey), 'export', true)}
		onClose={() => (showDeck = false)}
	/>
{/if}
