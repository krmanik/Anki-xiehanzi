<!--
  "In every deck": one Anki card with the parts of it numbered, and what each part is beside it.
  The recording, the strokes and pinyin ↔ zhuyin work; the grade bar is only drawn, for the look of Anki.
-->
<script lang="ts">
	import Layers from '@lucide/svelte/icons/layers';
	import Plane from '@lucide/svelte/icons/plane';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import WriterLoop from './WriterLoop.svelte';
	import { playHskWord } from '$lib/hskAudio';
	import { SEG, toneText } from '$lib/ui/styles';

	let script = $state<'pinyin' | 'zhuyin'>('pinyin');
	/** The word's sentence in the HSK sentence data, with its tones. */
	const SENTENCE: [string, number][] = [['她', 1], ['是', 4], ['个', 4], ['非', 1], ['常', 2], ['好', 3], ['的', 5], ['老', 3], ['师', 1]];
	const PARTS = [
		['Stroke order', 'Watch it, then write it'],
		['Pinyin and zhuyin', 'Coloured by tone'],
		['Native audio', 'On every word'],
		['Meanings', 'And the part of speech'],
		['Character parts', 'What it is built from'],
		['Example sentence', 'With its translation']
	];
	const GRADES = [
		['Again', 'bg-[#fde3e6] text-[#b4233a] dark:bg-[#3a171c] dark:text-[#ff8a97]'],
		['Hard', 'bg-[#fff0c9] text-[#6b4b00] dark:bg-[#33290f] dark:text-[#ffd25e]'],
		['Good', 'bg-[#d9f4e5] text-[#12663d] dark:bg-[#13271c] dark:text-[#5fd39a]'],
		['Easy', 'bg-[#dceffd] text-[#1a5f98] dark:bg-[#14283a] dark:text-[#8ac0ff]']
	];
</script>

{#snippet pin(n: number)}<span class="grid size-6 shrink-0 place-items-center rounded-full bg-fill text-[13px] font-bold text-on-fill tabular-nums" aria-hidden="true">{n}</span>{/snippet}

<div class="grid items-center gap-10 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-14">
	<div class="xhz-glow -m-4 p-4 sm:-m-8 sm:p-8">
		<div class="overflow-hidden rounded-2xl bg-surface shadow-raised">
			<div class="flex items-center gap-2 border-b border-line px-5 py-3 text-[14px] font-semibold text-muted"><Layers class="size-4" />HSK 1</div>
			<div class="grid gap-6 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-7">
				<div class="flex items-start gap-2 max-sm:justify-center">
					{@render pin(1)}
					<div class="relative size-[148px] rounded-xl border-2 border-line p-1">
						<svg class="absolute inset-0 size-full text-line" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 3V97M3 50H97" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" fill="none" /></svg>
						<WriterLoop char="好" tone={3} size={136} />
					</div>
				</div>
				<div class="flex flex-col justify-center gap-4">
					<div class="flex items-center gap-2">
						{@render pin(2)}
						<span class="min-w-[68px] text-[26px] leading-none font-bold text-tone-3">{script === 'pinyin' ? 'hǎo' : 'ㄏㄠˇ'}</span>
						<div class={SEG} role="group" aria-label="Reading">
							<button type="button" aria-label="Pinyin" aria-pressed={script === 'pinyin'} onclick={() => (script = 'pinyin')}>hǎo</button>
							<button type="button" aria-label="Zhuyin" aria-pressed={script === 'zhuyin'} onclick={() => (script = 'zhuyin')}>ㄏㄠˇ</button>
						</div>
					</div>
					<div class="flex items-center gap-2">
						{@render pin(3)}
						<button type="button" class="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-sunk px-4 text-[15px] font-semibold text-accent" aria-label="Play 好" onclick={() => playHskWord('好', 'hao3')}><Volume2 class="size-[18px]" />Listen</button>
					</div>
					<div class="flex items-baseline gap-2">
						<span class="self-center">{@render pin(4)}</span>
						<span class="text-[17px] text-ink">good; proper; all right!</span><span class="text-[14px] text-muted">Adjective</span>
					</div>
				</div>
			</div>
			<div class="grid gap-4 border-t border-line px-5 py-5 sm:px-7">
				<div class="flex items-center gap-2">
					{@render pin(5)}
					<span class="flex items-center gap-2 font-zh text-[24px] leading-none font-semibold text-ink" lang="zh-Hans"><span class="text-tone-3">好</span><span class="text-[18px] text-muted">=</span>女<span class="text-[18px] text-muted">+</span>子</span>
				</div>
				<div class="flex items-start gap-2">
					<span class="mt-1">{@render pin(6)}</span>
					<div>
						<div class="font-zh text-[23px] leading-snug font-semibold" lang="zh-Hans">{#each SENTENCE as [c, t] (c)}<span class={toneText(t)}>{c}</span>{/each}。</div>
						<div class="text-[15px] text-muted">She is a very good teacher.</div>
					</div>
				</div>
			</div>
			<div class="grid grid-cols-4 gap-2 border-t border-line p-3 text-center text-[14px] font-semibold" aria-hidden="true">
				{#each GRADES as [name, look] (name)}<span class="rounded-lg py-2 {look}">{name}</span>{/each}
			</div>
		</div>
	</div>

	<div>
		<ol class="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-6 p-0">
			{#each PARTS as [name, text], i (name)}
				<li class="flex items-start gap-2.5">
					<span class="mt-0.5">{@render pin(i + 1)}</span>
					<div><b class="block text-[17px] leading-snug font-bold tracking-[-0.01em] text-ink">{name}</b><span class="text-[14.5px] text-muted">{text}</span></div>
				</li>
			{/each}
		</ol>
		<p class="mt-8 mb-0 flex flex-wrap gap-x-6 gap-y-2 text-[15.5px] font-semibold text-ink">
			<span class="flex items-center gap-2"><Plane class="size-[18px] text-accent" />Works offline</span>
			<span class="flex items-center gap-2"><Layers class="size-[18px] text-accent" />Every level in one file</span>
		</p>
	</div>
</div>
