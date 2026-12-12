<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import Check from '@lucide/svelte/icons/check';
	import { landSrc, topicIconSrc } from '$lib/learn/art';
	import { topicStats, topicStatus } from '$lib/learn/progress';
	import { path, progress } from '$lib/learn/store.svelte';
	import { LEVELS, topicKey } from '$lib/learn/types';
	import WorkbookCard from '$lib/components/learn/WorkbookCard.svelte';

	const level = $derived(page.params.level ?? '1');
	const chapter = $derived(path.chapter(level));
	const cards = $derived(progress.data.cards);
	const all = $derived(chapter ? topicStats(chapter.topics.flatMap((t) => t.words), cards) : null);
	const doneN = $derived(chapter?.topics.filter((t) => topicStatus(topicStats(t.words, cards), progress.data.checks[topicKey(t)]) === 'done').length ?? 0);
	const cur = $derived(progress.data.current);

	const STATUS = {
		done: { label: 'Done', cls: 'bg-ok-soft text-ok-ink' },
		ready: { label: 'Check ready', cls: 'bg-accent text-on-accent' },
		learning: { label: 'In progress', cls: 'bg-sunk text-ink' },
		new: { label: 'New', cls: 'text-muted ring-1 ring-line' }
	} as const;
</script>

<svelte:head><title>HSK {level} path · Learn · Anki-xiehanzi</title></svelte:head>

{#if chapter && all}
	<!-- chapter header over its landscape -->
	<section class="grid overflow-hidden rounded-panel bg-surface shadow-object md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
		<img src={landSrc(level)} alt="" class="h-28 w-full object-cover object-bottom md:order-2 md:h-full dark:brightness-[.78] dark:saturate-[.85]" />
		<div class="p-5 sm:p-8">
			<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Chapter {level} of {LEVELS.length}</div>
			<h1 class="mt-1 mb-1 text-[34px] leading-none font-bold tracking-[-0.04em] text-ink sm:text-[44px]">HSK {level}</h1>
			<p class="m-0 text-[15px] text-muted">{chapter.topics.length} topics · {all.total.toLocaleString()} words · {doneN} topics done</p>
			<div class="mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-line">
				<div class="h-full rounded-full bg-ok" style="width:{(all.learned / all.total) * 100}%"></div>
			</div>
			<div class="mt-1.5 text-[13px] text-muted">{all.learned} of {all.total} words started</div>
		</div>
	</section>

	<!-- chapters -->
	<nav aria-label="Chapters" class="-mx-4 my-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0">
		{#each LEVELS as lv (lv)}
			{@const c = path.chapter(lv)}
			{@const st = c ? topicStats(c.topics.flatMap((t) => t.words), cards) : null}
			<a
				href="{base}/learn/{lv}"
				aria-current={lv === level ? 'page' : undefined}
				class="min-w-[112px] shrink-0 rounded-card p-3 no-underline transition-[transform,background-color,box-shadow] duration-300 ease-spring {lv === level
					? '-translate-y-1 bg-surface shadow-raised dark:bg-line'
					: 'bg-sunk hover:-translate-y-0.5 hover:bg-surface hover:shadow-object dark:bg-surface dark:hover:bg-sunk'}"
			>
				<b class="block text-[17px] font-bold {lv === level ? 'text-ink' : 'text-ink/70'}">HSK {lv}</b>
				<span class="text-[12px] text-muted">{c?.topics.length} topics</span>
				<span class="mt-2 block h-1 overflow-hidden rounded-full bg-line {lv === level ? 'dark:bg-ground/70' : ''}"><span class="block h-full rounded-full bg-ok" style="width:{st ? (st.learned / st.total) * 100 : 0}%"></span></span>
			</a>
		{/each}
	</nav>

	<!-- the contents: one row per topic, like the workbook's table of contents -->
	<ol class="m-0 grid list-none grid-cols-1 gap-1 rounded-panel bg-surface p-2 shadow-object sm:p-3">
		{#each chapter.topics as t (t.index)}
			{@const st = topicStats(t.words, cards)}
			{@const status = topicStatus(st, progress.data.checks[topicKey(t)])}
			{@const here = cur.level === t.level && cur.index === t.index}
			<li>
				<a
					href="{base}/learn/{level}/{t.index + 1}"
					class="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-card px-2 py-3 no-underline transition-colors hover:bg-sunk sm:grid-cols-[52px_minmax(0,1.2fr)_minmax(0,1fr)_140px_104px] sm:gap-4 sm:px-3 {here ? 'relative bg-ok-soft/60 before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-ok hover:bg-ok-soft' : ''}"
				>
					<span class="relative block size-12">
						{#if t.icon}<img src={topicIconSrc(t.icon)} alt="" loading="lazy" class="size-12 rounded-xl bg-sunk p-1 dark:bg-[#d4d4d4]" />{/if}
						<span class="absolute -right-1.5 -bottom-1.5 grid size-[22px] place-items-center rounded-full text-[11px] font-bold ring-2 ring-surface {status === 'done' ? 'bg-ok text-white' : 'bg-surface text-muted'}">
							{#if status === 'done'}<Check class="size-3" strokeWidth={3.5} />{:else}{t.index + 1}{/if}
						</span>
					</span>
					<span class="min-w-0">
						<b class="block truncate text-[15.5px] font-semibold text-ink">{t.name}</b>
						<span class="text-[12.5px] text-muted">{t.words.length} words{#if here}<span class="mx-1">·</span><b class="text-ok-ink">you are here</b>{/if}</span>
					</span>
					<span class="hidden truncate font-zh text-[16px] tracking-wide text-muted sm:block" lang="zh-CN">{t.words.slice(0, 7).map((w) => w.s).join(' ')}</span>
					<span class="col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto">
						<span class="block h-1.5 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full {status === 'done' ? 'bg-ok' : 'bg-ink/60'}" style="width:{(st.learned / st.total) * 100}%"></span></span>
						<span class="mt-1 block text-[12px] text-muted">{st.learned}/{st.total} · {Math.round(st.strength * 100)}% strong</span>
					</span>
					<span class="col-start-3 row-start-1 justify-self-end rounded-lg px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap sm:col-start-auto sm:row-start-auto {STATUS[status].cls}">
						{status === 'done' ? `✓ ${progress.data.checks[topicKey(t)]}/10` : STATUS[status].label}
					</span>
				</a>
			</li>
		{/each}
	</ol>

	<section class="mt-4 rounded-panel bg-surface p-5 shadow-object sm:p-6">
		<WorkbookCard {level} />
	</section>
{:else}
	<p class="text-muted">No chapter HSK {level}. <a href="{base}/learn/1" class="font-semibold text-ink">Start at HSK 1</a>.</p>
{/if}
