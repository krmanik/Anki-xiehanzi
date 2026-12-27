<script lang="ts">
	/**
	 * The shop.
	 *
	 * The nav's "Shop" used to leave the site for Patreon, where the products are
	 * described in the seller's own shape and a reader who did not already know
	 * what "premium" meant had no reason to click. This page is the storefront:
	 * one card per product, a picture, a price and a buy button, with the detail
	 * a click away instead of a domain away.
	 *
	 * Checkout stays on Patreon — nothing here takes money. The catalog is
	 * `static/data/shop.json`; see `$lib/shop`.
	 */
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import ShopProductCard from '$lib/components/ShopProductCard.svelte';
	import ShopProductModal from '$lib/components/ShopProductModal.svelte';
	import { visibleProducts, type ShopProduct } from '$lib/shop';
	import { buttonClass, Card, PAGE, PageHeader, SECTION_H2, SECTION_LINK } from '$lib/ui';
	import type { Mood } from '$lib/nav';
	import CardArt, { type ArtId } from '$lib/components/scene/CardArt.svelte';
	import SceneCard from '$lib/components/scene/SceneCard.svelte';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { msg, tr } from '$lib/tr';

	const PATREON_SHOP = 'https://www.patreon.com/cw/krmani/shop';

	let { data } = $props();
	const manifest = $derived(data.manifest);
	let selected = $state<ShopProduct | null>(null);

	const products = $derived(visibleProducts(manifest));

	onMount(() => {
		start();
	});

	function start() {
		// `?p=<id>` opens a product straight away, so one product can be linked
		// to and shared even though the detail is a dialog rather than a route.
		const id = page.url.searchParams.get('p');
		if (id) selected = products.find((prod) => prod.id === id) ?? null;
	}

	/** Keep the open product in the URL without adding a history entry. */
	function syncUrl(id: string | null) {
		try {
			const url = new URL(page.url);
			if (id) url.searchParams.set('p', id);
			else url.searchParams.delete('p');
			replaceState(url, {});
		} catch {
			// Navigation is unavailable before hydration; the dialog still opens.
		}
	}

	function open(product: ShopProduct) {
		selected = product;
		syncUrl(product.id);
	}

	function close() {
		selected = null;
		syncUrl(null);
	}

	// Buying and downloading both happen on Patreon.
	const steps: { title: string; body: string }[] = [
		{ title: msg('Pay on Patreon'), body: msg('Checkout opens in a new tab. This site never sees a card number.') },
		{ title: msg('Download from the post'), body: msg("The product's Patreon post holds the .apkg once bought.") },
		{ title: msg('Import into Anki'), body: msg('File → Import in Anki, desktop or phone.') }
	];
	const STEP_LOOK: Mood[] = ['dusk', 'spring', 'jade'];
	const free: { title: string; go: string; path: string; zh: string; pinyin: string; section: Mood; art: ArtId }[] = [
		{ title: msg('HSK decks'), go: msg('Pick a level'), path: '/hsk', zh: '汉语', pinyin: 'Hànyǔ', section: 'autumn', art: 'hsk' },
		{ title: msg('The 214 radicals'), go: msg('Browse them'), path: '/radicals', zh: '部首', pinyin: 'bùshǒu', section: 'spring', art: 'dictionary' },
		{ title: msg('Your own deck'), go: msg('Create a deck'), path: '/create', zh: '卡片', pinyin: 'kǎpiàn', section: 'sunset', art: 'anki' }
	];
</script>

<section class={PAGE}>
	<PageHeader title={tr('Premium decks')} subtitle={tr('Writing cards, a redesigned layout and a dictionary inside the card. Buying one pays for the free decks.')} />

	{#if manifest}
		<!-- Three products fill three columns; a fourth column only once there is a fourth. -->
		<div class="mt-6 grid gap-5 sm:grid-cols-2 {products.length > 3 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}">
			{#each products as product (product.id)}
				<ShopProductCard {manifest} {product} onDetails={open} />
			{/each}
		</div>

		<p class="mt-5 mb-0 text-sm text-muted">
			{tr('Checkout is on Patreon.')}
			<a
				href={manifest.shop || PATREON_SHOP}
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:underline"
			>
				{tr('See the whole shop')} <ArrowUpRight class="size-3.5" />
			</a>
		</p>
	{:else}
		<!-- No manifest is a normal state, not an error screen: point at the
		     storefront and get out of the way. -->
		<Card class="mt-6">
			<p class="m-0 text-[15px] text-muted">{tr('The catalog could not be loaded.')}</p>
			<a href={PATREON_SHOP} target="_blank" rel="noopener noreferrer" class="{buttonClass('secondary', 'sm')} mt-3">
				{tr('Open the shop on Patreon')} <ArrowUpRight class="size-4" />
			</a>
		</Card>
	{/if}

	<!-- How a purchase reaches Anki. Buying a deck file is not the checkout most
	     people expect, so say it before they ask. -->
	<h2 class="{SECTION_H2} mt-14 mb-6 sm:mt-[88px]">{tr('How it works')}</h2>
	<ol class="m-0 grid list-none gap-6 p-0 sm:grid-cols-3">
		{#each steps as step, i (step.title)}
			<li class="xhz-tint rounded-2xl p-5 sm:p-6" data-section={STEP_LOOK[i]}>
				<div>
					<span class="mb-4 grid size-12 place-items-center rounded-2xl bg-fill text-[22px] font-bold text-on-fill" aria-hidden="true">{i + 1}</span>
					<h3 class="m-0 text-[19px] font-bold tracking-[-0.02em] text-ink">{tr(step.title)}</h3>
					<p class="mt-1.5 mb-0 text-[15px] leading-relaxed text-muted">{tr(step.body)}</p>
				</div>
			</li>
		{/each}
	</ol>

	<h2 class="{SECTION_H2} mt-14 mb-6 sm:mt-[88px]">{tr('Free, too')}</h2>
	<div class="grid gap-6 pb-8 sm:grid-cols-3">
		{#each free as f (f.path)}
			<SceneCard zh={f.zh} pinyin={f.pinyin} section={f.section} artClass="h-[170px]">
				{#snippet art()}<CardArt id={f.art} />{/snippet}
				<h3 class="mt-0 mb-4 text-[21px] font-bold tracking-[-0.03em] text-(--section-ink)">{tr(f.title)}</h3>
				<a href="{base}{f.path}" class="{SECTION_LINK} mt-auto w-full">{tr(f.go)}<ChevronRight class="size-4" /></a>
			</SceneCard>
		{/each}
	</div>
</section>

{#if selected && manifest}
	<ShopProductModal {manifest} product={selected} onClose={close} />
{/if}
