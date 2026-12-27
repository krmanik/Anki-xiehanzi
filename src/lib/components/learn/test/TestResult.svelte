<!-- The score by part, then every question with the right answer; missed words can go to reviews. -->
<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Play from '@lucide/svelte/icons/play';
	import X from '@lucide/svelte/icons/x';
	import { onDestroy } from 'svelte';
	import { base } from '$app/paths';
	import { COUNTED, isHeard, isOpen, isRight, optionsOf, questionsOf, rangeOf, scoreTest, wordsIn, type Answers, type TestPaper, type TestQuestion } from '$lib/learn/hskTest';
	import { path, progress } from '$lib/learn/store.svelte';
	import { buttonClass, chipClass, ICON_BUTTON, LEARN_CARD } from '$lib/ui/styles';
	import ScoreRing from '../ScoreRing.svelte';
	import TestOptions from './TestOptions.svelte';
	import TestQuestionText from './TestQuestionText.svelte';
	import { tr, trn } from '$lib/tr';

	interface Props {
		paper: TestPaper;
		answers: Answers;
		/** Recordings of the spoken answers, by question. */
		voices?: Record<number, string>;
		only?: number[];
		onclose: () => void;
		onretry: (missed: number[]) => void;
	}
	let { paper, answers, voices = {}, only, onclose, onretry }: Props = $props();

	const score = $derived(scoreTest(paper, answers, only));
	const all = $derived(questionsOf(paper, only));
	const pct = $derived(Math.round((score.right / Math.max(1, score.total)) * 100));
	/** Path words in the missed questions that are not in the reviews yet. */
	const fresh = $derived([
		...new Set(all.filter(({ q }) => score.missed.includes(q.n)).flatMap(({ q, part }) => wordsIn(part, q)))
	].filter((s) => path.word(s) && !progress.data.cards[s]?.b));
	let added = $state(0);
	// svelte-ignore state_referenced_locally
	let missedOnly = $state(score.missed.length > 0);

	function addWords() {
		added = fresh.length;
		for (const s of fresh) progress.addWord(s);
	}

	let audio: HTMLAudioElement | undefined;
	function say(q: TestQuestion) {
		audio?.pause();
		const a = (audio = new Audio(`${base}/data/tests/${paper.id}/${paper.audio}`));
		a.currentTime = q.at![0];
		a.ontimeupdate = () => a.currentTime >= q.at![1] && a.pause();
		void a.play().catch(() => {});
	}
	onDestroy(() => audio?.pause());
</script>

<div class="{LEARN_CARD} p-6 text-center sm:p-9">
	{#if !score.total}
		<h2 class="mt-0 mb-5 text-[26px] font-bold text-ink">{tr('Done. Now listen to yourself.')}</h2>
	{:else}
	<ScoreRing {pct} width={8} class="size-44">
		<b class="block text-[52px] leading-none font-extrabold tracking-[-0.04em] text-ink tabular-nums">{score.right}</b>
		<span class="text-[17px] font-semibold text-muted tabular-nums">{tr('of {n}', { n: score.total })}</span>
	</ScoreRing>
	<p class="mt-4 mb-5 text-[15px] text-muted">{tr('{n}% right. The real exam scales its scores, so this is a guide.', { n: pct })}{score.open ? ` ${trn(score.open, '{n} open answer is not scored.', '{n} open answers are not scored.')}` : ''}</p>
	{#if !only}
		<div class="mx-auto mb-6 grid max-w-[520px] gap-4 text-start sm:grid-cols-2">
			{#each paper.sections as s, i (i)}
				<div>
					<div class="mb-1.5 flex justify-between text-[15px] font-bold text-ink"><span>{tr(s.title)}</span><span class="tabular-nums">{score.sections[i].total ? `${score.sections[i].right}/${score.sections[i].total}` : '–'}</span></div>
					{#each paper.parts.map((p, k) => ({ p, k })).filter((x) => x.p.section === i) as { p, k } (k)}
						{@const v = score.parts[k]}
						{#if v.total}<div class="mb-1 flex items-center gap-2 text-[13px] text-muted">
							<span class="w-11 tabular-nums">{rangeOf(p)}</span>
							<span class="h-2 flex-1 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{(v.right / v.total) * 100}%"></span></span>
							<span class="w-7 text-end tabular-nums">{v.right}/{v.total}</span>
						</div>{/if}
					{/each}
				</div>
			{/each}
		</div>
	{/if}
	{/if}
	<div class="flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
		{#if score.missed.length}<button type="button" class={buttonClass('primary', 'lg')} onclick={() => onretry(score.missed)}>{tr('Retry {n} missed', { n: score.missed.length })}</button>{/if}
		{#if added}
			<span class="inline-flex min-h-[50px] items-center justify-center gap-2 px-4 font-semibold text-ok-ink"><Check class="size-5" />{trn(added, '{n} word in your reviews', '{n} words in your reviews')}</span>
		{:else if fresh.length}
			<button type="button" class={buttonClass('secondary', 'lg')} onclick={addWords}>{tr('Add {n} missed words to reviews', { n: fresh.length })}</button>
		{/if}
		<button type="button" class={buttonClass(score.missed.length ? 'ghost' : 'primary', 'lg')} onclick={onclose}>{tr('Done')}</button>
	</div>
</div>

<div class="mt-6 mb-3 flex items-center gap-2">
	<h2 class="m-0 flex-1 text-[20px] font-bold text-ink">{tr('Answers')}</h2>
	{#if score.missed.length}
		<button type="button" class={chipClass(missedOnly)} aria-pressed={missedOnly} onclick={() => (missedOnly = true)}>{tr('Missed')}</button>
		<button type="button" class={chipClass(!missedOnly)} aria-pressed={!missedOnly} onclick={() => (missedOnly = false)}>{tr('All')}</button>
	{/if}
</div>
<div class="grid gap-3">
	{#each all.filter(({ q }) => !missedOnly || score.missed.includes(q.n) || isOpen(q)) as { q, part } (q.n)}
		{@const ok = isRight(q, answers[q.n])}
		{@const open = isOpen(q)}
		<section class="{LEARN_CARD} p-4 sm:p-5" aria-label={tr('Question {n}', { n: q.n })}>
			<div class="mb-2 flex items-center gap-2 text-[15px] font-bold {open ? 'text-muted' : ok ? 'text-ok-ink' : 'text-err-ink'}">
				{#if open}{:else if ok}<Check class="size-4" strokeWidth={3} />{:else}<X class="size-4" strokeWidth={3} />{/if}{q.n}
				{#if !answers[q.n]}<span class="font-medium text-muted">{tr('not answered')}</span>{/if}
				{#if isHeard(q)}<button type="button" class="{ICON_BUTTON} ms-auto" aria-label={tr('Play question {n}', { n: q.n })} onclick={() => say(q)}><Play class="size-4 fill-current" /></button>{/if}
			</div>
			<TestQuestionText paper={paper.id} {q} spoken />
			{#if open || q.accept}
				{#if answers[q.n] && !q.speak}<p class="mt-2 mb-0 text-[18px] whitespace-pre-wrap text-ink" lang="zh-CN">{answers[q.n].replace(COUNTED, '')}</p>{/if}
				{#if voices[q.n]}<audio controls src={voices[q.n]} class="mt-2 h-11 max-w-full"></audio>{/if}
				{#if q.answer && !ok}<p class="mt-1 mb-0 text-[18px] font-semibold text-ok-ink" lang="zh-CN">{q.answer}</p>{/if}
			{:else}
				<div class="mt-3"><TestOptions paper={paper.id} options={optionsOf(part, q)} picked={answers[q.n]} answer={q.answer} label={tr('Question {n}', { n: q.n })} /></div>
			{/if}
		</section>
	{/each}
</div>
