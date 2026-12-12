<!--
  One printed book: title, tags, the cover beside a page from inside, one line,
  and the gold Amazon button. A book not on Amazon yet shows its faded cover
  alone and "Coming soon". Used on /books and on the home page.
-->
<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Clock from '@lucide/svelte/icons/clock';
	import { amazonHref, bookTags, coverSrc, formatBookPrice, insideSrc, type Book } from '$lib/books';
	import { buttonClass, cx } from '$lib/ui/styles';

	let { book, class: extra = '' }: { book: Book; class?: string } = $props();

	const href = $derived(amazonHref(book));
	const price = $derived(formatBookPrice(book));
	const inside = $derived(insideSrc(book));
	const img = 'block aspect-[480/621] h-auto w-full rounded-[8px] object-cover shadow-object transition duration-300';
</script>

<article class={cx('xhz-lift flex flex-col rounded-[22px] bg-surface p-3 shadow-object ring-1 ring-line sm:p-3.5', extra)}>
	<!-- the stage: the cover, and a page from inside -->
	<svelte:element
		this={href ? 'a' : 'div'}
		href={href ?? undefined}
		target={href ? '_blank' : undefined}
		rel={href ? 'noopener noreferrer' : undefined}
		tabindex={href ? -1 : undefined}
		aria-hidden={href ? 'true' : undefined}
		class="group grid grid-cols-2 gap-2 rounded-[16px] bg-sunk p-2 ring-1 ring-line ring-inset"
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
	</svelte:element>

	<div class="flex flex-1 flex-col px-1 pt-3">
		<h3 class="m-0 text-base leading-snug font-bold tracking-[-0.01em] text-ink">
			{#if href}
				<a {href} target="_blank" rel="noopener noreferrer" class="text-ink no-underline hover:underline">{book.title}</a>
			{:else}
				{book.title}
			{/if}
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
				<a class="{buttonClass('premium', 'sm')} w-full" {href} target="_blank" rel="noopener noreferrer">
					{price ? `Amazon · ${price}` : 'Buy on Amazon'}
					<ArrowUpRight class="size-4 max-sm:hidden" />
				</a>
			{:else}
				<span
					class="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-sunk px-3 text-sm font-semibold whitespace-nowrap text-muted"
				>
					<Clock class="size-4 shrink-0" />Coming soon
				</span>
			{/if}
		</div>
	</div>
</article>
