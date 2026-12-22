<!-- HSK tests: pick exam (real clock) or test (your own pace) once, then a paper opens in one tap. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import Check from '@lucide/svelte/icons/check';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Clock from '@lucide/svelte/icons/clock';
	import Headphones from '@lucide/svelte/icons/headphones';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Languages from '@lucide/svelte/icons/languages';
	import Mic from '@lucide/svelte/icons/mic';
	import PencilLine from '@lucide/svelte/icons/pencil-line';
	import { LEVEL_PAPERS, type TestMode, type TestPaper } from '$lib/learn/hskTest';
	import { hskTests, loadPaper } from '$lib/learn/hskTestStore.svelte';
	import { buttonClass, FOCUS, LEARN_CARD_LINK, levelChip } from '$lib/ui/styles';
	import ScoreRing from '$lib/components/learn/ScoreRing.svelte';
	import TestRunner from '$lib/components/learn/test/TestRunner.svelte';

	let run = $state.raw<{ paper: TestPaper; mode: TestMode; only?: number[]; k: number } | null>(null);
	let error = $state('');
	let k = 0;

	onMount(() => hskTests.load());

	async function open(id: string, mode: TestMode) {
		error = '';
		try {
			run = { paper: await loadPaper(id), mode, k: ++k };
		} catch {
			error = 'The test could not load. Check the connection and try again.';
		}
	}
	const MODES: { mode: TestMode; name: string; hint: string; icon: typeof Clock }[] = [
		{ mode: 'exam', name: 'Exam', hint: 'Real clock, audio once', icon: Clock },
		{ mode: 'test', name: 'Test', hint: 'Your pace, with replay', icon: BookOpenCheck }
	];

	const mode = $derived(hskTests.data.mode ?? 'exam');
	const found = $derived(hskTests.data.level?.start);
	const SKILL: Record<string, { name: string; icon: typeof Clock }> = {
		L: { name: 'Listening', icon: Headphones },
		R: { name: 'Reading', icon: BookOpen },
		W: { name: 'Writing', icon: PencilLine },
		T: { name: 'Translation', icon: Languages },
		S: { name: 'Speaking', icon: Mic }
	};
	/** The levels' Chinese names, as printed on the papers. */
	const NAMES: Record<string, string> = { '1': '一级', '2': '二级', '3': '三级', '4': '四级', '5': '五级', '6': '六级', '7-9': '七至九级' };
	/** The card clips an outside ring. */
	const INSET = 'focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-accent';

	// Lock the page behind an open test.
	$effect(() => {
		document.body.style.overflow = run ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

<svelte:head><title>HSK tests · Learn · Anki-xiehanzi</title></svelte:head>

<div class="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
	<h1 class="m-0 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">HSK tests</h1>
	<div class="w-full sm:w-auto">
		<div class="grid grid-cols-2 gap-1 rounded-2xl bg-line/60 p-1" role="group" aria-label="Mode">
			{#each MODES as m (m.mode)}
				{@const Icon = m.icon}
				{@const on = m.mode === mode}
				<button type="button" aria-pressed={on} onclick={() => hskTests.setMode(m.mode)} class="{FOCUS} cursor-pointer rounded-xl border-0 px-4 py-2 text-left transition-colors {on ? 'bg-surface text-ink shadow-pop' : 'bg-transparent text-muted hover:text-ink'}">
					<span class="flex items-center gap-2 text-[15.5px] font-bold"><Icon class="size-4 {on ? 'text-ok-ink' : ''}" />{m.name}</span>
					<span class="block text-[13px] text-muted">{m.hint}</span>
				</button>
			{/each}
		</div>
	</div>
</div>
{#if error}<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{error}</p>{/if}

<a href="{base}/learn/tests/level" class="{LEARN_CARD_LINK} mb-4 flex items-center gap-4 p-4 no-underline sm:p-5">
	<span class="flex h-12 items-end gap-1" aria-hidden="true">
		{#each ['1', '2', '3', '4', '5', '6'] as l, i (l)}<span class="w-2 rounded-full {levelChip(l)} {found && found !== 'done' && found !== l ? 'opacity-25' : ''}" style="height:{30 + i * 14}%"></span>{/each}
	</span>
	<span class="min-w-0 flex-1">
		<span class="block font-display text-[19px] font-bold text-ink">Which level am I?</span>
		<span class="block text-[14.5px] text-muted">{found ? (found === 'done' ? 'Last time: HSK 1 to 6 known' : `Last time: start at HSK ${found}`) : 'About 20 words · 2 min'}</span>
	</span>
	<span class="{buttonClass('soft', 'md', 'mint')} max-sm:hidden">{found ? 'Again' : 'Find out'}</span>
	<ChevronRight class="size-5 shrink-0 text-muted sm:hidden" />
</a>

{#snippet chip(minutes: number)}
	<!-- which mode a tap opens; pops when the switch changes it -->
	{#key mode}
		<span class="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap motion-safe:animate-[xhz-pop_0.35s_var(--ease-spring)] {mode === 'exam' ? 'bg-warn-soft text-warn-ink' : 'bg-ok-soft text-ok-ink'}">
			{#if mode === 'exam'}<Clock class="size-3.5" />Exam · {minutes} min{:else}<BookOpenCheck class="size-3.5" />Test · no clock{/if}
		</span>
	{/key}
{/snippet}
{#snippet score(id: string, big: boolean)}
	{@const best = hskTests.result(id, mode)?.best}
	{#if hskTests.attempt(id, mode)}
		<span class="rounded-full bg-fill px-3 py-1 text-[13px] font-bold text-on-fill">Continue</span>
	{:else if best?.total}
		{#if big}<ScoreRing pct={(best.right / best.total) * 100} class="size-[54px]"><b class="text-[16px] text-ink tabular-nums" aria-label="Best {best.right} of {best.total}">{best.right}</b></ScoreRing>
		{:else}<span class="text-[14px] font-bold text-ok-ink tabular-nums">Best {best.right}/{best.total}</span>{/if}
	{:else if best}<Check class="size-5 text-ok-ink" strokeWidth={3} aria-label="Done" />
	{:else}<ChevronRight class="size-5 text-muted transition-transform group-hover:translate-x-0.5" />{/if}
{/snippet}

<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
	{#each LEVEL_PAPERS as { level, papers } (level)}
		{@const [main, ...more] = papers}
		<section class="{LEARN_CARD_LINK} flex overflow-hidden {level === '7-9' ? 'sm:col-span-2 lg:col-span-3' : ''}" aria-label="HSK {level}">
			<div class="relative grid w-[92px] shrink-0 content-center justify-items-center gap-0.5 overflow-hidden py-5 sm:w-[104px] {levelChip(level)}" aria-hidden="true">
				<span class="text-[12px] font-bold tracking-[0.14em]">HSK</span>
				<span class="font-display leading-none font-extrabold tracking-[-0.04em] {level === '7-9' ? 'text-[36px]' : 'text-[50px]'}">{level.replace('-', '–')}</span>
				<span class="mt-1 font-zh text-[14px]" lang="zh-CN">{NAMES[level]}</span>
			</div>
			<div class="flex min-w-0 flex-1 flex-col">
				<button type="button" onclick={() => open(main.id, mode)} aria-label="HSK {level} {mode}" class="group flex min-h-[116px] flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-4 text-left hover:bg-sunk/60 sm:px-5 {INSET}">
					<span class="min-w-0 flex-1">
						<span class="block text-[19px] font-bold text-ink tabular-nums">{main.questions} questions</span>
						{@render chip(main.minutes)}
						<span class="mt-2.5 flex flex-wrap gap-1">
							{#each main.skills as s (s)}{@const Icon = SKILL[s].icon}<span class="grid size-7 place-items-center rounded-lg bg-sunk text-muted" title={SKILL[s].name}><Icon class="size-[15px]" /><span class="sr-only">{SKILL[s].name}</span></span>{/each}
						</span>
					</span>
					{@render score(main.id, true)}
				</button>
				{#each more as p (p.id)}
					<button type="button" onclick={() => open(p.id, mode)} aria-label="HSK {level} speaking {mode}" class="group flex min-h-12 cursor-pointer items-center gap-2.5 border-0 border-t border-line bg-transparent px-4 text-left hover:bg-sunk/60 sm:px-5 {INSET}">
						<Mic class="size-[17px] text-muted" />
						<span class="flex-1 text-[15px] font-semibold text-ink">{p.title}{#if mode === 'exam'}<span class="ml-1.5 font-normal whitespace-nowrap text-muted">{p.minutes} min</span>{/if}</span>
						{@render score(p.id, false)}
					</button>
				{/each}
			</div>
		</section>
	{/each}
</div>
<p class="mt-4 mb-0 text-[13.5px] text-muted">HSK 3.0 official sample papers.</p>

{#if run}
	{#key run.k}
		<TestRunner paper={run.paper} mode={run.mode} only={run.only} onclose={() => (run = null)} onretry={(missed) => (run = { paper: run!.paper, mode: 'test', only: missed, k: ++k })} />
	{/key}
{/if}
