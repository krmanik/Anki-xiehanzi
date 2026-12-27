<!-- The options of one question: pictures or words. `verdict` colours right and wrong. -->
<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import X from '@lucide/svelte/icons/x';
	import { base } from '$app/paths';
	import { letter, plain, type TestOption } from '$lib/learn/hskTest';
	import ZhLine from './ZhLine.svelte';
	import { tr } from '$lib/tr';

	interface Props {
		paper: string;
		options: TestOption[];
		picked?: string;
		/** Set once the answer may be shown. */
		answer?: string;
		pinyin?: boolean;
		/** Letters that cannot be picked (the example's). */
		used?: string[];
		disabled?: boolean;
		/** Small, for the shared options that stay in view. */
		compact?: boolean;
		label: string;
		onpick?: (letter: string) => void;
	}
	let { paper, options, picked, answer, pinyin = true, used = [], disabled = false, compact = false, label, onpick }: Props = $props();
	const pics = $derived(options.some((o) => o.img));
	const longest = $derived(Math.max(0, ...options.map((o) => (o.zh ? plain(o.zh).length : 0))));
	const cols = $derived(longest > 26 ? '' : options.length === 4 ? (longest > 8 ? 'sm:grid-cols-2' : 'grid-cols-2') : options.length > 3 ? 'grid-cols-2 sm:grid-cols-3' : 'sm:grid-cols-3');

	const tone = (x: string) =>
		answer && x === answer
			? 'border-transparent bg-ok-soft ring-2 ring-ok'
			: answer && x === picked
				? 'border-transparent bg-err-soft ring-2 ring-err'
				: x === picked
					? 'border-transparent bg-sunk ring-2 ring-ink'
					: 'border-line bg-surface';
</script>

<div role="group" aria-label={label} class="grid {compact ? 'gap-1.5' : 'gap-2.5'} {compact && pics ? 'grid-cols-3 sm:grid-cols-6' : pics ? 'grid-cols-3' : cols}">
	{#each options as o, i (i)}
		{@const x = letter(i)}
		{@const off = disabled || !!answer || used.includes(x)}
		<button
			type="button"
			disabled={off}
			aria-pressed={x === picked}
			aria-label="{x}{o.zh ? ` ${plain(o.zh)}` : ''}"
			onclick={() => onpick?.(x)}
			class="relative flex min-w-0 items-center gap-2.5 rounded-xl border {compact ? 'p-1.5' : 'p-2.5'} text-start text-ink transition-[transform,box-shadow] duration-200 ease-spring focus-visible:outline-3 focus-visible:outline-accent {tone(x)} {off
				? 'cursor-default'
				: 'cursor-pointer hover:-translate-y-0.5 hover:shadow-object active:scale-[0.97]'} {used.includes(x) ? 'opacity-40' : ''} {o.img ? 'flex-col' : compact ? 'min-h-11' : 'min-h-14'}"
		>
			{#if o.img}
				<!-- the pictures are cut out on white: they keep a white ground in dark mode -->
				<span class="grid {compact ? 'h-14 sm:h-20' : 'h-24 sm:h-32'} w-full place-items-center overflow-hidden rounded-lg bg-white p-1"><img src="{base}/data/tests/{paper}/{o.img}.webp" alt={tr('Picture {x}', { x })} class="max-h-full max-w-full object-contain" /></span>
			{/if}
			<span class="flex items-center gap-1.5 text-[14px] font-bold text-muted">
				{x}
				{#if answer && x === answer}<Check class="size-4 text-ok-ink" strokeWidth={3} />{:else if answer && x === picked}<X class="size-4 text-err-ink" strokeWidth={3} />{/if}
			</span>
			{#if o.zh}<ZhLine zh={o.zh} {pinyin} class="{compact ? 'text-[17px]' : 'text-[20px]'} leading-tight" />{/if}
		</button>
	{/each}
</div>
