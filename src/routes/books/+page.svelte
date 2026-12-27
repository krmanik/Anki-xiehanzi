<script lang="ts">
	/**
	 * The printed books. Each card links to the book's Amazon page; a book not
	 * published yet keeps its place in the series and says so. Catalog:
	 * `static/data/books.json` (see `$lib/books`).
	 */
	import { onMount } from 'svelte';
	import { amazonHref } from '$lib/books';
	import BookCard from '$lib/components/BookCard.svelte';
	import { chipClass, PAGE, PageHeader } from '$lib/ui';
	import { ENGLISH, texts } from '$lib/language.svelte';
	import { tr } from '$lib/tr';

	let { data } = $props();
	const catalog = $derived(data.catalog);
	/** The series in view, lit in the sidebar. */
	let active = $state('');
	/** While a click scrolls the page, the clicked series stays lit. */
	let lockUntil = 0;
	let chips = $state<HTMLElement>();

	onMount(() => {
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

<section class={PAGE}>
	<PageHeader title={tr('Books')} subtitle={tr('Workbooks and picture dictionaries for every HSK level. Paperback on Amazon.')} />
	{#if texts.language !== ENGLISH}<p class="-mt-4 mb-6 text-[15px] font-semibold text-ink">{tr('The books are in English.')}</p>{/if}

	{#if catalog}
		<!-- Phone and tablet: one chip per series, pinned under the top bar. -->
		<nav
			aria-label={tr('Book series')}
			bind:this={chips}
			class="sticky top-[76px] z-30 mb-2 flex gap-2 overflow-x-auto rounded-[18px] bg-surface/90 p-2 shadow-object backdrop-blur-md lg:hidden"
		>
			{#each catalog.series as series (series.id)}
				<a
					href="#{series.id}"
					data-series={series.id}
					onclick={(e) => jump(e, series.id)}
					aria-current={active === series.id ? 'location' : undefined}
					class="{chipClass(active === series.id)} shrink-0"
					>{tr(series.name)}</a
				>
			{/each}
		</nav>

		<div class="lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10">
			<!-- Desktop: every series and book, pinned beside the grid. -->
			<aside class="hidden lg:block">
				<nav aria-label={tr('Books')} class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
					{#each catalog.series as series (series.id)}
						<a
							href="#{series.id}"
							onclick={(e) => jump(e, series.id)}
							aria-current={active === series.id ? 'location' : undefined}
							class="{sideLink} mt-3 font-semibold first:mt-0 {active === series.id
								? 'bg-fill text-on-fill'
								: 'text-ink hover:bg-sunk'}">{tr(series.name)}</a
						>
						{#each series.books as book (book.id)}
							<a
								href="#{book.id}"
								onclick={(e) => jump(e, book.id)}
								class="{sideLink} flex items-center justify-between gap-2 py-1 ps-6 text-muted hover:bg-sunk hover:text-ink"
							>
								<span class="truncate">{tr(book.short ?? book.title)}</span>
								{#if !amazonHref(book)}<span class="shrink-0 text-[11px] font-semibold text-muted">{tr('Soon')}</span>{/if}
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
							class="mt-10 mb-5 text-xl font-bold tracking-[-0.02em] text-accent sm:text-2xl {series === catalog.series[0]
								? 'lg:mt-0'
								: ''}"
						>
							{tr(series.name)}
						</h2>
						<ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 md:grid-cols-3">
						{#each series.books as book (book.id)}
							<li id={book.id} class="flex scroll-mt-[136px] lg:scroll-mt-24">
								<BookCard {book} class="w-full" />
							</li>
						{/each}
						</ul>
					</section>
				{/each}
			</div>
		</div>
	{:else}
		<p class="text-[15px] text-muted">{tr('The book list could not be loaded.')}</p>
	{/if}
</section>
