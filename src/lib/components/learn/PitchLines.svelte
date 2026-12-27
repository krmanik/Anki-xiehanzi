<!-- Two voices' melodies over each other: the recording in grey, the learner in green. Both start and end together. -->
<script lang="ts">
	import { pitchTrack, semitones } from '$lib/learn/pitch';
	import { tr } from '$lib/tr';

	interface Sound {
		samples: Float32Array;
		rate: number;
	}
	let { model, mine }: { model: Sound; mine?: Sound | null } = $props();
	const W = 600;
	const H = 120;

	/** Pitch as SVG path pieces, one per voiced stretch, over the spoken part only. */
	function lines(s: Sound): string[] {
		const st = semitones(pitchTrack(s.samples, s.rate).hz);
		const first = st.findIndex((v) => v !== null);
		const last = st.findLastIndex((v) => v !== null);
		if (first < 0 || last - first < 10) return [];
		const out: string[] = [];
		let run: string[] = [];
		const flush = () => {
			if (run.length >= 5) out.push('M' + run.join('L'));
			run = [];
		};
		for (let i = first; i <= last + 1; i++) {
			const v = i <= last ? st[i] : null;
			if (v === null) flush();
			else run.push(`${(((i - first) / (last - first)) * W).toFixed(1)} ${(H / 2 - Math.max(-9, Math.min(9, v)) * (H / 20)).toFixed(1)}`);
		}
		return out;
	}
	const a = $derived(lines(model));
	const b = $derived(mine ? lines(mine) : []);
</script>

<svg viewBox="-6 -4 {W + 12} {H + 8}" class="block h-28 w-full" preserveAspectRatio="none" role="img" aria-label={mine ? tr('Melody of the recording and of your voice') : tr('Melody of the recording')}>
	{#each a as d, i (i)}<path {d} fill="none" stroke="var(--xhz-muted)" stroke-opacity="0.45" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />{/each}
	{#each b as d, i (i)}<path {d} fill="none" stroke="var(--xhz-ok)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />{/each}
</svg>
{#if mine && !b.length}<p class="m-0 text-center text-[14px] text-muted" role="status">{tr('No voice heard. Speak closer to the microphone.')}</p>{/if}
