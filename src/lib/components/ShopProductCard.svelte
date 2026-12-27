<script lang="ts">
	/**
	 * One product tile: picture, price, and the two things a shopper does —
	 * read more, or buy on the product's own Patreon post.
	 *
	 * The picture is a card screenshot from `npm run shoot:card-previews`, which
	 * is run by hand against a real Anki profile. Those files are not in the repo,
	 * so a missing one must not leave a broken image in the grid: `failed` flips
	 * on the img's `onerror` and the tile below it — the product's own glyph on
	 * a plain sunk ground — takes over. Dropping the JPG into `static/img/shop/` later
	 * is the whole change.
	 *
	 * Hover lifts the card on a soft shadow and eases the picture in; no border
	 * appears, so the grid does not flash a frame as the pointer crosses it.
	 */
	import {
		buyUrl,
		formatPrice,
		isUnpriced,
		priceUnit,
		productImage,
		tileGlyph,
		type ShopManifest,
		type ShopProduct
	} from '$lib/shop';
	import { Badge, buttonClass } from '$lib/ui';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import { ENGLISH, texts } from '$lib/language.svelte';
	import { tr } from '$lib/tr';

	let {
		manifest,
		product,
		onDetails
	}: {
		manifest: ShopManifest;
		product: ShopProduct;
		onDetails: (product: ShopProduct) => void;
	} = $props();

	let failed = $state(false);

	const src = $derived(productImage(product));
	const href = $derived(buyUrl(manifest, product));
</script>

<article
	class="xhz-lift group flex flex-col overflow-hidden rounded-tile bg-surface shadow-object"
>
	<!-- Picture. Fixed aspect so a missing shot and a real one leave the grid
	     the same shape. The button is the picture's click target, so a reader
	     can open the details from the image they are looking at. -->
	<button
		type="button"
		class="relative block aspect-[4/3] w-full cursor-pointer overflow-hidden border-0 bg-sunk p-0"
		onclick={() => onDetails(product)}
		aria-label={tr('Details: {name}', { name: product.name })}
		tabindex="-1"
	>
		{#if src && !failed}
			<img
				{src}
				alt={product.imageAlt ? tr(product.imageAlt) : product.name}
				loading="lazy"
				onerror={() => (failed = true)}
				class="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
			/>
		{:else}
			<span class="grid h-full w-full place-items-center">
				<span class="font-zh text-7xl font-bold text-ink opacity-80" lang="zh-Hans">{tileGlyph(product)}</span>
			</span>
		{/if}
		{#if product.badge}
			<Badge strong class="absolute top-3 start-3 shadow-object">{tr(product.badge)}</Badge>
		{/if}
	</button>

	<div class="flex flex-1 flex-col p-5 sm:p-6">
		<h3 class="m-0 text-[17px] leading-snug font-bold text-ink">{product.name}</h3>
		<p class="mt-1.5 mb-0 text-[15px] leading-relaxed text-muted">{tr(product.tagline)}</p>

		{#if product.highlights.length}
			<ul class="mt-4 mb-0 grid list-none gap-1.5 p-0">
				{#each product.highlights.slice(0, 7) as line (line)}
					<li class="flex gap-2 text-[14px] leading-snug text-ink">
						<Check class="mt-px size-4 shrink-0 text-ok-ink" />{tr(line)}
					</li>
				{/each}
			</ul>
		{/if}
		{#if !product.languages && texts.language !== ENGLISH}
			<p class="mt-3 mb-0 text-[14px] text-muted">{tr('The cards are in English.')}</p>
		{/if}

		<!-- Price sits above the buttons and takes the weight: it is the one
		     number a shopper is looking for. -->
		<div class="mt-4 flex items-baseline gap-1.5">
			<span class={isUnpriced(product.price) ? 'text-sm font-semibold text-muted' : 'text-[28px] leading-none font-bold text-ink'}>
				{formatPrice(product.price, manifest.currency)}
			</span>
			{#if priceUnit(product.price)}
				<span class="text-sm text-muted">{priceUnit(product.price)}</span>
			{/if}
		</div>

		<div class="mt-auto flex flex-wrap items-center gap-2 pt-5">
			<a class={buttonClass('premium', 'sm')} {href} target="_blank" rel="noopener noreferrer">
				<ShoppingBag class="size-4" /> {tr('Buy on Patreon')}
			</a>
		</div>
		<div class="mt-2 flex flex-wrap items-center gap-x-3">
			<button type="button" class={buttonClass('text', 'sm')} onclick={() => onDetails(product)}>
				{tr('Details')} <ArrowRight class="size-4" />
			</button>
		</div>
	</div>
</article>
