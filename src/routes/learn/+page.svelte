<!--
  The Learn overview. One thing to do today, big and first: a single session
  of the due reviews and the day's new words, with Teacher Lin saying what it
  is. Once the day is done that card shrinks to one row and the topic to
  continue carries the next step, so every action is offered once. The streak
  and the day's goal sit by the greeting; the card's foot shows three days
  back, today and three days ahead (reviews due), the way a review forecast does.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import Snowflake from '@lucide/svelte/icons/snowflake';
	import Check from '@lucide/svelte/icons/check';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Flame from '@lucide/svelte/icons/flame';
	import { playHskWord } from '$lib/hskAudio';
	import {
		accuracy,
		dayKey,
		dueByDay,
		shiftDay,
		nextTopic,
		REST_EVERY,
		streakInfo,
		todayPlan,
		topicStats,
		topicStatus,
		weakWords
	} from '$lib/learn/progress';
	import { isLearned, MAX_BOX } from '$lib/learn/srs';
	import { SESSION_SIZE } from '$lib/learn/quiz';
	import { path, progress } from '$lib/learn/store.svelte';
	import { nextStep, practiseScope, practiseToday } from '$lib/learn/session.svelte';
	import { topicKey, type Topic } from '$lib/learn/types';
	import { buttonClass, LEARN_CARD, LEARN_CARD_LINK, LEARN_TILE } from '$lib/ui/styles';
	import { landSrc, topicIconSrc, type CastPose } from '$lib/learn/art';
	import Cast from '$lib/components/learn/Cast.svelte';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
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
	const acc = $derived(accuracy(cards));
	const doneToday = $derived(d.hist[today] ?? 0);
	const run = $derived(streakInfo(d.hist, today));
	/** Reviews falling due on each of the next three days; tomorrow also gets what today's cap left over. */
	const ahead = $derived(dueByDay(cards, today, 3).map((n, k) => (k === 0 ? n + plan.later : n)));
	const tomorrow = $derived(ahead[0]);
	/** Three days back, today, three ahead. */
	const strip = $derived([3, 2, 1, 0, -1, -2, -3].map((k) => ({ key: shiftDay(today, k), k })));
	const weakAll = $derived(weakWords(cards));
	const weak = $derived(weakAll.slice(0, 5).map((s) => ({ w: path.word(s), c: cards[s] })).filter((x) => !!x.w));
	const fresh = $derived(learnedN === 0);
	const done = $derived(!fresh && todo === 0);
	const goal = $derived(d.goal);
	const goalShare = $derived(goal ? Math.min(1, doneToday / goal) : 0);
	const goalTimes = $derived(goal ? Math.floor(doneToday / goal) : 0);
	const dayLetter = (key: string) => new Date(key + 'T12:00').toLocaleDateString('en', { weekday: 'narrow' });

	/** The next few topics of this chapter, shown small under the one to continue. */
	const then = $derived(chapter && topic ? chapter.topics.slice(topic.index + 1, topic.index + 5) : []);

	const hour = new Date().getHours();
	const greeting = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

	const headline = $derived.by(() => {
		const r = plan.reviews.length;
		const n = plan.fresh.length;
		if (fresh) return `Your first ${n} words`;
		if (!todo) return 'All done for today';
		if (r && n) return `${r} review${r === 1 ? '' : 's'} and ${n} new word${n === 1 ? '' : 's'}`;
		if (r) return `${r} review${r === 1 ? '' : 's'}`;
		return `${n} new word${n === 1 ? '' : 's'}`;
	});

	/** What Teacher Lin says over today's card: one short line, never a paragraph. Her mood follows the day. */
	const lin = $derived.by((): { pose: CastPose; says: string } => {
		const r = plan.reviews.length;
		const n = plan.fresh.length;
		if (fresh) return { pose: 'teacher-lin-wave', says: "Hi, I'm Teacher Lin. 你好!" };
		if (!todo) return { pose: doneToday ? 'teacher-lin-cheer' : 'teacher-lin-wave', says: '' };
		// evening, nothing done yet, a run to keep: say so (a rest day saved covers it, so stay calm then)
		if (hour >= 18 && !doneToday && run.days > 1 && !run.rest) return { pose: 'teacher-lin-point', says: `${run.days} days in a row. Keep it going tonight!` };
		if (plan.paused) return { pose: 'teacher-lin-point', says: 'Reviews first today. New words can wait.' };
		if (r && n) return { pose: 'teacher-lin-point', says: 'Reviews first, then the new words.' };
		if (r) return { pose: 'teacher-lin-point', says: 'Just reviews today. A quick one.' };
		return { pose: 'teacher-lin-point', says: 'New words today. Tap one to hear it.' };
	});

	/** The done row: what today came to, and what tomorrow holds. */
	const doneTitle = $derived(!doneToday ? 'Nothing due today' : goalTimes >= 2 ? `${goalTimes}× your goal today` : 'All done for today');
	const doneLine = $derived(
		[doneToday ? `${doneToday} cards today` : '', tomorrow ? `${tomorrow} review${tomorrow === 1 ? '' : 's'} tomorrow` : 'nothing due tomorrow'].filter(Boolean).join(' · ')
	);
	/** A weak-words drill asks one session's worth (`SESSION_SIZE.meaning`), about 8 s a word. */
	const drillN = $derived(Math.min(weakAll.length, SESSION_SIZE.meaning));
	const drillMin = $derived(Math.max(1, Math.round((drillN * 8) / 60)));

	let settingsOpen = $state(false);
	const eyebrow = 'text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase';
</script>

<svelte:head><title>Learn Chinese · HSK path · Anki-xiehanzi</title></svelte:head>

<header class="mb-4 flex flex-wrap items-end justify-between gap-3">
	<div class="min-w-0">
		<div class="text-sm text-muted">{new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
		<h1 class="m-0 text-[30px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[36px]">
			{fresh ? 'Learn Chinese' : greeting}
		</h1>
	</div>
	<div class="ml-auto flex shrink-0 items-center gap-2">
		{#if !fresh}
			<!-- the streak: gold once today counts, grey until then -->
			<span
				class="flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[15px] font-bold text-ink tabular-nums shadow-object"
				title="{run.days} day{run.days === 1 ? '' : 's'} in a row · every {REST_EVERY} days studied earn a rest day{run.rest ? ` · ${run.rest} saved` : ''}"
				aria-label="{run.days} day streak"
			>
				<Flame class="size-[18px] {doneToday ? 'fill-gold text-gold' : 'text-muted'}" />{run.days}
				{#if run.rest}<Snowflake class="ml-1 size-4 text-tone-4" />{run.rest}{/if}
			</span>
			<!-- today's goal: a ring that fills, then a check, then "2×" -->
			<span
				class="flex h-10 items-center gap-2 rounded-full border border-line bg-surface pr-3 pl-1 text-[14px] font-semibold text-ink tabular-nums shadow-object"
				title="{doneToday} of {goal} cards today"
				aria-label="{doneToday} of {goal} cards today"
			>
				<span class="relative grid size-8 place-items-center">
					<svg viewBox="0 0 32 32" class="absolute inset-0 size-8 -rotate-90" aria-hidden="true">
						<circle cx="16" cy="16" r="13" fill="none" stroke="var(--xhz-line)" stroke-width="4" />
						<circle cx="16" cy="16" r="13" fill="none" stroke="var(--xhz-ok)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="{goalShare * 100} 100" class="transition-[stroke-dasharray] duration-700 ease-spring" />
					</svg>
					{#if goalTimes >= 2}<span class="relative text-[10px] font-bold text-ok-ink">{goalTimes}×</span>{:else if goalTimes === 1}<Check class="relative size-3.5 text-ok-ink" strokeWidth={3.5} />{/if}
				</span>
				{goalTimes ? doneToday : `${doneToday}/${goal}`}<span class="hidden font-medium text-muted sm:inline">cards</span>
			</span>
		{/if}
		<button type="button" class="{ICON_BUTTON} border border-line bg-surface shadow-object" aria-label="Settings" title="Settings" onclick={() => (settingsOpen = true)}><Settings class="size-5" /></button>
	</div>
</header>

<div class="grid grid-cols-1 gap-3 sm:gap-4">
	<!-- today: the one thing to do, and Teacher Lin saying what it is -->
	<section class={LEARN_CARD}>
		{#if done}
			<!-- the day is done: one row, the next step moves to the topic card below -->
			<!-- phones: Lin, then the title with the drill under it; wider: one row -->
			<div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 px-5 pt-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 sm:px-8">
				<Cast pose={lin.pose} class="row-span-2 h-24 shrink-0 self-end sm:row-span-1 sm:h-28" />
				<div class="min-w-0 self-center pb-3 sm:pb-4">
					<h2 class="m-0 text-[24px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[28px]">{doneTitle}</h2>
					<p class="mt-1 mb-0 text-[14.5px] text-muted">{doneLine}</p>
				</div>
				{#if weakAll.length}
					<button type="button" class="{buttonClass('soft', 'md')} mb-4 justify-self-start sm:self-center" onclick={() => practiseScope('meaning', 'weak')}>
						Drill {drillN} shaky word{drillN === 1 ? '' : 's'}<span class="hidden font-medium text-muted sm:inline">· {drillMin} min</span>
					</button>
				{/if}
			</div>
		{:else}
			<div class="grid sm:grid-cols-[minmax(0,1fr)_auto]">
				<div class="min-w-0 self-center p-5 sm:p-8">
					<!-- phones: Lin small, beside her line (the tall Lin column is desktop only) -->
					<div class="mb-4 flex items-end gap-2 sm:hidden" aria-live="polite">
						<Cast pose={lin.pose} class="h-20 shrink-0" />
						<p class="relative m-0 mb-6 rounded-card border border-line bg-surface px-3 py-2 text-[14px] leading-snug font-medium text-ink shadow-object">
							{lin.says}<span class="absolute top-1/2 -left-[7px] size-3 -translate-y-1/2 rotate-45 border-b border-l border-line bg-surface" aria-hidden="true"></span>
						</p>
					</div>
					<div class={eyebrow}>Today{#if plan.minutes}<span class="mx-1">·</span>about {plan.minutes} min{/if}</div>
					<h2 class="mt-2 mb-0 text-[28px] leading-[1.08] font-bold tracking-[-0.035em] text-ink sm:text-[40px]">{headline}</h2>
					{#if fresh}
						<p class="mt-2 mb-0 text-[15.5px] text-muted">Free, no account. Progress stays in this browser.</p>
					{/if}

					{#if plan.fresh.length}
						<div class="mt-5 flex flex-wrap gap-1.5" aria-label="New words today">
							{#each plan.fresh as w (w.s)}
								<button type="button" onclick={() => playHskWord(w.s, w.p)} class="{LEARN_TILE} grid h-12 min-w-12 place-items-center px-2 text-[22px] font-semibold" aria-label="Play {w.s}"
									><Hanzi s={w.s} p={w.p} /></button
								>
							{/each}
						</div>
					{/if}

					<div class="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
						{#if todo}
							<button type="button" class="{buttonClass('primary', 'lg')} sm:min-w-52" onclick={() => practiseToday(topic)}>
								{fresh ? 'Start' : 'Start today'}<ArrowRight class="size-[18px]" />
							</button>
						{/if}
						{#if fresh}
							<a href="{base}/learn/tests/level" class={buttonClass('ghost', 'lg')}>Find my level</a>
						{:else}
							<a href="{base}/learn/practice" class={buttonClass('ghost', 'lg')}>Other practice</a>
						{/if}
					</div>
				</div>
				<!-- Teacher Lin, standing on the strip, with one line to say -->
				<div class="hidden w-[220px] flex-col items-center gap-3 self-end pt-6 pr-6 sm:flex">
					<p class="relative m-0 rounded-card border border-line bg-surface px-4 py-2.5 text-center text-[14.5px] leading-snug font-medium text-ink shadow-object">
						{lin.says}<span class="absolute -bottom-[7px] left-1/2 size-3.5 -translate-x-1/2 rotate-[-45deg] border-b border-l border-line bg-surface" aria-hidden="true"></span>
					</p>
					<Cast pose={lin.pose} class="h-[210px]" />
				</div>
			</div>
		{/if}

		{#if !fresh}
			<!-- three days back, today, three ahead: done days ticked, coming days with the reviews they hold -->
			<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line px-5 py-3.5 sm:px-8">
				<ol class="m-0 flex list-none gap-1.5 p-0" aria-label="Three days back, today, three days ahead">
					{#each strip as { key, k } (key)}
						{@const did = (d.hist[key] ?? 0) > 0}
						{@const rested = run.rested.includes(key)}
						{@const due = k < 0 ? ahead[-k - 1] : 0}
						<li class="flex flex-col items-center gap-1">
							<span class="text-[10.5px] font-semibold {k === 0 ? 'text-ink' : 'text-muted'}">{k === 0 ? 'Today' : dayLetter(key)}</span>
							<span
								class="grid size-8 place-items-center rounded-full text-[12px] font-bold tabular-nums {did
									? 'bg-ok text-white'
									: rested
										? 'bg-surface text-tone-4 ring-1 ring-line'
										: k === 0
											? 'border-2 border-dashed border-ink/40 text-ink'
											: k > 0
												? 'bg-sunk'
												: due
													? 'text-ink ring-1 ring-line'
													: 'ring-1 ring-line/70'}"
								title={did ? `${key}: ${d.hist[key]} cards` : rested ? `${key}: rest day` : k > 0 ? `${key}: missed` : k === 0 ? `${key}: today` : `${key}: ${due} review${due === 1 ? '' : 's'} due`}
							>
								{#if did}<Check class="size-4" strokeWidth={3} />{:else if rested}<Snowflake class="size-4" />{:else if k < 0 && due}{due}{/if}
							</span>
						</li>
					{/each}
				</ol>
				<dl class="m-0 ml-auto flex gap-6">
					{#each [[learnedN.toLocaleString(), 'words learned'], [acc === null ? '–' : `${acc}%`, 'accuracy']] as [value, label] (label)}
						<div class="text-[13px] text-muted">
							<dd class="m-0 text-[16px] font-bold tracking-[-0.02em] text-ink tabular-nums">{value}</dd>
							<dt>{label}</dt>
						</div>
					{/each}
				</dl>
			</div>
		{/if}
	</section>

	<!-- the topic to continue + weak words -->
	{#if topic && tStats && !fresh}
		<div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
			<!-- the whole card opens the topic (a stretched link); once the day is done it also carries the next step -->
			<div class="{LEARN_CARD_LINK} group relative flex flex-col overflow-hidden lg:col-span-7">
				<span class="relative block">
					<img src={landSrc(topic.level)} alt="" class="block h-24 w-full object-cover object-bottom dark:brightness-[.78] dark:saturate-[.85]" />
					{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="absolute -bottom-7 left-5 size-16 rounded-xl bg-surface p-1.5 shadow-object transition-transform duration-300 ease-spring group-hover:scale-105 sm:left-6 dark:bg-[#d4d4d4]" />{/if}
				</span>
				<div class="px-5 pt-10 pb-5 sm:px-6">
					<span class="{eyebrow} block">Continue · HSK {topic.level} · topic {topic.index + 1} of {chapter?.topics.length}</span>
					<a href="{base}/learn/{topic.level}/{topic.index + 1}" class="mt-1 block truncate text-[21px] font-bold tracking-[-0.02em] text-ink no-underline after:absolute after:inset-0 after:content-['']">{topic.name}</a>
					<span class="mt-3 block h-2 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{(tStats.learned / tStats.total) * 100}%"></span></span>
					<span class="mt-1.5 block text-[13px] text-muted">{tStats.learned} of {tStats.total} words{#if tStatus === 'ready' && !(done && extra)}<span class="mx-1">·</span>check ready{/if}</span>
					<!-- the topic's words: started ones in ink, the rest still faint -->
					<span class="mt-4 flex flex-wrap gap-x-2.5 gap-y-1 font-zh text-[19px] leading-snug" lang="zh-CN" aria-label="Words in this topic">
						{#each topic.words as w (w.s)}<span class={isLearned(cards[w.s]) ? 'text-ok-ink underline decoration-ok decoration-2 underline-offset-4' : 'text-muted'}>{w.s}</span>{/each}
					</span>
					{#if done && extra}
						<button type="button" class="{buttonClass('primary', 'lg')} relative z-10 mt-5 w-full sm:w-auto sm:min-w-52" onclick={() => extra.run()}>{extra.label}<ArrowRight class="size-[18px]" /></button>
					{/if}
				</div>
				{#if then.length}
					<span class="mx-5 mt-auto flex items-center gap-2 border-t border-line py-3.5 sm:mx-6">
						<span class="{eyebrow} mr-1">Then</span>
						{#each then as t (t.index)}
							{#if t.icon}<img src={topicIconSrc(t.icon)} alt={t.name} title={t.name} loading="lazy" class="size-9 rounded-lg bg-sunk p-0.5 dark:bg-[#d4d4d4]" />{/if}
						{/each}
						<ArrowRight class="ml-auto size-5 text-muted transition-transform group-hover:translate-x-0.5" />
					</span>
				{/if}
			</div>

			<section class="{LEARN_CARD} p-5 sm:p-6 lg:col-span-5">
				<div class="mb-2 flex items-center justify-between">
					<h3 class="m-0 text-[17px] font-bold text-ink">Needs work</h3>
					<!-- once the day is done the drill is offered in the card above, not twice -->
					{#if weak.length && !done}<button type="button" class="cursor-pointer border-0 bg-transparent text-[13px] font-semibold text-muted hover:text-ink" onclick={() => practiseScope('meaning', 'weak')}>Drill these →</button>{/if}
				</div>
				{#if weak.length}
					<ul class="m-0 grid list-none grid-cols-1 p-0">
						{#each weak as { w, c } (w!.s)}
							<li>
								<button type="button" onclick={() => playHskWord(w!.s, w!.p)} class="group/w flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1.5 text-left">
									<Hanzi s={w!.s} p={w!.p} class="min-w-14 shrink-0 text-[22px] font-semibold" />
									<span class="min-w-0 flex-1 truncate text-[14px] text-muted"><b class="font-semibold text-ink">{w!.y}</b> · {w!.m}</span>
									<!-- strength 0–5: how well it is held, so the list says why it is here -->
									<span class="flex shrink-0 items-end gap-[2px]" title="Missed {c.x} time{c.x === 1 ? '' : 's'} · strength {c.b} of {MAX_BOX}" aria-label="Strength {c.b} of {MAX_BOX}, missed {c.x} times">
										{#each Array.from({ length: MAX_BOX }, (_, i) => i) as i (i)}<span class="w-[3px] rounded-full {i < c.b ? 'bg-ink/70' : 'bg-line'}" style="height:{6 + i * 2}px"></span>{/each}
									</span>
									<Volume2 class="size-4 shrink-0 text-muted transition-colors group-hover/w:text-ink" />
								</button>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="flex items-center gap-4">
						<Cast pose="chen-jia-read" class="h-24" />
						<p class="m-0 text-[14.5px] text-muted">Words you miss land here.</p>
					</div>
				{/if}
			</section>
		</div>
	{/if}

</div>

{#if settingsOpen}<LearnSettings onclose={() => (settingsOpen = false)} />{/if}
