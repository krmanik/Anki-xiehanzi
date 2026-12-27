<!--
  The Learn overview. One thing to do today, big and first: a single session
  of the due reviews and the day's new words, beside its picture. Once the day is done that card shrinks to one row and the topic to
  continue carries the next step, so every action is offered once. The streak
  and the day's goal sit by the greeting; the card's foot shows three days
  back, today and three days ahead (reviews due), the way a review forecast does.
-->
<script lang="ts">
	import CardArt from '$lib/components/scene/CardArt.svelte';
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
	import { topicIconSrc } from '$lib/learn/art';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import LearnSettings from '$lib/components/learn/LearnSettings.svelte';
	import Settings from '@lucide/svelte/icons/settings-2';
	import { ICON_BUTTON } from '$lib/ui/styles';
	import { dateLocale, msg, tr, trn } from '$lib/tr';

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
	const dayLetter = (key: string) => new Date(key + 'T12:00').toLocaleDateString(dateLocale() ?? 'en', { weekday: 'narrow' });

	/** The next few topics of this chapter, shown small under the one to continue. */
	const then = $derived(chapter && topic ? chapter.topics.slice(topic.index + 1, topic.index + 5) : []);

	const hour = new Date().getHours();
	const greeting = hour < 5 ? msg('Good night') : hour < 12 ? msg('Good morning') : hour < 18 ? msg('Good afternoon') : msg('Good evening');

	const headline = $derived.by(() => {
		const r = plan.reviews.length;
		const n = plan.fresh.length;
		if (fresh) return trn(n, 'Your first {n} word', 'Your first {n} words');
		if (!todo) return tr('All done for today');
		if (r && n) return `${trn(r, '{n} review', '{n} reviews')} · ${trn(n, '{n} new word', '{n} new words')}`;
		if (r) return trn(r, '{n} review', '{n} reviews');
		return trn(n, '{n} new word', '{n} new words');
	});

	/** The done row: what today came to, and what tomorrow holds. */
	const doneTitle = $derived(!doneToday ? tr('Nothing due today') : goalTimes >= 2 ? tr('{n}× your goal today', { n: goalTimes }) : tr('All done for today'));
	const doneLine = $derived(
		[doneToday ? trn(doneToday, '{n} card today', '{n} cards today') : '', tomorrow ? trn(tomorrow, '{n} review tomorrow', '{n} reviews tomorrow') : tr('nothing due tomorrow')].filter(Boolean).join(' · ')
	);
	/** A weak-words drill asks one session's worth (`SESSION_SIZE.meaning`), about 8 s a word. */
	const drillN = $derived(Math.min(weakAll.length, SESSION_SIZE.meaning));
	const drillMin = $derived(Math.max(1, Math.round((drillN * 8) / 60)));

	let settingsOpen = $state(false);
	const eyebrow = 'text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase';
</script>

<header class="mb-4 flex flex-wrap items-end justify-between gap-3">
	<div class="min-w-0">
		<div class="text-sm text-muted">{new Date().toLocaleDateString(dateLocale() ?? 'en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
		<h1 class="m-0 text-[30px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[36px]">
			{fresh ? tr('Learn Chinese') : tr(greeting)}
		</h1>
	</div>
	<div class="ms-auto flex shrink-0 items-center gap-2">
		{#if !fresh}
			<!-- the streak: gold once today counts, grey until then -->
			<span
				class="flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[15px] font-bold text-ink tabular-nums shadow-object"
				title="{trn(run.days, '{n} day in a row', '{n} days in a row')} · {tr('Every {n} days earn a rest day.', { n: REST_EVERY })}{run.rest ? ` ${trn(run.rest, '{n} rest day saved', '{n} rest days saved')}` : ''}"
				aria-label={trn(run.days, '{n}-day streak', '{n}-day streak')}
			>
				<Flame class="size-[18px] {doneToday ? 'fill-gold text-gold' : 'text-muted'}" />{run.days}
				{#if run.rest}<Snowflake class="ms-1 size-4 text-tone-4" />{run.rest}{/if}
			</span>
			<!-- today's goal: a ring that fills, then a check, then "2×" -->
			<span
				class="flex h-10 items-center gap-2 rounded-full border border-line bg-surface pe-3 ps-1 text-[14px] font-semibold text-ink tabular-nums shadow-object"
				title={tr('{doneToday} of {goal} cards today', { doneToday, goal })}
				aria-label={tr('{doneToday} of {goal} cards today', { doneToday, goal })}
			>
				<span class="relative grid size-8 place-items-center">
					<svg viewBox="0 0 32 32" class="absolute inset-0 size-8 -rotate-90" aria-hidden="true">
						<circle cx="16" cy="16" r="13" fill="none" stroke="var(--xhz-line)" stroke-width="4" />
						<circle cx="16" cy="16" r="13" fill="none" stroke="var(--xhz-ok)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="{goalShare * 100} 100" class="transition-[stroke-dasharray] duration-700 ease-spring" />
					</svg>
					{#if goalTimes >= 2}<span class="relative text-[10px] font-bold text-ok-ink">{goalTimes}×</span>{:else if goalTimes === 1}<Check class="relative size-3.5 text-ok-ink" strokeWidth={3.5} />{/if}
				</span>
				{goalTimes ? doneToday : `${doneToday}/${goal}`}<span class="hidden font-medium text-muted sm:inline">{tr('cards')}</span>
			</span>
		{/if}
		<button type="button" class="{ICON_BUTTON} border border-line bg-surface shadow-object" aria-label={tr('Settings')} title={tr('Settings')} onclick={() => (settingsOpen = true)}><Settings class="size-5" /></button>
	</div>
</header>

<div class="grid grid-cols-1 gap-3 sm:gap-4">
	<!-- today: the one thing to do -->
	<section class="{LEARN_CARD} overflow-hidden">
		{#if done}
			<!-- the day is done: one row, the next step moves to the topic card below -->
			<div class="flex flex-wrap items-center gap-x-6 gap-y-4 px-5 pt-5 pb-5 sm:px-8">
				<div class="h-[84px] w-[128px] shrink-0 overflow-hidden rounded-2xl sm:h-[104px] sm:w-[160px]"><CardArt id="learn" /></div>
				<div class="min-w-0 flex-1">
					<h2 class="m-0 text-[24px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[28px]">{doneTitle}</h2>
					<p class="mt-1 mb-0 text-[14.5px] text-muted">{doneLine}</p>
				</div>
				{#if weakAll.length}
					<button type="button" class="{buttonClass('soft', 'md')} max-sm:w-full" onclick={() => practiseScope('meaning', 'weak')}>
						{trn(drillN, 'Drill {n} shaky word', 'Drill {n} shaky words')}<span class="hidden font-medium text-muted sm:inline">· {tr('{n} min', { n: drillMin })}</span>
					</button>
				{/if}
			</div>
		{:else}
			<div class="grid sm:grid-cols-[minmax(0,1fr)_300px]">
				<div class="min-w-0 self-center p-5 sm:p-8">
					<div class={eyebrow}>{tr('Today')}{#if plan.minutes}<span class="mx-1">·</span>{tr('about {n} min', { n: plan.minutes })}{/if}</div>
					<h2 class="mt-2 mb-0 text-[28px] leading-[1.08] font-bold tracking-[-0.035em] text-ink sm:text-[40px]">{headline}</h2>
					{#if fresh}
						<p class="mt-2 mb-0 text-[15.5px] text-muted">{tr('Free, no account. Progress stays in this browser.')}</p>
					{/if}

					{#if plan.fresh.length}
						<div class="mt-5 flex flex-wrap gap-1.5" aria-label={tr('New words today')}>
							{#each plan.fresh as w (w.s)}
								<button type="button" onclick={() => playHskWord(w.s, w.p)} class="{LEARN_TILE} grid h-12 min-w-12 place-items-center px-2 text-[22px] font-semibold" aria-label={tr('Play {s}', { s: w.s })}
									><Hanzi s={w.s} p={w.p} /></button
								>
							{/each}
						</div>
					{/if}

					<div class="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
						{#if todo}
							<button type="button" class="{buttonClass('primary', 'lg')} sm:min-w-52" onclick={() => practiseToday(topic)}>
								{fresh ? tr('Start') : tr('Start today')}<ArrowRight class="size-[18px]" />
							</button>
						{/if}
						{#if fresh}
							<a href="{base}/learn/tests/level" class={buttonClass('ghost', 'lg')}>{tr('Find my level')}</a>
						{:else}
							<a href="{base}/learn/practice" class={buttonClass('ghost', 'lg')}>{tr('Other practice')}</a>
						{/if}
					</div>
				</div>
				<!-- the picture: on top on phones, down the right side from sm -->
				<div class="relative h-[150px] overflow-hidden max-sm:order-first sm:h-full sm:min-h-[300px]">
					<CardArt id="learn" />
					<span class="absolute top-0 left-1/2 flex -translate-x-1/2 items-baseline gap-2 rounded-b-lg bg-fill px-4 pt-1 pb-1.5 text-white"><span class="font-zh text-[17px] font-bold" lang="zh-Hans">今天</span><span class="text-[14px] font-medium">jīntiān</span></span>
				</div>
			</div>
		{/if}

		{#if !fresh}
			<!-- three days back, today, three ahead: done days ticked, coming days with the reviews they hold -->
			<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line px-5 py-3.5 sm:px-8">
				<ol class="m-0 flex list-none gap-1.5 p-0" aria-label={tr('Three days back, today, three days ahead')}>
					{#each strip as { key, k } (key)}
						{@const did = (d.hist[key] ?? 0) > 0}
						{@const rested = run.rested.includes(key)}
						{@const due = k < 0 ? ahead[-k - 1] : 0}
						<li class="flex flex-col items-center gap-1">
							<span class="text-[10.5px] font-semibold {k === 0 ? 'text-ink' : 'text-muted'}">{k === 0 ? tr('Today') : dayLetter(key)}</span>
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
								title={`${key}: ${did ? trn(d.hist[key], '{n} card', '{n} cards') : rested ? tr('rest day') : k > 0 ? tr('missed^day') : k === 0 ? tr('today') : trn(due, '{n} review due', '{n} reviews due')}`}
							>
								{#if did}<Check class="size-4" strokeWidth={3} />{:else if rested}<Snowflake class="size-4" />{:else if k < 0 && due}{due}{/if}
							</span>
						</li>
					{/each}
				</ol>
				<dl class="m-0 ms-auto flex gap-6">
					{#each [[learnedN.toLocaleString(), tr('words learned')], [acc === null ? '–' : `${acc}%`, tr('accuracy')]] as [value, label] (label)}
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
				<div class="px-5 pt-5 pb-5 sm:px-6 sm:pt-6">
					{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="mb-3 size-16 rounded-2xl bg-sunk p-1.5 transition-transform duration-300 ease-spring group-hover:scale-105 dark:bg-[#d4d4d4]" />{/if}
					<span class="{eyebrow} block">{tr('Continue · HSK {level} · topic {n} of {n2}', { level: topic.level, n: topic.index + 1, n2: chapter?.topics.length })}</span>
					<a href="{base}/learn/{topic.level}/{topic.index + 1}" class="mt-1 line-clamp-2 text-[21px] font-bold tracking-[-0.02em] text-ink no-underline after:absolute after:inset-0 after:content-['']">{tr(topic.name)}</a>
					<span class="mt-3 block h-2 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{(tStats.learned / tStats.total) * 100}%"></span></span>
					<span class="mt-1.5 block text-[13px] text-muted">{trn(tStats.total, '{learned} of {n} word', '{learned} of {n} words', { learned: tStats.learned })}{#if tStatus === 'ready' && !(done && extra)}<span class="mx-1">·</span>{tr('check ready')}{/if}</span>
					<!-- the topic's words: started ones in ink, the rest still faint -->
					<span class="mt-4 flex flex-wrap gap-x-2.5 gap-y-1 font-zh text-[19px] leading-snug" lang="zh-CN" aria-label={tr('Words in this topic')}>
						{#each topic.words as w (w.s)}<span class={isLearned(cards[w.s]) ? 'text-ok-ink underline decoration-ok decoration-2 underline-offset-4' : 'text-muted'}>{w.s}</span>{/each}
					</span>
					{#if done && extra}
						<button type="button" class="{buttonClass('primary', 'lg')} relative z-10 mt-5 w-full sm:w-auto sm:min-w-52" onclick={() => extra.run()}>{tr(extra.label)}<ArrowRight class="size-[18px]" /></button>
					{/if}
				</div>
				{#if then.length}
					<span class="mx-5 mt-auto flex items-center gap-2 border-t border-line py-3.5 sm:mx-6">
						<span class="{eyebrow} me-1">{tr('Then')}</span>
						{#each then as t (t.index)}
							{#if t.icon}<img src={topicIconSrc(t.icon)} alt={tr(t.name)} title={tr(t.name)} loading="lazy" class="size-9 rounded-lg bg-sunk p-0.5 dark:bg-[#d4d4d4]" />{/if}
						{/each}
						<ArrowRight class="ms-auto size-5 text-muted transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
					</span>
				{/if}
			</div>

			<section class="{LEARN_CARD} p-5 sm:p-6 lg:col-span-5">
				<div class="mb-2 flex items-center justify-between">
					<h3 class="m-0 text-[17px] font-bold text-ink">{tr('Needs work')}</h3>
					<!-- once the day is done the drill is offered in the card above, not twice -->
					{#if weak.length && !done}<button type="button" class="cursor-pointer border-0 bg-transparent text-[13px] font-semibold text-muted hover:text-ink" onclick={() => practiseScope('meaning', 'weak')}>{tr('Drill these →')}</button>{/if}
				</div>
				{#if weak.length}
					<ul class="m-0 grid list-none grid-cols-1 p-0">
						{#each weak as { w, c } (w!.s)}
							<li>
								<button type="button" onclick={() => playHskWord(w!.s, w!.p)} class="group/w flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1.5 text-start">
									<Hanzi s={w!.s} p={w!.p} class="min-w-14 shrink-0 text-[22px] font-semibold" />
									<span class="min-w-0 flex-1 truncate text-[14px] text-muted"><b class="font-semibold text-ink">{w!.y}</b> · <Meaning word={w!.s} level={w!.level} pinyin={w!.p} english={w!.m} /></span>
									<!-- strength 0–5: how well it is held, so the list says why it is here -->
									<span class="flex shrink-0 items-end gap-[2px]" title="{trn(c.x, 'Missed {n} time', 'Missed {n} times')} · {tr('Strength {n} of {all}', { n: c.b, all: MAX_BOX })}">
										{#each Array.from({ length: MAX_BOX }, (_, i) => i) as i (i)}<span class="w-[3px] rounded-full {i < c.b ? 'bg-ink/70' : 'bg-line'}" style="height:{6 + i * 2}px"></span>{/each}
									</span>
									<Volume2 class="size-4 shrink-0 text-muted transition-colors group-hover/w:text-ink" />
								</button>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="flex items-center gap-4">
						<div class="h-[84px] w-[128px] shrink-0 overflow-hidden rounded-2xl"><CardArt id="hsk" /></div>
						<p class="m-0 text-[14.5px] text-muted">{tr('Words you miss land here.')}</p>
					</div>
				{/if}
			</section>
		</div>
	{/if}

</div>

{#if settingsOpen}<LearnSettings onclose={() => (settingsOpen = false)} />{/if}
