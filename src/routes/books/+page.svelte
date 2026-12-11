<script lang="ts">
	/**
	 * The printed books. Each card links to the book's Amazon page; a book not
	 * published yet keeps its place in the series and says so. Catalog:
	 * `static/data/books.json` (see `$lib/books`).
	 */
	import { onMount } from 'svelte';
	import { amazonHref, coverSrc, formatBookPrice, loadBooks, type BookCatalog } from '$lib/books';
	import { buttonClass, chipClass, PAGE, PageHeader } from '$lib/ui';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Clock from '@lucide/svelte/icons/clock';

	let catalog = $state<BookCatalog | null>(null);
	let loading = $state(true);
	/** The series in view, lit in the sidebar. */
	let active = $state('');
	/** While a click scrolls the page, the clicked series stays lit. */
	let lockUntil = 0;
	let chips = $state<HTMLElement>();

	onMount(async () => {
		catalog = await loadBooks();
		loading = false;
		active = catalog?.series[0]?.id ?? '';
	});

	// Light the series whose heading sits in the top band of the screen.
	$effect(() => {
		if (!catalog) return;
		const sections = catalog.series
			.map((s) => document.getElementById(s.id))
			.filter((el): el is HTMLElement => !!el);
		const seen = new Set<string>();
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id));
				if (Date.now() < lockUntil) return;
				const first = sections.find((el) => seen.has(el.id));
				if (first) active = first.id;
			},
			{ rootMargin: '-100px 0px -55% 0px' }
		);
		sections.forEach((el) => io.observe(el));
		// The last series is too short to reach the top band: light it at the page end.
		const onScroll = () => {
			if (Date.now() < lockUntil || !sections.length) return;
			if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = sections.at(-1)!.id;
		};
		addEventListener('scroll', onScroll, { passive: true });
		return () => {
			io.disconnect();
			removeEventListener('scroll', onScroll);
		};
	});

	// Keep the lit chip in view in the phone's scrolling chip row.
	$effect(() => {
		chips?.querySelector<HTMLElement>(`[data-series="${active}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
	});

	function jump(e: MouseEvent, id: string) {
		const el = document.getElementById(id);
		if (!el) return;
		e.preventDefault();
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
		history.replaceState(history.state, '', `#${id}`);
		const series = catalog?.series.find((s) => s.id === id || s.books.some((b) => b.id === id));
		if (series) {
			active = series.id;
			lockUntil = Date.now() + 1000;
		}
	}

	const sideLink =
		'block rounded-lg px-3 py-1.5 text-sm no-underline transition-colors focus-visible:outline-3 focus-visible:outline-accent';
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
		<!-- Phone and tablet: one chip per series, pinned under the top bar. -->
		<nav
			aria-label="Book series"
			bind:this={chips}
			class="sticky top-[72px] z-30 -mx-4 mb-2 flex gap-2 overflow-x-auto bg-ground/90 px-4 py-2 backdrop-blur-md sm:-mx-7 sm:px-7 lg:hidden"
		>
			{#each catalog.series as series (series.id)}
				<a
					href="#{series.id}"
					data-series={series.id}
					onclick={(e) => jump(e, series.id)}
					aria-current={active === series.id ? 'location' : undefined}
					class="{chipClass(active === series.id)} shrink-0"
					>{series.name}</a
				>
			{/each}
		</nav>

		<div class="lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10">
			<!-- Desktop: every series and book, pinned beside the grid. -->
			<aside class="hidden lg:block">
				<nav aria-label="Books" class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
					{#each catalog.series as series (series.id)}
						<a
							href="#{series.id}"
							onclick={(e) => jump(e, series.id)}
							aria-current={active === series.id ? 'location' : undefined}
							class="{sideLink} mt-3 font-semibold first:mt-0 {active === series.id
								? 'bg-sunk text-ink'
								: 'text-ink hover:bg-sunk'}">{series.name}</a
						>
						{#each series.books as book (book.id)}
							<a
								href="#{book.id}"
								onclick={(e) => jump(e, book.id)}
								class="{sideLink} flex items-center justify-between gap-2 py-1 pl-6 text-muted hover:bg-sunk hover:text-ink"
							>
								<span class="truncate">{book.short ?? book.title}</span>
								{#if !amazonHref(book)}<span class="shrink-0 text-[11px] font-semibold text-muted">Soon</span>{/if}
							</a>
						{/each}
					{/each}
				</nav>
			</aside>

			<div class="min-w-0">
				{#each catalog.series as series (series.id)}
					<section id={series.id} class="scroll-mt-[136px] lg:scroll-mt-24" aria-labelledby="{series.id}-h">
						<h2
							id="{series.id}-h"
							class="mt-10 mb-5 text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl {series === catalog.series[0]
								? 'lg:mt-0'
								: ''}"
						>
							{series.name}
						</h2>
						<ul class="m-0 grid list-none grid-cols-2 gap-x-5 gap-y-8 p-0 sm:grid-cols-3 xl:grid-cols-4">
						{#each series.books as book (book.id)}
							{@const href = amazonHref(book)}
							{@const price = formatBookPrice(book)}
							<li id={book.id} class="flex scroll-mt-[136px] flex-col lg:scroll-mt-24">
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
											<Clock class="size-4 shrink-0" /> <span>Coming soon<span class="hidden sm:inline">{' on Amazon'}</span></span>
										</span>
									{/if}
								</div>
							</li>
						{/each}
						</ul>
					</section>
				{/each}
			</div>
		</div>
	{:else}
		<p class="text-[15px] text-muted">The book list could not be loaded.</p>
	{/if}
</section>
