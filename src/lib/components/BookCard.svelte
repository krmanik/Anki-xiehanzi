<!--
  One printed book: title, tags, the cover beside a page from inside, one line,
  and the gold Amazon button. The title and the pictures open the book's own page. A book not on Amazon yet shows its faded cover
  alone and "Coming soon". Used on /books and on the home page.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Clock from '@lucide/svelte/icons/clock';
	import { amazonHref, bookTags, coverSrc, formatBookPrice, insideSrc, type Book } from '$lib/books';
	import { buttonClass, cx } from '$lib/ui/styles';
	import { tr } from '$lib/tr';

	let { book, class: extra = '' }: { book: Book; class?: string } = $props();

	const page = $derived(`${base}/books/${book.id}`);
	const href = $derived(amazonHref(book));
	const price = $derived(formatBookPrice(book));
	const inside = $derived(insideSrc(book));
	const img = 'block aspect-[480/621] h-auto w-full rounded-[4px] object-cover shadow-object transition duration-300';
</script>

<article class={cx('xhz-lift flex flex-col rounded-xl bg-surface p-3 shadow-object ring-1 ring-line sm:p-3.5', extra)}>
	<!-- the stage: the cover, and a page from inside -->
	<a
		href={page}
		tabindex="-1"
		aria-hidden="true"
		class="group grid grid-cols-2 gap-2 rounded-lg bg-sunk p-2 ring-1 ring-line ring-inset"
	>
		<img
			src={coverSrc(book)}
			alt=""
			width="480"
			height="621"
			loading="lazy"
			class="{img} motion-safe:group-hover:-translate-y-0.5 {inside ? '' : 'col-span-2 mx-auto w-1/2!'} {href
				? ''
				: 'opacity-60 saturate-50'}"
		/>
		{#if inside}
			<img
				src={inside}
				alt=""
				width="600"
				height="600"
				loading="lazy"
				class="{img} motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:delay-75"
			/>
		{/if}
	</a>

	<div class="flex flex-1 flex-col px-1 pt-3">
		<h3 class="m-0 text-base leading-snug font-bold tracking-[-0.01em] text-ink">
			<a href={page} class="text-ink no-underline hover:underline">{book.title}</a>
		</h3>
		<p class="mt-2 mb-0 flex flex-wrap gap-1">
			{#each bookTags(book) as tag (tag)}
				<span class="rounded-full px-2 py-px text-[10.5px] font-semibold tracking-[0.08em] text-muted uppercase ring-1 ring-line"
					>{tag}</span
				>
			{/each}
		</p>
		<div class="mt-auto pt-3">
			{#if href}
				<a class="{buttonClass('premium', 'sm')} w-full {price ? '' : 'max-sm:px-2! max-sm:text-[13px]!'}" {href} target="_blank" rel="noopener noreferrer">
					{price ? tr('Amazon · {price}', { price }) : tr('Buy on Amazon')}
					<ArrowUpRight class="size-4 max-sm:hidden" />
				</a>
			{:else}
				<span
					class="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-sunk px-3 text-sm font-semibold whitespace-nowrap text-muted"
				>
					<Clock class="size-4 shrink-0" />{tr('Coming soon')}
				</span>
			{/if}
		</div>
	</div>
</article>
