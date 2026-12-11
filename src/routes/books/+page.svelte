<script lang="ts">
	/**
	 * The printed books. Each card links to the book's Amazon page; a book not
	 * published yet keeps its place in the series and says so. Catalog:
	 * `static/data/books.json` (see `$lib/books`).
	 */
	import { onMount } from 'svelte';
	import { amazonHref, coverSrc, formatBookPrice, loadBooks, type BookCatalog } from '$lib/books';
	import { buttonClass, PAGE, PageHeader } from '$lib/ui';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Clock from '@lucide/svelte/icons/clock';

	let catalog = $state<BookCatalog | null>(null);
	let loading = $state(true);

	onMount(async () => {
		catalog = await loadBooks();
		loading = false;
	});
</script>

<svelte:head>
	<title>Books · Anki-xiehanzi</title>
	<meta
		name="description"
		content="Printed Chinese workbooks and picture dictionaries for HSK 1 to 6, and a book of the 214 Kangxi radicals. On Amazon."
	/>
</svelte:head>

<section class={PAGE}>
	<PageHeader title="Books" subtitle="Workbooks and picture dictionaries for every HSK level. Paperback on Amazon." />

	{#if loading}
		<div class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
			{#each [0, 1, 2, 3] as n (n)}
				<div class="aspect-[480/621] animate-pulse rounded-card bg-sunk"></div>
			{/each}
		</div>
	{:else if catalog}
		{#each catalog.series as series (series.id)}
			<h2 class="mt-10 mb-5 text-xl font-bold tracking-[-0.02em] text-ink first-of-type:mt-2 sm:text-2xl">
				{series.name}
			</h2>
			<ul class="m-0 grid list-none grid-cols-2 gap-x-5 gap-y-8 p-0 sm:grid-cols-3 lg:grid-cols-4">
				{#each series.books as book (book.id)}
					{@const href = amazonHref(book)}
					{@const price = formatBookPrice(book)}
					<li class="flex flex-col">
						<svelte:element
							this={href ? 'a' : 'div'}
							href={href ?? undefined}
							target={href ? '_blank' : undefined}
							rel={href ? 'noopener noreferrer' : undefined}
							tabindex={href ? -1 : undefined}
							aria-hidden={href ? 'true' : undefined}
							class="group block overflow-hidden rounded-card bg-sunk shadow-object"
						>
							<img
								src={coverSrc(book)}
								alt=""
								width="480"
								height="621"
								loading="lazy"
								class="block aspect-[480/621] h-auto w-full object-cover transition duration-300 motion-safe:group-hover:scale-[1.03] {href
									? ''
									: 'opacity-70 saturate-50'}"
							/>
						</svelte:element>
						<h3 class="mt-3 mb-0 text-[15px] leading-snug font-bold text-ink">{book.title}</h3>
						<p class="mt-1 mb-0 hidden text-[13px] leading-snug text-muted sm:block">{book.subtitle}</p>
						<p class="mt-2 mb-0 flex flex-wrap gap-1.5">
							{#each book.chips as chip (chip)}
								<span class="rounded-md bg-sunk px-2 py-0.5 text-xs font-semibold text-muted">{chip}</span>
							{/each}
						</p>
						<div class="mt-auto pt-3">
							{#if href}
								<a class="{buttonClass('premium', 'sm')} w-full" {href} target="_blank" rel="noopener noreferrer">
									{price ? `Amazon · ${price}` : 'Buy on Amazon'}
									<ArrowUpRight class="size-4" />
								</a>
							{:else}
								<span
									class="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-sunk px-3 text-sm font-semibold whitespace-nowrap text-muted"
								>
									<Clock class="size-4 shrink-0" /> <span>Coming soon<span class="hidden sm:inline"> on Amazon</span></span>
								</span>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/each}
	{:else}
		<p class="text-[15px] text-muted">The book list could not be loaded.</p>
	{/if}
</section>
