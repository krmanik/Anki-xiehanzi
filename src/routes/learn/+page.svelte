<!--
  The Learn overview. One thing to do today, big and first: a single session
  of the due reviews and the day's new words. Everything else (the topic in
  progress, weak words, what comes next, the numbers) sits below it, quieter.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import Snowflake from '@lucide/svelte/icons/snowflake';
	import Check from '@lucide/svelte/icons/check';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { playHskWord } from '$lib/hskAudio';
	import {
		accuracy,
		bestStreak,
		dayKey,
		dueWithin,
		heatmap,
		nextTopic,
		REST_EVERY,
		streakInfo,
		todayPlan,
		topicStats,
		topicStatus,
		weakWords,
		weekDays
	} from '$lib/learn/progress';
	import { isLearned, isMastered } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import { nextStep, practiseScope, practiseToday, practiseTopic } from '$lib/learn/session.svelte';
	import { topicKey, type Topic } from '$lib/learn/types';
	import { buttonClass } from '$lib/ui/styles';
	import { castSrc, landSrc, topicIconSrc } from '$lib/learn/art';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';
	import WorkbookCard from '$lib/components/learn/WorkbookCard.svelte';
	import LearnSettings from '$lib/components/learn/LearnSettings.svelte';
	import Settings from '@lucide/svelte/icons/settings-2';
	import { ICON_BUTTON } from '$lib/ui/styles';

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
	const chapter = $derived(topic ? path.chapter(topic.level) : undefined);
	const tStats = $derived(topic ? topicStats(topic.words, cards) : null);
	const tStatus = $derived(topic && tStats ? topicStatus(tStats, d.checks[topicKey(topic)]) : 'new');

	const plan = $derived(todayPlan(cards, topic?.words ?? [], now, d.started?.[today] ?? 0, d.prefs.newPerDay));
	const todo = $derived(plan.reviews.length + plan.fresh.length);
	/** After today's session: the next thing worth doing, offered but never pushed. */
	const extra = $derived(todo === 0 && topic ? nextStep('learn', topic) : null);

	const learnedN = $derived(Object.values(cards).filter(isLearned).length);
	const masteredN = $derived(Object.values(cards).filter(isMastered).length);
	const pathTotal = $derived(path.chapters?.reduce((n, c) => n + c.topics.reduce((m, t) => m + t.words.length, 0), 0) ?? 0);
	const acc = $derived(accuracy(cards));
	const doneToday = $derived(d.hist[today] ?? 0);
	const goalShare = $derived(Math.min(1, doneToday / d.goal));
	const run = $derived(streakInfo(d.hist, today));
	const best = $derived(Math.max(run.days, bestStreak(d.hist)));
	const week = $derived(weekDays(today));
	const tomorrow = $derived(dueWithin(cards, now, 1) - plan.reviews.length - plan.later);
	const cells = $derived(heatmap(d.hist, today, 26));
	const weak = $derived(weakWords(cards, 5).map((s) => path.word(s)).filter((w) => !!w));
	const fresh = $derived(learnedN === 0);

	/** Up next: the topic in progress and the five after it, in this chapter. */
	const upNext = $derived(chapter && topic ? chapter.topics.slice(topic.index, topic.index + 6) : []);

	const hour = new Date().getHours();
	const greeting = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	const RING = 2 * Math.PI * 44;
	const HEAT = ['bg-line/70', 'bg-ok/30', 'bg-ok/55', 'bg-ok/80', 'bg-ok'];

	const headline = $derived.by(() => {
		const r = plan.reviews.length;
		const n = plan.fresh.length;
		if (fresh) return `Your first ${n} words`;
		if (!todo) return 'All done for today';
		if (r && n) return `${r} review${r === 1 ? '' : 's'} and ${n} new word${n === 1 ? '' : 's'}`;
		if (r) return `${r} review${r === 1 ? '' : 's'}`;
		return `${n} new word${n === 1 ? '' : 's'}`;
	});

	let settingsOpen = $state(false);
	const card = 'rounded-panel bg-surface shadow-object';
	const eyebrow = 'text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase';
</script>

<svelte:head><title>Learn Chinese · HSK path · Anki-xiehanzi</title></svelte:head>

<header class="mb-4 flex items-end justify-between gap-3">
	<div>
		<div class="text-sm text-muted">{new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
		<h1 class="m-0 text-[30px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[36px]">
			{fresh ? `Learn Chinese, ${d.prefs.newPerDay} words a day` : greeting}
		</h1>
	</div>
	<button type="button" class="{ICON_BUTTON} bg-surface shadow-object" aria-label="Settings" title="Settings" onclick={() => (settingsOpen = true)}><Settings class="size-5" /></button>
</header>

<div class="grid grid-cols-1 gap-3 sm:gap-4">
	<!-- today: the one thing to do -->
	<section class="{card} overflow-hidden">
		<div class="grid items-center gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
			<div class="min-w-0">
				<div class={eyebrow}>Today{#if plan.minutes} · about {plan.minutes} min{/if}</div>
				<h2 class="mt-2 mb-0 text-[28px] leading-[1.1] font-bold tracking-[-0.035em] text-ink sm:text-[40px]">{headline}</h2>
				{#if fresh}
					<p class="mt-2 mb-0 text-[15.5px] text-muted">Free, no account. Progress stays in this browser.</p>
				{:else if !todo}
					<p class="mt-2 mb-0 text-[15.5px] text-muted">
						{tomorrow > 0 ? `${tomorrow} review${tomorrow === 1 ? '' : 's'} tomorrow.` : 'Nothing due tomorrow yet.'} Come back then, or keep going.
					</p>
				{:else if plan.paused || plan.later}
					<p class="mt-2 mb-0 text-[15.5px] text-muted">
						{#if plan.paused}Reviews first today: new words wait until the pile is smaller.{:else}{plan.later} more wait for tomorrow, so today stays short.{/if}
					</p>
				{/if}

				{#if todo && plan.fresh.length}
					<div class="mt-4 flex flex-wrap gap-1.5" aria-label="New words today">
						{#each plan.fresh as w (w.s)}
							<button
								type="button"
								onclick={() => playHskWord(w.s, w.p)}
								class="grid h-12 min-w-12 cursor-pointer place-items-center rounded-xl border-0 bg-sunk px-2 text-[22px] font-semibold transition-transform active:scale-95"
								aria-label="Play {w.s}"><Hanzi s={w.s} p={w.p} /></button
							>
						{/each}
					</div>
				{/if}

				<div class="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
					{#if todo}
						<button type="button" class="{buttonClass('primary', 'lg')} sm:min-w-56" onclick={() => practiseToday(topic)}>
							{fresh ? 'Start' : 'Start today'}<ArrowRight class="size-[18px]" />
						</button>
					{:else if extra}
						<button type="button" class={buttonClass('primary', 'lg')} onclick={() => extra.run()}>{extra.label}<ArrowRight class="size-[18px]" /></button>
					{/if}
					{#if !fresh}
						<a href="{base}/learn/practice" class={buttonClass('ghost', 'lg')}>Choose what to practise</a>
					{/if}
				</div>
			</div>

			{#if fresh}
				<img src={castSrc('teacher-lin-wave')} alt="" class="mx-auto hidden h-44 w-auto sm:block" />
			{:else if !todo}
				<img src={castSrc('anna-cheer')} alt="" class="mx-auto hidden h-40 w-auto sm:block" />
			{:else}
				<div class="relative mx-auto hidden size-[112px] place-items-center sm:grid" aria-label="{doneToday} of {d.goal} answers today">
					<svg class="absolute inset-0 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
						<circle cx="56" cy="56" r="44" fill="none" stroke="var(--xhz-line)" stroke-width="9" />
						<circle
							cx="56" cy="56" r="44" fill="none" stroke="var(--xhz-ok)" stroke-width="9" stroke-linecap="round"
							stroke-dasharray={RING} stroke-dashoffset={RING * (1 - goalShare)} class="transition-[stroke-dashoffset] duration-700 ease-spring"
						/>
					</svg>
					<div class="text-center">
						<b class="block text-[28px] leading-none font-extrabold tracking-[-0.04em] text-ink tabular-nums">{doneToday}</b>
						<span class="text-xs text-muted">of {d.goal}</span>
					</div>
				</div>
			{/if}
		</div>

		{#if !fresh}
			<!-- this week, habit-tracker style: one dot a day -->
			<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line/70 bg-sunk/40 px-5 py-4 sm:px-8">
				<ol class="m-0 flex list-none gap-1.5 p-0 sm:gap-2" aria-label="This week">
					{#each week as day (day)}
						{@const did = (d.hist[day] ?? 0) > 0}
						{@const rested = run.rested.includes(day)}
						{@const isToday = day === today}
						{@const future = day > today}
						<li class="grid justify-items-center gap-1">
							<span class="text-[11px] font-semibold {isToday ? 'text-ink' : 'text-muted'}">{new Date(day + 'T12:00').toLocaleDateString('en', { weekday: 'narrow' })}</span>
							<span
								class="grid size-8 place-items-center rounded-full sm:size-9 {did
									? 'bg-ok text-white'
									: rested
										? 'bg-surface text-tone-4 ring-1 ring-line'
										: isToday
											? 'bg-surface ring-2 ring-ink/40'
											: future
												? 'bg-transparent ring-1 ring-line'
												: 'bg-line/60'}"
								title={did ? `${day}: ${d.hist[day]} answers` : rested ? `${day}: rest day` : day}
							>
								{#if did}<Check class="size-4" strokeWidth={3} />{:else if rested}<Snowflake class="size-4" />{/if}
							</span>
						</li>
					{/each}
				</ol>
				<div class="text-[14px] leading-snug text-muted">
					<b class="text-ink">{run.days} day{run.days === 1 ? '' : 's'} in a row</b>
					<span class="block">
						{#if run.rest}<Snowflake class="inline size-3.5 align-[-2px] text-tone-4" /> {run.rest} rest day{run.rest === 1 ? '' : 's'} saved{:else}A rest day every {REST_EVERY} days studied{/if}
					</span>
				</div>
			</div>
		{/if}
	</section>

	<!-- the topic in progress + weak words -->
	{#if topic && tStats && !fresh}
		<div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
			<a href="{base}/learn/{topic.level}/{topic.index + 1}" class="{card} group flex flex-col overflow-hidden no-underline lg:col-span-7">
				<img src={landSrc(topic.level)} alt="" class="h-16 w-full object-cover object-bottom sm:h-20 dark:brightness-[.78] dark:saturate-[.85]" />
				<div class="flex items-center gap-4 p-5 sm:p-6">
					{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="size-14 shrink-0 rounded-xl bg-sunk p-1 transition-transform duration-300 ease-spring group-hover:scale-105 dark:bg-[#d4d4d4]" />{/if}
					<div class="min-w-0 flex-1">
						<div class={eyebrow}>HSK {topic.level} · Topic {topic.index + 1} of {chapter?.topics.length}</div>
						<b class="mt-0.5 block truncate text-[20px] font-bold tracking-[-0.02em] text-ink">{topic.name}</b>
						<span class="mt-2 block h-1.5 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{(tStats.learned / tStats.total) * 100}%"></span></span>
						<span class="mt-1 block text-[13px] text-muted">{tStats.learned} of {tStats.total} words{#if tStatus === 'ready'} · check ready{/if}</span>
					</div>
					<ArrowRight class="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
				</div>
				<!-- the topic's words: started ones in ink, the rest still faint -->
				<p class="m-0 mt-auto flex flex-wrap gap-x-2.5 gap-y-1 px-5 pb-5 font-zh text-[19px] leading-snug sm:px-6 sm:pb-6" lang="zh-CN" aria-label="Words in this topic">
					{#each topic.words as w (w.s)}<span class={isLearned(cards[w.s]) ? 'text-ink' : 'text-muted/45'}>{w.s}</span>{/each}
				</p>
			</a>

			<section class="{card} p-5 sm:p-6 lg:col-span-5">
				<div class="mb-2 flex items-center justify-between">
					<h3 class="m-0 text-[17px] font-bold text-ink">Needs work</h3>
					{#if weak.length}<button type="button" class="cursor-pointer border-0 bg-transparent text-[13px] font-semibold text-muted hover:text-ink" onclick={() => practiseScope('meaning', 'weak')}>Drill these →</button>{/if}
				</div>
				{#if weak.length}
					<ul class="m-0 grid list-none grid-cols-1 p-0">
						{#each weak as w (w!.s)}
							<li>
								<button type="button" onclick={() => playHskWord(w!.s, w!.p)} class="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-1.5 text-left hover:bg-sunk">
									<Hanzi s={w!.s} p={w!.p} class="min-w-14 shrink-0 text-[22px] font-semibold" />
									<span class="min-w-0 flex-1 truncate text-[14px] text-muted"><b class="font-semibold text-ink">{w!.y}</b> · {w!.m}</span>
									<Volume2 class="size-4 shrink-0 text-muted" />
								</button>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="flex items-center gap-3">
						<img src={castSrc('chen-jia-read')} alt="" class="h-20 w-auto" />
						<p class="m-0 text-[14.5px] text-muted">Words you miss land here.</p>
					</div>
				{/if}
			</section>
		</div>
	{/if}

	<!-- up next -->
	{#if upNext.length && chapter}
		<section class="{card} p-5 sm:p-6">
			<div class="mb-4 flex items-center justify-between gap-3">
				<h3 class="m-0 text-[17px] font-bold text-ink">Up next<span class="font-medium text-muted"> · HSK {chapter.level}</span></h3>
				<a href="{base}/learn/{chapter.level}" class="text-[13px] font-semibold text-muted no-underline hover:text-ink">All {chapter.topics.length} topics →</a>
			</div>
			<ol class="-mx-5 m-0 flex list-none gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
				{#each upNext as t, k (t.index)}
					{@const st = topicStats(t.words, cards)}
					<li class="w-[132px] shrink-0 sm:w-auto">
						<a
							href="{base}/learn/{t.level}/{t.index + 1}"
							class="group flex h-full flex-col rounded-card p-3.5 no-underline transition-transform duration-300 ease-spring hover:-translate-y-0.5 {k === 0 ? '-translate-y-1 bg-surface shadow-raised dark:bg-line' : 'bg-sunk'}"
						>
							<span class="grid h-20 place-items-center">
								{#if t.icon}<img src={topicIconSrc(t.icon)} alt="" loading="lazy" class="size-16 transition-transform duration-300 ease-spring group-hover:scale-110" />{/if}
							</span>
							<span class="mt-2 text-[11px] font-semibold {k === 0 ? 'text-ok-ink' : 'text-muted'}">{k === 0 ? 'Now' : `Topic ${t.index + 1}`}</span>
							<b class="mb-2 text-[14.5px] leading-snug font-semibold text-ink">{t.name}</b>
							<span class="mt-auto block h-1 overflow-hidden rounded-full bg-line {k === 0 ? 'dark:bg-ground/70' : ''}"><span class="block h-full rounded-full bg-ok" style="width:{(st.learned / st.total) * 100}%"></span></span>
						</a>
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	<!-- practice modes -->
	{#if !fresh && topic}
		<section class="{card} p-5 sm:p-6">
			<div class="mb-4 flex items-center justify-between">
				<h3 class="m-0 text-[17px] font-bold text-ink">Practise<span class="font-medium text-muted"> · {topic.name}</span></h3>
				<a href="{base}/learn/practice" class="text-[13px] font-semibold text-muted no-underline hover:text-ink">Other words →</a>
			</div>
			<ModeGrid compact onpick={(m) => practiseTopic(m, topic)} />
		</section>
	{/if}

	<!-- progress: one quiet strip -->
	{#if !fresh}
		<section class="{card} px-5 py-5 sm:px-6">
			<div class="flex flex-wrap items-center gap-x-10 gap-y-5">
				<dl class="m-0 grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:gap-8">
					{#each [
						['Words learned', learnedN.toLocaleString(), `of ${pathTotal.toLocaleString()}`],
						['Mastered', masteredN.toLocaleString(), ''],
						['Accuracy', acc === null ? '–' : `${acc}%`, ''],
						['Best run', `${best}d`, '']
					] as [label, value, note] (label)}
						<div>
							<dt class="text-[12.5px] whitespace-nowrap text-muted">{label}</dt>
							<dd class="m-0 text-[24px] leading-tight font-extrabold tracking-[-0.03em] text-ink tabular-nums">{value}{#if note}<span class="ml-1 text-[13px] font-medium tracking-normal text-muted">{note}</span>{/if}</dd>
						</div>
					{/each}
				</dl>
				<div class="ml-auto grid grid-flow-col grid-rows-7 gap-[3px] max-sm:w-full max-sm:overflow-hidden" role="img" aria-label="Answers per day, last 26 weeks">
					{#each cells as c (c.key)}
						<i class="size-[10px] rounded-[2.5px] {c.future ? 'invisible' : HEAT[c.level]} {c.key === today ? 'ring-1 ring-ink/35' : ''}" title="{c.key}: {c.count}"></i>
					{/each}
				</div>
			</div>
		</section>
	{/if}

	{#if topic}
		<section class="{card} p-5 sm:p-6">
			<WorkbookCard level={topic.level} topic={topic.name} />
		</section>
	{/if}
</div>

{#if settingsOpen}<LearnSettings onclose={() => (settingsOpen = false)} />{/if}
