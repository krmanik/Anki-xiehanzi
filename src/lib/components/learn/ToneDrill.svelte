<!--
  Tone drills, one word after another. `hear`: a word plays, pick each
  syllable's tone. `say`: read a word aloud; the page tells the tone it heard
  and draws the voice over the right shape. The voice stays on this page.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import Mic from '@lucide/svelte/icons/mic';
	import Square from '@lucide/svelte/icons/square';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import X from '@lucide/svelte/icons/x';
	import { playHskWord } from '$lib/hskAudio';
	import { Mic as Recorder, type Take } from '$lib/learn/mic.svelte';
	import { pitchTrack } from '$lib/learn/pitch';
	import { nextWord, pattern, toneWords, type ToneWord } from '$lib/learn/sounds';
	import { sounds } from '$lib/learn/soundStore.svelte';
	import { path, progress } from '$lib/learn/store.svelte';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { hearTones, type Heard } from '$lib/learn/toneModel';
	import { buttonClass, ICON_BUTTON, LEARN_CARD, LEARN_TILE, learnChipClass } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import ToneShape from './ToneShape.svelte';
	import { msg, tr } from '$lib/tr';

	let { kind }: { kind: 'hear' | 'say' } = $props();

	const n = $derived(sounds.data.n ?? 1);
	/** Words up to the learner's level, HSK 2 at least: enough of every tone pair. */
	const words = $derived(toneWords((path.chapters ?? []).filter((c) => Number(c.level) <= Math.max(2, Number(progress.data.current.level))).flatMap((c) => c.topics.flatMap((t) => t.words)), n));
	let word = $state.raw<ToneWord | null>(null);
	let picks = $state<number[]>([]);
	let heard = $state.raw<Heard[] | null>(null);
	let take = $state.raw<Take | null>(null);
	/** This visit's answers, newest last. */
	let run = $state<boolean[]>([]);

	const picked = $derived(!!word && picks.filter(Boolean).length === word.units.length);
	const over = $derived(kind === 'hear' ? picked : !!heard);
	const ok = $derived(kind === 'hear' ? !!word?.units.every((u, i) => u.tone === picks[i]) : !!heard?.every((h) => h.ok !== false));
	const TONE_NAMES = ['', msg('1st tone'), msg('2nd tone'), msg('3rd tone'), msg('4th tone'), msg('Neutral tone')];

	const mic = new Recorder();
	let mine: HTMLAudioElement | undefined;
	onMount(() => {
		deal();
		return () => {
			mine?.pause();
			mic.free();
		};
	});
	function deal(play = false) {
		mic.stop();
		word = nextWord(words, sounds.data[kind], word?.s);
		picks = word.units.map(() => 0);
		heard = take = null;
		if (play && kind === 'hear') say();
	}
	const say = (rate = 1) => word && void playHskWord(word.s, word.p, rate);
	function done(right: boolean) {
		sounds.record(kind, pattern(word!), right);
		run = [...run, right].slice(-10);
		sfx.play(right ? 'right' : 'wrong');
	}
	function pick(i: number, tone: number) {
		if (picked) return;
		picks[i] = tone;
		if (picks.every(Boolean)) done(word!.units.every((u, k) => u.tone === picks[k]));
	}
	async function speak() {
		if (mic.state === 'recording') return mic.stop();
		const w = word!;
		const t = await mic.record(4, 600);
		if (!t || w !== word) return;
		take = t;
		const h = hearTones(pitchTrack(t.samples, t.rate), w.units);
		if (h.every((x) => x.tone === null)) {
			mic.error = tr('No voice heard. Speak closer to the microphone.');
			return;
		}
		heard = h;
		done(h.every((x) => x.ok !== false));
	}
	function playMine() {
		mine?.pause();
		mine = new Audio(take!.url);
		void mine.play().catch(() => {});
	}
	function onkeydown(e: KeyboardEvent) {
		if (!word || e.metaKey || e.ctrlKey || e.altKey || e.repeat || (e.target as HTMLElement).closest?.('button, a, input')) {
			if (!(e.key >= '1' && e.key <= '5')) return;
		}
		if (kind === 'hear' && !picked && e.key >= '1' && e.key <= '5') {
			const i = picks.findIndex((p) => !p);
			if (e.key !== '5' || i) pick(i, Number(e.key));
		} else if (e.key === 'Enter' && over) deal(true);
		else if (e.key === ' ') {
			e.preventDefault();
			if (kind === 'say' && !over) void speak();
			else say();
		}
	}
</script>

<svelte:window {onkeydown} />

<div class="mb-4 flex items-center gap-2">
	{#each [1, 2] as const as k (k)}<button type="button" class={learnChipClass(n === k)} aria-pressed={n === k} onclick={() => (sounds.setLength(k), deal())}>{k === 1 ? tr('One syllable') : tr('Two syllables')}</button>{/each}
	<span class="ms-auto flex gap-1" role="img" aria-label={tr('{n} of the last {n2} right', { n: run.filter(Boolean).length, n2: run.length })}>{#each run as r, i (i)}<span class="size-2.5 rounded-full {r ? 'bg-ok' : 'bg-err'}"></span>{/each}</span>
</div>

{#if word}
	<section class="{LEARN_CARD} p-5 text-center sm:p-8" aria-label={kind === 'hear' ? tr('What tones do you hear?') : tr('Say this word')}>
		{#if kind === 'hear'}
			<button type="button" class="{buttonClass('primary', 'lg')} size-20 !px-0" aria-label={tr('Play')} onclick={() => say()}><Volume2 class="size-8" /></button>
			<div class="mt-2"><button type="button" class={buttonClass('ghost', 'sm')} onclick={() => say(0.7)}>{tr('Slow')}</button></div>
			<div class="mx-auto mt-4 grid max-w-[520px] gap-3">
				{#each word.units as u, i (i)}
					<div class="grid gap-2 {i ? 'grid-cols-5' : 'grid-cols-4'}" role="group" aria-label={word.units.length > 1 ? tr('Syllable {n}', { n: i + 1 }) : tr('Tone')}>
						{#each i ? [1, 2, 3, 4, 5] : [1, 2, 3, 4] as t (t)}
							{@const mark = over && t === u.tone ? 'border-transparent bg-ok-soft ring-2 ring-ok' : over && t === picks[i] ? 'border-transparent bg-err-soft ring-2 ring-err' : picks[i] === t ? 'ring-2 ring-accent' : ''}
							<button type="button" disabled={over} aria-pressed={picks[i] === t} aria-label={t === 5 ? tr('Neutral tone') : tr('Tone {n}', { n: t })} onclick={() => pick(i, t)} class="{LEARN_TILE} flex flex-col items-center px-1 pt-2 pb-1.5 {mark}">
								<ToneShape tone={t} class="w-full max-w-16" /><span class="text-[13px] font-bold text-muted">{t === 5 ? '·' : t}</span>
							</button>
						{/each}
					</div>
				{/each}
			</div>
		{/if}
		{#if kind === 'say' || over}
			<div class={kind === 'hear' ? 'mt-5' : ''} role={kind === 'hear' ? 'status' : undefined}>
				<Hanzi s={word.s} p={word.p} class="block text-[52px] leading-tight font-semibold sm:text-[64px]" />
				<p class="mt-1 mb-0 text-[20px] font-semibold text-ink">{word.y}</p>
				<p class="mt-0.5 mb-0 text-[15.5px] text-muted"><Meaning word={word.s} level={word.level} pinyin={word.p} english={word.m} /></p>
			</div>
		{/if}
		{#if kind === 'say'}
			<div class="mx-auto mt-5 flex justify-center gap-3" role={heard ? 'status' : undefined}>
				{#each word.units as u, i (i)}
					{@const h = heard?.[i]}
					<div class="w-full max-w-52 rounded-xl p-3 {h?.ok === false ? 'bg-err-soft' : h?.ok ? 'bg-ok-soft' : 'bg-sunk'}">
						<ToneShape tone={u.said} final={i === word.units.length - 1} voice={h?.contour} class="mx-auto w-full max-w-40" />
						<div class="mt-1 flex min-h-6 items-center justify-center gap-1.5 text-[14.5px] font-bold {h?.ok === false ? 'text-err-ink' : h?.ok ? 'text-ok-ink' : 'text-muted'}">
							{#if h?.ok}<Check class="size-4" strokeWidth={3} />{tr(TONE_NAMES[u.said])}{:else if h?.ok === false}<X class="size-4" strokeWidth={3} />{h.tone ? tr('Heard: {tone}', { tone: tr(TONE_NAMES[h.tone]) }) : tr('Not heard')}{:else}{tr(TONE_NAMES[u.said])}{/if}
						</div>
					</div>
				{/each}
			</div>
			{#if mic.error}<p class="mt-4 mb-0 text-[15px] text-err-ink" role="alert">{mic.error}</p>{/if}
		{/if}
		<div class="mt-6 flex flex-wrap items-center justify-center gap-1 sm:gap-2">
			{#if kind === 'say'}
				<button type="button" class="{ICON_BUTTON} size-11" aria-label={tr('Play the word')} onclick={() => say()}><Volume2 class="size-5" /></button>
				<button type="button" class={buttonClass(over && ok ? 'secondary' : 'primary', 'md')} disabled={mic.state === 'opening'} onclick={speak}>{#if mic.state === 'recording'}<Square class="size-4 fill-current" />{tr('Listening…')}{:else}<Mic class="size-5" />{over ? tr('Again') : tr('Say it')}{/if}</button>
				{#if take && mic.state === 'idle'}<button type="button" class={buttonClass('ghost', 'md')} onclick={playMine}>{tr('Your voice')}</button>{/if}
				<button type="button" class="{buttonClass(over && ok ? 'primary' : 'ghost', 'md')} max-sm:w-full" onclick={() => deal()}>{over ? tr('Next') : tr('Skip')}<ArrowRight class="size-[18px]" /></button>
			{:else if over}
				<button type="button" class={buttonClass('primary', 'lg')} onclick={() => deal(true)}>{tr('Next')}<ArrowRight class="size-[18px]" /></button>
			{/if}
		</div>
	</section>
{/if}
