<script lang="ts">
	/**
	 * One animated character on a writing grid, with replay / outline / quiz.
	 *
	 * Stroke data comes from Hanzi Writer's own CDN, one small file per
	 * character: the dictionary can be asked about any of 9,000 characters, so
	 * neither the 32 MB local blob nor the radicals' 214-glyph subset would do.
	 */
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import PencilLine from '@lucide/svelte/icons/pencil-line';
	import Eye from '@lucide/svelte/icons/eye';
	import { cssVar } from '$lib/ui/cssVar';
	import { currentTheme } from '$lib/theme.svelte';
	import { charDataLoader } from '$lib/ui/hanziCharData';
	import { tr } from '$lib/tr';

	let {
		char,
		size = 200,
		autoplay = true,
		color,
		compact = false
	}: {
		char: string;
		size?: number;
		autoplay?: boolean;
		/** Stroke colour; the ink when omitted. */
		color?: string;
		/** Icon-only tools and small stroke steps, for characters side by side. */
		compact?: boolean;
	} = $props();

	let target = $state<HTMLDivElement>();
	let writer: any = null;
	let outline = $state(true);
	let quiz = $state(false);
	let missing = $state(false);
	/** One thumbnail per stroke, each adding one more stroke over the last. */
	let strokeCells = $state<string[]>([]);

	// svelte-ignore state_referenced_locally
	const CELL = compact ? 40 : 56;

	function buildStrokeCells(
		HanziWriter: any,
		strokes: { path: string }[],
		strokeColor: string,
		ghost: string,
		ground: string
	): string[] {
		const { transform } = HanziWriter.getScalingTransform(CELL, CELL, 4);
		return strokes.map((_, upTo) => {
			const paths = strokes
				.slice(0, upTo + 1)
				.map((s, j) => `<path d="${s.path}" fill="${j === upTo ? strokeColor : ghost}"/>`)
				.join('');
			return `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}" viewBox="0 0 ${CELL} ${CELL}"><rect width="${CELL}" height="${CELL}" fill="${ground}" rx="6"/><g transform="${transform}">${paths}</g></svg>`;
		});
	}

	$effect(() => {
		const c = char;
		const el = target;
		// Repaint on a theme switch: the writer takes literal colours.
		void currentTheme();
		// Read synchronously so a colour that arrives later (the tone, once
		// the character's reading loads) re-runs this effect.
		const ink = color ?? cssVar('--xhz-ink', '#111111');
		if (!el) return;
		let cancelled = false;
		el.innerHTML = '';
		writer = null;
		missing = false;
		quiz = false;
		strokeCells = [];

		(async () => {
			const { default: HanziWriter } = await import('hanzi-writer');
			if (cancelled || !target) return;
			const line = cssVar('--xhz-line', '#e5e5e5');
			try {
				const w = HanziWriter.create(el, c, {
					width: size,
					height: size,
					padding: 6,
					showCharacter: false,
					showOutline: outline,
					strokeColor: ink,
					outlineColor: line,
					// The tone colour is the character's own; a re-render for a new
					// character re-creates the writer, so this is read once per glyph.
					delayBetweenStrokes: 180,
					charDataLoader
				});
				writer = w;
				if (autoplay) w.animateCharacter();
				const data = await w.getCharacterData();
				if (cancelled) return;
				strokeCells = buildStrokeCells(HanziWriter, data.strokes, ink, cssVar('--xhz-edge', '#888888'), cssVar('--xhz-sunk', '#f2f2f2'));
			} catch {
				missing = true;
			}
		})();

		return () => {
			cancelled = true;
		};
	});

	function replay() {
		quiz = false;
		writer?.animateCharacter();
	}

	function toggleOutline() {
		outline = !outline;
		if (outline) writer?.showOutline();
		else writer?.hideOutline();
	}

	function practise() {
		quiz = true;
		writer?.quiz();
	}

	const tool =
		'flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-sunk px-3 text-[13px] font-semibold text-muted transition-[color,transform] duration-300 ease-spring hover:text-ink active:scale-95';
</script>

<div class="flex flex-col items-center gap-2">
	<div
		class="relative overflow-hidden rounded-[20px] bg-sunk"
		style="width:{size}px;height:{size}px"
	>
		<!-- The grid the character is written on: quarters plus diagonals. -->
		<svg class="absolute inset-0" width={size} height={size} aria-hidden="true">
			<line x1="0" y1="0" x2={size} y2={size} stroke="var(--xhz-line)" stroke-width="1" />
			<line x1={size} y1="0" x2="0" y2={size} stroke="var(--xhz-line)" stroke-width="1" />
			<line
				x1={size / 2}
				y1="0"
				x2={size / 2}
				y2={size}
				stroke="var(--xhz-line)"
				stroke-width="1"
				stroke-dasharray="5 4"
			/>
			<line
				x1="0"
				y1={size / 2}
				x2={size}
				y2={size / 2}
				stroke="var(--xhz-line)"
				stroke-width="1"
				stroke-dasharray="5 4"
			/>
		</svg>
		<div bind:this={target} class="relative touch-none"></div>
		{#if missing}
			<div
				class="absolute inset-0 flex items-center justify-center text-5xl text-muted/70"
				lang="zh-Hans"
			>
				{char}
			</div>
		{/if}
	</div>

	<div class="flex flex-wrap items-center justify-center gap-1.5">
		<button type="button" class={tool} onclick={replay} aria-label={tr('Replay {char}', { char })} title={tr('Replay')}>
			<RotateCcw size={compact ? 15 : 13} />{#if !compact}{tr('Replay')}{/if}
		</button>
		<button type="button" class={tool} onclick={toggleOutline} aria-label={outline ? tr('Hide outline') : tr('Show outline')} title={outline ? tr('Hide outline') : tr('Show outline')}>
			<Eye size={compact ? 15 : 13} />{#if !compact}{outline ? tr('Hide outline') : tr('Show outline')}{/if}
		</button>
		<button type="button" class={tool} onclick={practise} aria-label={tr('Practise {char}', { char })} title={tr('Practise')} class:!bg-fill={quiz} class:!text-on-fill={quiz}>
			<PencilLine size={compact ? 15 : 13} />{#if !compact}{tr('Practise')}{/if}
		</button>
	</div>

	{#if strokeCells.length}
		<div class="flex flex-wrap items-center justify-center gap-1" style="max-width:{compact ? `${size}px` : 'none'}">
			<!-- eslint-disable svelte/no-at-html-tags -->
			{#each strokeCells as svg, i (i)}
				{@html svg}
			{/each}
			<!-- eslint-enable svelte/no-at-html-tags -->
		</div>
	{/if}
</div>
