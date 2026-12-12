<!--
  Optional sync: sign in with Google to keep Learn progress the same on every
  device. Learning never needs it. Hidden while the site has no Firebase
  config (shown in dev, so the card can be seen and styled).
-->
<script lang="ts">
	import Cloud from '@lucide/svelte/icons/cloud';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { cloud, syncedAgo } from '$lib/learn/cloud.svelte';
	import { buttonClass } from '$lib/ui/styles';

	let { compact = false }: { compact?: boolean } = $props();

	const show = cloud.ready || import.meta.env.DEV;
	// Re-render "2 min ago" once a minute.
	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(id);
	});

	const statusLine = $derived(
		cloud.status === 'syncing' || cloud.status === 'connecting'
			? 'Syncing…'
			: cloud.status === 'offline'
				? 'Offline · syncs when back'
				: cloud.status === 'error'
					? 'Sync failed · try again'
					: cloud.last
						? `Synced ${syncedAgo(cloud.last, now)}`
						: 'Synced'
	);
</script>

{#if show}
	<div class="rounded-card bg-surface shadow-object {compact ? 'p-3' : 'p-4 sm:p-5'}">
		{#if cloud.user}
			<div class="flex items-center gap-3">
				{#if cloud.user.photo}
					<img src={cloud.user.photo} alt="" referrerpolicy="no-referrer" class="size-9 shrink-0 rounded-full" />
				{:else}
					<span class="grid size-9 shrink-0 place-items-center rounded-full bg-sunk text-[15px] font-bold text-ink">{cloud.user.name.slice(0, 1).toUpperCase()}</span>
				{/if}
				<div class="min-w-0 flex-1 leading-tight">
					<b class="block truncate text-[14px] text-ink">{cloud.user.name}</b>
					<span class="flex items-center gap-1 text-[12.5px] {cloud.status === 'error' ? 'text-err-ink' : 'text-muted'}">
						{#if cloud.status === 'offline'}<CloudOff class="size-3.5" />{:else}<Cloud class="size-3.5" />{/if}{statusLine}
					</span>
				</div>
				<button
					type="button"
					class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-sunk hover:text-ink"
					aria-label="Sync now"
					title="Sync now"
					onclick={() => cloud.syncNow()}><RefreshCw class="size-4 {cloud.status === 'syncing' ? 'animate-spin' : ''}" /></button
				>
			</div>
			{#if !compact}
				<button type="button" class="{buttonClass('text', 'sm')} mt-2 !px-0" onclick={() => cloud.signOut()}>Sign out</button>
			{/if}
		{:else}
			<div class="flex items-center gap-3 {compact ? 'flex-wrap' : ''}">
				<span class="grid size-9 shrink-0 place-items-center rounded-full bg-sunk text-ink"><Cloud class="size-[18px]" /></span>
				<div class="min-w-0 flex-1 leading-tight">
					<b class="block text-[14px] text-ink">Sync across devices</b>
					<span class="text-[12.5px] text-muted">Optional and free</span>
				</div>
				<button
					type="button"
					class="{buttonClass('secondary', 'sm')} {compact ? 'w-full' : ''}"
					disabled={cloud.status === 'connecting'}
					onclick={() => cloud.signIn()}>{cloud.status === 'connecting' ? 'Signing in…' : 'Sign in with Google'}</button
				>
			</div>
			{#if cloud.status === 'error' && cloud.error}<p class="mt-2 mb-0 text-[12.5px] text-err-ink">{cloud.error}</p>{/if}
		{/if}
	</div>
{/if}
