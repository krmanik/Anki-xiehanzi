<!-- A score as a ring that fills, with whatever goes in its middle. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	interface Props {
		/** 0 to 100. */
		pct: number;
		/** Ring thickness out of a 100-wide box. */
		width?: number;
		class?: string;
		children?: Snippet;
	}
	let { pct, width = 9, class: cls = '', children }: Props = $props();
	const r = $derived(50 - width / 2);
</script>

<span class="relative inline-grid shrink-0 place-items-center {cls}">
	<svg viewBox="0 0 100 100" class="absolute inset-0 size-full -rotate-90" aria-hidden="true">
		<circle cx="50" cy="50" {r} fill="none" stroke="var(--xhz-line)" stroke-width={width} />
		{#if pct > 0}<circle cx="50" cy="50" {r} fill="none" stroke="var(--xhz-ok)" stroke-width={width} stroke-linecap="round" pathLength="100" stroke-dasharray="{pct} 100" />{/if}
	</svg>
	<span class="relative">{@render children?.()}</span>
</span>
