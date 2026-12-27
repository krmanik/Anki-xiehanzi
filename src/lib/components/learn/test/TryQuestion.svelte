<!-- One real listening question from a paper: play it, pick, see the answer. -->
<script lang="ts">
	import { base } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import X from '@lucide/svelte/icons/x';
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import { letter } from '$lib/learn/hskTest';
	import { FOCUS, levelChip } from '$lib/ui/styles';
	import { tr } from '$lib/tr';

	interface Sample {
		n: number;
		audio: string;
		at: number[];
		ask: string;
		answer: string;
		options: { img: string; zh: string }[];
		script: string;
	}
	let { level, sample }: { level: string; sample: Sample } = $props();

	let player = $state<HTMLAudioElement>();
	let playing = $state(false);
	let failed = $state(false);
	let picked = $state<string>();
	/** Seconds into the question. */
	let done = $state(0);
	const length = $derived(sample.at[1] - sample.at[0]);
	const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

	async function toggle() {
		if (!player) return;
		if (playing) return player.pause();
		failed = false;
		if (done === 0 || done >= length - 0.2) player.currentTime = sample.at[0];
		try {
			await player.play();
		} catch (e) {
			// Pausing before the sound has started also lands here, and is no fault.
			failed = (e as Error).name !== 'AbortError';
		}
	}
	function ontime() {
		if (!player) return;
		done = Math.min(length, Math.max(0, player.currentTime - sample.at[0]));
		if (player.currentTime >= sample.at[1]) player.pause();
	}
</script>

<div data-level={level} class="grid items-center gap-x-12 gap-y-6 rounded-2xl bg-surface p-4 shadow-[0_18px_34px_-16px_rgb(20_60_110/0.42)] sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
	<div>
		<LevelArt {level} class="mb-5 h-[130px] rounded-xl sm:h-[170px]" />
		<h3 class="m-0 text-[22px] leading-tight font-bold tracking-[-0.02em] text-balance text-(--section-ink) sm:text-[28px]">{tr('Can you answer this one?')}</h3>
		<p class="mt-1 mb-0 text-[16px] text-muted">{tr('HSK {level} listening, question {n}', { level: level.replace('-', '–'), n: sample.n })}</p>
		<div class="mt-4 flex items-center gap-4">
			<button type="button" onclick={toggle} aria-label={playing ? tr('Pause') : tr('Play the question')} class="{FOCUS} grid size-14 shrink-0 cursor-pointer place-items-center rounded-full border-0 transition-transform hover:scale-105 {levelChip(level)}">
				{#if playing}<Pause class="size-6 fill-current" />{:else}<Play class="ms-1 size-6 fill-current" />{/if}
			</button>
			<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full {levelChip(level)}" style:width="{(done / length) * 100}%"></div></div>
			<span class="text-[15px] text-muted tabular-nums">{clock(length - done)}</span>
		</div>
		<p class="mt-4 mb-0 min-h-[3em] text-[17px] text-muted" aria-live="polite">
			{#if failed}<span class="text-err-ink">{tr('The recording could not play. Check the connection.')}</span>
			{:else if picked}<b class={picked === sample.answer ? 'text-ok-ink' : 'text-err-ink'}>{picked === sample.answer ? tr('Right.') : tr('The answer is {answer}.', { answer: sample.answer })}</b> <span class="font-zh" lang="zh-Hans">{sample.script}</span>
			{:else}{tr('Play it, then pick an answer.')}{/if}
		</p>
	</div>

	<div>
		{#if sample.ask}<p class="mt-0 mb-4 font-zh text-[21px] leading-snug font-medium text-ink" lang="zh-Hans">{sample.ask}</p>{/if}
		<div class="grid {sample.options[0].img ? 'grid-cols-3 gap-2 sm:gap-4' : 'gap-3'}">
			{#each sample.options as o, i (i)}
				{@const l = letter(i)}
				{@const right = l === sample.answer}
				{@const mark = picked && right ? 'right' : picked === l ? 'wrong' : ''}
				<button
					type="button"
					aria-label="{l} {o.zh}"
					aria-pressed={picked === l}
					onclick={() => (picked = l)}
					class="{FOCUS} cursor-pointer rounded-card border-0 text-start ring-inset transition-shadow {o.img ? 'bg-white p-2 text-[#1c1c1c] sm:p-4' : 'flex min-h-14 items-center gap-4 bg-surface px-5 text-ink'} {mark === 'right'
						? 'ring-3 ring-ok'
						: mark === 'wrong'
							? 'ring-3 ring-err'
							: 'ring-1 ring-line hover:ring-edge'}"
				>
					{#if o.img}
						<img src="{base}{o.img}" alt="" class="aspect-square w-full object-contain" />
						<span class="flex h-8 items-center justify-center gap-1.5 text-[17px] font-bold">{l}{@render sign(mark)}</span>
					{:else}
						<b class="text-[17px] text-muted">{l}</b><span class="flex-1 font-zh text-[19px]" lang="zh-Hans">{o.zh}</span>{@render sign(mark)}
					{/if}
				</button>
			{/each}
		</div>
	</div>
	<audio bind:this={player} src="{base}{sample.audio}" preload="none" ontimeupdate={ontime} onplay={() => (playing = true)} onpause={() => (playing = false)}></audio>
</div>

{#snippet sign(mark: string)}
	{#if mark === 'right'}<Check class="size-5 text-ok" strokeWidth={3} />{:else if mark === 'wrong'}<X class="size-5 text-err" strokeWidth={3} />{/if}
{/snippet}
