<script lang="ts">
	import { buttonClass } from '$lib/ui/styles';
	/**
	 * One door to the radical deck: what the free deck has, what premium adds,
	 * and the build controls underneath. A reader who only ever sees a "download"
	 * button never learns there is a premium edition at all — so the comparison
	 * comes first and the free build is the thing you scroll past it to.
	 *
	 * The free `.apkg` is generated here in the browser; premium is packaged
	 * offline and sold, so its side of the table is a link.
	 */
	import { btnPrimary, btnSecondary } from '$lib/buttonStyles';
	import { PremiumLink } from '$lib/premiumLink.svelte';
	import {
		ENGINE_FILE,
		RADICAL_CARD_TYPES,
		radicalModelProps,
		radicalOptions,
		type RadicalCardType
	} from '$lib/radicalDeck';
	import UpdateDesignModal from './UpdateDesignModal.svelte';
	import type { Radical, RadicalDeckManifest } from '$lib/radicals';
	import Check from '@lucide/svelte/icons/check';
	import Download from '@lucide/svelte/icons/download';
	import Minus from '@lucide/svelte/icons/minus';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import X from '@lucide/svelte/icons/x';
	import { tr } from '$lib/tr';

	let {
		radicals,
		visible = radicals,
		deck = null,
		onClose
	}: {
		/** the whole table */
		radicals: Radical[];
		/** what the page's filters leave on screen */
		visible?: Radical[];
		/** the prebuilt-deck manifest, for the premium column */
		deck?: RadicalDeckManifest | null;
		onClose: () => void;
	} = $props();

	// Straight to the product's Patreon post, like Buy on /shop.
	const premium = new PremiumLink('kangxi-radicals');
	const premiumCards = $derived(deck?.editions.premium?.cards ?? radicals.length * 2);
	const glyphCount = $derived(deck?.editions.premium?.glyphs ?? 2016);

	/** The comparison. `free` is what this modal can actually build. */
	const rows = $derived([
		{ label: tr('All {n} Kangxi radicals', { n: radicals.length }), free: true, premium: true },
		{ label: tr('Recognition and writing cards'), free: true, premium: true },
		{ label: tr('Pronunciation audio'), free: true, premium: true },
		{ label: tr('Stroke order, animated and practisable'), free: true, premium: true },
		{ label: tr('Readings across Chinese, Vietnamese, Japanese, Korean'), free: true, premium: true },
		{ label: tr('The characters each radical builds'), free: true, premium: true },
		{
			label:
				tr('How each radical evolved, and how it is printed in China, Hong Kong, Taiwan, Japan and Korea: {n} pictures', { n: glyphCount }),
			free: false,
			premium: true
		},
		{ label: tr('Word sense, zhuyin and Unicode codepoints'), free: false, premium: true },
		{
			label: tr('A sidebar to show and hide any part of a card, front and back'),
			free: false,
			premium: true
		},
		{ label: tr('Prebuilt — no waiting on audio'), free: false, premium: true },
		{
			label:
				tr('PDFs to print: two-sided flashcards, a practice sheet for every radical, and a poster of all 214'),
			free: false,
			premium: true
		}
	]);

	let cards = $state<RadicalCardType[]>(['recognize', 'write']);
	let audio = $state(true);
	let strokeOrder = $state(true);
	let readings = $state(true);
	let colloquial = $state(true);
	let examples = $state(true);
	let toneColors = $state(true);
	let wholeTable = $state(true);
	let showOptions = $state(false);

	let busy = $state(false);
	let progress = $state(0);
	let status = $state('');
	let controller: AbortController | null = null;

	const filtered = $derived(visible.length > 0 && visible.length < radicals.length);
	const chosen = $derived(filtered && !wholeTable ? visible : radicals);
	const options = $derived(
		radicalOptions('free', { cards, audio, strokeOrder, readings, colloquial, examples, toneColors })
	);

	// Audio is one round trip per radical, so say up front what is being agreed to.
	const estimate = $derived(
		audio
			? tr('about {from}–{to} min', { from: Math.max(1, Math.round(chosen.length / 60)), to: Math.max(2, Math.round(chosen.length / 25)) })
			: tr('seconds')
	);

	const toggleCard = (value: RadicalCardType) => {
		cards = cards.includes(value) ? cards.filter((c) => c !== value) : [...cards, value];
	};

	// Update card design: a reader who built the deck before pushes today's
	// design — with the options picked above — into the note types Anki
	// already has, instead of rebuilding and re-importing. Both card types are
	// offered; one the collection lacks is skipped.
	let designing = $state(false);
	const designModels = $derived(
		RADICAL_CARD_TYPES.map((c) => radicalModelProps({ ...options, cards: ['recognize', 'write'] }, c.value))
	);

	async function build() {
		if (!cards.length) return;
		busy = true;
		progress = 0;
		status = tr('Starting…');
		controller = new AbortController();
		try {
			// genanki-js, sql.js, JSZip and the TTS client are megabytes that only
			// matter once the reader actually asks for a deck — never on page load.
			const { buildRadicalDeck, radicalDeckName, saveRadicalDeck } = await import(
				'$lib/radicalDeckBuild'
			);
			const result = await buildRadicalDeck({
				radicals: chosen,
				options,
				deckName: radicalDeckName('free'),
				signal: controller.signal,
				onProgress: (p) => {
					progress = p.value;
					status = p.label;
				}
			});
			saveRadicalDeck(result);
			status =
				tr('Downloaded {name}: {n} cards', { name: result.fileName, n: result.cards }) +
				(options.audio ? tr(', {n} with audio', { n: result.audio }) : '');
		} catch (e) {
			status =
				e instanceof DOMException && e.name === 'AbortError'
					? tr('Cancelled.')
					: tr('Build failed: {why}', { why: e instanceof Error ? e.message : String(e) });
		} finally {
			busy = false;
			controller = null;
		}
	}
</script>

<div
	class="fixed inset-0 z-50 flex items-end justify-center bg-scrim backdrop-blur-[2px] p-0 sm:items-center sm:p-5"
	role="presentation"
	onclick={(e) => e.target === e.currentTarget && !busy && onClose()}
>
	<div
		class="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-tile bg-surface p-6 shadow-raised sm:rounded-tile"
		role="dialog"
		aria-modal="true"
		aria-label={tr('Get the radical deck')}
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<h2 class="m-0 text-[26px] leading-[1.05] font-bold tracking-[-0.035em] text-ink">{tr('The 214 radicals, as a deck')}</h2>
				<p class="mt-1 text-sm text-muted">
					{tr('Two editions, one note type each — import either, or both.')}
				</p>
			</div>
			<button
				onclick={onClose}
				disabled={busy}
				aria-label={tr('Close')}
				class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border-0 bg-transparent text-muted transition hover:bg-sunk hover:text-ink disabled:opacity-40"
			>
				<X size={18} />
			</button>
		</div>

		<!-- Free vs premium, one row per thing that differs. -->
		<div class="mt-5 overflow-hidden rounded-[20px] bg-sunk">
			<table class="w-full text-sm">
				<thead>
					<tr>
						<th class="px-4 py-2.5 text-start font-medium text-muted"></th>
						<th class="w-24 px-2 py-2.5 text-center font-semibold">{tr('Free')}</th>
						<th class="w-32 bg-gold-soft px-2 py-2.5 text-center font-semibold text-gold-ink">
							<span class="inline-flex items-center gap-1.5"><Sparkles size={14} /> {tr('Premium')}</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.label)}
						<tr>
							<td class="px-4 py-2 text-ink">{tr(row.label)}</td>
							<td class="px-2 py-2 text-center">
								{#if row.free}
									<Check size={15} class="mx-auto text-ok-ink" />
								{:else}
									<Minus size={15} class="mx-auto text-muted/70" />
								{/if}
							</td>
							<td class="bg-gold-soft px-2 py-2 text-center">
								<Check size={15} class="mx-auto text-ok-ink" />
							</td>
						</tr>
					{/each}
					<tr>
						<td class="px-4 py-3 text-[13px] text-muted font-semibold">
							{tr('{premiumCards} cards either way', { premiumCards })}
						</td>
						<td class="px-2 py-3 text-center text-xs text-muted">{tr('Built here')}</td>
						<td class="bg-gold-soft px-2 py-3 text-center">
							<a
								class="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-ink underline"
								{...premium.attrs}
							>
								{tr('Get premium')}
							</a>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- The free build. -->
		<div class="mt-6 flex flex-wrap items-baseline justify-between gap-2">
			<h3 class="text-[13px] text-muted font-semibold">
				{tr('Your free deck')}
			</h3>
			<button
				type="button"
				onclick={() => (showOptions = !showOptions)}
				class="inline-flex items-center gap-1.5 text-xs text-muted underline transition hover:text-ink"
			>
				<Settings2 size={13} />
				{showOptions ? tr('Hide options') : tr('Options')}
			</button>
		</div>

		<p class="mt-1.5 text-sm text-muted">
			{cards.length === 2 ? tr('Recognition and writing cards') : !cards.length ? tr('No cards picked') : cards[0] === 'recognize' ? tr('Recognition card only') : tr('Writing card only')},
			{audio ? tr('with audio') : tr('no audio')}. {tr('Built in your browser: {time}. Nothing is uploaded.', { time: estimate })}
		</p>

		{#if showOptions}
			<div class="mt-4 rounded-[20px] bg-sunk p-4">
				<h4 class="text-[13px] text-muted font-semibold">{tr('Cards')}</h4>
				<div class="mt-2 grid gap-2 sm:grid-cols-2">
					{#each RADICAL_CARD_TYPES as card (card.value)}
						<button
							type="button"
							onclick={() => toggleCard(card.value)}
							aria-pressed={cards.includes(card.value)}
							class="cursor-pointer rounded-card border-0 bg-surface p-3 text-start text-ink transition {cards.includes(card.value)
								? 'shadow-[0_0_0_2px_var(--xhz-accent)]'
								: 'shadow-object hover:-translate-y-0.5'}"
						>
							<div class="text-sm font-semibold">{tr(card.name)}</div>
							<div
								class="mt-0.5 text-xs leading-snug text-muted"
							>
								{card.value === 'recognize'
									? tr('See the radical, recall its meaning and reading.')
									: tr('See the meaning, write it into an empty grid.')}
							</div>
						</button>
					{/each}
				</div>
				{#if !cards.length}
					<p class="mt-2 text-xs text-err-ink">{tr('Pick at least one card.')}</p>
				{/if}

				<h4 class="mt-5 text-[13px] text-muted font-semibold">
					{tr('On the back')}
				</h4>
				<div class="mt-2 grid gap-2 sm:grid-cols-2">
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={audio} class="xhz-check" />
						{tr('Pronunciation audio')}
					</label>
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={strokeOrder} class="xhz-check" />
						{tr('Stroke order')}
					</label>
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={readings} class="xhz-check" />
						{tr('East Asian readings')}
					</label>
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={colloquial} class="xhz-check" />
						{tr('Teaching name (月字旁)')}
					</label>
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={examples} class="xhz-check" />
						{tr('Characters built with it')}
					</label>
					<label class="flex items-center gap-2 text-sm text-ink">
						<input type="checkbox" bind:checked={toneColors} class="xhz-check" />
						{tr('Tone-coloured pinyin')}
					</label>
				</div>

				{#if filtered}
					<h4 class="mt-5 text-[13px] text-muted font-semibold">
						{tr('Which radicals')}
					</h4>
					<div class="mt-2 space-y-2">
						<label class="flex items-center gap-2 text-sm text-ink">
							<input
								type="radio"
								bind:group={wholeTable}
								value={true}
								class="xhz-check"
							/>
							{tr('All {n}', { n: radicals.length })}
						</label>
						<label class="flex items-center gap-2 text-sm text-ink">
							<input
								type="radio"
								bind:group={wholeTable}
								value={false}
								class="xhz-check"
							/>
							{tr('Just the {n} on screen', { n: visible.length })}
						</label>
					</div>
				{/if}
			</div>
		{/if}

		{#if status}
			<div class="mt-4">
				<p class="text-sm text-muted">{status}</p>
				{#if busy}
					<div class="mt-1.5 h-1 overflow-hidden rounded-full bg-sunk">
						<div
							class="h-full rounded-full bg-accent transition-all"
							style="width:{progress}%"
						></div>
					</div>
				{/if}
			</div>
		{/if}

		<!-- Premium is the filled button: the free build is right there either way,
		     and a reader who never sees the paid edition never considers it. -->
		<div class="mt-6 flex flex-wrap items-center justify-end gap-2">
			<button
				class="{btnPrimary} inline-flex items-center gap-2"
				onclick={busy ? () => controller?.abort() : build}
				disabled={!busy && !cards.length}
			>
				<Download size={15} />
				{busy ? tr('Stop') : tr('Build free deck')}
			</button>
			<a
				class="{buttonClass('premium', 'sm')} inline-flex items-center gap-2"
				{...premium.attrs}
			>
				<Sparkles size={15} /> {tr('Premium')}
			</a>
		</div>
		<!-- Desktop only, like Send: phones have no AnkiConnect. -->
		<p class="mt-3 mb-0 hidden text-end text-sm sm:block">
			<button
				type="button"
				class="cursor-pointer border-0 bg-transparent p-0 font-semibold text-ink underline-offset-4 hover:underline"
				disabled={busy}
				onclick={() => (designing = true)}>{tr('Already have it? Update its card design')}</button
			>
		</p>
	</div>
</div>

{#if designing}
	<UpdateDesignModal
		wanted={designModels}
		media={[{ name: ENGINE_FILE, url: '/data/_hanzi-writer.min.js', check: 'HanziWriter' }]}
		subtitle={tr("Puts the free deck's current card design, with the options picked here, into the deck you already have.")}
		onclose={() => (designing = false)}
	/>
{/if}
