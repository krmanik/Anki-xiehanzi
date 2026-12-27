<!--
  One character drawn stroke by stroke in its tone colour, over and over —
  decoration for a tile, so it is one image with a label. Stroke data comes
  from Hanzi Writer's CDN, one small file per character (never the 32 MB
  blob), fetched once and shared. With reduced motion it shows the finished
  character instead. Paused while off screen or in a hidden tab.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { toneColor, cssVar } from '$lib/ui/cssVar';
	import { currentTheme } from '$lib/theme.svelte';
	import type HanziWriter from 'hanzi-writer';
	import { charDataLoader } from '$lib/ui/hanziCharData';
	import { watchOnScreen } from '$lib/ui/onScreen';
	import { tr } from '$lib/tr';

	let { char, tone, size = 96 }: { char: string; tone: number; size?: number } = $props();

	let box = $state<HTMLDivElement>();
	let mounted = $state(false);
	onMount(() => (mounted = true));

	$effect(() => {
		if (!mounted || !box) return;
		const el = box;
		// Repaint on a theme switch: the writer takes literal colours.
		void currentTheme();
		let cancelled = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let writer: HanziWriter | undefined;
		// Paused while the tab is hidden or the tile is scrolled away; `owed`
		// marks a replay that came due while paused.
		let active = true;
		let owed = false;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

		const loop = () => {
			timer = undefined;
			if (cancelled || !writer) return;
			if (!active) {
				owed = true;
				return;
			}
			writer.hideCharacter();
			writer.animateCharacter({
				onComplete: () => {
					if (!cancelled) timer = setTimeout(loop, 1600);
				}
			});
		};

		const stopWatching = still
			? () => {}
			: watchOnScreen(el, (on) => {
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
						loop();
					} else {
						writer?.resumeAnimation();
					}
				});

		(async () => {
			const { default: HanziWriter } = await import('hanzi-writer');
			if (cancelled) return;
			el.innerHTML = '';
			writer = HanziWriter.create(el, char, {
				width: size,
				height: size,
				padding: 4,
				showCharacter: still,
				showOutline: true,
				strokeColor: toneColor(tone),
				outlineColor: cssVar('--xhz-line', '#e5e5e5'),
				strokeAnimationSpeed: 1.1,
				delayBetweenStrokes: 220,
				charDataLoader
			});
			if (still) return;
			loop();
		})().catch(() => {
			// Offline: the tile still has its label.
			if (!cancelled) el.textContent = char;
		});

		return () => {
			cancelled = true;
			clearTimeout(timer);
			stopWatching();
		};
	});
</script>

<div
	bind:this={box}
	role="img"
	aria-label={tr('{char} written stroke by stroke', { char })}
	class="relative font-zh text-[64px] leading-none"
	style:width="{size}px"
	style:height="{size}px"
></div>
