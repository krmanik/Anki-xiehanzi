<!--
  A practice session, full screen. One component for every mode: flashcards,
  meaning / listening / tones quizzes, writing, matching and the topic check.
  Each answer goes into the spaced-repetition schedule as it is given.
  Phones: one column of big tap targets. Desktop: keys 1–4, Space, Esc.
-->
<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Play from '@lucide/svelte/icons/play';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { playHskWord } from '$lib/hskAudio';
	import { castSrc } from '$lib/learn/art';
	import { CHECK_LENGTH, PASS_SCORE } from '$lib/learn/progress';
	import { checkAsk, hanziOptions, meaningOptions, MODE_LABEL, shuffle, toneAnswer, toneOptions, type Ask } from '$lib/learn/quiz';
	import { endSession, type NextStep, type SessionSpec } from '$lib/learn/session.svelte';
	import type { Rating } from '$lib/learn/srs';
	import { progress } from '$lib/learn/store.svelte';
	import { topicKey, type LearnWord } from '$lib/learn/types';
	import { buttonClass, ICON_BUTTON } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import { speak } from '$lib/dict/audio';
	import { cloze, type Example } from '$lib/learn/examples';
	import { examples } from '$lib/learn/examples.svelte';
	import WriteQuiz from './WriteQuiz.svelte';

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
	function sayExample(e: Example) {
		void speak(e[0], { pinyin: e[1], spacing: 0.055, skipRecording: true });
	}

	$effect(() => {
		void i;
		picked = null;
		revealed = false;
		if (!ask) return;
		options =
			ask === 'meaning' ? meaningOptions(word, spec.pool) : ask === 'listen' || ask === 'cloze' ? hanziOptions(word, spec.pool) : toneOptions(word);
		// The listening question speaks first; tones speak after, or the audio gives it away.
		if (ask === 'listen') setTimeout(() => say(word), 250);
	});

	function say(w: LearnWord) {
		void playHskWord(w.s, w.p);
	}

	function record(w: LearnWord, ok: boolean, rating?: Rating) {
		progress.answer(w.s, rating ?? (ok ? 'good' : 'again'));
		results.push({ w, ok });
	}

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
	function rateCard(r: Rating) {
		record(word, r !== 'again', r);
		advance();
	}
	$effect(() => {
		// A new word speaks as it appears; a review waits for the answer.
		if (mode === 'learn' && !revealed && !progress.data.cards[word.s]?.b) {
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
	let misses = 0;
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
		next = spec.then?.() ?? null;
	}

	function onkey(e: KeyboardEvent) {
		if (e.key === 'Escape') return endSession();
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

	const progressShare = $derived(finished ? 1 : mode === 'match' ? matched.length / words.length : i / words.length);
	const RATINGS: { r: Rating; label: string; cls: string }[] = [
		{ r: 'again', label: 'Again', cls: 'bg-err-soft text-err-ink' },
		{ r: 'hard', label: 'Hard', cls: 'bg-warn-soft text-warn-ink' },
		{ r: 'good', label: 'Good', cls: 'bg-ok-soft text-ok-ink' },
		{ r: 'easy', label: 'Easy', cls: 'bg-sunk text-ink' }
	];
	const optionBase =
		'relative flex min-h-14 w-full cursor-pointer items-center rounded-card border-0 px-4 py-3 text-left text-[16px] font-semibold text-ink transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:cursor-default';
</script>

{#snippet example(e: Example, small: boolean)}
	{@const parts = cloze(e[0], word.s)}
	<button
		type="button"
		onclick={() => sayExample(e)}
		class="mx-auto mt-4 block max-w-full cursor-pointer rounded-card border-0 bg-sunk px-4 py-3 text-center transition-colors hover:bg-line/70"
		aria-label="Play the sentence"
	>
		<span class="block font-zh leading-snug text-ink {small ? 'text-[20px]' : 'text-[28px] font-semibold sm:text-[32px]'}" lang="zh-CN">
			{#if parts}{parts.before}<b class="text-ok-ink">{word.s}</b>{parts.after}{:else}{e[0]}{/if}
		</span>
		<span class="block text-[13.5px] text-muted">{e[1]}</span>
		<span class="block text-[14.5px] text-ink/80">{e[2]}</span>
	</button>
{/snippet}

<svelte:window onkeydown={onkey} />

<div class="fixed inset-0 z-50 flex flex-col bg-ground" role="dialog" aria-modal="true" aria-label="{MODE_LABEL[mode]} practice">
	<div class="flex items-center gap-3 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2 sm:gap-5 sm:px-7 sm:pt-5">
		<button type="button" class={ICON_BUTTON} aria-label="Close practice" onclick={endSession}><X class="size-5" /></button>
		<div class="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(progressShare * 100)} aria-valuemin={0} aria-valuemax={100}>
			<div class="h-full rounded-full bg-ok transition-[width] duration-500 ease-spring" style="width:{progressShare * 100}%"></div>
		</div>
		<span class="min-w-12 text-right text-sm font-semibold text-muted tabular-nums">
			{#if mode === 'match'}{matched.length}/{words.length}{:else}{Math.min(i + 1, total)}/{total}{/if}
		</span>
	</div>

	<div class="flex flex-1 items-start justify-center overflow-y-auto px-4 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] sm:items-center sm:pt-0">
		{#key finished ? 'end' : `${i}`}
			<div class="w-full max-w-[600px] motion-safe:animate-[xhz-pop_0.35s_var(--ease-spring)]">
				{#if finished}
					<!-- result -->
					<div class="rounded-tile bg-surface p-7 text-center shadow-raised sm:p-9">
						<img
							src={castSrc(mode === 'check' ? (passed ? 'anna-cheer' : 'mark-rest') : score >= results.length * 0.8 ? 'mark-cheer' : 'paul-point')}
							alt=""
							class="mx-auto -mt-2 mb-2 h-32 w-auto sm:h-36"
						/>
						<div class="text-xs font-semibold tracking-[0.11em] text-muted uppercase">{spec.label}</div>
						<div class="mt-2 text-[72px] leading-none font-extrabold tracking-[-0.05em] text-ink tabular-nums">
							{#if mode === 'match'}{matchSeconds}s{:else}{score}<span class="text-[32px] text-muted">/{results.length}</span>{/if}
						</div>
						<h2 class="mt-3 mb-1 text-2xl font-bold text-ink">
							{#if mode === 'check'}{passed ? 'Topic done' : 'Almost there'}{:else if mode === 'match'}All matched{:else if score === results.length}Perfect{:else}Session done{/if}
						</h2>
						<p class="m-0 text-[15px] text-muted">
							{#if mode === 'check'}
								{passed ? `“${spec.topic?.name}” is marked done.` : `${Math.min(PASS_SCORE, Math.ceil(words.length * 0.8))} right passes. Practise the red ones first.`}
							{:else}
								Each word is scheduled for its next review.
							{/if}
						</p>
						<div class="my-5 flex flex-wrap justify-center gap-1.5">
							{#each results as r, k (k)}
								<span class="rounded-lg px-2.5 py-1 font-zh text-[17px] font-semibold {r.ok ? 'bg-ok-soft text-ok-ink' : 'bg-err-soft text-err-ink'}">{r.w.s}</span>
							{/each}
						</div>
						<div class="flex flex-col justify-center gap-2 sm:flex-row">
							{#if next}
								<button type="button" class={buttonClass('primary', 'lg')} onclick={() => next!.run() || endSession()}>{next.label}<ArrowRight class="size-[18px]" /></button>
								<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => endSession()}>Done for now</button>
							{:else}
								<button type="button" class={buttonClass('primary', 'lg')} onclick={() => endSession()}>Done</button>
							{/if}
						</div>
					</div>
				{:else if mode === 'learn'}
					<!-- flashcard -->
					<div class="rounded-tile bg-surface p-6 text-center shadow-raised sm:p-9">
						<div class="text-xs font-semibold tracking-[0.11em] text-muted uppercase">
							{progress.data.cards[word.s]?.b ? 'Review' : 'New word'} · HSK {word.level}
						</div>
						<button type="button" class="mt-4 cursor-pointer border-0 bg-transparent p-0" aria-label="Play {word.s}" onclick={() => say(word)}>
							<Hanzi s={word.s} p={word.p} class="text-[72px] leading-[1.1] font-bold sm:text-[88px]" />
						</button>
						<div class="min-h-[64px] transition-opacity duration-200 {revealed ? 'opacity-100' : 'opacity-0'}" aria-hidden={!revealed}>
							<div class="text-2xl font-semibold text-ink">{word.y}</div>
							<div class="text-[17px] text-muted">{word.m}</div>
							{#if revealed && ex}{@render example(ex, true)}{/if}
						</div>
						{#if !revealed}
							<button type="button" class="{buttonClass('primary', 'lg')} mt-6 w-full sm:w-auto" onclick={reveal}>
								Show answer <span class="hidden font-medium opacity-60 sm:inline">Space</span>
							</button>
						{:else}
							<div class="mt-6 grid grid-cols-4 gap-2">
								{#each RATINGS as g, k (g.r)}
									<button type="button" class="min-h-14 cursor-pointer rounded-card border-0 text-[15px] font-bold transition-transform active:scale-95 {g.cls}" onclick={() => rateCard(g.r)}>
										{g.label}<span class="hidden text-[11px] font-medium opacity-70 sm:block">{k + 1}</span>
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{:else if mode === 'write'}
					<div class="rounded-tile bg-surface p-5 text-center shadow-raised sm:p-8">
						<div class="text-xs font-semibold tracking-[0.11em] text-muted uppercase">Write it, stroke by stroke</div>
						<div class="mt-2 text-2xl font-semibold text-ink">{word.y}</div>
						<div class="mb-4 text-[16px] text-muted">{word.m}</div>
						<WriteQuiz bind:this={writer} word={word.s} size={[...word.s].length > 2 ? 150 : 220} ondone={wrote} />
						{#if unsure}
							<p class="mt-4 mb-2 text-[14.5px] text-muted">Quite a few strokes missed. Did you know it?</p>
							<div class="flex justify-center gap-2">
								<button type="button" class={buttonClass('primary', 'sm')} onclick={() => judge(true)}>I knew it</button>
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => judge(false)}>Count as missed</button>
							</div>
						{:else}
							<div class="mt-4 flex justify-center gap-2">
								<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => writer?.showMe()}>Show me</button>
								<button type="button" class={buttonClass('ghost', 'sm')} onclick={() => wrote(99, true)}>Skip</button>
							</div>
						{/if}
					</div>
				{:else if mode === 'match'}
					<div class="rounded-tile bg-surface p-4 shadow-raised sm:p-7">
						<div class="mb-4 text-center text-xs font-semibold tracking-[0.11em] text-muted uppercase">Match each word to its meaning</div>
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
											class="min-h-14 cursor-pointer rounded-card border-0 px-3 py-2 transition-all duration-200 {gone
												? 'scale-95 opacity-0'
												: wrong === `${side}:${w.s}`
													? 'bg-err-soft text-err-ink'
													: on
														? 'bg-surface ring-2 ring-ink'
														: 'bg-sunk text-ink hover:bg-line'} {side === 'l' ? 'text-[24px]' : 'text-[14.5px] leading-snug font-semibold'}"
										>
											{#if side === 'l'}<Hanzi s={w.s} p={w.p} class="font-semibold" />{:else}{w.m}{/if}
										</button>
									{/each}
								</div>
							{/each}
						</div>
					</div>
				{:else if ask}
					<!-- meaning / listening / tones -->
					<div class="rounded-tile bg-surface p-5 shadow-raised sm:p-8">
						<div class="text-center text-xs font-semibold tracking-[0.11em] text-muted uppercase">
							{ask === 'meaning' ? 'What does it mean?' : ask === 'listen' ? 'Which word do you hear?' : ask === 'cloze' ? 'Which word fills the gap?' : 'How is it read?'}
						</div>
						<div class="my-5 text-center">
							{#if ask === 'listen'}
								<button type="button" class="{buttonClass('primary', 'lg')} size-20 rounded-full p-0" aria-label="Play again" onclick={() => say(word)}>
									<Play class="size-8 fill-current" />
								</button>
								<div class="mt-2 text-[13px] text-muted">Tap to hear it again</div>
							{:else if ask === 'cloze'}
								{#if picked !== null && ex}
									{@render example(ex, false)}
								{:else if gap && ex}
									<p class="m-0 font-zh text-[28px] leading-snug font-semibold text-ink sm:text-[32px]" lang="zh-CN">
										{gap.before}<span class="mx-1 inline-block w-[2.2em] border-b-[3px] border-ink/70 align-[-0.1em]" aria-label="gap"></span>{gap.after}
									</p>
									<p class="mt-2 mb-0 text-[15.5px] text-muted">{ex[2]}</p>
								{/if}
							{:else if ask === 'tones'}
								<div class="font-zh text-[72px] leading-[1.1] font-bold text-ink sm:text-[84px]" lang="zh-CN">{word.s}</div>
								<div class="text-[16px] text-muted">{word.m}</div>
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
										? 'bg-ok-soft text-ok-ink ring-2 ring-ok'
										: picked === o
											? 'bg-err-soft text-err-ink'
											: 'bg-sunk hover:bg-line'} {ask === 'listen' || ask === 'cloze' ? 'justify-center text-[26px]' : ''}"
								>
									<kbd class="mr-3 hidden size-6 shrink-0 place-items-center rounded-md bg-surface font-sans text-[11px] font-semibold text-muted shadow-pop sm:grid">{k + 1}</kbd>
									{#if ask === 'listen' || ask === 'cloze'}<span class="font-zh" lang="zh-CN">{o}</span>{:else}{o}{/if}
									{#if picked !== null && isAnswer && ask !== 'listen' && ask !== 'cloze'}<Volume2 class="ml-auto size-4 shrink-0" />{/if}
								</button>
							{/each}
						</div>
						{#if picked !== null}
							{@const ok = picked === answer}
							<div class="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
								<div class="text-center text-[15px] sm:text-left {ok ? 'text-ok-ink' : 'text-err-ink'}">
									<b>{ok ? 'Right' : 'Not quite'}</b>
									<span class="text-muted">· <Hanzi s={word.s} p={word.p} class="font-semibold text-ink" /> · {toneAnswer(word)} · {word.m}</span>
								</div>
								<button type="button" class="{buttonClass('primary', 'lg')} w-full sm:w-auto" onclick={advance}>
									{i + 1 >= words.length ? 'See results' : 'Continue'}<ArrowRight class="size-[18px]" />
								</button>
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/key}
	</div>
</div>
