<!--
  Learn stats: how much you know and how well it is held, from the saved
  progress. Habit-tracker style: a few big numbers, the calendar, two small
  charts, and the words that need you most. No streak to lose: days are
  counted per month.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import Cast from '$lib/components/learn/Cast.svelte';
	import Bubble from '$lib/components/learn/Bubble.svelte';
	import ActivityCalendar from '$lib/components/learn/ActivityCalendar.svelte';
	import WordList from '$lib/components/learn/WordList.svelte';
	import { accuracy, bestStreak, dayKey } from '$lib/learn/progress';
	import { isLearned, isMastered } from '$lib/learn/srs';
	import { forecast, hardestWords, memoryNow, monthSummary, strengthSpread } from '$lib/learn/stats';
	import { path, progress } from '$lib/learn/store.svelte';
	import { buttonClass, LEARN_CARD } from '$lib/ui/styles';

	const now = Date.now();
	const today = dayKey(new Date(now));
	const d = $derived(progress.data);
	const cards = $derived(d.cards);

	const known = $derived(Object.values(cards).filter(isLearned).length);
	const mastered = $derived(Object.values(cards).filter(isMastered).length);
	const memory = $derived(memoryNow(cards, now));
	const acc = $derived(accuracy(cards));
	const month = $derived(monthSummary(d.hist, today));
	const best = $derived(bestStreak(d.hist));
	const spread = $derived(strengthSpread(cards));
	const week = $derived(forecast(cards, now, today, 7));
	const hard = $derived(hardestWords(cards, 5).map((s) => path.word(s)).filter((w) => !!w) as NonNullable<ReturnType<typeof path.word>>[]);

	const spreadMax = $derived(Math.max(1, ...spread));
	const weekMax = $derived(Math.max(1, ...week.map((x) => x.count)));
	const dayName = (key: string, i: number) =>
		i === 0 ? 'Today' : new Date(`${key}T12:00:00`).toLocaleDateString('en', { weekday: 'short' });
	/** Strength boxes, light to dark: one hue for one measure. */
	const STRENGTH = ['bg-ok/25', 'bg-ok/40', 'bg-ok/60', 'bg-ok/80', 'bg-ok'];
	const STRENGTH_NAME = ['New', 'Settling', 'Holding', 'Strong', 'Mastered'];

	const TILE = `${LEARN_CARD} flex flex-col gap-1 p-4 sm:p-5`;
	const NUM = 'text-[30px] leading-none font-extrabold tracking-[-0.04em] text-ink tabular-nums sm:text-[36px]';
	const LBL = 'text-[13.5px] font-medium text-muted';
	const H2 = 'm-0 text-[17px] font-bold tracking-[-0.01em] text-ink';
</script>

<svelte:head><title>Stats · Learn · Anki-xiehanzi</title></svelte:head>

<header class="mb-5 flex flex-wrap items-end gap-x-4 gap-y-2">
	<h1 class="m-0 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">Stats</h1>
	{#if known}
		<div class="flex items-end gap-1">
			<Cast pose="anna-read" class="h-20" />
			<Bubble
				line={memory !== null ? ['你记得很多！', `You'd recall about ${memory}% of your words right now.`] : ['开始吧！', 'Answer a few words to see your stats.']}
				class="mb-8 max-w-[260px]"
			/>
		</div>
	{/if}
</header>

{#if !known}
	<section class="{LEARN_CARD} flex flex-col items-center p-8 text-center">
		<Cast pose="anna-read" class="h-40" />
		<h2 class="mt-3 mb-1 text-xl font-bold text-ink">No stats yet</h2>
		<p class="mt-0 mb-4 text-muted">They fill in as you learn words.</p>
		<a href="{base}/learn" class={buttonClass('primary', 'md')}>Start learning</a>
	</section>
{:else}
	<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
		<div class={TILE}><span class={NUM}>{known.toLocaleString()}</span><span class={LBL}>words known · {mastered} mastered</span></div>
		<div class={TILE} title="FSRS estimate: the chance you'd recall each word today, averaged">
			<span class={NUM}>{memory ?? '–'}<span class="text-[20px] text-muted">%</span></span><span class={LBL}>memory right now</span>
		</div>
		<div class={TILE}><span class={NUM}>{acc ?? '–'}<span class="text-[20px] text-muted">%</span></span><span class={LBL}>answers right</span></div>
		<div class={TILE}>
			<span class={NUM}>{month.days}<span class="text-[20px] text-muted">/{month.sofar}</span></span><span class={LBL}>days this month · best run {best}</span>
		</div>
	</div>

	<section class="{LEARN_CARD} mt-3 p-4 sm:p-5">
		<div class="mb-3 flex items-baseline justify-between gap-3">
			<h2 class={H2}>Your days</h2>
			<span class="text-[13.5px] text-muted tabular-nums">{month.answers.toLocaleString()} answers this month</span>
		</div>
		<ActivityCalendar hist={d.hist} {today} weeks={26} />
	</section>

	<div class="mt-3 grid gap-3 md:grid-cols-2">
		<section class="{LEARN_CARD} p-4 sm:p-5">
			<h2 class={H2}>How strong your words are</h2>
			<div class="mt-4 flex h-40 items-end gap-2" role="img" aria-label="Words by strength: {spread.map((n, k) => `${STRENGTH_NAME[k]} ${n}`).join(', ')}">
				{#each spread as n, k (k)}
					<div class="group flex h-full flex-1 flex-col items-center justify-end gap-1" title="{STRENGTH_NAME[k]}: {n} words">
						<span class="text-[13px] font-semibold text-ink tabular-nums">{n}</span>
						<div class="w-full max-w-12 rounded-t-[4px] transition-opacity group-hover:opacity-80 {STRENGTH[k]}" style="height:{Math.max(n ? 4 : 0, (n / spreadMax) * 100)}%"></div>
					</div>
				{/each}
			</div>
			<div class="mt-1.5 flex gap-2 border-t border-line pt-1.5">
				{#each STRENGTH_NAME as name (name)}<span class="flex-1 text-center text-[12px] text-muted">{name}</span>{/each}
			</div>
		</section>

		<section class="{LEARN_CARD} p-4 sm:p-5">
			<h2 class={H2}>Reviews coming up</h2>
			<div class="mt-4 flex h-40 items-end gap-2" role="img" aria-label="Reviews due: {week.map((x, i) => `${dayName(x.key, i)} ${x.count}`).join(', ')}">
				{#each week as x, i (x.key)}
					<div class="group flex h-full flex-1 flex-col items-center justify-end gap-1" title="{dayName(x.key, i)}: {x.count} reviews">
						<span class="text-[13px] font-semibold text-ink tabular-nums">{x.count || ''}</span>
						<div class="w-full max-w-12 rounded-t-[4px] transition-opacity group-hover:opacity-80 {i === 0 ? 'bg-ink' : 'bg-ink/35'}" style="height:{Math.max(x.count ? 4 : 0, (x.count / weekMax) * 100)}%"></div>
					</div>
				{/each}
			</div>
			<div class="mt-1.5 flex gap-2 border-t border-line pt-1.5">
				{#each week as x, i (x.key)}<span class="flex-1 text-center text-[12px] {i === 0 ? 'font-semibold text-ink' : 'text-muted'}">{dayName(x.key, i)}</span>{/each}
			</div>
		</section>
	</div>

	{#if hard.length}
		<section class="{LEARN_CARD} mt-3 p-2 sm:p-4">
			<div class="flex items-center justify-between gap-3 px-2 pb-1">
				<h2 class={H2}>Words that need you</h2>
				<a href="{base}/learn/practice" class="text-[14px] font-semibold text-ok-ink">Practise them</a>
			</div>
			<WordList words={hard} showLevel />
		</section>
	{/if}
{/if}
