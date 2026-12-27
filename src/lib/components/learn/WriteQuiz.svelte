<!--
  Write a word from memory, one character at a time, with Hanzi Writer's quiz.
  Stroke data loads per character from Hanzi Writer's CDN (any HSK character).
  More than three misses on a character shows its outline; "Show me" plays it.
-->
<script lang="ts">
	import { cssVar } from '$lib/ui/cssVar';
	import { charDataLoader } from '$lib/ui/hanziCharData';
	import { tr } from '$lib/tr';

	let { word, size = 220, ondone }: { word: string; size?: number; ondone: (misses: number, gaveUp: boolean) => void } = $props();

	const chars = $derived([...word]);
	let at = $state(0);
	let misses = 0;
	let hinted = false;
	let missing = $state(false);
	let host = $state<HTMLDivElement[]>([]);
	let writer: any = null;

	async function start(k: number) {
		const el = host[k];
		if (!el) return;
		const { default: HanziWriter } = await import('hanzi-writer');
		el.innerHTML = '';
		let charMisses = 0;
		try {
			writer = HanziWriter.create(el, chars[k], {
				width: size,
				height: size,
				padding: 10,
				showCharacter: false,
				showOutline: false,
				strokeColor: cssVar('--xhz-ink', '#1c1c1c'),
				drawingColor: cssVar('--xhz-ink', '#1c1c1c'),
				outlineColor: cssVar('--xhz-line', '#e5e5e5'),
				highlightColor: cssVar('--xhz-ok', '#2f9e64'),
				drawingWidth: 22,
				showHintAfterMisses: 3,
				charDataLoader
			});
			writer.quiz({
				onMistake: () => {
					misses++;
					charMisses++;
					if (charMisses === 4) writer.showOutline();
				},
				onComplete: () => {
					if (k + 1 < chars.length) {
						at = k + 1;
						queueMicrotask(() => start(k + 1));
					} else setTimeout(() => ondone(misses, hinted), 500);
				}
			});
		} catch {
			missing = true;
		}
	}

	export function showMe() {
		hinted = true;
		writer?.animateCharacter({ onComplete: () => start(at) });
	}

	$effect(() => {
		void word;
		at = 0;
		misses = 0;
		hinted = false;
		missing = false;
		queueMicrotask(() => start(0));
	});
</script>

<div class="flex flex-wrap justify-center gap-3">
	{#each chars as _, k (k)}
		<div
			bind:this={host[k]}
			class="xhz-grid relative touch-none rounded-[20px] bg-sunk {k === at ? 'ring-2 ring-ink/70' : k < at ? '' : 'opacity-50'}"
			style="width:{size}px;height:{size}px"
		></div>
	{/each}
</div>
{#if missing}<p class="mt-3 text-center text-sm text-muted">{tr('No stroke data for this character. Skip it.')}</p>{/if}

<style>
	/* The 田 writing grid behind the canvas. */
	.xhz-grid {
		background-image:
			linear-gradient(var(--xhz-line), var(--xhz-line)), linear-gradient(var(--xhz-line), var(--xhz-line));
		background-size:
			1px calc(100% - 20px),
			calc(100% - 20px) 1px;
		background-position: center;
		background-repeat: no-repeat;
	}
</style>
