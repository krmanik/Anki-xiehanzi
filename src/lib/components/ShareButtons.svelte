<script lang="ts">
	import { NETWORKS, share } from '$lib/share.svelte';
	import { tr } from '$lib/tr';
</script>

<div class="flex flex-wrap justify-center gap-2.5">
	{#each NETWORKS as n (n.sharer)}
		<button
			type="button"
			title={tr('Share on {label}', { label: n.label })}
			aria-label={tr('Share on {label}', { label: n.label })}
			style="--brand: {n.c}"
			class="share-btn flex h-11 w-11 items-center justify-center rounded-full border border-line text-muted transition hover:scale-110"
			onclick={() => share(n.sharer)}
		>
			<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
				<path d={n.d} />
			</svg>
		</button>
	{/each}
</div>

<style>
	.share-btn:hover {
		background-color: var(--brand);
		border-color: var(--brand);
		color: #fff;
	}
</style>
