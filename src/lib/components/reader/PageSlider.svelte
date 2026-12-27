<!-- The whole book as a line: drag to any page. The label says where it would land. -->
<script lang="ts">
	import { fade } from 'svelte/transition';
	import { tr } from '$lib/tr';

	interface Props {
		/** From 0. */
		page: number;
		total: number;
		/** What to say about a page while dragging to it. */
		label: (page: number) => string;
		onjump: (page: number) => void;
	}
	let { page, total, label, onjump }: Props = $props();

	/** Where the thumb is while it is held. */
	let drag = $state<number | null>(null);
	const last = $derived(Math.max(1, total - 1));
	const at = $derived(Math.min(drag ?? page, last));
	const share = $derived(at / last);
</script>

<div class="relative flex min-w-0 flex-1 items-center" lang="zh-Hans">
	{#if drag !== null}
		<div transition:fade={{ duration: 120 }} class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 flex max-w-[min(340px,80vw)] -translate-x-1/2 items-baseline gap-2.5 rounded-xl bg-surface px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-ink shadow-raised">
			<span class="truncate">{label(drag)}</span><span class="text-muted tabular-nums">{drag + 1}</span>
		</div>
	{/if}
	<input
		type="range"
		min="0"
		max={last}
		value={at}
		disabled={total < 2}
		aria-label={tr('Page')}
		aria-valuetext="Page {at + 1} of {total}"
		style="--at: {share * 100}%"
		oninput={(e) => (drag = Number(e.currentTarget.value))}
		onchange={(e) => {
			const to = Number(e.currentTarget.value);
			drag = null;
			onjump(to);
		}}
	/>
</div>

<style>
	input {
		appearance: none;
		width: 100%;
		height: 44px;
		margin: 0;
		background: transparent;
		cursor: pointer;
		touch-action: none;
		--track: linear-gradient(var(--xhz-ok) 0 0) 0 / var(--at) 100% no-repeat var(--xhz-line);
	}
	input:focus {
		outline: none;
	}
	input::-webkit-slider-runnable-track {
		height: 4px;
		border-radius: 4px;
		background: var(--track);
	}
	input::-moz-range-track {
		height: 4px;
		border-radius: 4px;
		background: var(--track);
	}
	input::-webkit-slider-thumb {
		appearance: none;
		width: 20px;
		height: 20px;
		margin-top: -8px;
		border: 0;
		border-radius: 50%;
		background: #fff;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.08),
			0 2px 6px rgb(0 0 0 / 0.25);
		transition: transform 0.15s;
	}
	input::-moz-range-thumb {
		width: 20px;
		height: 20px;
		border: 0;
		border-radius: 50%;
		background: #fff;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.08),
			0 2px 6px rgb(0 0 0 / 0.25);
	}
	input:active::-webkit-slider-thumb {
		transform: scale(1.2);
	}
	input:focus-visible::-webkit-slider-thumb {
		outline: 3px solid var(--xhz-accent);
		outline-offset: 2px;
	}
	input:focus-visible::-moz-range-thumb {
		outline: 3px solid var(--xhz-accent);
		outline-offset: 2px;
	}
	input:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
