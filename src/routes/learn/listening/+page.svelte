<!--
  The listening room: one recorded sentence at a time, three ways.
  Listen: hear it, then see it; Auto runs hands-free.
  Dictation: write what you hear, with tiles or a keyboard.
  Shadowing: say it after the recording and lay the two melodies over each other.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Delete from '@lucide/svelte/icons/delete';
	import Mic from '@lucide/svelte/icons/mic';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Repeat from '@lucide/svelte/icons/repeat';
	import Snail from '@lucide/svelte/icons/snail';
	import Square from '@lucide/svelte/icons/square';
	import { toSimplified } from '$lib/dict/simplify';
	import { decodeAudio } from '$lib/learn/decodeAudio';
	import { exampleAudioPath, type Example, type ExampleFile } from '$lib/learn/examples';
	import { charTiles, markDictation, playlist } from '$lib/learn/listening';
	import { Mic as Recorder, type Take } from '$lib/learn/mic.svelte';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { progress } from '$lib/learn/store.svelte';
	import { LEVELS } from '$lib/learn/types';
	import { buttonClass, FIELD, FIELD_INPUT, ICON_BUTTON, LEARN_CARD, LEARN_TILE, learnChipClass, SEG } from '$lib/ui/styles';
	import PitchLines from '$lib/components/learn/PitchLines.svelte';
	import { msg, tr } from '$lib/tr';

	type Mode = 'listen' | 'dictation' | 'shadow';
	const MODES: { id: Mode; name: string }[] = [
		{ id: 'listen', name: msg('Listen') },
		{ id: 'dictation', name: msg('Dictation') },
		{ id: 'shadow', name: msg('Shadowing') }
	];
	const KEY = 'xhz-listening';
	interface Saved {
		level?: string;
		mode?: Mode;
		keyboard?: boolean;
		/** Recording ids written right in dictation. */
		done: string[];
	}
	let saved = $state<Saved>({ done: [] });
	let ready = $state(false);
	const level = $derived(saved.level ?? progress.data.current.level);
	const mode = $derived<Mode>(saved.mode ?? 'listen');

	let list = $state.raw<Example[]>([]);
	let failed = $state(false);
	let at = $state(0);
	const cur = $derived(list[at]);

	let playing = $state(false);
	let auto = $state(false);
	let shown = $state(false);
	let typed = $state('');
	let line = $state<number[]>([]);
	let checked = $state(false);
	let take = $state.raw<Take | null>(null);
	let model = $state.raw<{ samples: Float32Array; rate: number } | null>(null);

	const tiles = $derived(cur && mode === 'dictation' ? charTiles(cur[0], list) : []);
	const given = $derived(saved.keyboard ? toSimplified(typed) : line.map((k) => tiles[k]).join(''));
	const mark = $derived(cur && checked ? markDictation(cur[0], given) : null);
	const allRight = $derived(!!mark && mark.right === mark.total && !mark.extra);

	const mic = new Recorder();
	let audio: HTMLAudioElement | undefined;
	let wait: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		try {
			const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (Array.isArray(s?.done)) saved = s;
		} catch {
			// unreadable: start clean
		}
		ready = true;
		return () => {
			quiet();
			mic.free();
		};
	});
	function save(part: Partial<Saved>) {
		saved = { ...saved, ...part };
		try {
			localStorage.setItem(KEY, JSON.stringify($state.snapshot(saved)));
		} catch {
			// private mode: lasts for this visit
		}
	}

	$effect(() => {
		if (ready) void load(level);
	});
	async function load(lv: string) {
		failed = false;
		list = [];
		try {
			const r = await fetch(`${base}/data/learn/sentences-${lv}.json`);
			if (!r.ok) throw new Error(`${r.status}`);
			const file: ExampleFile = await r.json();
			if (lv !== level) return;
			list = playlist(file, new Set(saved.done));
			fresh(0);
		} catch {
			if (lv === level) failed = true;
		}
	}
	/** Shows sentence `i` with nothing given away. */
	function fresh(i: number) {
		quiet();
		mic.stop();
		at = i;
		shown = checked = false;
		typed = '';
		line = [];
		take = model = null;
	}
	function quiet() {
		clearTimeout(wait);
		audio?.pause();
		playing = false;
	}
	/** Plays the sentence; resolves at its end, or false when it was stopped. */
	function play(rate = 1): Promise<boolean> {
		quiet();
		const a = (audio = new Audio(exampleAudioPath(cur, base)!));
		a.playbackRate = rate;
		playing = true;
		return new Promise((ok) => {
			a.onended = () => ((playing = false), ok(true));
			a.onpause = () => !a.ended && ok(false);
			a.play().catch(() => ((playing = false), ok(false)));
		});
	}
	const pause = (ms: number) => new Promise<void>((ok) => (wait = setTimeout(ok, ms)));

	/** Hands-free: hear it, a gap to repeat it, hear it again with the text, next. */
	async function runAuto() {
		auto = true;
		while (auto) {
			if (!(await play())) break;
			await pause(Math.max(1500, (audio?.duration ?? 2) * 1200));
			if (!auto) return;
			shown = true;
			if (!(await play())) break;
			await pause(1800);
			if (!auto) return;
			fresh((at + 1) % list.length);
		}
		auto = false;
	}
	function stopAuto() {
		auto = false;
		quiet();
	}
	function go(step: number) {
		auto = false;
		fresh((at + step + list.length) % list.length);
		void play();
	}
	function setMode(m: Mode) {
		auto = false;
		save({ mode: m });
		fresh(at);
	}
	function check() {
		if (checked || !given) return;
		checked = true;
		const right = markDictation(cur[0], given);
		const ok = right.right === right.total && !right.extra;
		sfx.play(ok ? 'right' : 'wrong');
		if (ok && !saved.done.includes(cur[3]!)) save({ done: [...saved.done, cur[3]!] });
	}
	async function shadow() {
		if (mic.state === 'recording') return mic.stop();
		quiet();
		const e = cur;
		const [t, m] = await Promise.all([
			mic.record(Math.max(4, e[0].length * 0.6 + 2), 1200),
			model ??
				fetch(exampleAudioPath(e, base)!)
					.then((r) => r.arrayBuffer())
					.then(decodeAudio)
					.catch(() => null)
		]);
		if (e !== cur || !t) return;
		model = m;
		take = t;
		shown = true;
	}
	async function both() {
		if (!(await play()) || !take) return;
		await playMine();
	}
	async function playMine() {
		quiet();
		audio = new Audio(take!.url);
		await audio.play().catch(() => {});
	}
	function onkeydown(e: KeyboardEvent) {
		if ((e.target as HTMLElement).matches?.('input') || e.metaKey || e.ctrlKey || e.altKey || !cur) return;
		if (e.key === ' ' && !(e.target as HTMLElement).closest?.('button, a')) {
			e.preventDefault();
			auto = false;
			void play();
		} else if (e.key === 'ArrowRight') go(1);
		else if (e.key === 'ArrowLeft') go(-1);
	}
</script>

<svelte:window {onkeydown} />

<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{tr('Listening')}</h1>
<div class="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
	<div class={SEG} role="group" aria-label={tr('Mode')}>
		{#each MODES as m (m.id)}<button type="button" aria-pressed={m.id === mode} onclick={() => setMode(m.id)}>{tr(m.name)}</button>{/each}
	</div>
	<div class="flex flex-wrap gap-2" role="group" aria-label={tr('Level')}>
		{#each LEVELS as l (l)}<button type="button" class={learnChipClass(l === level)} aria-pressed={l === level} onclick={() => ((auto = false), save({ level: l }))}>HSK {l}</button>{/each}
	</div>
</div>

{#if failed}
	<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{tr('The sentences could not load.')} <button type="button" class={buttonClass('text', 'sm')} onclick={() => load(level)}>{tr('Try again')}</button></p>
{:else if !cur}
	<div class="h-72 animate-pulse rounded-card border border-line bg-surface" aria-busy="true"></div>
{:else}
	<section class="{LEARN_CARD} overflow-hidden" aria-label={tr('Sentence')}>
		<div class="xhz-tint px-5 pt-9 pb-7 sm:pt-12">
		<div class="flex items-center justify-center gap-5">
			<button type="button" class="{ICON_BUTTON} size-12 rounded-full bg-surface! text-ink! shadow-raised" aria-label={tr('Previous sentence')} onclick={() => go(-1)}><ArrowLeft class="size-5" /></button>
			<button type="button" class="{buttonClass('primary', 'lg')} size-20 !px-0 shadow-raised" aria-label={playing ? tr('Stop') : tr('Play')} onclick={() => (playing || auto ? stopAuto() : play())}>{#if playing}<Pause class="size-6 fill-current" />{:else}<Play class="size-6 translate-x-0.5 fill-current" />{/if}</button>
			<button type="button" class="{ICON_BUTTON} size-12 rounded-full bg-surface! text-ink! shadow-raised" aria-label={tr('Next sentence')} onclick={() => go(1)}><ArrowRight class="size-5" /></button>
		</div>
		<div class="mt-4 flex justify-center">
			<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => ((auto = false), play(0.7))}><Snail class="size-4" />{tr('Slow')}</button>
		</div>
		</div>

		{#snippet text()}
			<div class="text-center">
				<p class="m-0 font-zh text-[26px] leading-snug font-semibold text-ink sm:text-[30px]" lang="zh-CN">{cur[0]}</p>
				<p class="mt-2 mb-0 text-[16px] text-muted">{cur[1]}</p>
				<p class="mt-1 mb-0 text-[16px] text-muted">{cur[2]}</p>
			</div>
		{/snippet}

		<div class="p-5 sm:p-8">
			{#if mode === 'listen'}
				<div class="grid min-h-28 place-items-center">
					{#if shown}{@render text()}{:else}<button type="button" class={buttonClass('soft', 'lg')} onclick={() => (shown = true)}>{tr('Show text')}</button>{/if}
				</div>
				<div class="mt-5 flex justify-center">
					<button type="button" class={buttonClass(auto ? 'primary' : 'secondary', 'md')} aria-pressed={auto} onclick={() => (auto ? stopAuto() : runAuto())}><Repeat class="size-4" />{auto ? tr('Stop auto') : tr('Auto play')}</button>
				</div>
			{:else if mode === 'dictation'}
				{#if checked && mark}
					<div class="rounded-xl p-4 text-center {allRight ? 'bg-ok-soft' : 'bg-err-soft'}" role="status">
						<b class={allRight ? 'text-ok-ink' : 'text-err-ink'}>{allRight ? tr('All right') : tr('{right} of {n}', { right: mark.right, n: mark.total })}</b>
						<p class="mt-1 mb-0 font-zh text-[26px] font-semibold text-ink" lang="zh-CN">{#each mark.marks as m, i (i)}<span class={m.ok === false ? 'text-err-ink underline decoration-2 underline-offset-4' : ''}>{m.ch}</span>{/each}</p>
						{#if !allRight}<p class="mt-1 mb-0 text-[17px] text-muted" lang="zh-CN">{tr('You wrote: {given}', { given })}</p>{/if}
						<p class="mt-2 mb-0 text-[15.5px] text-muted">{cur[1]}</p>
						<p class="mt-0.5 mb-0 text-[15.5px] text-muted">{cur[2]}</p>
					</div>
					<div class="mt-4 flex justify-center gap-2">
						<button type="button" class={buttonClass('primary', 'lg')} onclick={() => go(1)}>{tr('Next')}<ArrowRight class="size-[18px]" /></button>
						{#if !allRight}<button type="button" class={buttonClass('ghost', 'lg')} onclick={() => ((checked = false), (typed = ''), (line = []), play())}>{tr('Try again')}</button>{/if}
					</div>
				{:else}
					{#if saved.keyboard}
						<div class={FIELD}><input class="{FIELD_INPUT} py-3 !text-[20px]" lang="zh-CN" placeholder={tr('Type what you hear')} aria-label={tr('What you hear')} bind:value={typed} onkeydown={(e) => e.key === 'Enter' && !e.isComposing && check()} /></div>
					{:else}
						<div class="mb-4 flex min-h-14 items-center gap-1 border-b-2 border-line pb-2">
							<div class="min-w-0 flex-1 font-zh text-[27px] font-semibold text-ink" lang="zh-CN" aria-label={tr('Your sentence')}>{given}</div>
							{#if line.length}<button type="button" class={ICON_BUTTON} aria-label={tr('Delete the last character')} onclick={() => (line = line.slice(0, -1))}><Delete class="size-5" /></button>{/if}
						</div>
						<div class="flex flex-wrap justify-center gap-2" role="group" aria-label={tr('Characters')}>
							{#each tiles as t, k (k)}<button type="button" class="{LEARN_TILE} grid size-12 place-items-center font-zh text-[23px] {line.includes(k) ? 'invisible' : ''}" onclick={() => (line = [...line, k])}><span lang="zh-CN">{t}</span></button>{/each}
						</div>
					{/if}
					<div class="mt-5 flex flex-wrap items-center gap-2">
						<button type="button" class={buttonClass('primary', 'lg')} disabled={!given} onclick={check}>{tr('Check')}</button>
						<button type="button" class={buttonClass('ghost', 'lg')} onclick={() => save({ keyboard: !saved.keyboard })}>{saved.keyboard ? tr('Use tiles') : tr('Use keyboard')}</button>
					</div>
				{/if}
			{:else}
				{@render text()}
				{#if take && model}
					<div class="mt-5 rounded-xl bg-sunk p-4">
						<PitchLines {model} mine={take} />
						<div class="mt-2 flex justify-center gap-5 text-[13px] font-semibold text-muted"><span class="flex items-center gap-1.5"><span class="h-1.5 w-5 rounded-full bg-muted/45"></span>{tr('Recording')}</span><span class="flex items-center gap-1.5"><span class="h-1.5 w-5 rounded-full bg-ok"></span>{tr('You')}</span></div>
					</div>
				{/if}
				{#if mic.error}<p class="mt-4 mb-0 text-center text-[15px] text-err-ink" role="alert">{mic.error}</p>{/if}
				<div class="mt-5 flex flex-wrap justify-center gap-2">
					<button type="button" class={buttonClass('primary', 'lg')} disabled={mic.state === 'opening'} onclick={shadow}>{#if mic.state === 'recording'}<Square class="size-4 fill-current" />{tr('Stop')}{:else}<Mic class="size-5" />{take ? tr('Again') : tr('Say it')}{/if}</button>
					{#if take && mic.state === 'idle'}
						<button type="button" class={buttonClass('secondary', 'lg')} onclick={playMine}>{tr('Your voice')}</button>
						<button type="button" class={buttonClass('secondary', 'lg')} onclick={both}>{tr('Both')}</button>
					{/if}
				</div>
			{/if}
		</div>
	</section>
{/if}
