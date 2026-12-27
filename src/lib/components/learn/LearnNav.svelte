<!--
  The Learn area's own navigation: a sidebar of the path's pages and chapters on
  desktop (`side`; other pages have the top bar), a row of tabs on phones.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import Route from '@lucide/svelte/icons/route';
	import Target from '@lucide/svelte/icons/target';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import BookCheck from '@lucide/svelte/icons/book-check';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import { dueWords, topicStats, topicStatus } from '$lib/learn/progress';
	import { topicKey } from '$lib/learn/types';
	import { path, progress } from '$lib/learn/store.svelte';
	import { activeEntry } from '$lib/nav';
	import WorkbookCard from './WorkbookCard.svelte';
	import { tr, trn } from '$lib/tr';
	import { texts } from '$lib/language.svelte';
	import { squeezeToFit } from '$lib/ui/squeezeToFit';

	let { side }: { side: boolean } = $props();
	const here = $derived(page.url.pathname.slice(base.length).replace(/\/$/, '') || '/');
	const level = $derived(progress.data.current.level);
	const due = $derived(dueWords(progress.data.cards, Date.now()).length);

	const items = $derived([
		{ href: '/learn', label: tr('Overview'), icon: LayoutDashboard, on: here === '/learn', badge: due },
		{ href: `/learn/${level}`, label: tr('Path'), icon: Route, on: /^\/learn\/\d/.test(here) },
		{ href: '/learn/practice', label: tr('Drills'), elsewhere: true, icon: Target, on: activeEntry(here)?.path === '/learn/practice' },
		{ href: '/learn/tests', label: tr('Tests'), elsewhere: true, icon: FilePenLine, on: here.startsWith('/learn/tests') },
		{ href: '/learn/studied', label: tr('Studied'), icon: BookCheck, on: here === '/learn/studied' },
		{ href: '/learn/stats', label: tr('Stats'), icon: ChartColumn, on: here === '/learn/stats' }
	]);

	function chapterShare(lv: string): number {
		const c = path.chapter(lv);
		if (!c) return 0;
		const st = topicStats(c.topics.flatMap((t) => t.words), progress.data.cards);
		return st.total ? st.learned / st.total : 0;
	}
	/** Topics passed (check done) in a chapter, for "3/25". */
	function chapterDone(lv: string): number {
		const c = path.chapter(lv);
		if (!c) return 0;
		return c.topics.filter((t) => topicStatus(topicStats(t.words, progress.data.cards), progress.data.checks[topicKey(t)]) === 'done').length;
	}
	const openLevel = $derived(here.match(/^\/learn\/(\d)/)?.[1]);
</script>

<!-- phones: one segmented bar, all six tabs visible (icon over a short label).
     Equal widths while the words are short; a long one takes room from its neighbours -->
<nav
	{@attach squeezeToFit(1, texts.language)}
	aria-label={tr('Learn')}
	data-sveltekit-noscroll
	class="group/tabs mb-4 grid grid-cols-[repeat(6,minmax(max-content,1fr))] gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-2xl bg-surface p-1 shadow-object lg:hidden">
	{#each items as it (it.href)}
		{@const Icon = it.icon}
		<a
			href="{base}{it.href}"
			aria-current={it.on ? 'page' : undefined}
			class="relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-px text-[11.5px] font-semibold group-data-squeeze/tabs:text-[10.5px] group-data-squeeze/tabs:tracking-tight no-underline transition-colors {it.on
				? 'bg-fill text-on-fill'
				: 'text-muted hover:text-ink'}"
		>
			<Icon class="size-[18px]" />{tr(it.label)}
			{#if it.badge}<span class="absolute top-1 end-1.5 grid min-w-4 place-items-center rounded-full bg-ok px-1 text-[10px] leading-4 font-bold text-white">{it.badge}</span>{/if}
		</a>
	{/each}
</nav>

<!-- desktop: sidebar -->
{#if side}
<aside data-sveltekit-noscroll class="sticky top-[92px] hidden max-h-[calc(100vh-110px)] flex-col gap-1 overflow-y-auto pb-4 lg:flex" aria-label={tr('Learn')}>
	{#each items.filter((i) => !i.elsewhere) as it (it.href)}
		{@const Icon = it.icon}
		<a
			href="{base}{it.href}"
			aria-current={it.on ? 'page' : undefined}
			class="flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] no-underline transition-colors {it.on
				? 'bg-fill font-semibold text-on-fill'
				: 'font-medium text-muted hover:text-ink'}"
		>
			<Icon class="size-[18px]" />{tr(it.label)}
			{#if it.badge}<span class="ms-auto grid min-w-6 place-items-center rounded-full bg-ok px-1.5 text-[11.5px] font-bold text-white" title={tr('{badge} due today', { badge: it.badge })}>{it.badge}</span>{/if}
		</a>
	{/each}

	<div class="mt-5 mb-1 px-3 text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">{tr('Chapters')}</div>
	{#each ['1', '2', '3', '4', '5', '6'] as lv (lv)}
		{@const share = chapterShare(lv)}
		{@const n = path.chapter(lv)?.topics.length ?? 0}
		{@const passed = chapterDone(lv)}
		<a
			href="{base}/learn/{lv}"
			class="flex min-h-9 items-center gap-3 rounded-xl px-3 text-[14.5px] no-underline transition-colors {openLevel === lv
				? 'font-semibold text-accent'
				: 'text-muted hover:text-ink'}"
		>
			<span
				class="grid size-[18px] shrink-0 place-items-center rounded-full"
				style="background:conic-gradient(var(--xhz-ok) {share * 360}deg, var(--xhz-line) 0)"
				aria-hidden="true"><span class="size-[11px] rounded-full bg-ground"></span></span
			>
			HSK {lv}
			<span class="ms-auto text-xs text-muted/80 tabular-nums" title={tr('{passed} of {n} topics passed', { passed, n })}>{#if passed}<b class="font-semibold text-ink">{passed}</b>/{n}{:else}{trn(n, '{n} topic', '{n} topics')}{/if}</span>
		</a>
	{/each}

	<!-- the workbook, once per page: chapter and topic pages show their own full card -->
	{#if !openLevel}
		<div class="mt-4 grid gap-2">
			<WorkbookCard {level} compact />
		</div>
	{/if}
</aside>
{/if}
