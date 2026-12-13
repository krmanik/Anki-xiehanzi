<script lang="ts">
	import { LEARN_PICKED } from '$lib/ui/styles';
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
		ready: { label: 'Check ready', cls: 'bg-warn-soft text-warn-ink' },
		learning: { label: 'Learning', cls: 'bg-sunk text-muted' },
		new: { label: '', cls: '' }
	} as const;
</script>

<svelte:head><title>HSK {level} path · Learn · Anki-xiehanzi</title></svelte:head>

{#if chapter && all}
	<!-- chapter header over its landscape -->
	<section class="grid overflow-hidden rounded-card border border-line bg-surface shadow-object md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
		<img src={landSrc(level)} alt="" class="h-28 w-full object-cover object-bottom md:order-2 md:h-full dark:brightness-[.78] dark:saturate-[.85]" />
		<div class="p-5 sm:p-8">
			<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Chapter {level} of {LEVELS.length}</div>
			<h1 class="mt-1 mb-1 text-[34px] leading-none font-bold tracking-[-0.04em] text-ink sm:text-[44px]">HSK {level}</h1>
			<p class="m-0 text-[15px] text-muted">{chapter.topics.length} topics · {all.total.toLocaleString()} words · {doneN} {doneN === 1 ? 'topic' : 'topics'} done</p>
			<div class="mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-line">
				<div class="h-full rounded-full bg-ok" style="width:{(all.learned / all.total) * 100}%"></div>
			</div>
			<div class="mt-1.5 text-[13px] text-muted">{all.learned} of {all.total} words learned</div>
		</div>
	</section>

	<!-- chapters -->
	<nav aria-label="Chapters" class="-mx-4 my-4 flex lg:hidden gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0">
		{#each LEVELS as lv (lv)}
			{@const c = path.chapter(lv)}
			{@const st = c ? topicStats(c.topics.flatMap((t) => t.words), cards) : null}
			<a
				href="{base}/learn/{lv}"
				aria-current={lv === level ? 'page' : undefined}
				class="min-w-[112px] shrink-0 rounded-card border p-3 no-underline transition-[transform,box-shadow,background-color] duration-300 ease-spring {lv === level
					? LEARN_PICKED
					: 'border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:-translate-y-0.5 hover:shadow-object'}"
			>
				<b class="block text-[17px] font-bold {lv === level ? 'text-ok-ink' : 'text-ink/70'}">HSK {lv}</b>
				<span class="text-[12px] text-muted">{c?.topics.length} topics</span>
				<span class="mt-2 block h-1 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{st ? (st.learned / st.total) * 100 : 0}%"></span></span>
			</a>
		{/each}
	</nav>

	<!-- the contents: one row per topic, like the workbook's table of contents -->
	<ol class="m-0 grid list-none grid-cols-1 gap-1 rounded-card border border-line bg-surface p-2 shadow-object sm:p-3">
		{#each chapter.topics as t (t.index)}
			{@const st = topicStats(t.words, cards)}
			{@const status = topicStatus(st, progress.data.checks[topicKey(t)])}
			{@const here = cur.level === t.level && cur.index === t.index}
			<li>
				<a
					href="{base}/learn/{level}/{t.index + 1}"
					class="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-card px-2 py-3 no-underline group transition-transform duration-300 ease-spring hover:translate-x-1 sm:grid-cols-[52px_minmax(0,1.2fr)_minmax(0,1fr)_140px_104px] sm:gap-4 sm:px-3 {here ? 'relative bg-ok-soft/60 before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-ok' : ''}"
				>
					<span class="relative block size-12">
						{#if t.icon}<img src={topicIconSrc(t.icon)} alt="" loading="lazy" class="size-12 rounded-xl bg-sunk p-1 dark:bg-[#d4d4d4]" />{/if}
						<span class="absolute -right-1.5 -bottom-1.5 grid size-[22px] place-items-center rounded-full text-[11px] font-bold ring-2 ring-surface {status === 'done' ? 'bg-ok text-white' : 'bg-surface text-muted'}">
							{#if status === 'done'}<Check class="size-3" strokeWidth={3.5} />{:else}{t.index + 1}{/if}
						</span>
					</span>
					<span class="min-w-0">
						<b class="block truncate text-[15.5px] font-semibold text-ink group-hover:underline group-hover:decoration-line group-hover:underline-offset-4">{t.name}</b>
						<span class="text-[12.5px] text-muted">{t.words.length} words{#if here}<span class="mx-1">·</span><b class="text-ok-ink">you are here</b>{/if}</span>
					</span>
					<span class="hidden truncate font-zh text-[16px] tracking-wide text-muted sm:block" lang="zh-CN">{t.words.slice(0, 7).map((w) => w.s).join(' ')}</span>
					<!-- untouched topics stay quiet: no zero stats, no chip -->
					<span class="col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto">
						{#if status !== 'new'}
							<span class="block h-1.5 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full {status === 'done' ? 'bg-ok' : 'bg-ink/60'}" style="width:{(st.learned / st.total) * 100}%"></span></span>
							<span class="mt-1 block text-[12px] text-muted">{st.learned}/{st.total} learned</span>
						{/if}
					</span>
					<span class="col-start-3 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
						{#if status !== 'new'}
							<span class="rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap {STATUS[status].cls}">{status === 'done' ? `✓ ${progress.data.checks[topicKey(t)]}/10` : STATUS[status].label}</span>
						{/if}
					</span>
				</a>
			</li>
		{/each}
	</ol>

	<section class="mt-4 rounded-card border border-line bg-surface p-5 shadow-object sm:p-6">
		<WorkbookCard {level} />
	</section>
{:else}
	<p class="text-muted">No chapter HSK {level}. <a href="{base}/learn/1" class="font-semibold text-ink">Start at HSK 1</a>.</p>
{/if}
