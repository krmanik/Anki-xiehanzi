<!--
  The Learn area's own navigation: a sidebar of sections and chapters on
  desktop, a row of tabs on phones (the site's top bar stays the one site nav).
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import Route from '@lucide/svelte/icons/route';
	import Target from '@lucide/svelte/icons/target';
	import BookCheck from '@lucide/svelte/icons/book-check';
	import { dueWords, topicStats } from '$lib/learn/progress';
	import { path, progress } from '$lib/learn/store.svelte';
	import WorkbookCard from './WorkbookCard.svelte';
	import SyncCard from './SyncCard.svelte';

	const here = $derived(page.url.pathname.slice(base.length).replace(/\/$/, '') || '/');
	const level = $derived(progress.data.current.level);
	const due = $derived(dueWords(progress.data.cards, Date.now()).length);

	const items = $derived([
		{ href: '/learn', label: 'Overview', icon: LayoutDashboard, on: here === '/learn' },
		{ href: `/learn/${level}`, label: 'Path', icon: Route, on: /^\/learn\/\d/.test(here) },
		{ href: '/learn/practice', label: 'Practice', icon: Target, on: here === '/learn/practice', badge: due },
		{ href: '/learn/studied', label: 'Studied', icon: BookCheck, on: here === '/learn/studied' }
	]);

	function chapterShare(lv: string): number {
		const c = path.chapter(lv);
		if (!c) return 0;
		const st = topicStats(c.topics.flatMap((t) => t.words), progress.data.cards);
		return st.total ? st.learned / st.total : 0;
	}
	const openLevel = $derived(here.match(/^\/learn\/(\d)/)?.[1]);
</script>

<!-- phones: tabs -->
<nav aria-label="Learn" class="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden">
	{#each items as it (it.href)}
		{@const Icon = it.icon}
		<a
			href="{base}{it.href}"
			aria-current={it.on ? 'page' : undefined}
			class="flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold no-underline transition-colors {it.on
				? 'bg-accent text-on-accent'
				: 'bg-surface text-ink shadow-object'}"
		>
			<Icon class="size-4" />{it.label}
			{#if it.badge}<span class="grid min-w-5 place-items-center rounded-full bg-err px-1.5 text-[11px] font-bold text-white">{it.badge}</span>{/if}
		</a>
	{/each}
</nav>

<!-- desktop: sidebar -->
<aside class="sticky top-[92px] hidden max-h-[calc(100vh-110px)] flex-col gap-1 overflow-y-auto pb-4 lg:flex" aria-label="Learn">
	{#each items as it (it.href)}
		{@const Icon = it.icon}
		<a
			href="{base}{it.href}"
			aria-current={it.on ? 'page' : undefined}
			class="flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] no-underline transition-colors {it.on
				? 'bg-surface font-semibold text-ink shadow-object'
				: 'font-medium text-muted hover:bg-surface/60 hover:text-ink'}"
		>
			<Icon class="size-[18px]" />{it.label}
			{#if it.badge}<span class="ml-auto grid min-w-6 place-items-center rounded-full bg-accent px-1.5 text-[11.5px] font-bold text-on-accent">{it.badge}</span>{/if}
		</a>
	{/each}

	<div class="mt-5 mb-1 px-3 text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Chapters</div>
	{#each ['1', '2', '3', '4', '5', '6'] as lv (lv)}
		{@const share = chapterShare(lv)}
		<a
			href="{base}/learn/{lv}"
			class="flex min-h-9 items-center gap-3 rounded-xl px-3 text-[14.5px] no-underline transition-colors hover:bg-surface/60 {openLevel === lv
				? 'font-semibold text-ink'
				: 'text-muted hover:text-ink'}"
		>
			<span
				class="grid size-[18px] shrink-0 place-items-center rounded-full"
				style="background:conic-gradient(var(--xhz-ok) {share * 360}deg, var(--xhz-line) 0)"
				aria-hidden="true"><span class="size-[11px] rounded-full bg-ground"></span></span
			>
			HSK {lv}
			<span class="ml-auto text-xs text-muted/80">{path.chapter(lv)?.topics.length ?? ''} topics</span>
		</a>
	{/each}

	<div class="mt-auto grid gap-2 pt-6">
		<SyncCard compact />
		<WorkbookCard level={openLevel ?? level} compact />
	</div>
</aside>
