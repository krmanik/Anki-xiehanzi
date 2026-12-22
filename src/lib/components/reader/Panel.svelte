<!-- A panel of the reader: beside the text when there is room, else over it (from the bottom on a phone). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { modalFocus } from '$lib/ui/modalFocus';
	import { SCRIM } from '$lib/ui/styles';

	interface Props {
		label: string;
		side: 'left' | 'right';
		docked: boolean;
		onclose: () => void;
		children: Snippet;
	}
	let { label, side, docked, onclose, children }: Props = $props();
</script>

{#if docked}
	<aside aria-label={label} class="flex w-[300px] shrink-0 flex-col bg-ground xl:w-[340px] {side === 'left' ? 'border-r' : 'order-last border-l'} border-line" in:fade={{ duration: 150 }}>
		{@render children()}
	</aside>
{:else}
	<div class="fixed inset-0 z-50">
		<button type="button" class="absolute inset-0 border-0 {SCRIM}" aria-label="Close" tabindex="-1" onclick={onclose} transition:fade={{ duration: 150 }}></button>
		<div
			use:modalFocus
			role="dialog"
			aria-modal="true"
			aria-label={label}
			class="absolute inset-x-0 bottom-0 flex h-[86dvh] flex-col overflow-hidden rounded-t-panel bg-surface text-ink shadow-raised outline-none sm:inset-y-2 sm:h-auto sm:w-[400px] sm:rounded-panel {side === 'left' ? 'sm:right-auto sm:left-2' : 'sm:right-2 sm:left-auto'}"
			transition:fly={{ y: 40, duration: 220 }}
		>
			{@render children()}
		</div>
	</div>
{/if}
