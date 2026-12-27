<!--
  The level test: tap what a word means, or say "Not sure". No marks on the
  way (that would teach the test); at the end the level to start at, how much
  of each level is known, and the missed words.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { playHskWord } from '$lib/hskAudio';
	import { hskTests } from '$lib/learn/hskTestStore.svelte';
	import { isOver, knownShare, MAX_ASKED, MIN_ASKED, nextLevel, startLevel, wordQueues, type LevelAnswer, type LevelStep } from '$lib/learn/levelTest';
	import { meaningOptions } from '$lib/learn/quiz';
	import { path, progress } from '$lib/learn/store.svelte';
	import { LEVELS, type LearnWord } from '$lib/learn/types';
	import { buttonClass, LEARN_CARD, LEARN_TILE } from '$lib/ui/styles';
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { meanings } from '$lib/meanings.svelte';
	import { tr, trn } from '$lib/tr';

	let steps = $state<LevelStep[]>([]);
	let missed = $state<LearnWord[]>([]);
	let queues = wordQueues(path.chapters ?? []);
	let asked = new Set<string>();

	interface Question {
		word: LearnWord;
		level: number;
		options: string[];
	}
	function draw(): Question {
		const level = nextLevel(steps);
		const queue = queues.get(level)!;
		let word = queue.pop()!;
		while (asked.has(word.s)) word = queue.pop()!;
		asked.add(word.s);
		const pool = path.chapter(String(level))!.topics.flatMap((t) => t.words);
		// The queues are as old as the test: the word as it is now, in the language of its options.
		word = pool.find((w) => w.s === word.s) ?? word;
		return { word, level, options: meaningOptions(word, pool) };
	}
	let q = $state.raw<Question>(draw());
	const over = $derived(isOver(steps));
	const start = $derived(over ? startLevel(steps) : null);
	/** Fills to the shortest test, then crawls to the longest. */
	const bar = $derived(steps.length < MIN_ASKED ? (steps.length / MIN_ASKED) * 75 : 75 + ((steps.length - MIN_ASKED) / (MAX_ASKED - MIN_ASKED)) * 25);

	onMount(() => hskTests.load());

	function answer(option: string | null) {
		if (over) return;
		const a: LevelAnswer = option === null ? 'unsure' : option === q.word.m ? 'right' : 'wrong';
		if (a !== 'right') missed.push(q.word);
		steps.push({ level: q.level, answer: a });
		if (isOver(steps)) hskTests.saveLevel(startLevel(steps) ?? 'done');
		else q = draw();
	}
	function again() {
		steps = [];
		missed = [];
		asked = new Set();
		queues = wordQueues(path.chapters ?? []);
		q = draw();
	}
	function begin(level: string) {
		progress.setCurrent(level, 0);
		void goto(`${base}/learn`);
	}
	function onkeydown(e: KeyboardEvent) {
		if (over || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
		const k = Number(e.key);
		if (k >= 1 && k <= q.options.length) answer(q.options[k - 1]);
		else if (k === q.options.length + 1) answer(null);
	}
</script>

<svelte:window {onkeydown} />

<div class="mx-auto max-w-[760px]">
{#if !over}
	<div class="mb-4 flex items-center justify-between gap-4">
		<h1 class="m-0 text-[24px] font-bold tracking-[-0.03em] text-ink">{tr('Level test')}</h1>
		<a href="{base}/learn/tests" class={buttonClass('ghost', 'sm')}>{tr('Stop')}</a>
	</div>
	<div class="mb-5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(bar)} aria-valuemin="0" aria-valuemax="100" aria-label={tr('Progress')}>
		<div class="h-full rounded-full bg-accent transition-[width] duration-500 ease-spring" style="width:{bar}%"></div>
	</div>
	<section class="{LEARN_CARD} overflow-hidden" aria-label={tr('Question {n}', { n: steps.length + 1 })}>
		<!-- the word on a card -->
		<div class="xhz-tint grid place-items-center px-5 py-8 sm:py-10">
			<div class="grid min-h-28 min-w-44 place-items-center rounded-2xl bg-surface px-8 font-zh text-[60px] leading-none font-semibold text-ink shadow-raised sm:min-h-36 sm:min-w-56 sm:text-[80px]" lang="zh-CN">{q.word.s}</div>
		</div>
		<div class="p-5 sm:p-7">
		<div class="grid gap-2.5 sm:grid-cols-2" role="group" aria-label={tr('What does it mean?')}>
			{#each q.options as o, i (q.word.s + o)}
				<button type="button" class="{LEARN_TILE} flex min-h-14 items-center gap-3 px-4 py-2.5 text-start text-[16px] font-medium" onclick={() => answer(o)}>
					<span class="hidden text-[13px] font-bold text-muted sm:inline">{i + 1}</span><span class="line-clamp-2"><bdi lang={meanings.language.code}>{o}</bdi></span>
				</button>
			{/each}
		</div>
		<button type="button" class="{buttonClass('soft', 'lg')} mt-3 w-full" onclick={() => answer(null)}>{tr('Not sure')}</button>
		</div>
	</section>
{:else}
	<section class="{LEARN_CARD} overflow-hidden {start ? 'grid sm:grid-cols-[300px_minmax(0,1fr)]' : ''}" data-level={start}>
		{#if start}<LevelArt level={start} class="h-[190px] sm:h-full" />{/if}
		<div class="p-5 sm:p-8">
			<div class="text-[14px] text-muted">{trn(steps.length, '{n} word asked', '{n} words asked')}</div>
			<h1 class="mt-1 mb-0 text-[32px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[42px]">{start ? tr('Start at HSK {level}', { level: start }) : tr('You know HSK 1 to 6')}</h1>
			<div class="mt-5 flex flex-wrap gap-2">
				{#if start}
					<button type="button" class={buttonClass('primary', 'lg')} onclick={() => begin(start!)}>{tr('Start HSK {level}', { level: start })}<ArrowRight class="size-[18px]" /></button>
				{/if}
				<a href="{base}/learn/tests" class={buttonClass(start ? 'secondary' : 'primary', 'lg')}>{tr('Take a full HSK test')}</a>
				<button type="button" class={buttonClass('ghost', 'lg')} onclick={again}>{tr('Again')}</button>
			</div>
		</div>
	</section>
	<div class="mt-4 grid gap-4 lg:grid-cols-2">
		<section class="{LEARN_CARD} p-5 sm:p-6">
			<h2 class="mt-0 mb-3 text-[17px] font-bold text-ink">{tr('Words you likely know')}</h2>
			{#each LEVELS as l (l)}
				{@const share = knownShare(steps, l)}
				<div class="flex items-center gap-3 py-1.5 text-[14.5px] tabular-nums">
					<span class="w-14 shrink-0 {l === start ? 'font-bold text-ink' : 'text-muted'}">HSK {l}</span>
					<span class="h-2.5 flex-1 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{share}%"></span></span>
					<span class="w-11 text-end font-semibold text-ink">{share}%</span>
				</div>
			{/each}
		</section>
		{#if missed.length}
			<section class="{LEARN_CARD} p-5 sm:p-6">
				<h2 class="mt-0 mb-2 text-[17px] font-bold text-ink">{tr('Missed')}</h2>
				<ul class="m-0 max-h-72 list-none overflow-y-auto p-0">
					{#each missed as w (w.s)}
						<li>
							<button type="button" onclick={() => playHskWord(w.s, w.p)} class="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1.5 text-start">
								<Hanzi s={w.s} p={w.p} class="min-w-14 shrink-0 text-[22px] font-semibold" />
								<span class="min-w-0 flex-1 truncate text-[14px] text-muted"><b class="font-semibold text-ink">{w.y}</b> · <Meaning word={w.s} level={w.level} pinyin={w.p} english={w.m} /></span>
								<Volume2 class="size-4 shrink-0 text-muted" />
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}
</div>
