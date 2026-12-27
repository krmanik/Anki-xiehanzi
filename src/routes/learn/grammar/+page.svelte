<!-- Grammar: the HSK 3.0 points of one level as a list; a row opens its note, sentences and drill. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { drill, patternOf, pointId, sentenceOf, spoken, type DrillQuestion, type GrammarPoint } from '$lib/learn/grammar';
	import { grammar } from '$lib/learn/grammarStore.svelte';
	import { playExample } from '$lib/learn/exampleAudio';
	import { progress } from '$lib/learn/store.svelte';
	import { LEVELS } from '$lib/learn/types';
	import { buttonClass, ICON_BUTTON, LEARN_CARD, learnChipClass, SECTION_BUTTON } from '$lib/ui/styles';
	import GrammarDrill from '$lib/components/learn/GrammarDrill.svelte';
	import GrammarText from '$lib/components/learn/GrammarText.svelte';
	import { tr, trn } from '$lib/tr';

	const MIXED = 10;
	let picked = $state<string | null>(null);
	const level = $derived(picked ?? progress.data.current.level);
	const all = $derived(grammar.points ?? []);
	const points = $derived(all.filter((p) => p.level === level));
	const doneN = $derived(points.filter(grammar.done).length);
	let open = $state<string | null>(null);
	let run = $state.raw<{ of: GrammarPoint[]; questions: DrillQuestion[]; k: number } | null>(null);

	onMount(() => {
		void grammar.load();
		// The test page links to a level.
		const asked = new URLSearchParams(location.search).get('level');
		if (LEVELS.some((l) => l === asked)) picked = asked;
	});

	function start(of: GrammarPoint[]) {
		run = { of, questions: drill(of, all, of.length === 1 ? of[0].examples.length : MIXED), k: (run?.k ?? 0) + 1 };
	}
	/** A mixed round starts with the points not practised yet. */
	function mixed() {
		const fresh = points.filter((p) => !grammar.done(p));
		start(fresh.length >= MIXED ? fresh : points);
	}
	function finish(right: DrillQuestion[]) {
		if (run?.of.length === 1) grammar.record(run.of[0], right.length, run.questions.length);
	}
	$effect(() => {
		document.body.style.overflow = run ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

	<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{tr('Grammar')}</h1>
<div class="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label={tr('Level')}>
	{#each LEVELS as l (l)}<button type="button" class={learnChipClass(l === level)} aria-pressed={l === level} onclick={() => ((picked = l), (open = null))}>HSK {l}</button>{/each}
</div>

{#if grammar.failed}
	<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{tr('Grammar could not load.')} <button type="button" class={buttonClass('text', 'sm')} onclick={() => grammar.load()}>{tr('Try again')}</button></p>
{:else if !grammar.points}
	<div class="h-96 animate-pulse rounded-card border border-line bg-surface" aria-busy="true"></div>
{:else}
	<div class="{LEARN_CARD} overflow-hidden" data-level={level}>
	<!-- the level, how far it is, and one button for all of it -->
	<div class="xhz-tint flex flex-wrap items-center gap-x-8 gap-y-3 p-5 sm:px-7">
			<div class="text-[22px] font-bold tracking-[-0.03em] text-ink sm:text-[26px]">{`HSK ${level} · ${trn(points.length, '{n} point', '{n} points')}`}</div>
			<div class="flex min-w-[200px] flex-1 items-center gap-3 text-[14.5px] text-muted tabular-nums">
				<span class="h-2.5 flex-1 overflow-hidden rounded-full bg-surface"><span class="block h-full rounded-full bg-fill" style="width:{points.length ? (doneN / points.length) * 100 : 0}%"></span></span>
				{tr('{n} done', { n: doneN })}
			</div>
			<button type="button" class={SECTION_BUTTON} onclick={mixed}>{tr('Practise HSK {level}', { level })}</button>
	</div>
	<ul class="m-0 list-none p-0">
		{#each points as p (pointId(p))}
			{@const id = pointId(p)}
			{@const on = open === id}
			<li class="border-b border-line last:border-b-0">
				<button type="button" aria-expanded={on} onclick={() => (open = on ? null : id)} class="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3 text-start transition-colors hover:bg-sunk/60 sm:px-5">
					<span class="grid size-6 shrink-0 place-items-center rounded-full {grammar.done(p) ? 'bg-ok text-white' : 'border-2 border-line'}">{#if grammar.done(p)}<Check class="size-3.5" strokeWidth={3.5} /><span class="sr-only">{tr('Done')}</span>{/if}</span>
					<span class="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
						<b class="block font-zh text-[18px] leading-snug text-ink sm:w-[46%] sm:shrink-0" lang="zh-CN">{patternOf(p)}</b>
						<span class="block text-[15px] text-muted">{tr(`${p.name}^grammar`)}</span>
					</span>
					<ChevronDown class="size-5 shrink-0 text-muted transition-transform {on ? 'rotate-180' : ''}" />
				</button>
				{#if on}
					<div transition:slide={{ duration: 180 }} class="px-4 pb-5 sm:pe-5 sm:ps-14">
						<p class="mt-0 mb-3 text-[15.5px] text-ink">{tr(p.note)}</p>
						<ul class="m-0 mb-4 grid list-none gap-1 p-0">
							{#each p.examples as e (sentenceOf(e))}
								<li class="flex items-start gap-2">
									<button type="button" class="{ICON_BUTTON} -ms-2" aria-label={tr('Play {sentenceOf}', { sentenceOf: sentenceOf(e) })} onclick={() => playExample(spoken(e))}><Volume2 class="size-[18px]" /></button>
									<div class="min-w-0 py-1">
										<div class="text-[19px] leading-snug text-ink"><GrammarText {e} /></div>
										<div class="text-[14px] text-muted">{e.y}</div>
										<div class="text-[14px] text-muted" lang="en">{e.en}</div>
									</div>
								</li>
							{/each}
						</ul>
						<button type="button" class={buttonClass('primary', 'md')} onclick={() => start([p])}>{tr('Practise')}</button>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	</div>
{/if}

{#if run}
	{#key run.k}
		<GrammarDrill questions={run.questions} onfinish={finish} onagain={() => start(run!.of)} onclose={() => (run = null)} />
	{/key}
{/if}
