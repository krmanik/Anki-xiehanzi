<script lang="ts">
	import { PremiumLink } from '$lib/premiumLink.svelte';
	/**
	 * Free vs premium, shown before the free `.apkg` downloads — the same idea as
	 * `RadicalDeckModal`: a reader who only ever sees a "download" button never
	 * learns premium exists. The free HSK deck is a prebuilt release asset, so
	 * the free side is the direct download link, not a builder.
	 *
	 * Pressing it switches the modal to what to do next: import, get it onto a
	 * phone, and how to hear about updates.
	 */
	import { onMount } from 'svelte';
	import { deckSummary, deckUrl, formatBytes, roundWords, type HskDeckEntry, type HskDeckManifest } from '$lib/hskDecks';
	import type { HskListMeta } from '$lib/hsk';
	import { Button, DIALOG, ICON_BUTTON, SCRIM } from '$lib/ui';
	import Bell from '@lucide/svelte/icons/bell';
	import Download from '@lucide/svelte/icons/download';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import X from '@lucide/svelte/icons/x';
	import Send from '@lucide/svelte/icons/send';
	import { anki, ankiClient, checkAnki, probeAnki, ANKI_STATUS_TEXT } from '$lib/anki/ankiStatus.svelte';
	import { sendPackage, SEND_STAGE_TEXT, type SendStage } from '$lib/anki/sendDeck';
	import { deckQuery, layoutNote } from '$lib/anki/sendTarget';
	import { hskDeckRows } from '$lib/deckCompare';
	import DeckCompareTable from './DeckCompareTable.svelte';
	import DeckPreview from './DeckPreview.svelte';
	import SendToAnkiModal from './SendToAnkiModal.svelte';
	import UpdateDesignModal from './UpdateDesignModal.svelte';
	import AnkiSetupLink from './AnkiSetupLink.svelte';
	import type { WantedModel } from '$lib/anki/designSync';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import { ENGLISH, languages } from '$lib/language.svelte';
	import { msg, tr } from '$lib/tr';

	let {
		list,
		manifest,
		deck,
		onmake,
		onClose
	}: {
		list: HskListMeta;
		manifest: HskDeckManifest;
		deck: HskDeckEntry;
		/** Builds the level the page is on in /create, where its meanings can be in the reader's language. */
		onmake?: () => void;
		onClose: () => void;
	} = $props();

	// Straight to the product's Patreon post, like Buy on /shop.
	const premium = new PremiumLink('hsk-word-decks');
	/** Free membership: Patreon emails followers when a post (a deck update) goes up. */
	const FOLLOW = 'https://www.patreon.com/cw/krmani';

	let step = $state<'choose' | 'done'>('choose');
	let dialog = $state<HTMLElement>();
	onMount(() => {
		dialog?.focus();
		probeAnki();
	});

	// Send to Anki: Anki downloads the release asset itself (`storeMediaFile`
	// with a url), so the 30–57 MB never passes through the page. Send opens the
	// deck check first; its confirm connects, sends, and Anki opens the deck.
	let sendStage = $state<'idle' | 'connecting' | SendStage | 'error'>('idle');
	let sendError = $state('');
	let sent = $state(false);
	const sending = $derived(['connecting', 'storing', 'importing', 'cleaning'].includes(sendStage));
	/** The deck name inside the release file — what Anki will call it. */
	const ankiDeck = $derived(`Anki xiehanzi::${list.name} (${list.year})`);
	let showSend = $state(false);
	// Send never writes straight away: it always opens the deck check, which
	// says what may be overwritten and waits for a confirm.
	function pressSend() {
		showSend = true;
	}
	/** How many notes a deck already holds, for the check before confirming. */
	async function countAnkiNotes(deck: string): Promise<number> {
		return (await ankiClient().call<number[]>('findNotes', { query: deckQuery(deck) })).length;
	}
	async function loadAnkiDecks(): Promise<{ decks: string[]; filtered: string[] }> {
		const status = anki.status === 'ready' ? 'ready' : await checkAnki();
		if (status !== 'ready') throw new Error(tr(ANKI_STATUS_TEXT[status]));
		const { sendableDecks } = await import('$lib/anki/sendDeck');
		return sendableDecks(ankiClient());
	}
	/**
	 * The release file's note type is one of the shared ids. A collection holding
	 * that id in another layout (an older deck, or a `/create` deck from before
	 * each got its own) makes Anki's importer skip every word already on it —
	 * say so before the send rather than report success after.
	 */
	/** The note type inside the release file, as the current code builds it. Lazy: /hsk does not carry the template builder. */
	const deckModel = async () =>
		(await import('$lib/hskDeckLayout')).hskDeckModel({ audio: manifest.options.audio, examples: manifest.options.examples });
	async function checkLayout(): Promise<string | null> {
		const [{ model }, { toInstalled }, { planAlign }] = await Promise.all([
			deckModel(),
			import('$lib/anki/designSync'),
			import('$lib/anki/noteTypeAlign')
		]);
		let raw: unknown[];
		try {
			raw = await ankiClient().call<unknown[]>('findModelsById', { modelIds: [Number(model.id)] });
		} catch {
			return null; // not in the collection: nothing to clash with
		}
		if (!raw?.[0]) return null;
		const plan = planAlign(toInstalled(raw[0]), model);
		return plan.same ? null : layoutNote(plan.modelName);
	}
	async function sendToAnki(openAfter = true) {
		if (sending) return;
		sendError = '';
		sendStage = 'connecting';
		const status = anki.status === 'ready' ? 'ready' : await checkAnki();
		if (status !== 'ready') {
			sendStage = 'error';
			sendError = tr(ANKI_STATUS_TEXT[status]);
			return;
		}
		try {
			await sendPackage(
				ankiClient(),
				{ url: deckUrl(manifest, deck) },
				{ onStage: (st) => (sendStage = st), showDeck: openAfter ? ankiDeck : undefined }
			);
			sent = true;
			step = 'done';
		} catch (e) {
			sendStage = 'error';
			const err = e as { unreachable?: boolean; message?: string };
			if (err.unreachable) anki.status = 'unreachable';
			sendError = err.unreachable ? tr(ANKI_STATUS_TEXT.unreachable) : tr('Anki said: {message}', { message: err.message ?? String(e) });
		}
	}
	const sendText = $derived(
		sendStage === 'error'
			? sendError
			: sendStage === 'connecting'
				? tr(ANKI_STATUS_TEXT.checking)
				: sendStage === 'storing'
					? tr('Anki is downloading the deck ({size})…', { size: formatBytes(deck.bytes) })
					: sendStage === 'idle'
						? ''
						: tr(SEND_STAGE_TEXT[sendStage])
	);

	// Update card design: for a reader who already has the deck, push the
	// current design into its note type instead of a 30–57 MB re-download. The
	// design is built here, from the same layout the release builder uses —
	// imported lazily, so /hsk does not carry the template builder.
	let design = $state<{ wanted: WantedModel; media: { name: string; url: string }[]; strokes: boolean } | null>(
		null
	);
	async function openDesign() {
		const [{ model, usesWriter }, { DECK_IMG_MEDIA, deckDataMedia }] = await Promise.all([deckModel(), import('$lib/deckTemplate')]);
		design = {
			wanted: model,
			media: [
				...DECK_IMG_MEDIA.map((name) => ({ name, url: `/img/${name}` })),
				...deckDataMedia(usesWriter, true).map(({ name, path }) => ({ name, url: `/data/${path}` }))
			],
			strokes: usesWriter
		};
	}

	const rows = $derived(
		hskDeckRows(tr('Every {name} word ({n}), one file', { name: tr(list.name), n: roundWords(deck.words) }), !!manifest.options.languages)
	);

	const allSteps = [
		{
			title: msg('Open it in Anki'),
			text: msg('Double-click the .apkg file, or in Anki choose File → Import. Every level arrives as its own subdeck.')
		},
		{
			title: msg('Put it on your phone'),
			text: msg('Press Sync in Anki on your computer, then sync AnkiMobile or AnkiDroid. Or open the file on the phone itself.')
		}
	];
	// A sent deck is already imported: only the phone step is left.
	const steps = $derived(sent ? allSteps.slice(1) : allSteps);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !showSend && !design && onClose()} />

<div
	class="fixed inset-0 z-50 flex items-end justify-center {SCRIM} sm:items-center sm:p-5"
	role="presentation"
	onclick={(e) => e.target === e.currentTarget && onClose()}
>
	<div
		bind:this={dialog}
		tabindex="-1"
		class="max-h-[92vh] w-full max-w-2xl overflow-y-auto {DIALOG} rounded-b-none p-5 outline-none sm:rounded-b-tile sm:p-7"
		role="dialog"
		aria-modal="true"
		aria-labelledby="deck-modal-title"
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<h2 id="deck-modal-title" class="m-0 text-[26px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[30px]">
					{step === 'done' ? (sent ? tr('In Anki now') : tr('Your download has started')) : `${tr(list.name)} (${list.year})`}
				</h2>
				<p class="mt-1 mb-0 text-[15px] text-muted">
					{step === 'done'
						? sent
							? tr('Every level is its own subdeck. Anki has it open.')
							: `${deck.file} · ${formatBytes(deck.bytes)}`
						: tr('The free deck downloads right here. Premium is a different deck, sold separately.')}
				</p>
			</div>
			<button
				type="button"
				onclick={onClose}
				aria-label={tr('Close')}
				class={ICON_BUTTON}
			>
				<X class="size-5" />
			</button>
		</div>

		{#if step === 'choose'}
			<p class="mt-2 mb-0 text-sm text-muted">{deckSummary(manifest, deck)}</p>
			{#if !manifest.options.languages && onmake && languages.picked !== ENGLISH}
				<p class="mt-2 mb-0 text-sm text-muted">
					{tr('This deck is in English.')}
					<button
						type="button"
						class="cursor-pointer border-0 bg-transparent p-0 font-semibold text-ink underline-offset-4 hover:underline"
						onclick={onmake}>{tr('Make this level in my language')}</button
					>
				</p>
			{/if}

			<!-- Premium is the filled button: the free download is right there
			     either way, and a reader who never sees the paid edition never
			     considers it. -->
			{#if sendText}
				<p
					class="mt-4 mb-0 rounded-card px-4 py-3 text-[14px] {sendStage === 'error'
						? 'bg-warn-soft text-warn-ink'
						: 'bg-sunk text-muted'}"
					role="status"
				>
					{sendText}
					{#if sendStage === 'error'}<AnkiSetupLink />{/if}
				</p>
			{/if}
			<div class="mt-4 flex flex-wrap items-center justify-end gap-2 max-sm:[&>a]:flex-1">
				<!-- Send is desktop-only (phones have no AnkiConnect). It leads once
				     Anki has answered, since it saves the import step. -->
				<div class="hidden gap-1.5 sm:flex {anki.status === 'ready' ? 'sm:order-first' : ''}">
					<Button variant="secondary" onclick={pressSend} disabled={sending}>
						<Send class="size-[18px]" />{sending ? tr('Sending…') : tr('Send to Anki')}
					</Button>
					<button
						type="button"
						class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-surface text-muted shadow-[0_0_0_1px_var(--xhz-line)] hover:bg-sunk hover:text-ink disabled:opacity-50"
						aria-label={tr('Send settings')}
						title={tr('Where it goes, and send settings')}
						onclick={() => (showSend = true)}
						disabled={sending}
					>
						<Settings2 class="size-[18px]" />
					</button>
				</div>
				<Button href={deckUrl(manifest, deck)} onclick={() => (step = 'done')}>
					<Download class="size-[18px]" />{tr('Download free deck')}
				</Button>
				<Button variant="premium" {...premium.attrs}>
					<Sparkles class="size-[18px]" />{tr('Get Premium')}
				</Button>
			</div>
			<p class="mt-3 mb-0 hidden text-end text-sm sm:block">
				<button
					type="button"
					class="cursor-pointer border-0 bg-transparent p-0 font-semibold text-ink underline-offset-4 hover:underline"
					onclick={openDesign}>{tr('Already have it? Update its card design')}</button
				>
			</p>
			<!-- The buttons lead, so the free file is one click from opening the
			     dialog; the two decks and what each holds sit right under them. -->
			<div class="mt-5"><DeckPreview /></div>
			<div class="mt-5"><DeckCompareTable {rows} /></div>
		{:else}
			<ol class="mt-5 mb-0 grid list-none gap-3 p-0">
				{#each steps as s, i (s.title)}
					<li class="flex gap-3.5 rounded-[20px] bg-sunk p-4">
						<span class="grid size-7 shrink-0 place-items-center rounded-full bg-fill text-sm font-bold text-on-fill"
							>{i + 1}</span
						>
						<div>
							<h3 class="m-0 text-base font-semibold">{tr(s.title)}</h3>
							<p class="mt-0.5 mb-0 text-[15px] text-muted">{tr(s.text)}</p>
						</div>
					</li>
				{/each}
			</ol>

			<div class="mt-3 grid gap-3 sm:grid-cols-2">
				<div class="rounded-[20px] bg-sunk p-4">
					<h3 class="m-0 flex items-center gap-2 text-base font-semibold">
						<Bell class="size-[18px] text-muted" />{tr('Hear about updates')}
					</h3>
					<p class="mt-1 mb-2 text-[15px] text-muted">
						{tr('Follow on Patreon for free and get an email when a new version of the deck is out.')}
					</p>
					<a
						href={FOLLOW}
						target="_blank"
						rel="noopener noreferrer"
						class="text-[15px] font-semibold text-ink underline-offset-4 hover:underline"
						>{tr('Follow for free')}</a
					>
				</div>
				<div class="rounded-[20px] bg-gold-soft p-4">
					<h3 class="m-0 flex items-center gap-2 text-base font-semibold">
						<Sparkles class="size-[18px] text-gold-ink" />{tr('Want writing cards?')}
					</h3>
					<p class="mt-1 mb-2 text-[15px] text-muted">
						{tr('Premium gives each word a separate Writing card and a dictionary inside every card.')}
					</p>
					<a
						{...premium.attrs}
						class="text-[15px] font-semibold text-gold-ink underline-offset-4 hover:underline"
						>{tr('Get Premium')}</a
					>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				{#if sent}
					<span></span>
				{:else}
					<a href={deckUrl(manifest, deck)} class="text-sm font-semibold text-ink underline-offset-4 hover:underline"
						>{tr("Download didn't start? Try again")}</a
					>
				{/if}
				<Button variant="secondary" onclick={onClose}>{tr('Done')}</Button>
			</div>
		{/if}
	</div>
</div>

{#if showSend}
	<SendToAnkiModal
		fixed
		deckName={ankiDeck}
		subtitle={`${tr('{n} words^about', { n: roundWords(deck.words) })} · ${tr('Anki downloads {size}', { size: formatBytes(deck.bytes) })}`}
		loadDecks={loadAnkiDecks}
		countNotes={countAnkiNotes}
		checkTarget={checkLayout}
		onsend={(_, prefs) => {
			showSend = false;
			void sendToAnki(prefs.openAfter);
		}}
		onclose={() => (showSend = false)}
	/>
{/if}

{#if design}
	<UpdateDesignModal
		wanted={design.wanted}
		media={design.media}
		needsStrokeData={design.strokes}
		onclose={() => (design = null)}
	/>
{/if}
