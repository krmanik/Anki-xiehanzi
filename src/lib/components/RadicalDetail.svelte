<script lang="ts">
	import { meanings } from '$lib/meanings.svelte';
	import { cssVar } from '$lib/ui/cssVar';
	/**
	 * Everything known about one radical, in the same order the Anki card uses:
	 * what it is, how it sounds, how it is written, what it is called, how the
	 * rest of East Asia reads it, where the glyph came from, and what it builds.
	 */
	import {
		glyphUrl,
		loadRadicalStrokes,
		productivityBand,
		radicalTone,
		type Radical,
		type StrokeCharacter
	} from '$lib/radicals';
	import { toneOfPinyin } from '$lib/tone';
	import { speakSyllables, stopSyllables } from '$lib/dict/syllableAudio';
	import X from '@lucide/svelte/icons/x';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { tr, trn } from '$lib/tr';

	let {
		radical,
		colorize = true,
		onClose
	}: { radical: Radical; colorize?: boolean; onClose?: () => void } = $props();

	const tone = $derived(radicalTone(radical.pinyin));
	const band = $derived(productivityBand(radical.frequency));
	const toneClass = (pinyin: string) => (colorize ? `tone${toneOfPinyin(pinyin)}` : '');

	let target = $state<HTMLDivElement>();
	let writer: { animateCharacter: () => void } | null = null;

	/**
	 * Stroke data for the radicals only (~460 KB, `npm run build:radicals`), not
	 * the 32 MB Hanzi Writer blob, and fetched once per session the first time a
	 * radical is opened — never on page load. Shared with the in-browser deck
	 * builder, which needs the same subset.
	 */
	const loadStrokes = loadRadicalStrokes;

	function playAudio() {
		void speakSyllables(radical.pinyin);
	}

	$effect(() => {
		const char = radical.char;
		const el = target;
		stopSyllables();
		if (!el) return;
		let cancelled = false;
		el.innerHTML = '';
		writer = null;

		(async () => {
			const [{ default: HanziWriter }, data] = await Promise.all([
				import('hanzi-writer'),
				loadStrokes()
			]);
			if (cancelled || !target) return;
			const charData = data[char];
			if (!charData) return;
			writer = HanziWriter.create(el, char, {
				charDataLoader: (_c: string, onLoad: (d: StrokeCharacter) => void) => onLoad(charData),
				width: 180,
				height: 180,
				padding: 8,
				showCharacter: false,
				showOutline: true,
				strokeColor: cssVar('--xhz-ink', '#111111'),
				outlineColor: cssVar('--xhz-line', '#e5e5e5'),
				delayBetweenStrokes: 220
			});
			writer.animateCharacter();
		})();

		return () => {
			cancelled = true;
		};
	});
</script>

<div class="rounded-[24px] bg-surface p-5 shadow-object sm:rounded-tile sm:p-7">
	<div class="flex items-start justify-between gap-4">
		<div class="flex items-baseline gap-4">
			<span class="font-zh text-6xl leading-none font-semibold {colorize ? `tone${tone}` : ''}" lang="zh-Hans">
				{radical.char}
			</span>
			<div>
				<p class="flex items-baseline gap-2">
					<span class="text-2xl font-semibold {colorize ? `tone${tone}` : ''}">{radical.pinyin}</span>
					{#if radical.zhuyin}
						<span class="text-sm text-muted">{radical.zhuyin}</span>
					{/if}
					<button
						type="button"
						onclick={playAudio}
						aria-label={tr('Play {pinyin}', { pinyin: radical.pinyin })}
						class="rounded-full p-1 text-muted transition hover:bg-sunk hover:text-ink"
					>
						<Volume2 size={16} />
					</button>
				</p>
				<p class="text-lg text-ink">{tr(`${radical.meaning}^radical`)}</p>
				<p class="mt-1 text-[13px] text-muted font-semibold">
					{tr('Kangxi {n}', { n: radical.number })} · {trn(radical.strokes, '{n} stroke', '{n} strokes')}
					{#if band} · {tr(band)}{/if}
				</p>
			</div>
		</div>
		{#if onClose}
			<button
				type="button"
				onclick={onClose}
				aria-label={tr('Close radical detail')}
				class="grid size-10 cursor-pointer place-items-center rounded-xl border-0 bg-transparent text-muted transition hover:bg-sunk hover:text-ink"
			>
				<X size={16} />
			</button>
		{/if}
	</div>

	{#if radical.variants.length || radical.simplified.length || radical.traditional.length}
		<div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
			{#if radical.variants.length}
				<span class="flex items-baseline gap-2">
					<span class="text-[13px] text-muted font-semibold">
						{tr('also written')}
					</span>
					<span class="text-xl" lang="zh-Hans">{radical.variants.join('   ')}</span>
				</span>
			{/if}
			{#if radical.simplified.length}
				<span class="flex items-baseline gap-2">
					<span class="text-[13px] text-muted font-semibold">
						{tr('simplified')}
					</span>
					<span class="text-xl" lang="zh-Hans">{radical.simplified.join('   ')}</span>
				</span>
			{/if}
			{#if radical.traditional.length}
				<span class="flex items-baseline gap-2">
					<span class="text-[13px] text-muted font-semibold">
						{tr('traditional')}
					</span>
					<span class="text-xl" lang="zh-Hant">{radical.traditional.join('   ')}</span>
				</span>
			{/if}
		</div>
	{/if}

	{#if radical.colloquial}
		<p class="mt-4 inline-flex flex-wrap items-baseline gap-2 rounded-full bg-sunk px-4 py-1.5 text-sm">
			<span class="text-base" lang="zh-Hans">{radical.colloquial.term}</span>
			<span class="text-muted">{radical.colloquial.pinyin}</span>
			{#if radical.colloquial.english}
				<span class="italic text-muted">{radical.colloquial.english}</span>
			{/if}
		</p>
	{/if}

	{#if radical.word}
		<p class="mt-4 flex flex-wrap items-baseline gap-2 text-sm">
			<span class="text-[13px] text-muted font-semibold">
				{tr('as a word')}
			</span>
			<span class="font-medium {colorize ? `tone${tone}` : ''}">{radical.word.pinyin}</span>
			<span class="text-muted">{meanings.of(radical.char) || radical.word.meaning}</span>
			{#if radical.word.band}
				<span class="rounded-full bg-sunk px-2 py-0.5 text-xs text-muted font-semibold">
					{radical.word.band}
				</span>
			{/if}
		</p>
	{/if}

	<!-- The grid on the left, the readings it belongs with on the right, the same
	     height — the arrangement the deck's cards use. -->
	<div class="mt-6 grid items-stretch gap-6 sm:grid-cols-[200px_1fr]">
		<div class="sm:order-2">
			<h3 class="text-[13px] text-muted font-semibold">
				{tr('Readings')}
			</h3>
			<!-- No 中文 row: the reading is printed once, big, in the header above. -->
			<table class="mt-2 w-full text-sm">
				<tbody>
					{#if radical.hanviet}
						<tr class="border-b border-line">
							<th class="w-28 py-1.5 text-start font-medium text-muted">{tr('Hán-Việt')}</th>
							<td class="py-1.5">{radical.hanviet}</td>
						</tr>
					{/if}
					{#if radical.kana || radical.romaji}
						<tr class="border-b border-line">
							<th class="py-1.5 text-start font-medium text-muted">日本語</th>
							<td class="py-1.5">
								<span lang="ja">{radical.kana}</span>
								<span class="ms-2 italic text-muted">{radical.romaji}</span>
							</td>
						</tr>
					{/if}
					{#if radical.hangul || radical.romaja}
						<tr>
							<th class="py-1.5 text-start font-medium text-muted">한국어</th>
							<td class="py-1.5">
								<span lang="ko">{radical.hangul}</span>
								<span class="ms-2 italic text-muted">{radical.romaja}</span>
							</td>
						</tr>
					{/if}
				</tbody>
			</table>
		</div>

		<div class="sm:order-1">
			<div class="inline-block rounded-card bg-surface shadow-object p-1">
				<div bind:this={target} class="h-[180px] w-[180px]"></div>
			</div>
			<button
				type="button"
				onclick={() => writer?.animateCharacter()}
				class="mt-2 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-ink font-semibold"
			>
				<RotateCcw size={12} /> {tr('Replay strokes')}
			</button>
		</div>
	</div>

	{#if radical.evolution.length}
		<div class="mt-7">
			<h3 class="text-[13px] text-muted font-semibold">
				{tr('Evolution')}
				<span class="normal-case tracking-normal text-muted/70" lang="zh-Hans">字源演变</span>
			</h3>
			<div class="mt-2.5 flex flex-wrap gap-2">
				{#each radical.evolution as g (g.file + g.label)}
					<figure class="w-[86px] rounded-card bg-sunk p-2 text-center">
						<img src={glyphUrl(g.file)} alt="{radical.char} — {tr(g.label)}" class="mx-auto h-14 w-14 object-contain" loading="lazy" />
						<figcaption class="mt-1 text-xs leading-tight">
							<span class="block" lang="zh-Hans">{g.script}</span>
							<span class="block text-muted">{tr(g.label)}</span>
						</figcaption>
					</figure>
				{/each}
			</div>
		</div>
	{/if}

	{#if radical.compare.length}
		<div class="mt-7">
			<h3 class="text-[13px] text-muted font-semibold">
				{tr('Regional forms')}
				<span class="normal-case tracking-normal text-muted/70" lang="zh-Hans">字形对比</span>
			</h3>
			<div class="mt-2.5 flex flex-wrap gap-2">
				{#each radical.compare as g (g.file + g.label)}
					<figure class="w-[86px] rounded-card bg-sunk p-2 text-center">
						<img src={glyphUrl(g.file)} alt="{radical.char} — {tr(g.label)}" class="mx-auto h-14 w-14 object-contain" loading="lazy" />
						<figcaption class="mt-1 text-xs leading-tight">
							<span class="block" lang="zh-Hans">{g.region}</span>
							<span class="block text-muted">{tr(g.label)}</span>
						</figcaption>
					</figure>
				{/each}
			</div>
		</div>
	{/if}

	{#if radical.examples.length}
		<div class="mt-7">
			<h3 class="text-[13px] text-muted font-semibold">
				{tr('Examples')}
				{#if radical.frequency}
					<span class="normal-case tracking-normal text-muted/70">
						{tr('{frequency} in common use', { frequency: radical.frequency })}
					</span>
				{/if}
			</h3>
			<ul class="mt-2 divide-y divide-line">
				{#each radical.examples as ex (ex.char)}
					<li class="flex items-baseline gap-3 py-2">
						<span class="min-w-[2rem] text-2xl leading-none {toneClass(ex.pinyin)}" lang="zh-Hans">
							{ex.char}
						</span>
						<span class="text-sm font-medium {toneClass(ex.pinyin)}">{ex.pinyin}</span>
						{#if ex.zhuyin}<span class="text-xs text-muted">{ex.zhuyin}</span>{/if}
						<span class="text-sm text-muted">{meanings.of(ex.char) || ex.meaning}</span>
						{#if ex.band}
							<span
								class="ms-auto shrink-0 rounded-full bg-sunk px-2 py-0.5 text-xs text-muted font-semibold"
							>
								{ex.band}
							</span>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<p class="mt-6 flex flex-wrap gap-4 border-t border-line pt-3 font-mono text-xs text-muted/70">
		<span>{radical.unicode}</span>
		{#if radical.kangxiForm}
			<span>
				{tr('Kangxi radical form {form}', { form: radical.kangxiForm })}
				U+{radical.kangxiForm.codePointAt(0)?.toString(16).toUpperCase()}
			</span>
		{/if}
	</p>
</div>
