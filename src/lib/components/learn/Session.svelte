<!--
  A practice session, full screen. One component for every mode: flashcards,
  meaning / listening / tones quizzes, writing, matching and the topic check.
  Each answer goes into the spaced-repetition schedule as it is given.
  Phones: one column of big tap targets. Desktop: keys 1–4, Space, Esc.
-->
<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import Check from '@lucide/svelte/icons/check';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Play from '@lucide/svelte/icons/play';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Snail from '@lucide/svelte/icons/snail';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import Bubble from './Bubble.svelte';
	import type { AnswerUndo } from '$lib/learn/store.svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { loadHskLevel, type HskEntry } from '$lib/hsk';
	import WordChips from './WordChips.svelte';
	import WordDetail from './WordDetail.svelte';
	import { slide } from 'svelte/transition';
	import { playHskWord } from '$lib/hskAudio';
	import { castLine, castSrc, endLine, reactionPose, type CastPose } from '$lib/learn/art';
	import Cast from './Cast.svelte';
	import { CHECK_LENGTH, PASS_SCORE } from '$lib/learn/progress';
	import { checkAsk, hanziOptions, meaningOptions, MODE_LABEL, shuffle, toneAnswer, toneOptions, type Ask } from '$lib/learn/quiz';
	import { endSession, type NextStep, type SessionSpec } from '$lib/learn/session.svelte';
	import { isLearned, isMastered, previewWait, type Rating } from '$lib/learn/srs';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { Tween } from 'svelte/motion';
	import { untrack } from 'svelte';
	import { modalFocus } from '$lib/ui/modalFocus';
	import { progress } from '$lib/learn/store.svelte';
	import { topicKey, type LearnWord } from '$lib/learn/types';
	import { buttonClass, ICON_BUTTON, LEARN_CARD, levelChip } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { meanings } from '$lib/meanings.svelte';
	import { playExample } from '$lib/learn/exampleAudio';
	import { cloze, type Example } from '$lib/learn/examples';
	import { examples } from '$lib/learn/examples.svelte';
	import WriteQuiz from './WriteQuiz.svelte';
	import { msg, tr } from '$lib/tr';

	let { spec }: { spec: SessionSpec } = $props();

	// svelte-ignore state_referenced_locally
	const words = spec.words;
	// svelte-ignore state_referenced_locally
	const mode = spec.mode;
	const total = mode === 'match' ? words.length : words.length;

	let i = $state(0);
	let results = $state<{ w: LearnWord; ok: boolean }[]>([]);
	let finished = $state(false);
	let matchSeconds = $state(0);

	const word = $derived(words[Math.min(i, words.length - 1)]);
	/** What this step asks, for the quiz modes. */
	const ask = $derived<Ask | null>(
		mode === 'check' ? checkAsk(i) : mode === 'meaning' || mode === 'listen' || mode === 'tones' || mode === 'cloze' ? mode : null
	);

	// ── choice questions ──
	let options = $state<string[]>([]);
	let picked = $state<string | null>(null);
	const answer = $derived(ask === 'meaning' ? word.m : ask === 'listen' || ask === 'cloze' ? word.s : ask === 'tones' ? toneAnswer(word) : '');

	// Example sentences: on the flashcard's back, and the whole of a gap-fill.
	void examples.ensure(words.map((w) => w.level));
	const ex = $derived<Example | undefined>(examples.of(word.s, word.level)[0]);
	const gap = $derived(ex ? cloze(ex[0], word.s) : null);
	function sayExample(e: Example, rate = 1) {
		void playExample(e, rate);
	}

	/** A second tap on the same word or sentence within a few seconds replays it slowly. */
	let lastTap = { key: '', at: 0 };
	let slowKey = $state('');
	function tapRate(key: string): number {
		const now = Date.now();
		const slow = lastTap.key === key && now - lastTap.at < 4000;
		lastTap = slow ? { key: '', at: 0 } : { key, at: now };
		if (slow) {
			slowKey = key;
			setTimeout(() => slowKey === key && (slowKey = ''), 2500);
		}
		return slow ? SLOW : 1;
	}
	const SLOW = 0.65;

	// The list entries behind the chips and More info: part of speech, frequency, measure words.
	let entries = $state<Record<string, HskEntry>>({});
	const wanted = new Set(words.map((w) => w.s));
	for (const lv of new Set(words.map((w) => w.level)))
		loadHskLevel('new', lv)
			.then((list) => {
				for (const e of list) if (wanted.has(e.s) && !entries[e.s]) entries[e.s] = e;
			})
			.catch(() => {});
	const entry = $derived(entries[word.s]);

	/** More info stays open from card to card once opened (remembered in this browser). */
	let moreOpen = $state(typeof localStorage !== 'undefined' && localStorage.getItem('xhz-learn-more') === '1');
	function toggleMore() {
		moreOpen = !moreOpen;
		try {
			localStorage.setItem('xhz-learn-more', moreOpen ? '1' : '0');
		} catch {
			// private mode
		}
	}

	$effect(() => {
		void i;
		picked = null;
		// A new word has nothing to recall yet: it opens with its answer showing.
		revealed = mode === 'learn' && !untrack(() => progress.data.cards[word.s]?.b);
		if (!ask) return;
		options =
			ask === 'meaning' ? meaningOptions(word, spec.pool) : ask === 'listen' || ask === 'cloze' ? hanziOptions(word, spec.pool) : toneOptions(word);
		// The listening question speaks first; tones speak after, or the audio gives it away.
		if (ask === 'listen') setTimeout(() => say(word), 250);
	});

	function say(w: LearnWord, rate = 1) {
		void playHskWord(w.s, w.p, rate);
	}

	/** Flashcard ratings that can be taken back, newest last. */
	let undos = $state<{ u: AnswerUndo; i: number }[]>([]);
	function record(w: LearnWord, ok: boolean, rating?: Rating) {
		const u = progress.answer(w.s, rating ?? (ok ? 'good' : 'again'));
		if (mode === 'learn' && u) undos.push({ u, i });
		results.push({ w, ok });
		sfx.play(!ok ? 'wrong' : streak > 0 && streak % 5 === 0 ? 'streak' : 'right');
	}

	// Words known before the session, for the "+3 learned" count on the result.
	const cardsNow = () => Object.values(progress.data.cards);
	const learnedBefore = cardsNow().filter(isLearned).length;
	const masteredBefore = cardsNow().filter(isMastered).length;
	const gained = new Tween(0, { duration: 900 });
	const gainedMastered = new Tween(0, { duration: 900 });
	const MILESTONES = [10, 50, 100, 300, 500, 1000, 2000, 3000, 5000, 11000];
	let learnedNow = $state(0);
	const milestone = $derived(MILESTONES.find((m) => m > learnedNow) ?? learnedNow);

	function advance() {
		if (i + 1 >= words.length) finish();
		else i++;
	}

	function choose(o: string) {
		if (picked !== null) return;
		picked = o;
		const ok = o === answer;
		record(word, ok);
		if (ask === 'cloze' && ex) sayExample(ex);
		else if (ask !== 'listen' || !ok) say(word);
		// No auto-advance: a miss needs time to see why. Continue (Enter) moves on.
	}

	// ── flashcards ──
	let revealed = $state(false);
	function reveal() {
		if (revealed) return;
		revealed = true;
		say(word);
	}
	// Lin's poses (and blink frames) load up front, so a swap never shows a blank frame.
	if (typeof Image !== 'undefined')
		for (const p of ['teacher-lin-point', 'teacher-lin-cheer', 'teacher-lin-wave'] as const)
			for (const blink of [false, true]) new Image().src = castSrc(p, blink);
	/** Lin beside the card reacts to each rating for a moment: a cheer for good and easy, a wave to keep going. */
	let linPose = $state<CastPose>('teacher-lin-point');
	let linTimer: ReturnType<typeof setTimeout> | undefined;
	let linLine = $state<[string, string] | null>(null);
	function rateCard(r: Rating) {
		record(word, r !== 'again', r);
		const ok = r === 'good' || r === 'easy';
		linPose = ok ? 'teacher-lin-cheer' : 'teacher-lin-wave';
		linLine = castLine(linPose, ok, results.length);
		clearTimeout(linTimer);
		linTimer = setTimeout(() => {
			linPose = 'teacher-lin-point';
			linLine = null;
		}, 1600);
		advance();
	}
	/** Takes back the last rating: its schedule, the day's counts, and the card comes back revealed. */
	function undo() {
		const last = undos.pop();
		if (!last) return;
		progress.undo(last.u);
		results.pop();
		finished = false;
		i = last.i;
		// the reset effect hides the answer when i changes; show it again after
		setTimeout(() => (revealed = true));
	}
	$effect(() => {
		// A new word speaks as it appears; a review waits for the answer.
		if (mode === 'learn' && !untrack(() => progress.data.cards[word.s]?.b)) {
			const w = word;
			setTimeout(() => say(w), 250);
		}
	});

	// ── writing ──
	let writer = $state<{ showMe: () => void }>();
	/**
	 * Stroke matching is strict, and a shaky finger is not a wrong answer: a
	 * finished word with many misses asks before it counts as missed.
	 */
	let unsure = $state(false);
	function wrote(misses: number, gaveUp: boolean) {
		const ok = !gaveUp && misses <= 3 * [...word.s].length;
		say(word);
		if (!ok && !gaveUp) {
			unsure = true;
			return;
		}
		record(word, ok);
		advance();
	}
	function judge(ok: boolean) {
		unsure = false;
		record(word, ok);
		advance();
	}

	// ── matching ──
	const left = shuffle(words);
	const right = shuffle(words);
	let sel = $state<{ side: 'l' | 'r'; s: string } | null>(null);
	let matched = $state<string[]>([]);
	let wrong = $state<string | null>(null);
	let misses = $state(0);
	const started = Date.now();
	function tap(side: 'l' | 'r', s: string) {
		if (matched.includes(s)) return;
		if (side === 'l') say(words.find((w) => w.s === s)!);
		if (!sel || sel.side === side) {
			sel = { side, s };
			return;
		}
		if (sel.s === s) {
			matched.push(s);
			const w = words.find((x) => x.s === s)!;
			record(w, true);
			sel = null;
			if (matched.length === words.length) {
				matchSeconds = Math.round((Date.now() - started) / 1000);
				setTimeout(finish, 350);
			}
		} else {
			misses++;
			wrong = `${side}:${s}`;
			setTimeout(() => (wrong = null), 400);
			sel = null;
		}
	}

	// ── end ──
	const score = $derived(results.filter((r) => r.ok).length);
	const passed = $derived(mode === 'check' && score >= Math.min(PASS_SCORE, Math.ceil(words.length * 0.8)));
	/** The follow-up offered on the result screen, worked out once the answers are in. */
	let next = $state<NextStep | null>(null);
	function finish() {
		finished = true;
		if (mode === 'check' && spec.topic) {
			const needed = Math.min(PASS_SCORE, Math.ceil(words.length * 0.8));
			// A short topic is checked out of its own length, scaled to ten.
			if (score >= needed) progress.recordCheck(topicKey(spec.topic), Math.round((score / words.length) * CHECK_LENGTH));
		}
		sfx.play(passed ? 'seal' : 'done');
		learnedNow = cardsNow().filter(isLearned).length;
		setTimeout(() => {
			gained.target = learnedNow - learnedBefore;
			gainedMastered.target = cardsNow().filter(isMastered).length - masteredBefore;
		}, 300);
		next = spec.then?.() ?? null;
	}

	function onkey(e: KeyboardEvent) {
		if (e.key === 'Escape') return endSession();
		if (mode === 'learn' && undos.length && (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace')) {
			e.preventDefault();
			return undo();
		}
		if (finished) {
			if (e.key === 'Enter' && next) {
				e.preventDefault();
				if (!next.run()) endSession();
			}
			return;
		}
		if (mode === 'learn') {
			if (e.key === ' ' || e.key === 'Enter') {
				e.preventDefault();
				if (!revealed) reveal();
				else rateCard('good');
			}
			if (revealed && (e.key === 'i' || e.key === 'I')) toggleMore();
			const n = Number(e.key);
			if (revealed && n >= 1 && n <= 4) rateCard((['again', 'hard', 'good', 'easy'] as const)[n - 1]);
			return;
		}
		if (ask && picked !== null && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			return advance();
		}
		const n = Number(e.key);
		if (ask && picked === null && n >= 1 && n <= options.length) choose(options[n - 1]);
	}

	/** Right answers in a row, counted back from the latest. Every fifth gets a cheer. */
	const streak = $derived.by(() => {
		let n = 0;
		for (let k = results.length - 1; k >= 0 && results[k].ok; k--) n++;
		return n;
	});

	/** Lin steps back for the result, for listening (Chen Jia speaks) and while the answer bar's cast reacts. */
	const coachAway = $derived(finished || ask === 'listen' || (ask !== null && picked !== null));

	/** No misses, in the answers and the matching: the bar turns warm and Lin cheers. */
	const perfect = $derived(finished && results.length > 0 && score === results.length && misses === 0);
	/** Who closes the session, and what they say. */
	const end = $derived(
		endLine({ learned: Math.max(0, learnedNow - learnedBefore), perfect, passed: mode === 'check' ? passed : null, score, total: results.length })
	);
	const progressShare = $derived(finished ? 1 : mode === 'match' ? matched.length / words.length : results.length / words.length);
	const RATINGS: { r: Rating; label: string; cls: string }[] = [
		{ r: 'again', label: msg('Again'), cls: 'bg-err-soft text-err-ink ring-err/25 hover:ring-err/60' },
		{ r: 'hard', label: msg('Hard'), cls: 'bg-warn-soft text-warn-ink ring-warn/25 hover:ring-warn/60' },
		{ r: 'good', label: msg('Good'), cls: 'bg-ok-soft text-ok-ink ring-ok/25 hover:ring-ok/60' },
		{ r: 'easy', label: msg('Easy'), cls: 'bg-sky-100 text-sky-800 ring-sky-400/30 hover:ring-sky-500/60 dark:bg-sky-400/15 dark:text-sky-200' }
	];

	/** Answer tiles: white on a hairline, lift on hover, squish on press; right and wrong get a ring. */
	const optionBase =
		'relative flex min-h-14 w-full items-center rounded-xl border px-4 py-3 text-start text-[16px] font-semibold transition-[transform,box-shadow,opacity] duration-300 ease-spring disabled:cursor-default';
	const optionIdle =
		'cursor-pointer border-line bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:-translate-y-0.5 hover:shadow-raised active:scale-[0.96] active:duration-75';
	const optionOk = 'border-transparent bg-ok-soft text-ok-ink ring-2 ring-ok';
	const optionErr = 'border-transparent bg-err-soft text-err-ink ring-2 ring-err';
</script>

{#snippet example(e: Example, small: boolean)}
	{@const parts = cloze(e[0], word.s)}
	{@const key = `e:${e[0]}`}
	<div class="mx-auto mt-4 flex w-fit max-w-full items-stretch gap-1 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
		<button
			type="button"
			onclick={() => sayExample(e, tapRate(key))}
			class="min-w-0 flex-1 cursor-pointer rounded-xl border-0 bg-transparent px-3 py-2 text-center transition-colors hover:bg-sunk/70"
			aria-label={tr('Play the sentence; tap again to hear it slowly')}
		>
			<span class="block font-zh leading-snug text-ink {small ? 'text-[21px]' : 'text-[28px] font-semibold sm:text-[32px]'}" lang="zh-CN">
				{#if parts}{parts.before}<b class="text-ok-ink">{word.s}</b>{parts.after}{:else}{e[0]}{/if}
			</span>
			<span class="mt-0.5 block text-[13.5px] text-muted">{e[1]}</span>
			<span class="block text-[14.5px] text-ink/80">{e[2]}</span>
		</button>
		<div class="flex flex-col justify-center gap-1">
			<button type="button" class="{ICON_BUTTON} size-9" title={tr('Play')} aria-label={tr('Play the sentence')} onclick={() => sayExample(e)}>
				<Volume2 class="size-[18px]" />
			</button>
			<button type="button" class="{ICON_BUTTON} size-9 {slowKey === key ? 'bg-ok-soft text-ok-ink' : ''}" title={tr('Play slowly')} aria-label={tr('Play the sentence slowly')} onclick={() => sayExample(e, SLOW)}>
				<Snail class="size-[18px]" />
			</button>
		</div>
	</div>
{/snippet}

<svelte:window onkeydown={onkey} />

<div use:modalFocus class="xhz-learn fixed inset-0 z-50 flex flex-col bg-ground outline-none" role="dialog" aria-modal="true" aria-label={tr(MODE_LABEL[mode])}>
	<div class="flex items-center gap-3 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2 sm:gap-5 sm:px-7 sm:pt-5">
		<button type="button" class={ICON_BUTTON} aria-label={tr('Close practice')} onclick={endSession}><X class="size-5" /></button>
		<div class="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(progressShare * 100)} aria-valuemin={0} aria-valuemax={100}>
			<div class="h-full rounded-full transition-[width,background-color] duration-500 ease-spring {perfect ? 'bg-warn' : 'bg-ok'}" style="width:{progressShare * 100}%"></div>
		</div>
		{#if mode === 'learn' && undos.length}
			<button type="button" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-sunk px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-line" title={tr('Undo the last rating (Z)')} onclick={undo}>
				<Undo2 class="size-4" />{tr('Undo')}
			</button>
		{/if}
		<span class="min-w-12 text-end text-sm font-semibold text-muted tabular-nums">
			{#if mode === 'match'}{matched.length}/{words.length}{:else}{Math.min(i + 1, total)}/{total}{/if}
		</span>
	</div>

	<div class="flex flex-1 items-start justify-center overflow-y-auto px-4 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
		<!-- the card sits in the middle of the screen; my-auto keeps a tall card scrollable from its top -->
		<div class="relative w-full max-w-[640px] sm:my-auto">
		<!-- wide screens: Teacher Lin beside the card (outside it, so the card stays centred); she steps back while the answer bar's cast reacts -->
		<span class="absolute top-1/2 end-full me-6 hidden w-max -translate-y-1/2 transition-opacity duration-300 lg:block {coachAway ? 'opacity-0' : 'opacity-100'}" aria-hidden="true">
			<span class="relative flex">
				{#if linLine}<Bubble line={linLine} tail="bottom" class="absolute bottom-full start-2 mb-1 w-max max-w-[220px]" />{/if}
				<!-- not keyed: a pose change swaps the picture in place (preloaded), no remount, no flash -->
				<Cast pose={linPose} class="h-[250px]" />
			</span>
		</span>
		{#key finished ? 'end' : `${i}`}
			<div class="w-full max-w-[640px] min-w-0 motion-safe:animate-[xhz-fade_0.2s_ease-out]">
				{#if finished}
					<!-- result -->
					<div class="{LEARN_CARD} relative p-7 text-center sm:p-9">
						{#if passed}
							<!-- the topic's seal, stamped on -->
							<span class="seal absolute top-5 end-5 grid size-[72px] place-items-center rounded-lg border-[3px] border-err bg-err-soft/60 font-zh text-[22px] leading-[1.05] font-bold text-err sm:size-[84px] sm:text-[26px]" aria-label={tr('Topic sealed')} lang="zh-CN">合格</span>
						{/if}
						<!-- Finch-style: the result is said by one of the cast, in a bubble -->
						<div class="mb-3 flex items-end justify-center gap-1">
							<Cast pose={end.pose} class="-mt-2 h-40 sm:h-48" />
							<Bubble line={end.line} class="mb-24 max-w-[230px] sm:mb-28" />
						</div>
						<div class="text-xs font-semibold tracking-[0.11em] text-muted uppercase">{tr(spec.label)}</div>
						<div class="mt-2 text-[72px] leading-none font-extrabold tracking-[-0.05em] text-ink tabular-nums">
							{#if mode === 'match'}{matchSeconds}s{:else}{score}<span class="text-[32px] text-muted">/{results.length}</span>{/if}
						</div>
						<h2 class="mt-3 mb-1 text-2xl font-bold text-ink">
							{#if mode === 'check'}{passed ? tr('Topic done') : tr('Almost there')}{:else if mode === 'match'}{misses ? tr('All matched') : tr('Perfect match')}{:else if perfect}{tr('Perfect')}{:else}{tr('Session done')}{/if}
						</h2>
						<p class="m-0 text-[15px] text-muted">
							{#if mode === 'check'}
								{passed ? tr('“{topic}” is marked done.', { topic: tr(spec.topic?.name ?? '') }) : tr('{n} right passes. Practise the red ones first.', { n: Math.min(PASS_SCORE, Math.ceil(words.length * 0.8)) })}
							{:else}
								{tr('Each word is scheduled for its next review.')}
							{/if}
						</p>
						<div class="my-5 flex flex-wrap justify-center gap-1.5">
							{#each results as r, k (k)}
								<span class="rounded-lg px-2.5 py-1 font-zh text-[17px] font-semibold {r.ok ? 'bg-ok-soft text-ok-ink' : 'bg-err-soft text-err-ink'}">{r.w.s}</span>
							{/each}
						</div>
						{#if learnedNow > 0}
							<div class="mx-auto mb-6 max-w-[320px]">
								<div class="text-[15px] font-semibold text-ink tabular-nums">
									{tr('+{n} learned', { n: Math.round(gained.current) })}{#if gainedMastered.target > 0} {`· ${tr('+{n} mastered', { n: Math.round(gainedMastered.current) })}`}{/if}
								</div>
								<div class="mt-2 h-2 overflow-hidden rounded-full bg-line">
									<div class="h-full rounded-full bg-ok" style="width:{Math.min(1, (learnedBefore + gained.current) / milestone) * 100}%"></div>
								</div>
								<div class="mt-1 text-[13px] text-muted tabular-nums">{tr('{n} / {all} words', { n: learnedBefore + Math.round(gained.current), all: milestone })}</div>
							</div>
						{/if}
						<div class="flex flex-col justify-center gap-2 sm:flex-row">
							{#if next}
								<button type="button" class={buttonClass('primary', 'lg')} onclick={() => next!.run() || endSession()}>{tr(next.label)}<ArrowRight class="size-[18px]" /></button>
								<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => endSession()}>{tr('Done for now')}</button>
							{:else}
								<button type="button" class={buttonClass('primary', 'lg')} onclick={() => endSession()}>{tr('Done')}</button>
							{/if}
						</div>
					</div>
				{:else if mode === 'learn'}
					<!-- flashcard -->
					{@const known = !!progress.data.cards[word.s]?.b}
					<div class="{LEARN_CARD} p-6 text-center sm:p-9">
						<div class="flex items-center justify-center gap-1.5">
							<span class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold {known ? 'bg-sunk text-muted' : 'bg-ok-soft text-ok-ink'}">
								<i class="size-1.5 rounded-full {known ? 'bg-muted' : 'bg-ok'}"></i>{known ? tr('Review') : tr('New word')}
							</span>
							<span class="inline-flex h-7 items-center rounded-full px-3 text-[12.5px] font-bold {levelChip(word.level)}">HSK {word.level}</span>
						</div>
						<button type="button" class="mt-3 cursor-pointer rounded-2xl border-0 bg-transparent px-3 transition-transform active:scale-[0.97]" aria-label={tr('Play {s}; tap again to hear it slowly', { s: word.s })} onclick={() => say(word, tapRate(`w:${word.s}`))}>
							<Hanzi s={word.s} p={word.p} class="text-[72px] leading-[1.1] font-bold sm:text-[100px]" />
						</button>
						<div class="relative">
						{#if !revealed}
							<!-- the front: the answer's space is kept (no jump on reveal), so it holds the prompt -->
							<div class="absolute inset-0 grid place-items-center text-[15px] text-muted">{tr('Say it aloud, recall the meaning, then reveal.')}</div>
						{/if}
						<div class="transition-opacity duration-200 {revealed ? 'opacity-100' : 'opacity-0'}" aria-hidden={!revealed} inert={!revealed}>
							<div class="text-2xl font-semibold text-ink">{word.y}{#if slowKey === `w:${word.s}`}<span class="ms-2 align-middle text-[12px] font-semibold text-ok-ink">{tr('slow')}</span>{/if}</div>
							<div class="mb-3 text-[17px] text-muted"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></div>
							<WordChips {entry} onsay={(s, y) => void playHskWord(s, y)} />
							<!-- laid out before the reveal too, so the centred card does not jump -->
							{#if ex}{@render example(ex, true)}{/if}
						</div>
						</div>
						<!-- front and back keep one height (the card is centred, so any growth moves it):
						     the breakdown link and the button row hold their places on both sides -->
						<button type="button" class="mx-auto mt-3 inline-flex cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-3 py-1.5 text-[13.5px] font-semibold text-muted transition-colors hover:bg-sunk hover:text-ink {revealed ? '' : 'invisible'}" aria-expanded={moreOpen} onclick={toggleMore} title={tr('Key I')} tabindex={revealed ? 0 : -1}>
							{moreOpen ? tr('Hide breakdown') : tr('Full breakdown')}<ChevronDown class="size-4 transition-transform {moreOpen ? 'rotate-180' : ''}" />
						</button>
						{#if moreOpen && revealed}
							<div class="mt-2 rounded-2xl bg-ground/60 p-4 sm:p-5" transition:slide={{ duration: 220 }}><WordDetail {word} {entry} /></div>
						{/if}
						<div class="mt-5 grid min-h-[60px] grid-cols-4 gap-2">
							{#if !revealed}
								<button type="button" class="{buttonClass('primary', 'lg')} col-span-4 h-full min-h-[60px] w-full" onclick={reveal}>{tr('Show answer')}</button>
							{:else}
								{#each RATINGS as g, k (g.r)}
									<button type="button" title={tr('Key {n}', { n: k + 1 })} class="flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-0 ring-1 ring-inset transition-[transform,box-shadow] duration-200 ease-spring hover:-translate-y-0.5 active:scale-95 {g.cls}" onclick={() => rateCard(g.r)}>
										<span class="text-[15px] font-bold">{tr(g.label)}</span>
										<span class="text-[12px] font-semibold opacity-75 tabular-nums">{previewWait(progress.data.cards[word.s], g.r, Date.now())}</span>
									</button>
								{/each}
							{/if}
						</div>
						<p class="mt-3 mb-0 hidden text-[12px] text-muted sm:block">
							{#if revealed}<kbd>1</kbd>–<kbd>4</kbd> {tr('rate')}<span class="mx-1.5">·</span><kbd>Z</kbd> {tr('undo')}<span class="mx-1.5">·</span><kbd>I</kbd> {tr('breakdown')}{:else}<kbd>{tr('Space^key')}</kbd> {tr('show the answer')}{/if}
						</p>
					</div>
				{:else if mode === 'write'}
					<div class="{LEARN_CARD} p-5 text-center sm:p-8">
						<div class="text-xs font-semibold tracking-[0.11em] text-muted uppercase">{tr('Write it, stroke by stroke')}</div>
						<div class="mt-2 text-2xl font-semibold text-ink">{word.y}</div>
						<div class="mb-4 text-[16px] text-muted"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></div>
						<WriteQuiz bind:this={writer} word={word.s} size={[...word.s].length > 2 ? 150 : 220} ondone={wrote} />
						{#if unsure}
							<p class="mt-4 mb-2 text-[14.5px] text-muted">{tr('Quite a few strokes missed. Did you know it?')}</p>
							<div class="flex justify-center gap-2">
								<button type="button" class={buttonClass('primary', 'sm')} onclick={() => judge(true)}>{tr('I knew it')}</button>
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => judge(false)}>{tr('Count as missed')}</button>
							</div>
						{:else}
							<div class="mt-4 flex justify-center gap-2">
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => writer?.showMe()}>{tr('Show me')}</button>
								<button type="button" class={buttonClass('ghost', 'sm')} onclick={() => wrote(99, true)}>{tr('Skip')}</button>
							</div>
						{/if}
					</div>
				{:else if mode === 'match'}
					<div class="{LEARN_CARD} p-4 sm:p-7">
						<div class="mb-4 text-center text-xs font-semibold tracking-[0.11em] text-muted uppercase">{tr('Match each word to its meaning')}</div>
						<div class="grid grid-cols-2 gap-2.5">
							{#each [['l', left], ['r', right]] as [side, list] (side)}
								<div class="grid grid-cols-1 gap-2.5">
									{#each list as LearnWord[] as w (w.s)}
										{@const gone = matched.includes(w.s)}
										{@const on = sel?.side === side && sel.s === w.s}
										<button
											type="button"
											disabled={gone}
											onclick={() => tap(side as 'l' | 'r', w.s)}
											class="min-h-14 rounded-xl border px-3 py-2 transition-[transform,box-shadow,opacity] duration-300 ease-spring {gone
												? 'scale-95 border-transparent opacity-0'
												: wrong === `${side}:${w.s}`
													? optionErr
													: on
														? 'cursor-pointer border-transparent bg-ok-soft text-ok-ink ring-2 ring-ok'
														: optionIdle} {side === 'l' ? 'text-[24px]' : 'text-[14.5px] leading-snug font-semibold'}"
										>
											{#if side === 'l'}<Hanzi s={w.s} p={w.p} class="font-semibold" />{:else}<span><Meaning word={w.s} level={w.level} pinyin={w.p} english={w.m} /></span>{/if}
										</button>
									{/each}
								</div>
							{/each}
						</div>
					</div>
				{:else if ask}
					<!-- meaning / listening / tones -->
					<div class="{LEARN_CARD} overflow-hidden p-5 sm:p-8">
						<div class="text-center text-xs font-semibold tracking-[0.11em] text-muted uppercase">
							{ask === 'meaning' ? tr('What does it mean?') : ask === 'listen' ? tr('Which word do you hear?') : ask === 'cloze' ? tr('Which word fills the gap?') : tr('How is it read?')}
						</div>
						<div class="my-5 text-center">
							{#if ask === 'listen'}
									<div class="flex items-end justify-center gap-4">
										<!-- one figure per screen: in listening, Chen Jia speaks and then reacts herself -->
										{#key picked === null ? 'ask' : picked === answer}
											<span class="hidden motion-safe:animate-[xhz-fade_0.25s_ease-out] sm:inline-block"><Cast pose={picked === null ? 'chen-jia-point' : picked === answer ? 'chen-jia-cheer' : 'chen-jia-think'} class="h-36" /></span>
										{/key}
										<div class="sm:mb-12">
											<button type="button" class="{buttonClass('primary', 'lg')} size-20 rounded-full p-0" aria-label={tr('Play again')} onclick={() => say(word)}>
												<Play class="size-8 fill-current" />
											</button>
											<div class="mt-2 text-[13px] text-muted">{tr('Tap to hear it again')}</div>
										</div>
									</div>
							{:else if ask === 'cloze'}
								{#if picked !== null && ex}
									{@render example(ex, false)}
								{:else if gap && ex}
									<p class="m-0 font-zh text-[28px] leading-snug font-semibold text-ink sm:text-[32px]" lang="zh-CN">
										{gap.before}<span class="mx-1 inline-block w-[2.2em] border-b-[3px] border-ink/70 align-[-0.1em]" aria-label={tr('gap')}></span>{gap.after}
									</p>
									<p class="mt-2 mb-0 text-[15.5px] text-muted">{ex[2]}</p>
								{/if}
							{:else if ask === 'tones'}
								<div class="font-zh text-[72px] leading-[1.1] font-bold text-ink sm:text-[84px]" lang="zh-CN">{word.s}</div>
								<div class="text-[16px] text-muted"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></div>
							{:else}
								<Hanzi s={word.s} p={word.p} class="text-[72px] leading-[1.1] font-bold sm:text-[84px]" />
							{/if}
						</div>
						<div class="grid gap-2.5 sm:grid-cols-2">
							{#each options as o, k (o)}
								{@const isAnswer = o === answer}
								<button
									type="button"
									disabled={picked !== null}
									onclick={() => choose(o)}
									class="{optionBase} {picked !== null && isAnswer
											? optionOk
											: picked === o
												? optionErr
												: picked !== null
													? 'border-line bg-surface text-ink opacity-55'
													: optionIdle} {ask === 'listen' || ask === 'cloze' ? 'justify-center text-[26px]' : ''}"
								>
									<kbd class="me-3 hidden size-6 shrink-0 place-items-center rounded-md bg-sunk font-sans text-[11px] font-semibold text-muted sm:grid">{k + 1}</kbd>
									{#if ask === 'listen' || ask === 'cloze'}<span class="font-zh" lang="zh-CN">{o}</span>{:else if ask === 'meaning'}<bdi lang={meanings.language.code}>{o}</bdi>{:else}{o}{/if}
									{#if picked !== null && isAnswer && ask !== 'listen' && ask !== 'cloze'}<Volume2 class="ms-auto size-4 shrink-0" />{/if}
								</button>
							{/each}
						</div>
						{#if picked !== null}
								{@const ok = picked === answer}
								{@const cheer = ok && streak >= 5 && streak % 5 === 0}
								{@const solo = ask === 'listen'}
								{@const praise = cheer ? tr('{streak} in a row!', { streak }) : tr(castLine(solo ? 'chen-jia-cheer' : reactionPose(true, results.length), true, results.length >> 2)[1])}
								{@const reactor = solo ? (ok ? 'chen-jia-cheer' : 'chen-jia-think') : cheer ? 'teacher-lin-cheer' : reactionPose(ok, results.length)}
								<!-- the answer bar: one of the cast reacts, then Continue -->
								<div class="relative -mx-5 mt-6 -mb-5 flex flex-col gap-3 py-4 pe-5 ps-[96px] sm:-mx-8 sm:-mb-8 sm:min-h-[104px] sm:flex-row sm:items-center sm:py-5 sm:pe-8 {solo ? 'sm:ps-8' : 'sm:ps-[136px]'} {ok ? 'bg-ok-soft' : 'bg-err-soft'}">
									<span class="absolute bottom-0 start-4 h-[92px] motion-safe:animate-[xhz-fade_0.25s_ease-out] sm:start-7 sm:h-[118px] {solo ? 'sm:hidden' : ''}">
										<Cast pose={reactor} class="h-full" />
									</span>
									<!-- Duolingo-style: one headline with an icon, then the answer, big -->
									<div class="min-w-0 flex-1">
										<div class="flex items-center gap-2.5 {ok ? 'text-ok-ink' : 'text-err-ink'}">
											<span class="grid size-8 shrink-0 place-items-center rounded-full {ok ? 'bg-ok' : 'bg-err'} text-white">
												{#if ok}<Check class="size-5" strokeWidth={3} />{:else}<X class="size-5" strokeWidth={3} />{/if}
												<span class="sr-only">{ok ? tr('Right^correct') : tr('Not quite')}</span>
											</span>
											<b class="text-[22px] leading-tight tracking-[-0.02em]">{ok ? praise : tr('Correct answer:')}</b>
										</div>
										<div class="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-ink">
											<Hanzi s={word.s} p={word.p} class="text-[30px] leading-none font-semibold" />
											<span class="text-[19px] font-semibold">{toneAnswer(word)}</span>
											<span class="text-[17px] text-ink/80"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></span>
										</div>
									</div>
								<button type="button" class="{buttonClass('primary', 'lg')} w-full shrink-0 sm:w-auto" onclick={advance}>
									{i + 1 >= words.length ? tr('See results') : tr('Continue')}<ArrowRight class="size-[18px]" />
								</button>
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/key}
		</div>
	</div>
</div>

<style>
	/* the topic seal: pressed down hard, a little crooked */
	.seal {
		transform: rotate(-8deg);
		animation: seal-stamp 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) 0.25s both;
	}
	@keyframes seal-stamp {
		from {
			opacity: 0;
			transform: rotate(-8deg) scale(2.4);
		}
		to {
			opacity: 1;
			transform: rotate(-8deg) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.seal {
			animation: none;
		}
	}
</style>
