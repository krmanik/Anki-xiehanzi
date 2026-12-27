<!-- One printed book: its pictures, what it holds, its topics (the same as the free lessons), and Amazon. -->
<script lang="ts">
	import { base } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import { amazonHref, bookTags, coverSrc, formatBookPrice, insideSrc } from '$lib/books';
	import BookCard from '$lib/components/BookCard.svelte';
	import { buttonClass, PAGE, SECTION_H2 } from '$lib/ui';
	import { ENGLISH, texts } from '$lib/language.svelte';
	import { tr, trn } from '$lib/tr';

	let { data } = $props();
	const book = $derived(data.book);
	const href = $derived(amazonHref(book));
	const price = $derived(formatBookPrice(book));
	const inside = $derived(insideSrc(book));
	const tags = $derived([...bookTags(book), ...(book.pages ? [trn(book.pages, '{n} page', '{n} pages')] : [])]);
	/** The free page that goes with the book. */
	const free = $derived(book.level ? { path: `/learn/${book.level}`, label: tr('Learn HSK {level} free', { level: book.level }) } : book.id === 'kangxi-radicals' ? { path: '/radicals', label: tr('Browse the radicals free') } : null);
	const h2 = `${SECTION_H2} mt-14 mb-6 sm:mt-20`;
	const img = 'block h-auto w-full rounded-[14px] object-cover shadow-raised';
</script>

{#snippet list(items: string[])}
	<ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
		{#each items as item (item)}<li class="flex items-center gap-3.5 rounded-2xl bg-surface px-4 py-3.5 text-[16px] text-ink shadow-object"><span class="grid size-8 shrink-0 place-items-center rounded-full bg-fill text-on-fill"><Check class="size-4" strokeWidth={3} /></span>{tr(item)}</li>{/each}
	</ul>
{/snippet}

<div class="{PAGE} pt-6 pb-16 sm:pt-9" data-level={book.level}>
	<a href="{base}/books" class="text-[15px] font-semibold text-muted no-underline hover:text-ink">{tr('Books')}</a>
	<section class="mt-4 grid items-center gap-8 md:grid-cols-2 md:gap-12">
		<div class="xhz-tint grid grid-cols-2 items-center gap-3 rounded-2xl p-4 shadow-raised sm:gap-5 sm:p-7">
			<img src={coverSrc(book)} alt={tr('Cover of {title}', { title: book.title })} width="480" height="621" class="{img} {inside ? '' : 'col-span-2 mx-auto w-3/5!'}" />
			{#if inside}<img src={inside} alt={tr('A page from {title}', { title: book.title })} width="600" height="600" class="{img} aspect-[480/621]" />{/if}
		</div>
		<div>
			<h1 class="m-0 text-[36px] leading-[1.02] font-bold tracking-[-0.04em] text-balance text-ink sm:text-[48px]">{book.title}</h1>
			<p class="mt-4 mb-0 flex flex-wrap gap-1.5">
				{#each tags as tag (tag)}<span class="rounded-full px-2.5 py-1 text-[13px] font-semibold text-muted ring-1 ring-line ring-inset">{tag}</span>{/each}
			</p>
			<p class="mt-5 mb-7 max-w-[46ch] text-[17px] leading-relaxed text-muted">{tr(book.about)}{#if texts.language !== ENGLISH}{' '}<b class="font-semibold text-ink">{tr('The books are in English.')}</b>{/if}</p>
			<div class="flex flex-wrap gap-3">
				{#if href}
					<a class={buttonClass('premium', 'lg')} {href} target="_blank" rel="noopener noreferrer">{price ? tr('Amazon · {price}', { price }) : tr('Buy on Amazon')}<ArrowUpRight class="size-5" /></a>
				{:else}
					<span class="inline-flex min-h-13 items-center gap-2 rounded-full bg-sunk px-6 font-semibold text-muted"><Clock class="size-[18px]" />{tr('Coming soon')}</span>
				{/if}
				{#if free}<a class={buttonClass('secondary', 'lg')} href="{base}{free.path}">{tr(free.label)}<ArrowRight class="size-5" /></a>{/if}
			</div>
		</div>
	</section>

	<h2 class={h2}>{book.level ? tr('Every word has') : book.id === 'kangxi-radicals' ? tr('Every radical has') : tr('In the book')}</h2>
	{@render list(book.has)}
	{#if book.also}
		<h2 class={h2}>{tr('Also inside')}</h2>
		{@render list(book.also)}
	{/if}

	{#if data.topics.length}
		<h2 class={h2}>{trn(data.topics.length, '{n} topic', '{n} topics')}</h2>
		<ol class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.topics as t, i (t.name + i)}
				<li>
					<a href="{base}/learn/{book.level}/{i + 1}" class="flex h-full items-center gap-3 rounded-2xl bg-surface px-3.5 py-3 text-ink no-underline shadow-object transition-[transform,box-shadow] duration-300 ease-spring hover:-translate-y-0.5 hover:shadow-raised">
						<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-[14.5px] font-bold text-accent tabular-nums">{i + 1}</span>
						<span class="min-w-0"><b class="block text-[15px] font-semibold">{tr(t.name)}</b><span class="block truncate font-zh text-[14px] text-muted" lang="zh-Hans">{t.first}</span></span>
						<span class="ms-auto shrink-0 text-[13px] text-muted">{trn(t.words, '{n} word', '{n} words')}</span>
					</a>
				</li>
			{/each}
		</ol>
	{/if}

	{#if data.others.length}
		<h2 class={h2}>{tr(data.series)}</h2>
		<ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
			{#each data.others as b (b.id)}<li class="flex"><BookCard book={b} class="w-full" /></li>{/each}
		</ul>
	{/if}
	{#if book.level}<p class="mt-10 mb-0 text-[13.5px] text-muted">{tr('An independent book, not made or endorsed by the organisations that run the HSK.')}</p>{/if}
</div>
