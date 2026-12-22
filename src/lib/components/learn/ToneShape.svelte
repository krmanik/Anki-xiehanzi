<!-- One syllable's tone on the 1–5 pitch scale: the textbook line, and the learner's voice over it. -->
<script lang="ts">
	import { chao, chaoShape } from '$lib/learn/pitch';

	interface Props {
		tone: number;
		/** The last syllable: a 3rd tone rises only there. */
		final?: boolean;
		/** Semitones of the learner's voice. */
		voice?: number[];
		class?: string;
	}
	let { tone, final = true, voice = [], class: cls = '' }: Props = $props();
	const COLOR = ['', 'var(--xhz-t1)', 'var(--xhz-t2)', 'var(--xhz-t3)', 'var(--xhz-t4)', 'var(--xhz-t5)'];
	const line = (ys: number[]) => ys.map((v, i) => `${i ? 'L' : 'M'}${(8 + (i / (ys.length - 1)) * 84).toFixed(1)} ${(66 - (v - 1) * 14).toFixed(1)}`).join('');
</script>

<svg viewBox="0 0 100 76" class={cls} aria-hidden="true">
	{#if voice.length}{#each [1, 3, 5] as g (g)}<line x1="4" x2="96" y1={66 - (g - 1) * 14} y2={66 - (g - 1) * 14} stroke="var(--xhz-line)" stroke-dasharray="2 4" />{/each}{/if}
	<path d={line(chaoShape(tone, final))} fill="none" stroke={COLOR[tone]} stroke-opacity={voice.length ? 0.3 : 1} stroke-width={voice.length ? 11 : 8} stroke-linecap="round" stroke-linejoin="round" />
	{#if voice.length > 1}<path d={line(voice.map(chao))} fill="none" stroke="var(--xhz-ink)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />{/if}
</svg>
