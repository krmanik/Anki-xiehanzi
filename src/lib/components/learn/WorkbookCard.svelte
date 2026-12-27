<!-- The level's printed workbook: same topics, on paper. Amazon when published, /books until then. -->
<script lang="ts">
	import { base } from '$app/paths';
	import { amazonHref, coverSrc, loadBooks, type Book } from '$lib/books';
	import { buttonClass } from '$lib/ui/styles';
	import { tr } from '$lib/tr';

	let { level, topic, compact = false }: { level: string; topic?: string; compact?: boolean } = $props();

	let book = $state<Book | null>(null);
	$effect(() => {
		const id = `hsk${level}-workbook`;
		void loadBooks().then((c) => {
			book = c?.series.flatMap((s) => s.books).find((b) => b.id === id) ?? null;
		});
	});
	const href = $derived(book ? (amazonHref(book) ?? `${base}/books`) : `${base}/books`);
	const external = $derived(!!book && !!amazonHref(book));
</script>

{#if book}
	{#if compact}
		<a {href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
			class="flex items-center gap-3 rounded-card bg-surface p-2.5 text-[13px] leading-snug no-underline shadow-object transition-transform duration-300 ease-spring hover:-translate-y-0.5"
		>
			<img src={coverSrc(book)} alt="" class="h-[52px] w-[38px] shrink-0 rounded-[4px] object-cover shadow-pop" />
			<span><b class="text-ink">{tr('HSK {level} Workbook', { level })}</b><br /><span class="text-muted">{tr('Same topics, on paper')}</span></span>
		</a>
	{:else}
		<!-- a container query: in a narrow column the button takes its own row -->
		<div class="@container"><div class="flex flex-wrap items-center gap-x-5 gap-y-4">
			<img src={coverSrc(book)} alt={tr('{title} cover', { title: book.title })} class="w-16 shrink-0 -rotate-3 rounded-[6px] shadow-raised @lg:w-[84px]" />
			<div class="min-w-[150px] flex-1">
				<div class="text-xs font-semibold tracking-[0.1em] text-muted uppercase">{tr('On paper')}</div>
				<h3 class="mt-1 mb-0.5 text-[17px] leading-snug font-bold text-balance text-ink @lg:text-[19px]">{topic ? tr('Write “{topic}” by hand', { topic }) : book.title}</h3>
				<p class="m-0 text-[14px] text-muted @lg:text-[15px]">{tr('The HSK {level} Workbook: the same topics, big grids, stroke order for every word.', { level })}</p>
			</div>
			<a {href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} class="{buttonClass('secondary', 'md')} w-full @2xl:w-auto"
				>{external ? tr('Paperback on Amazon') : tr('Coming soon')}</a
			>
		</div></div>
	{/if}
{/if}
