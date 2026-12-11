<script lang="ts">
	import { base } from '$app/paths';
	import Flame from '@lucide/svelte/icons/flame';
	import Check from '@lucide/svelte/icons/check';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import List from '@lucide/svelte/icons/list';
	import { playHskWord } from '$lib/hskAudio';
	import {
		accuracy,
		bestStreak,
		dayKey,
		dueWords,
		heatmap,
		lastDays,
		nextTopic,
		streak,
		topicStats,
		topicStatus,
		weakWords
	} from '$lib/learn/progress';
	import { isLearned, isMastered } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import { practiseScope, practiseTopic } from '$lib/learn/session.svelte';
	import { topicKey, LEVELS, type Topic } from '$lib/learn/types';
	import { buttonClass, chipClass, SEG } from '$lib/ui/styles';
	import { castSrc, landSrc, topicIconSrc } from '$lib/learn/art';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';
	import WorkbookCard from '$lib/components/learn/WorkbookCard.svelte';

	const now = Date.now();
	const today = dayKey(new Date());
	const d = $derived(progress.data);
	const cards = $derived(d.cards);

	/** The topic to carry on with: the current one unless it is done, then the next open one. */
	const topic = $derived.by((): Topic | undefined => {
		const { level, index } = d.current;
		const chapters = path.chapters ?? [];
		const from = chapters.findIndex((c) => c.level === level);
		for (const c of chapters.slice(Math.max(0, from))) {
			const t = nextTopic(c.topics, cards, d.checks, c.level === level ? index : 0);
			if (t) return t;
		}
		return chapters[0]?.topics[0];
	});
	const tStats = $derived(topic ? topicStats(topic.words, cards) : null);
	const tStatus = $derived(topic && tStats ? topicStatus(tStats, d.checks[topicKey(topic)]) : 'new');

	const learnedN = $derived(Object.values(cards).filter(isLearned).length);
	const masteredN = $derived(Object.values(cards).filter(isMastered).length);
	const due = $derived(dueWords(cards, now));
	const acc = $derived(accuracy(cards));
	const doneToday = $derived(d.hist[today] ?? 0);
	const goalShare = $derived(Math.min(1, doneToday / d.goal));
	const days = $derived(streak(d.hist, today));
	const best = $derived(Math.max(days, bestStreak(d.hist)));
	const cells = $derived(heatmap(d.hist, today, 20));
	const week = $derived(lastDays(d.hist, today, 7));
	const weekTotal = $derived(week.reduce((n, x) => n + x.count, 0));
	const weekMax = $derived(Math.max(1, ...week.map((x) => x.count)));
	const weak = $derived(weakWords(cards, 6).map((s) => path.word(s)).filter((w) => !!w));
	const studiedDays = $derived(Object.values(d.hist).filter(Boolean).length);

	let viewLevel = $state<string | null>(null);
	/** Path as picture cards or as rows; remembered on this device. */
	const LAYOUT_KEY = 'xhz-learn-layout';
	let layout = $state<'grid' | 'list'>(localStorage.getItem(LAYOUT_KEY) === 'list' ? 'list' : 'grid');
	function setLayout(v: 'grid' | 'list') {
		layout = v;
		localStorage.setItem(LAYOUT_KEY, v);
	}
	const tilesLevel = $derived(viewLevel ?? topic?.level ?? '1');
	const tilesChapter = $derived(path.chapter(tilesLevel));

	const hour = new Date().getHours();
	const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	const fresh = $derived(learnedN === 0);
	const RING = 2 * Math.PI * 52;

	const HEAT = ['bg-line/70', 'bg-ok/30', 'bg-ok/55', 'bg-ok/80', 'bg-ok'];

	function startTopic(mode: Parameters<typeof practiseTopic>[0]) {
		if (topic) practiseTopic(mode, topic);
	}
	const card = 'rounded-panel bg-surface p-5 shadow-object sm:p-6';
	const eyebrow = 'text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase';
</script>

<svelte:head><title>Learn Chinese · HSK path · Anki-xiehanzi</title></svelte:head>

<header class="mb-5 flex flex-wrap items-end justify-between gap-3">
	{#if fresh}<img src={castSrc('teacher-lin-wave')} alt="" class="-mb-5 h-24 w-auto sm:h-28" />{/if}
	<div class="mr-auto">
		<div class="text-sm text-muted">{new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
		<h1 class="m-0 text-[30px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[36px]">
			{fresh ? 'Learn Chinese, topic by topic' : greeting}
		</h1>
	</div>
	{#if !fresh}
		<div class="flex items-center gap-2">
			<span class="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[14px] font-semibold text-ink shadow-object">
				<Flame class="size-4 fill-warn text-warn" />{days} day{days === 1 ? '' : 's'}
			</span>
			{#if due.length}
				<button type="button" class={buttonClass('primary', 'md')} onclick={() => practiseScope('learn', 'due')}>Review {due.length}</button>
			{/if}
		</div>
	{/if}
</header>

<div class="grid grid-cols-12 gap-3 sm:gap-4">
	<!-- continue -->
	{#if topic && tStats}
		<section class="col-span-12 overflow-hidden rounded-panel bg-surface shadow-object lg:col-span-8">
			<img src={landSrc(topic.level)} alt="" class="h-20 w-full object-cover object-bottom sm:h-24 dark:brightness-[.78] dark:saturate-[.85]" />
			<div class="grid items-center gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6">
			<div class="min-w-0">
				<div class={eyebrow}>
					{fresh ? 'Start here' : 'Continue'} · HSK {topic.level} · Topic {topic.index + 1} of {path.chapter(topic.level)?.topics.length}
				</div>
				<div class="mt-1.5 mb-1 flex items-center gap-3">
					{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="size-12 shrink-0 rounded-xl bg-sunk p-1 sm:size-14 dark:bg-[#d4d4d4]" />{/if}
					<h2 class="m-0 text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[30px]">{topic.name}</h2>
				</div>
				<div class="text-[15px] text-muted">{tStats.learned} of {tStats.total} words · {tStats.fresh} new</div>
				<div class="my-4 flex flex-wrap gap-1.5">
					{#each topic.words.slice(0, 8) as w (w.s)}
						<button
							type="button"
							onclick={() => playHskWord(w.s, w.p)}
							class="grid h-12 min-w-12 cursor-pointer place-items-center rounded-xl border-0 bg-sunk px-2 text-[22px] font-semibold transition-transform active:scale-95 {isLearned(cards[w.s]) ? '' : 'opacity-50'}"
							aria-label="Play {w.s}"><Hanzi s={w.s} p={w.p} /></button
						>
					{/each}
					{#if topic.words.length > 8}<span class="grid h-12 place-items-center px-2 text-sm font-semibold text-muted">+{topic.words.length - 8}</span>{/if}
				</div>
				<div class="flex flex-col gap-2 sm:flex-row">
					{#if tStats.fresh}
						<button type="button" class={buttonClass('primary', 'lg')} onclick={() => startTopic('learn')}>
							Learn {Math.min(10, tStats.fresh)} new words<ArrowRight class="size-[18px]" />
						</button>
					{:else if tStatus === 'ready'}
						<button type="button" class={buttonClass('primary', 'lg')} onclick={() => startTopic('check')}>Take the topic check<ArrowRight class="size-[18px]" /></button>
					{:else}
						<button type="button" class={buttonClass('primary', 'lg')} onclick={() => startTopic('meaning')}>Practise this topic<ArrowRight class="size-[18px]" /></button>
					{/if}
					<a href="{base}/learn/{topic.level}/{topic.index + 1}" class={buttonClass('secondary', 'lg')}>Open topic</a>
				</div>
			</div>
			<div class="relative mx-auto hidden size-[124px] place-items-center sm:grid" aria-label="{doneToday} of {d.goal} answers today">
				<svg class="absolute inset-0 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
					<circle cx="62" cy="62" r="52" fill="none" stroke="var(--xhz-line)" stroke-width="10" />
					<circle
						cx="62" cy="62" r="52" fill="none" stroke="var(--xhz-ok)" stroke-width="10" stroke-linecap="round"
						stroke-dasharray={RING} stroke-dashoffset={RING * (1 - goalShare)} class="transition-[stroke-dashoffset] duration-700 ease-spring"
					/>
				</svg>
				<div class="text-center">
					<b class="block text-[32px] leading-none font-extrabold tracking-[-0.04em] text-ink tabular-nums">{doneToday}</b>
					<span class="text-xs text-muted">of {d.goal} today</span>
				</div>
			</div>
			</div>
		</section>
	{/if}

	<!-- today -->
	<section class="{card} col-span-12 lg:col-span-4">
		<div class="flex items-center justify-between">
			<h3 class="m-0 text-[17px] font-bold text-ink">Today</h3>
			<span class="text-sm font-semibold text-muted tabular-nums sm:hidden">{doneToday}/{d.goal}</span>
		</div>
		<div class="mt-3 grid gap-2">
			{#each [
				{ done: !due.length, n: 1, label: 'Review due words', note: due.length ? `${due.length} words` : 'all clear', go: () => practiseScope('learn', 'due') },
				{ done: !tStats?.fresh, n: 2, label: 'Learn new words', note: tStats?.fresh ? `${Math.min(10, tStats.fresh)} new` : 'topic started', go: () => startTopic('learn') },
				{ done: false, n: 3, label: 'Write five words', note: 'stroke order', go: () => startTopic('write') },
				{ done: tStatus === 'done', n: 4, label: 'Topic check', note: `${Math.min(10, tStats?.total ?? 10)} questions`, go: () => startTopic('check') }
			] as step (step.n)}
				<button
					type="button"
					onclick={step.go}
					class="flex min-h-12 cursor-pointer items-center gap-3 rounded-card border-0 bg-sunk px-3 text-left text-[14.5px] font-semibold transition-colors hover:bg-line/70 {step.done ? 'text-muted' : 'text-ink'}"
				>
					<span class="grid size-6 shrink-0 place-items-center rounded-full text-[11px] {step.done ? 'bg-ok text-white' : 'bg-surface ring-1 ring-edge/50'}">
						{#if step.done}<Check class="size-3.5" strokeWidth={3} />{:else}{step.n}{/if}
					</span>
					{step.label}
					<span class="ml-auto text-[12.5px] font-medium text-muted">{step.note}</span>
				</button>
			{/each}
		</div>
	</section>

	<!-- numbers -->
	{#each [
		{ label: 'Words learned', value: learnedN, note: `of ${path.chapters?.reduce((n, c) => n + c.topics.reduce((m, t) => m + t.words.length, 0), 0).toLocaleString()} on the path` },
		{ label: 'Mastered', value: masteredN, note: 'strength 4 of 5 or more' },
		{ label: 'Due now', value: due.length, note: due.length ? `about ${Math.max(1, Math.round((due.length * 8) / 60))} min` : 'nothing waiting' },
		{ label: 'Accuracy', value: acc === null ? '–' : `${acc}%`, note: 'every answer so far' }
	] as k (k.label)}
		<div class="{card} col-span-6 !p-4 sm:!p-5 lg:col-span-3">
			<div class="text-[13px] text-muted">{k.label}</div>
			<b class="mt-1 block text-[28px] leading-tight font-extrabold tracking-[-0.04em] text-ink tabular-nums sm:text-[32px]">{k.value}</b>
			<div class="text-[12.5px] text-muted">{k.note}</div>
		</div>
	{/each}

	<!-- activity: one thin strip above the path -->
	<section class="col-span-12 rounded-panel bg-surface px-5 py-4 shadow-object sm:px-6">
		<div class="flex flex-wrap items-center gap-x-8 gap-y-4">
			<div class="min-w-[110px]">
				<h3 class="m-0 text-[17px] font-bold text-ink">Activity</h3>
				<span class="text-[13px] text-muted">{studiedDays} day{studiedDays === 1 ? '' : 's'} studied</span>
			</div>
			<div class="grid grid-flow-col grid-rows-7 gap-[3px] max-sm:w-full max-sm:overflow-hidden" role="img" aria-label="Answers per day, last 20 weeks">
				{#each cells as c (c.key)}
					<i class="size-[10px] rounded-[2.5px] {c.future ? 'invisible' : HEAT[c.level]} {c.key === today ? 'ring-1 ring-ink/35' : ''}" title="{c.key}: {c.count}"></i>
				{/each}
			</div>
			<dl class="m-0 flex gap-6">
				{#each [['Streak', `${days}d`], ['Best', `${best}d`], ['This week', weekTotal]] as [l, v] (l)}
					<div>
						<dt class="text-[12px] whitespace-nowrap text-muted">{l}</dt>
						<dd class="m-0 text-[20px] font-extrabold tracking-[-0.03em] text-ink tabular-nums">{v}</dd>
					</div>
				{/each}
			</dl>
			<div class="ml-auto hidden h-[88px] w-44 items-end gap-1.5 sm:flex" aria-hidden="true">
				{#each week as x, k (x.key)}
					<div class="flex h-full flex-1 flex-col items-center justify-end gap-1">
						<span class="block w-full rounded-[4px] {k === 6 ? 'bg-ok' : 'bg-line'}" style="height:{Math.max(6, (x.count / weekMax) * 100)}%"></span>
						<small class="text-[10.5px] text-muted">{new Date(x.key + 'T12:00').toLocaleDateString('en', { weekday: 'narrow' })}</small>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<!-- path -->
	<section class="{card} col-span-12">
		<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
			<h3 class="m-0 text-[17px] font-bold text-ink">Your path</h3>
			<div class="flex max-w-full min-w-0 items-center gap-2">
				<div class="{SEG} flex min-w-0 gap-1 overflow-x-auto">
					{#each LEVELS as lv (lv)}
						<button type="button" class="{chipClass(lv === tilesLevel)} !min-h-8 shrink-0 !px-3" aria-pressed={lv === tilesLevel} onclick={() => (viewLevel = lv)}>HSK {lv}</button>
					{/each}
				</div>
				<div class="{SEG} flex shrink-0 gap-1" role="group" aria-label="Layout">
					<button type="button" class="{chipClass(layout === 'grid')} !min-h-8 !px-2.5" aria-pressed={layout === 'grid'} aria-label="Cards" title="Cards" onclick={() => setLayout('grid')}><LayoutGrid class="size-4" /></button>
					<button type="button" class="{chipClass(layout === 'list')} !min-h-8 !px-2.5" aria-pressed={layout === 'list'} aria-label="List" title="List" onclick={() => setLayout('list')}><List class="size-4" /></button>
				</div>
			</div>
		</div>
		{#if tilesChapter}
			{#if layout === 'grid'}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
				{#each tilesChapter.topics as t (t.index)}
					{@const st = topicStats(t.words, cards)}
					{@const status = topicStatus(st, d.checks[topicKey(t)])}
					{@const here = topic === t}
					<a
						href="{base}/learn/{t.level}/{t.index + 1}"
						class="group flex flex-col rounded-card p-4 no-underline transition-transform duration-300 ease-spring hover:-translate-y-0.5 {status === 'done'
							? 'bg-ok-soft'
							: 'bg-sunk'} {here ? 'ring-2 ring-ink/30 ring-inset' : ''}"
					>
						<span class="relative grid h-24 place-items-center">
							{#if t.icon}<img src={topicIconSrc(t.icon)} alt="" loading="lazy" class="size-20 transition-transform duration-300 ease-spring group-hover:scale-110" />{/if}
						</span>
						<b class="mt-3 mb-1 text-[15.5px] leading-snug font-semibold {status === 'done' ? 'text-ok-ink' : 'text-ink'}">{t.name}</b>
						<span class="mb-3 text-[12.5px] text-muted">{t.words.length} words</span>
						<span class="mt-auto block h-1.5 overflow-hidden rounded-full {status === 'done' ? 'bg-ok/20' : 'bg-line'}">
							<span class="block h-full rounded-full {status === 'done' ? 'bg-ok' : 'bg-ink/60'}" style="width:{(st.learned / st.total) * 100}%"></span>
						</span>
					</a>
				{/each}
			</div>
			{:else}
			<ol class="m-0 grid list-none grid-cols-1 gap-1 p-0">
				{#each tilesChapter.topics as t (t.index)}
					{@const st = topicStats(t.words, cards)}
					{@const status = topicStatus(st, d.checks[topicKey(t)])}
					{@const here = topic === t}
					<li>
						<a
							href="{base}/learn/{t.level}/{t.index + 1}"
							class="grid grid-cols-[48px_minmax(0,1fr)_52px] items-center gap-x-4 rounded-card px-3 py-2.5 no-underline transition-colors hover:bg-sunk sm:grid-cols-[48px_minmax(0,1fr)_180px_52px] {here ? 'bg-sunk' : ''}"
						>
							{#if t.icon}<img src={topicIconSrc(t.icon)} alt="" loading="lazy" class="size-12" />{:else}<span></span>{/if}
							<span class="min-w-0">
								<b class="block truncate text-[15.5px] font-semibold text-ink">{t.index + 1}. {t.name}</b>
								<span class="text-[12.5px] text-muted">{t.words.length} words{#if here}<span class="mx-1">·</span><b class="text-ink">you are here</b>{/if}</span>
							</span>
							<span class="hidden h-1.5 overflow-hidden rounded-full bg-line sm:block"><span class="block h-full rounded-full {status === 'done' ? 'bg-ok' : 'bg-ink/60'}" style="width:{(st.learned / st.total) * 100}%"></span></span>
							{#if status === 'done'}
								<span class="grid size-6 place-items-center justify-self-end rounded-full bg-ok text-white"><Check class="size-3.5" strokeWidth={3.5} /></span>
							{:else}
								<span class="justify-self-end text-[12.5px] whitespace-nowrap text-muted tabular-nums">{st.learned}/{st.total}</span>
							{/if}
						</a>
					</li>
				{/each}
			</ol>
			{/if}
		{/if}
	</section>


	<!-- practice -->
	<section class="{card} col-span-12 lg:col-span-8">
		<div class="mb-4 flex items-center justify-between">
			<h3 class="m-0 text-[17px] font-bold text-ink">Practice{#if topic}<span class="font-medium text-muted"> · {topic.name}</span>{/if}</h3>
			<a href="{base}/learn/practice" class="text-[13px] font-semibold text-muted no-underline hover:text-ink">More →</a>
		</div>
		<ModeGrid onpick={(m) => startTopic(m)} />
	</section>

	<!-- weak -->
	<section class="{card} col-span-12 lg:col-span-4">
		<div class="mb-2 flex items-center justify-between">
			<h3 class="m-0 text-[17px] font-bold text-ink">Needs work</h3>
			{#if weak.length}<button type="button" class="cursor-pointer border-0 bg-transparent text-[13px] font-semibold text-muted hover:text-ink" onclick={() => practiseScope('meaning', 'weak')}>Drill these →</button>{/if}
		</div>
		{#if weak.length}
			<ul class="m-0 grid list-none grid-cols-1 gap-0.5 p-0">
				{#each weak as w (w!.s)}
					<li>
						<button type="button" onclick={() => playHskWord(w!.s, w!.p)} class="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-2 text-left hover:bg-sunk">
							<Hanzi s={w!.s} p={w!.p} class="min-w-14 shrink-0 text-[22px] font-semibold" />
							<span class="min-w-0 flex-1 leading-tight"><b class="block truncate text-[14px] text-ink">{w!.y}</b><span class="block truncate text-[13px] text-muted">{w!.m}</span></span>
							<span class="shrink-0 text-[12px] font-semibold whitespace-nowrap text-err-ink" title="Missed {cards[w!.s].x} times">{cards[w!.s].x}× missed</span>
							<Volume2 class="size-4 shrink-0 text-muted" />
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="flex items-center gap-3">
			<img src={castSrc('chen-jia-read')} alt="" class="h-24 w-auto" />
			<p class="m-0 text-[14.5px] text-muted">Words you miss show up here, ready to drill.</p>
		</div>
		{/if}
	</section>

	{#if topic}
		<section class="{card} col-span-12">
			<WorkbookCard level={topic.level} topic={topic.name} />
		</section>
	{/if}
</div>
