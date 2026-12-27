<!--
  The home page's hero art: a study card that writes 写 → 汉 → 字 stroke by
  stroke on a 田字格 grid, with an example sentence that highlights the
  character being drawn. An illustration, not a control, so it is one image
  with a label.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type HanziWriter from 'hanzi-writer';
	import { toneText, cx } from '$lib/ui/styles';
	import { charDataLoader } from '$lib/ui/hanziCharData';
	import { watchOnScreen } from '$lib/ui/onScreen';
	import { msg, tr } from '$lib/tr';

	const CHARS = [
		{ h: '写', p: 'xiě', tone: 3, m: msg('to write') },
		{ h: '汉', p: 'hàn', tone: 4, m: msg('Chinese (Han)') },
		{ h: '字', p: 'zì', tone: 4, m: 'character' }
	];

	let i = $state(0);
	let box = $state<HTMLDivElement>();
	let width = $state(0);
	const c = $derived(CHARS[i]);

	onMount(() => {
		let cancelled = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let writer: HanziWriter | undefined;
		// Paused while the tab is hidden or the card is scrolled away; `owed`
		// marks a move to the next character that came due while paused.
		let active = true;
		let owed = false;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const css = getComputedStyle(document.documentElement);
		// The tone colour of the current theme, read once per character.
		const stroke = (tone: number) => css.getPropertyValue(`--xhz-t${tone}`).trim() || 'currentColor';
		let draw = () => {};

		const next = () => {
			timer = undefined;
			if (cancelled) return;
			if (!active) {
				owed = true;
				return;
			}
			i = (i + 1) % CHARS.length;
			draw();
		};

		const stopWatching = still
			? () => {}
			: watchOnScreen(box!, (on) => {
					active = on;
					if (!on) {
						writer?.pauseAnimation();
						if (timer !== undefined) {
							clearTimeout(timer);
							timer = undefined;
							owed = true;
						}
					} else if (owed) {
						owed = false;
						next();
					} else {
						writer?.resumeAnimation();
					}
				});

		(async () => {
			const { default: HanziWriter } = await import('hanzi-writer');
			const size = Math.max(160, Math.min(240, (width || 260) - 24));
			draw = () => {
				if (cancelled || !box) return;
				box.innerHTML = '';
				const ch = CHARS[i];
				const w = HanziWriter.create(box, ch.h, {
					width: size,
					height: size,
					padding: 10,
					showCharacter: still,
					showOutline: true,
					strokeColor: stroke(ch.tone),
					outlineColor: 'rgba(128,128,128,.16)',
					strokeAnimationSpeed: 1.3,
					delayBetweenStrokes: 140,
					charDataLoader
				});
				writer = w;
				if (still) return;
				w.animateCharacter({
					onComplete: () => {
						if (!cancelled) timer = setTimeout(next, 1400);
					}
				});
				if (!active) w.pauseAnimation();
			};
			draw();
		})();

		return () => {
			cancelled = true;
			clearTimeout(timer);
			stopWatching();
		};
	});
</script>

<figure
	class="relative m-0 w-[300px] rounded-2xl bg-surface p-4 pt-11 shadow-raised"
	role="img"
	aria-label={tr('A card writing 写, 汉 and 字 stroke by stroke')}
>
	<span class="absolute top-0 left-1/2 -translate-x-1/2 rounded-b-lg bg-[#c94636] px-4 py-1 text-[14px] font-semibold text-white" aria-hidden="true">{tr('Stroke by stroke')}</span>
	<div bind:clientWidth={width} class="relative grid aspect-square place-items-center rounded-lg bg-sunk" aria-hidden="true">
		<span class="absolute inset-y-0 left-1/2 border-l-[1.5px] border-dashed border-muted/35"></span>
		<span class="absolute inset-x-0 top-1/2 border-t-[1.5px] border-dashed border-muted/35"></span>
		<div bind:this={box} class="relative"></div>
	</div>
	<div class="mt-3 flex items-baseline justify-center gap-2.5" aria-hidden="true">
		<span class="text-[26px] leading-tight font-bold {toneText(c.tone)}">{c.p}</span>
		<span class="text-[17px] text-muted">{tr(c.m)}</span>
	</div>
	<p class="m-0 mt-2 border-t border-line pt-2.5 text-center font-zh text-xl tracking-wide text-ink" lang="zh-Hans" aria-hidden="true">
		我在{#each CHARS as ch, j (ch.h)}<span class={cx('transition-colors', j === i && cx('font-bold', toneText(ch.tone)))}>{ch.h}</span>{/each}。
	</p>
</figure>
