<!--
  One HSK test, full screen, in one of two modes.
  Exam: the real clock, the recording runs once from start to end, a page per
  part, no hints; the listening part closes when reading opens.
  Test: no clock, one question at a time, replay (or slower), checked at once.
  Both keep the attempt in this browser, so closing the tab loses nothing.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import Headphones from '@lucide/svelte/icons/headphones';
	import Play from '@lucide/svelte/icons/play';
	import Snail from '@lucide/svelte/icons/snail';
	import X from '@lucide/svelte/icons/x';
	import { base } from '$app/paths';
	import { clock, COUNTED, isHeard, isOpen, isRight, letter, optionsOf, partAt, questionAt, plain, questionsOf, rangeOf, scoreTest, wordsIn, type Answers, type TestMode, type TestPaper } from '$lib/learn/hskTest';
	import { hskTests } from '$lib/learn/hskTestStore.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { path } from '$lib/learn/store.svelte';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { buttonClass, ICON_BUTTON, LEARN_CARD } from '$lib/ui/styles';
	import { browserBars } from '$lib/ui/browserBars';
	import { modalFocus } from '$lib/ui/modalFocus';
	import TestPassage from './TestPassage.svelte';
	import TestSpeak from './TestSpeak.svelte';
	import TestWrite from './TestWrite.svelte';
	import TestOptions from './TestOptions.svelte';
	import ZhLine from './ZhLine.svelte';
	import TestQuestionText from './TestQuestionText.svelte';
	import TestResult from './TestResult.svelte';
	import { tr, trn } from '$lib/tr';

	interface Props {
		paper: TestPaper;
		mode: TestMode;
		/** Only these questions (retry the missed ones); nothing is saved. */
		only?: number[];
		onclose: () => void;
		onretry: (missed: number[]) => void;
	}
	let { paper, mode, only, onclose, onretry }: Props = $props();

	// svelte-ignore state_referenced_locally
	const saved = only ? undefined : hskTests.attempt(paper.id, mode);
	const all = $derived(questionsOf(paper, only));

	let stage = $state<'intro' | 'run' | 'done'>('intro');
	let answers = $state<Answers>({});
	let part = $state(0);
	let at = $state(0);
	let section = $state(0);
	let pinyin = $state(true);
	/** Seconds left once no recording is running; null while it is. */
	let left = $state<number | null>(null);
	let heard = $state(0);
	let paused = $state(false);
	let playing = $state(false);
	let failed = $state(false);
	let asking = $state<'quit' | 'next' | null>(null);

	const exam = $derived(mode === 'exam');
	const sec = $derived(paper.sections[section]);
	const nowOn = $derived(exam && sec.audio && left === null ? questionAt(paper, heard) : null);
	/** The exam's clock: what is left of the recording plus the checking time, then a plain countdown. */
	const time = $derived(left ?? (sec.audio ? sec.audio[1] - heard + (sec.spare ?? 0) : 0));
	const partsHere = $derived(paper.parts.map((p, i) => ({ p, i })).filter(({ p }) => p.section === section));
	const blank = $derived(partsHere.flatMap(({ p }) => p.questions).filter((q) => !answers[q.n]).length);
	const cur = $derived(all[Math.min(at, all.length - 1)]);
	/** Spoken answers, for hearing them back: in this page's memory only, never saved or sent. */
	let voices = $state<Record<number, string>>({});
	function spoke(n: number, value: string, voice?: string) {
		answers[n] = value;
		if (!voice) return;
		if (voices[n]) URL.revokeObjectURL(voices[n]);
		voices[n] = voice;
	}
	/** Asks for the microphone before it is needed, not in the middle of an answer. */
	function readyMic() {
		if (partsHere.some(({ p }) => p.questions.some((q) => q.speak)))
			void navigator.mediaDevices?.getUserMedia({ audio: true }).then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {});
	}
	/** Typed and written answers wait for Check; a picked option is final at once. */
	let checked = $state<Record<number, true>>({});
	const typed = $derived(!!cur.q.accept || isOpen(cur.q));
	const picked = $derived(typed && !checked[cur.q.n] ? undefined : answers[cur.q.n]);
	const right = $derived(isRight(cur.q, picked));

	// Keep the question being played on screen.
	$effect(() => {
		if (nowOn) body?.querySelector(`[data-q="${nowOn}"]`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
	});

	let audio: HTMLAudioElement | undefined;
	let until = 0;
	let body: HTMLElement | undefined = $state();
	let tabs: HTMLElement | undefined = $state();

	onMount(() => {
		audio = new Audio(`${base}/data/tests/${paper.id}/${paper.audio}`);
		audio.preload = 'auto';
		audio.ontimeupdate = ontime;
		audio.onpause = () => {
			playing = false;
			// A call or a headset can pause it; the exam then waits for the learner.
			if (exam && stage === 'run' && left === null && sec.audio && audio!.currentTime < sec.audio[1] - 0.5) paused = true;
		};
		audio.onplaying = () => ((playing = true), (paused = false), (failed = false));
		audio.onerror = () => (failed = true);
		const timer = setInterval(ontick, 250);
		const leave = () => keep();
		window.addEventListener('pagehide', leave);
		return () => {
			clearInterval(timer);
			window.removeEventListener('pagehide', leave);
			keep();
			audio!.ontimeupdate = audio!.onpause = audio!.onplaying = audio!.onerror = null;
			for (const v of Object.values(voices)) URL.revokeObjectURL(v);
			audio!.pause();
			audio!.removeAttribute('src');
		};
	});

	function keep() {
		if (stage !== 'run' || only) return;
		hskTests.keep(paper.id, mode, { answers: $state.snapshot(answers), section, audio: heard, left, at });
	}

	let last = 0;
	let sinceKeep = 0;
	function ontick() {
		const now = Date.now();
		const dt = (now - last) / 1000;
		last = now;
		if (stage !== 'run' || !exam) return;
		if (left !== null) {
			left = Math.max(0, left - dt);
			if (left === 0) nextSection();
		}
		if ((sinceKeep += dt) > 5) {
			sinceKeep = 0;
			keep();
		}
	}
	function ontime() {
		const t = audio!.currentTime;
		if (!exam) {
			if (until && t >= until) audio!.pause();
			return;
		}
		if (stage !== 'run' || left !== null || !sec.audio) return;
		heard = t;
		const p = partAt(paper, t);
		// Time to talk: its question has to be on screen, or the microphone would not start.
		const talk = p !== part && paper.parts[p].questions.some((q) => q.say && t >= q.say[0] && t < q.say[1]);
		if (p !== follow || talk) {
			follow = p;
			show(p);
		}
		if (t >= sec.audio[1]) {
			left = sec.spare ?? 0;
			audio!.pause();
		}
	}
	/** The part the recording is on: the page turns with it, and only then. */
	let follow = 0;

	function show(i: number) {
		part = i;
		body?.scrollTo({ top: 0 });
		void tick().then(() => tabs?.querySelector('[aria-current]')?.scrollIntoView?.({ inline: 'center', block: 'nearest' }));
	}

	function start(resume: boolean) {
		if (resume && saved) {
			answers = { ...saved.answers };
			section = saved.section;
			left = saved.left;
			at = saved.at;
			if (!exam) checked = Object.fromEntries(Object.keys(saved.answers).map((n) => [n, true as const]));
			heard = saved.audio;
		} else {
			if (!only) hskTests.drop(paper.id, mode);
			heard = paper.sections[0].audio?.[0] ?? 0;
			left = paper.sections[0].audio ? null : (paper.sections[0].minutes ?? 0) * 60;
		}
		part = follow = left === null ? partAt(paper, heard) : paper.parts.findIndex((p) => p.section === section);
		last = Date.now();
		stage = 'run';
		if (exam) {
			// play() inside the tap: phones block a later start.
			if (left === null) {
				playFrom(heard);
				readyMic();
			}
		} else sayQuestion();
	}
	function playFrom(t: number) {
		if (!audio) return;
		audio.playbackRate = 1;
		audio.currentTime = t;
		void audio.play().catch(() => (paused = exam));
	}

	function nextSection() {
		asking = null;
		if (section + 1 >= paper.sections.length) return finish();
		section++;
		const next = paper.sections[section];
		if (next.audio) heard = next.audio[0];
		left = next.audio ? null : (next.minutes ?? 0) * 60;
		follow = paper.parts.findIndex((p) => p.section === section);
		// The recording of a later section starts inside this tap too.
		if (next.audio) {
			playFrom(heard);
			readyMic();
		} else audio?.pause();
		show(paper.parts.findIndex((p) => p.section === section));
		keep();
	}
	function finish() {
		asking = null;
		audio?.pause();
		stage = 'done';
		sfx.play('done');
		if (only) return;
		const s = scoreTest(paper, answers);
		hskTests.finish(paper.id, mode, s.right, s.total);
	}
	function close() {
		if (stage === 'run' && exam && !asking) return void (asking = 'quit');
		onclose();
	}

	// ─── test mode ─────────────────────────────────────────────
	/** The first question on a shared dialogue plays from the dialogue's start. */
	const sliceOf = (i: number): [number, number] | undefined => {
		const q = all[i].q;
		if (!isHeard(q)) return;
		// Statements about one recording have no words of their own.
		if (q.clip !== undefined && !q.script) return paper.clips![q.clip].at;
		const shared = q.clip !== undefined && all[i - 1]?.q.clip !== q.clip ? paper.clips![q.clip].at[0] : q.at[0];
		return [shared, q.at![1]];
	};
	function sayQuestion(rate = 1, slice = sliceOf(at)) {
		if (!slice || !audio) return;
		until = slice[1];
		audio.playbackRate = rate;
		audio.currentTime = slice[0];
		void audio.play().catch(() => (playing = false));
	}
	function pick(x: string) {
		if (picked || !x) return;
		answers[cur.q.n] = x;
		checked[cur.q.n] = true;
		if (!isOpen(cur.q)) sfx.play(isRight(cur.q, x) ? 'right' : 'wrong');
		keep();
	}
	function go(step: number) {
		if (at + step >= all.length) return finish();
		at = Math.max(0, at + step);
		audio?.pause();
		body?.scrollTo({ top: 0 });
		keep();
		const same = all[at].q.clip !== undefined && !all[at].q.script && all[at - 1]?.q.clip === all[at].q.clip;
		if (!answers[all[at].q.n] && !same) sayQuestion();
	}
	const gloss = $derived(
		picked ? wordsIn(cur.part, cur.q).map((s) => path.word(s)).filter((w): w is NonNullable<typeof w> => !!w) : []
	);

	function onkey(e: KeyboardEvent) {
		const el = e.target as HTMLElement;
		if (e.key === 'Escape') return asking ? (asking = null) : close();
		if (stage !== 'run' || exam || e.metaKey || e.ctrlKey || e.altKey) return;
		// Enter and Space on a focused button press that button.
		if ((e.key === 'Enter' || e.key === ' ') && el.closest?.('button')) return;
		if (el.matches?.('input, textarea')) {
			if (e.key === 'Enter' && el.matches('input') && !e.isComposing) pick(answers[cur.q.n]);
			return;
		}
		const n = Number(e.key) || 'abcdefgh'.indexOf(e.key.toLowerCase()) + 1;
		const opts = optionsOf(cur.part, cur.q);
		if (n >= 1 && n <= opts.length && !used.includes(letter(n - 1))) pick(letter(n - 1));
		else if (e.key === 'Enter' && picked) {
			e.preventDefault();
			go(1);
		} else if (e.key === ' ' && isHeard(cur.q)) {
			e.preventDefault();
			sayQuestion();
		}
	}
	const hasPinyin = $derived(JSON.stringify(cur.q).includes('|') || JSON.stringify(cur.part.bank ?? '').includes('|'));
	/** In a shared bank the example's letter is spent. */
	const used = $derived(cur.part.bank && cur.part.example ? [cur.part.example.answer] : []);
	const share = $derived(stage === 'done' ? 1 : exam ? all.filter(({ q }) => answers[q.n]).length / all.length : (at + (picked ? 1 : 0)) / all.length);
</script>

<svelte:window onkeydown={onkey} />

<div use:modalFocus use:browserBars={{ top: 'surface', bottom: stage === 'run' ? 'surface' : 'ground' }} class="xhz-learn fixed inset-0 z-50 flex flex-col bg-ground outline-none" role="dialog" aria-modal="true" aria-label="{tr(paper.title)}, {exam ? tr('Exam') : tr('Test')}">
	<header class="flex items-center gap-3 border-b border-line bg-surface px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 sm:px-6">
		<button type="button" class={ICON_BUTTON} aria-label={tr('Close')} onclick={close}><X class="size-5" /></button>
		<div class="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={tr('Answered')} aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100}>
			<div class="h-full rounded-full bg-ok transition-[width] duration-500" style="width:{share * 100}%"></div>
		</div>
		{#if stage === 'run'}
			{#if exam}
				<span class="inline-flex items-center gap-1.5 text-[17px] font-bold tabular-nums {left !== null && left < 60 ? 'text-err-ink' : 'text-ink'}" role="timer"><Clock class="size-4" />{clock(time)}</span>
			{:else}
				<span class="text-sm font-semibold text-muted tabular-nums">{at + 1}/{all.length}</span>
			{/if}
		{/if}
	</header>

	<div bind:this={body} class="flex-1 overflow-y-auto px-4 py-5 sm:py-7">
		<div class="mx-auto w-full max-w-[720px]">
			{#if stage === 'intro'}
				<div class="{LEARN_CARD} p-6 sm:p-9">
					<h2 class="mt-0 mb-1 text-[26px] font-bold text-ink">{only ? tr('Missed questions') : exam ? tr('Exam') : tr('Test')} · {tr(paper.title)}</h2>
					<ul class="my-5 grid gap-3 p-0 text-[16px] text-ink">
						{#if exam}
							<li class="flex gap-3"><Headphones class="mt-0.5 size-5 shrink-0 text-muted" />{tr('The recording plays once. It cannot be paused.')}</li>
							<li class="flex gap-3"><Clock class="mt-0.5 size-5 shrink-0 text-muted" />{paper.sections.map((s) => `${tr(s.title)} ${tr('{n} min', { n: Math.round(s.minutes ?? (s.audio![1] - s.audio![0]) / 60 + (s.spare ?? 0) / 60) })}`).join(' → ')}</li>
							<li class="flex gap-3"><Check class="mt-0.5 size-5 shrink-0 text-muted" />{tr('Answers are shown at the end.')}</li>
						{:else}
							<li class="flex gap-3"><Clock class="mt-0.5 size-5 shrink-0 text-muted" />{tr('No clock. Stop and come back any time.')}</li>
							<li class="flex gap-3"><Headphones class="mt-0.5 size-5 shrink-0 text-muted" />{tr('Replay every question, or slow it down.')}</li>
							<li class="flex gap-3"><Check class="mt-0.5 size-5 shrink-0 text-muted" />{tr('Each answer is checked at once.')}</li>
						{/if}
					</ul>
					{#if failed}<p class="rounded-xl bg-err-soft p-3 text-err-ink">{tr('The recording could not load. Check the connection and open the test again.')}</p>{/if}
					<div class="flex flex-col gap-2 sm:flex-row">
						{#if saved}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => start(true)}>{tr('Continue')}<ArrowRight class="size-[18px]" /></button>
							<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => start(false)}>{tr('Start over')}</button>
						{:else}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => start(false)}>{tr('Start')}<ArrowRight class="size-[18px]" /></button>
						{/if}
					</div>
				</div>
			{:else if stage === 'done'}
				<TestResult {paper} {answers} {voices} {only} {onclose} {onretry} />
			{:else if exam}
				{@const p = paper.parts[part]}
				<div class="mb-4 flex flex-wrap items-baseline gap-x-3">
					<h2 class="m-0 text-[22px] font-bold text-ink">{tr(sec.title)} · {rangeOf(p)}</h2>
					<span class="text-[15.5px] text-muted">{tr(p.ask)}</span>
				</div>
				{#if p.passage}<TestPassage lines={p.passage} />{/if}
				{#if p.bank}
					{@const long = p.bank.some((o) => o.zh && plain(o.zh).length > 14)}
					<!-- the shared options, in reach while the questions scroll; whole sentences would cover them -->
					<div class="{LEARN_CARD} mb-4 p-2 sm:p-3 {long ? '' : 'sticky -top-3 z-10 sm:-top-5'}"><TestOptions paper={paper.id} options={p.bank} compact disabled used={p.example ? [p.example.answer] : []} label={tr('Options')} /></div>
				{/if}
				<div class="grid gap-3">
					{#each p.example ? [p.example, ...p.questions] : p.questions as q (q.n)}
						{@const eg = q.n === 0}
						<section data-q={q.n} class="{LEARN_CARD} p-4 sm:p-5 {q.n && q.n === nowOn ? 'ring-2 ring-ink' : ''} {eg ? 'opacity-75' : ''}" aria-label={eg ? tr('Example') : tr('Question {n}', { n: q.n })}>
							<div class="mb-2 text-[15px] font-bold text-muted">{eg ? tr('Example') : q.n}</div>
							<TestQuestionText paper={paper.id} {q} spoken={eg} />
							<div class={q.text || q.ask || eg ? 'mt-3' : ''}>
								{#if eg && (q.accept || isOpen(q))}
									<p class="m-0 text-[19px] font-semibold text-ok-ink" lang="zh-CN">{q.answer}</p>
								{:else if q.speak}
									<TestSpeak {q} voice={voices[q.n]} live={q.say && left === null && !paused ? heard >= q.say[0] && heard < q.say[1] : undefined} onchange={(t, v) => spoke(q.n, t, v)} />
								{:else if q.accept || isOpen(q)}
									<TestWrite {q} value={answers[q.n]} onchange={(t) => (answers[q.n] = t)} />
								{:else if p.bank}
									<div class="flex flex-wrap gap-2" role="group" aria-label={eg ? tr('Example') : tr('Answer {n}', { n: q.n })}>
										{#each p.bank as _, i (i)}
											{@const x = letter(i)}
											{@const on = eg ? x === q.answer : answers[q.n] === x}
											<button type="button" disabled={eg || x === p.example?.answer} aria-pressed={on} onclick={() => (answers[q.n] = x)} class="grid size-11 cursor-pointer place-items-center rounded-xl border text-[16px] font-bold disabled:cursor-default {on ? 'border-transparent bg-fill text-on-fill' : 'border-line bg-surface text-ink hover:bg-sunk disabled:opacity-35'}">{x}</button>
										{/each}
									</div>
								{:else}
									<TestOptions paper={paper.id} options={q.options!} picked={answers[q.n]} answer={eg ? q.answer : undefined} label={tr('Question {n}', { n: q.n })} onpick={(x) => (answers[q.n] = x)} />
								{/if}
							</div>
						</section>
					{/each}
				</div>
			{:else}
				{#if cur.part.passage}<TestPassage lines={cur.part.passage} {pinyin} />{/if}
				<div class="{LEARN_CARD} p-5 sm:p-8">
					<div class="mb-4 flex items-start justify-between gap-3">
						<div>
							<div class="text-[13px] font-semibold text-muted">{tr('{title} · question {n}', { title: tr(paper.sections[cur.part.section].title), n: cur.q.n })}</div>
							<h2 class="m-0 text-[20px] font-bold text-ink">{tr(cur.part.ask)}</h2>
						</div>
						{#if hasPinyin}<button type="button" aria-pressed={pinyin} onclick={() => (pinyin = !pinyin)} class="{buttonClass('secondary', 'sm')} shrink-0 {pinyin ? '' : 'opacity-60'}">{pinyin ? tr('Pinyin on') : tr('Pinyin off')}</button>{/if}
					</div>
					{#if isHeard(cur.q)}
						<div class="mb-5 flex flex-wrap items-center gap-2">
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => sayQuestion()}><Play class="size-5 fill-current" />{playing ? tr('Playing') : tr('Play')}</button>
							<button type="button" class="{ICON_BUTTON} size-12" aria-label={tr('Play slowly')} title={tr('Play slowly')} onclick={() => sayQuestion(0.75)}><Snail class="size-5" /></button>
							{#if cur.q.clip !== undefined && cur.q.script}<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => sayQuestion(1, paper.clips![cur.q.clip!].at)}>{tr('Whole recording')}</button>{/if}
						</div>
						{#if failed}<p class="rounded-xl bg-err-soft p-3 text-err-ink">{tr('The recording could not load. Check the connection.')}</p>{/if}
					{/if}
					{#if picked && cur.q.clip !== undefined}
						<div class="mb-4 border-b border-line pb-3">{#each paper.clips![cur.q.clip].script as l, i (i)}<p class="m-0 text-[17px] leading-[1.8] text-ink"><ZhLine zh={l} {pinyin} /></p>{/each}</div>
					{/if}
					<TestQuestionText paper={paper.id} q={cur.q} {pinyin} spoken={!!picked} fill={picked ? optionsOf(cur.part, cur.q)['ABCDEFGH'.indexOf(cur.q.answer)]?.zh : undefined} />
					<div class="mt-4">{#if typed}
						{#if cur.q.speak}{@const q = cur.q}{#key q.n}<TestSpeak q={cur.q} voice={voices[cur.q.n]} disabled={!!picked} onstart={() => audio?.pause()} onchange={(t, v) => spoke(q.n, t, v)} />{/key}{:else}<TestWrite q={cur.q} value={answers[cur.q.n]} disabled={!!picked} onchange={(t) => (answers[cur.q.n] = t)} />{/if}
						{#if !picked}<button type="button" class="{buttonClass('primary', 'lg')} mt-3" disabled={!answers[cur.q.n]?.trim()} onclick={() => pick(answers[cur.q.n])}>{isOpen(cur.q) ? tr('Done') : tr('Check')}</button>{/if}
					{:else}<TestOptions paper={paper.id} options={optionsOf(cur.part, cur.q)} {picked} answer={picked ? cur.q.answer : undefined} {used} {pinyin} label={tr('Answers')} onpick={pick} />{/if}</div>
					{#if picked && (!isOpen(cur.q) || cur.q.answer)}
						<div class="mt-5 rounded-xl p-4 {isOpen(cur.q) ? 'bg-sunk text-ink' : right ? 'bg-ok-soft text-ok-ink' : 'bg-err-soft text-err-ink'}" role="status">
							<b class="text-[18px]">{isOpen(cur.q) ? tr('One answer: {answer}', { answer: cur.q.answer }) : right ? tr('Right^correct') : tr('The answer is {answer}', { answer: cur.q.answer })}</b>
							{#if cur.q.accept && !right && cur.q.answer.length > 1}<button type="button" class="{buttonClass('secondary', 'sm')} mt-2 block" onclick={() => ((answers[cur.q.n] += COUNTED), keep())}>{tr('Mine means the same')}</button>{/if}
							{#if gloss.length}
								<ul class="mt-2 mb-0 grid gap-x-5 gap-y-1 p-0 text-[15px] text-ink sm:grid-cols-2">
									{#each gloss as w (w.s)}<li class="flex min-w-0 items-baseline gap-2"><span class="font-zh text-[18px] font-semibold whitespace-nowrap" lang="zh-CN">{w.s}</span><span class="text-muted whitespace-nowrap">{w.y}</span><span class="truncate"><Meaning word={w.s} level={w.level} pinyin={w.p} english={w.m} /></span></li>{/each}
								</ul>
							{/if}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	{#if stage === 'run'}
		<footer class="border-t border-line bg-surface px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-6">
			<div class="mx-auto flex w-full max-w-[720px] items-center gap-3">
				{#if asking}
					<span class="flex-1 text-[15px] font-semibold text-ink">{asking === 'quit' ? tr('Leave the exam? You can continue it later.') : blank ? trn(blank, '{n} question is not answered yet.', '{n} questions are not answered yet.') : section + 1 >= paper.sections.length ? tr('Hand in the exam?') : tr('Close this part: {part}?', { part: tr(sec.title) })}</span>
					<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => (asking = null)}>{tr('Stay')}</button>
					<button type="button" class={buttonClass('primary', 'sm')} onclick={() => (asking === 'quit' ? onclose() : nextSection())}>{asking === 'quit' ? tr('Leave') : section + 1 < paper.sections.length ? tr('Go to: {part}', { part: tr(paper.sections[section + 1].title) }) : tr('Hand in')}</button>
				{:else if exam && (paused || failed)}
					<span class="flex-1 text-[15px] font-semibold text-ink">{failed ? tr('The recording could not load.') : tr('The recording stopped.')}</span>
					<button type="button" class={buttonClass('primary', 'sm')} onclick={() => ((failed = false), playFrom(heard))}>{failed ? tr('Try again') : tr('Continue')}</button>
				{:else if exam}
					<nav bind:this={tabs} class="flex min-w-0 flex-1 gap-1.5 overflow-x-auto" aria-label={tr('Parts')}>
						{#each partsHere as { p, i } (i)}
							{@const done = p.questions.filter((q) => answers[q.n]).length}
							<button type="button" aria-current={i === part ? 'true' : undefined} onclick={() => show(i)} class="min-h-11 min-w-[58px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl border-0 px-2 text-[13px] leading-tight font-semibold tabular-nums {i === part ? 'bg-fill text-on-fill' : 'bg-sunk text-muted hover:text-ink'}">{rangeOf(p)}<br />{done}/{p.questions.length}</button>
						{/each}
					</nav>
					<button type="button" class="{buttonClass('primary', 'md')} shrink-0" disabled={left === null} title={left === null ? tr('Opens when the recording ends') : undefined} onclick={() => (asking = 'next')}>{paper.sections[section + 1] ? tr(paper.sections[section + 1].title) : tr('Hand in')}</button>
				{:else}
					<button type="button" class={buttonClass('ghost', 'md')} disabled={at === 0} onclick={() => go(-1)}><ArrowLeft class="size-[18px]" />{tr('Back')}</button>
					<span class="flex-1"></span>
					<button type="button" class={buttonClass(picked ? 'primary' : 'secondary', 'md')} onclick={() => go(1)}>{at + 1 >= all.length ? tr('Results') : picked ? tr('Next') : tr('Skip')}<ArrowRight class="size-[18px]" /></button>
				{/if}
			</div>
		</footer>
	{/if}
</div>
