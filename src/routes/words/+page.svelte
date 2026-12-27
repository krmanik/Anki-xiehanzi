<!--
  My words: every deck built on /create (reopen → Export, one click to send
  again, which updates the same deck in Anki), the unfinished list, and the
  dictionary's word bag. All of it lives in this browser (`$lib/myWords`), so
  a backup file is the way to move it or keep it past a storage wipe.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { Button, buttonClass, PageHeader, SECTION_BUTTON, SECTION_LINK } from '$lib/ui';
	import EmptyScene from '$lib/components/scene/EmptyScene.svelte';
	import { setPendingWords, type PendingThen } from '$lib/hskHandoff';
	import {
		deleteDeck,
		loadBag,
		loadDecks,
		loadDraft,
		makeBackup,
		mergeBag,
		mergeDecks,
		parseBackup,
		savedDate,
		storeBag,
		storeDecks,
		wordPreview,
		type Draft,
		type SavedDeck
	} from '$lib/myWords';
	import { designIds } from '$lib/cardDesigns';
	import UpdateDesignModal from '$lib/components/UpdateDesignModal.svelte';
	import type { WantedModel } from '$lib/anki/designSync';
	import Paintbrush from '@lucide/svelte/icons/paintbrush';
	import Download from '@lucide/svelte/icons/download';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Send from '@lucide/svelte/icons/send';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Upload from '@lucide/svelte/icons/upload';
	import X from '@lucide/svelte/icons/x';
	import { tr, trn } from '$lib/tr';

	let decks = $state<SavedDeck[]>([]);
	let draft = $state<Draft | null>(null);
	let bag = $state<string[]>([]);
	let confirming = $state<string | null>(null);
	let note = $state<{ ok: boolean; text: string } | null>(null);
	let fileInput = $state<HTMLInputElement>();

	onMount(() => {
		decks = loadDecks();
		draft = loadDraft();
		bag = loadBag();
	});

	const empty = $derived(!decks.length && !draft && !bag.length);
	const count = (n: number) => trn(n, '{n} word', '{n} words');

	/** Back into the creator, straight to Export; `send` presses Send there too. */
	function open(deck: SavedDeck, then: PendingThen) {
		setPendingWords({
			label: deck.source ?? deck.name,
			words: deck.words,
			options: { audio: deck.settings?.includeAudio ?? true, examples: !deck.settings },
			then,
			deckName: deck.name,
			settings: deck.settings
		});
		void goto(`${base}/create`);
	}

	// Update card design: push this deck's card design (rebuilt from its saved
	// settings) into the note type its notes use in Anki. The template builder
	// is imported on click, so My words does not carry it.
	let design = $state<{ deckName: string; wanted: WantedModel; media: { name: string; url: string }[]; strokes: boolean } | null>(
		null
	);
	async function openDesign(deck: SavedDeck) {
		if (!deck.settings) return;
		const { savedDeckModel, DECK_IMG_MEDIA, deckDataMedia } = await import('$lib/deckTemplate');
		if (designIds(deck.settings.tabContent).length) {
			await (await import('$lib/templateLibrary')).ensureDesigns(deck.settings.tabContent);
		}
		const { model, usesWriter } = savedDeckModel({ ...deck.settings, deckName: deck.name });
		design = {
			deckName: deck.name,
			wanted: model,
			media: [
				...DECK_IMG_MEDIA.map((name) => ({ name, url: `/img/${name}` })),
				...deckDataMedia(usesWriter).map(({ name, path }) => ({ name, url: `/data/${path}` }))
			],
			strokes: usesWriter
		};
	}

	function remove(name: string) {
		decks = deleteDeck(name);
		confirming = null;
	}

	function makeFromBag() {
		setPendingWords({
			label: `${tr('Dictionary')} · ${count(bag.length)}`,
			words: bag,
			options: { audio: true, examples: true },
			then: 'export'
		});
		void goto(`${base}/create`);
	}

	function unbag(word: string) {
		bag = bag.filter((w) => w !== word);
		storeBag(bag);
	}

	function backup() {
		const blob = new Blob([JSON.stringify(makeBackup(decks, bag), null, 1)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `anki-xiehanzi-my-words-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	/** Restore merges: a deck in both keeps the newer copy, the bag gains what it lacks. */
	async function restore(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		try {
			const got = parseBackup(await file.text());
			decks = mergeDecks(decks, got.decks);
			bag = mergeBag(bag, got.bag);
			storeDecks(decks);
			storeBag(bag);
			note = { ok: true, text: `${trn(got.decks.length, 'Restored {n} deck', 'Restored {n} decks')} · ${tr('in the bag: {n}', { n: got.bag.length })}` };
		} catch (err) {
			note = { ok: false, text: (err as Error).message };
		}
	}

	const panel = 'rounded-[24px] bg-surface p-5 shadow-object sm:rounded-tile sm:p-7';
	const h2 = 'm-0 mb-3 text-[20px] leading-tight font-bold text-ink';
	const iconBtn =
		'grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sunk hover:text-ink focus-visible:outline-3 focus-visible:outline-accent';
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6">
	<PageHeader title={tr('My words')} subtitle={tr('Kept in this browser.')}>
		{#snippet actions()}
			{#if !empty}
				<Button size="sm" variant="secondary" onclick={backup}><Download class="size-4" />{tr('Backup')}</Button>
			{/if}
			<Button size="sm" variant="secondary" onclick={() => fileInput?.click()}><Upload class="size-4" />{tr('Restore')}</Button>
			<input
				bind:this={fileInput}
				type="file"
				accept="application/json,.json"
				class="hidden"
				aria-label={tr('Restore from a backup file')}
				onchange={restore}
			/>
		{/snippet}
	</PageHeader>

	{#if note}
		<p
			class="mt-0 mb-4 rounded-card px-4 py-3 text-[14px] {note.ok ? 'bg-ok-soft text-ok-ink' : 'bg-warn-soft text-warn-ink'}"
			role="status"
		>
			{note.text}
		</p>
	{/if}

	{#if empty}
		<EmptyScene art="anki" zh="生词" pinyin="shēngcí" title={tr('Nothing yet')} text={tr('Decks you build and words you star land here.')}>
			<a href="{base}/create" class="{SECTION_BUTTON} px-3!">{tr('Create a deck')}</a>
			<a href="{base}/dictionary" class="{SECTION_LINK} px-3!">{tr('Dictionary')}</a>
		</EmptyScene>
	{/if}

	{#if draft}
		<div class="mb-4 flex flex-wrap items-center gap-3 rounded-panel bg-warn-soft p-4">
			<div class="min-w-0 flex-1">
				<p class="m-0 font-semibold text-warn-ink">{`${tr('Unfinished')} · ${count(draft.words.length)} · ${savedDate(draft.savedAt)}`}</p>
				<p class="m-0 mt-0.5 truncate font-zh text-lg text-warn-ink/80" lang="zh-Hans">{wordPreview(draft.words)}</p>
			</div>
			<a href="{base}/create" class={buttonClass('primary', 'sm')}>{tr('Continue')}</a>
		</div>
	{/if}

	{#if decks.length}
		<section class="{panel} mb-4" aria-labelledby="decks-h">
			<h2 id="decks-h" class={h2}>{tr('Decks')}</h2>
			<ul class="m-0 list-none divide-y divide-line p-0">
				{#each decks as deck (deck.name)}
					<li class="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
						<div class="w-full min-w-0 sm:w-auto sm:flex-1">
							<p class="m-0 truncate font-semibold text-ink">{deck.name}</p>
							<p class="m-0 truncate text-[14px] text-muted">
								{count(deck.words.length)} · {savedDate(deck.savedAt)}{deck.source && deck.source !== deck.name
									? ` · ${deck.source}`
									: ''}
							</p>
							<p class="m-0 truncate font-zh text-lg text-muted" lang="zh-Hans">{wordPreview(deck.words)}</p>
						</div>
						{#if confirming === deck.name}
							<div class="flex gap-2">
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => (confirming = null)}>{tr('Keep')}</button>
								<button
									type="button"
									class={buttonClass('danger', 'sm')}
									onclick={() => remove(deck.name)}>{tr('Delete')}</button
								>
							</div>
						{:else}
							<div class="ms-auto flex items-center gap-1.5">
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => open(deck, 'export')}>
									<FolderOpen class="size-4" />{tr('Open')}
								</button>
								<!-- Desktop only: phones have no AnkiConnect. A wrapper, because
								     buttonClass's inline-flex would beat `hidden`. -->
								<span class="hidden items-center gap-1.5 sm:inline-flex">
									<button
										type="button"
										class={buttonClass('soft', 'sm')}
										onclick={() => open(deck, 'send')}
										title={tr('Sending again updates this deck in Anki')}
									>
										<Send class="size-4" />{tr('Send to Anki')}
									</button>
									{#if deck.settings}
										<button
											type="button"
											class={iconBtn}
											aria-label={tr('Update card design of {name} in Anki', { name: deck.name })}
											title={tr('Update its card design in Anki')}
											onclick={() => openDesign(deck)}
										>
											<Paintbrush class="size-[18px]" />
										</button>
									{/if}
								</span>
								<button type="button" class={iconBtn} aria-label={tr('Delete {name}', { name: deck.name })} onclick={() => (confirming = deck.name)}>
									<Trash2 class="size-[18px]" />
								</button>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if bag.length}
		<section class={panel} aria-labelledby="bag-h">
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<h2 id="bag-h" class="{h2} mb-0">{tr('Word bag')} <span class="text-base font-semibold text-muted">· {count(bag.length)}</span></h2>
				<Button size="sm" onclick={makeFromBag}>{tr('Make a deck')}</Button>
			</div>
			<ul class="m-0 flex list-none flex-wrap gap-1.5 p-0">
				{#each bag as word (word)}
					<li class="inline-flex items-center gap-0.5 rounded-full bg-sunk py-0.5 pe-1 ps-3">
						<a href="{base}/dictionary?q={encodeURIComponent(word)}" class="font-zh text-lg text-ink no-underline" lang="zh-Hans"
							>{word}</a
						>
						<button
							type="button"
							class="grid size-7 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
							aria-label={tr('Remove {word}', { word })}
							onclick={() => unbag(word)}
						>
							<X class="size-3.5" />
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

{#if design}
	<UpdateDesignModal
		wanted={design.wanted}
		deckName={design.deckName}
		media={design.media}
		needsStrokeData={design.strokes}
		subtitle={tr("Puts this deck's card design into Anki. No re-send.")}
		onclose={() => (design = null)}
	/>
{/if}
