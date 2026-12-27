<script lang="ts">
	/**
	 * The Kangxi radical browser — all 214 radicals from
	 * `static/data/radicals/index.json` (~600 KB), with the glyph SVGs loaded
	 * lazily per radical. Nothing here touches cedict.db.
	 */
	import { base } from '$app/paths';
	import { Button, buttonClass, chipClass, PageHeader, SectionLabel } from '$lib/ui';
	import RadicalCard from '$lib/components/RadicalCard.svelte';
	import RadicalDeckModal from '$lib/components/RadicalDeckModal.svelte';
	import RadicalDetail from '$lib/components/RadicalDetail.svelte';
	import {
		RADICAL_SORTS,
		filterRadicals,
		loadRadicalDeck,
		loadRadicals,
		sortRadicals,
		strokeCounts,
		type Radical,
		type RadicalDeckManifest,
		type RadicalSort
	} from '$lib/radicals';
	import Download from '@lucide/svelte/icons/download';
	import Palette from '@lucide/svelte/icons/palette';
	import Search from '@lucide/svelte/icons/search';
	import { tr, trn } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	let { data } = $props();
	let full = $state<Radical[] | null>(null);
	const radicals = $derived(full ?? data.radicals);
	let error = $state('');

	let query = $state('');
	let sort = $state<RadicalSort>('number');
	let strokes = $state<number | null>(null);
	let colorize = $state(true);
	let selected = $state<number | null>(null);
	let deck = $state<RadicalDeckManifest | null>(null);
	let building = $state(false);

	const counts = $derived(strokeCounts(radicals));
	const visible = $derived(
		sortRadicals(
			filterRadicals(radicals, query).filter((r) => strokes === null || r.strokes === strokes),
			sort
		)
	);
	const current = $derived(radicals.find((r) => r.number === selected) ?? null);

	$effect(() => {
		loadRadicals()
			.then((index) => {
				full = index.radicals;
			})
			.catch((e) => {
				error = e instanceof Error ? e.message : String(e);
			});
		loadRadicalDeck().then((m) => (deck = m));
	});

	// A radical filtered out from under the detail panel should close it.
	$effect(() => {
		if (selected !== null && !visible.some((r) => r.number === selected)) selected = null;
	});

	// The panel sits above the grid, so opening a radical from halfway down the
	// 214 would otherwise scroll nothing and look like nothing happened.
	let panel = $state<HTMLDivElement>();
	$effect(() => {
		if (selected === null || !panel) return;
		panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
	});

	const onKey = (e: KeyboardEvent) => {
		if (e.key === 'Escape' && selected !== null) selected = null;
	};
	const field =
		'min-h-12 rounded-card border-0 bg-sunk px-4 text-[15px] text-ink placeholder:text-muted transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent';
</script>

<svelte:window on:keydown={onKey} />

{#if building}
	<RadicalDeckModal {radicals} {visible} {deck} onClose={() => (building = false)} />
{/if}

<section class="mx-auto max-w-[1180px] px-4 pb-8 sm:px-7">
	<PageHeader title={tr('The 214 radicals')} subtitle={tr('Meaning, readings, stroke order and the characters built from each.')}>
		{#snippet actions()}
			<Button onclick={() => (building = true)} disabled={!full}>
				<Download class="size-[18px]" /> {tr('Get the deck')}
			</Button>
		{/snippet}
	</PageHeader>

	<div class="sticky top-[76px] z-30 sm:top-[84px] rounded-[20px] bg-surface/90 p-2.5 shadow-raised backdrop-blur-md sm:rounded-[24px] sm:p-3">
		<div class="flex flex-wrap items-center gap-2">
			<div class="relative min-w-[220px] flex-1">
				<Search class="pointer-events-none absolute top-1/2 start-3.5 size-[18px] -translate-y-1/2 text-muted" />
				<input
					bind:value={query}
					type="search"
					placeholder={tr('Radical, pinyin, meaning or a character')}
					aria-label={tr('Search radicals')}
					class="{field} w-full ps-10"
				/>
			</div>

			<select bind:value={sort} aria-label={tr('Sort order')} class="{field} pe-9">
				{#each RADICAL_SORTS as mode (mode.value)}
					<option value={mode.value}>{tr(mode.label)}</option>
				{/each}
			</select>

			<button type="button" onclick={() => (colorize = !colorize)} aria-pressed={colorize} class="{buttonClass(colorize ? 'secondary' : 'soft')} min-h-12">
				<Palette class="size-4" /> {tr('Tone colours')}
			</button>
		</div>

		{#if counts.length}
			<div class="xhz-seg mt-2.5 max-w-full flex-nowrap overflow-x-auto sm:flex-wrap sm:overflow-visible" role="group" aria-label={tr('Stroke count')}>
				<button type="button" onclick={() => (strokes = null)} aria-pressed={strokes === null} class="shrink-0">
					{tr('All')}
				</button>
				{#each counts as n (n)}
					<button
						type="button"
						onclick={() => (strokes = strokes === n ? null : n)}
						aria-pressed={strokes === n}
						class="min-w-9 shrink-0 justify-center px-2.5! tabular-nums"
						title={trn(n, '{n} stroke', '{n} strokes')}
					>
						{n}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	{#if error}
		<p class="mt-10 text-sm text-err-ink">{tr('Could not load the radicals: {error}', { error })}</p>
	{:else}
		{#if current && full}
			<div class="mt-6 scroll-mt-[150px]" bind:this={panel}>
				<RadicalDetail radical={current} {colorize} onClose={() => (selected = null)} />
			</div>
		{/if}

		<SectionLabel as="p" class="mt-6">{tr('{n} of {all} radicals', { n: visible.length, all: radicals.length })}</SectionLabel>

		<div
			class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7"
		>
			{#each visible as radical (radical.number)}
				<RadicalCard
					{radical}
					{colorize}
					selected={selected === radical.number}
					onSelect={() => (selected = selected === radical.number ? null : radical.number)}
				/>
			{/each}
		</div>

		{#if !visible.length}
			<p class="mt-8 text-sm text-muted">
				{tr('Nothing matches “{query}”.', { query })}
				<button class="underline" type="button" onclick={() => { query = ''; strokes = null; }}>
					{tr('Clear the filters')}
				</button>
			</p>
		{/if}

		<p class="mt-10 border-t border-line pt-4 text-xs leading-relaxed text-muted">
			<T k={'Readings from {wikipedia}, examples from CC-CEDICT, old forms from {zdic}, stroke order by {writer}.'}>
				{#snippet wikipedia()}<a class="underline" href="https://en.wikipedia.org/wiki/Kangxi_radicals">Wikipedia</a>{/snippet}
				{#snippet zdic()}<a class="underline" href="https://www.zdic.net/">漢典 zdic.net</a>{/snippet}
				{#snippet writer()}<a class="underline" href="https://hanziwriter.org/">Hanzi Writer</a>{/snippet}
			</T>
			<a class="underline" href="{base}/decks">{tr('Get them as flashcards')}</a>
		</p>
	{/if}
</section>
