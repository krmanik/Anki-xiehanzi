<!--
  The header's account control, top right. Signed out: "Sign in", which opens
  the sign-in page and comes back here after (a picture where the header has no
  room for the words). Signed in: the learner's avatar,
  with a menu holding the sync state, Sync now and Sign out. Hidden while the
  site has no Firebase config (shown in dev, so it can be styled).
-->
<script lang="ts">
	import { browser } from '$app/environment';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import Cloud from '@lucide/svelte/icons/cloud';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import LogOut from '@lucide/svelte/icons/log-out';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { cloud, syncedAgo } from '$lib/learn/cloud.svelte';
	import { stripBase } from '$lib/nav';
	import { tr } from '$lib/tr';

	let { linkClass }: { linkClass: string } = $props();

	const show = cloud.ready || import.meta.env.DEV;
	let open = $state(false);
	let sent = $state('');
	let root = $state<HTMLElement>();
	let now = $state(Date.now());
	$effect(() => {
		if (!open) return;
		now = Date.now();
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});

	const here = $derived(stripBase(page.url.pathname, base));
	const signInHref = $derived(`${base}/signin${here.startsWith('/signin') ? '' : `?next=${encodeURIComponent(here + (browser ? page.url.search : ''))}`}`);

	const status = $derived(
		cloud.status === 'syncing' || cloud.status === 'connecting'
			? tr('Syncing…')
			: cloud.status === 'offline'
				? tr('Offline · syncs when back')
				: cloud.status === 'error'
					? cloud.unconfirmed
						? tr('Waiting for email confirmation')
						: tr('Sync failed')
					: cloud.last
						? tr('Progress synced {syncedAgo}', { syncedAgo: syncedAgo(cloud.last, now) })
						: tr('Progress synced')
	);
</script>

<svelte:window
	onpointerdown={(e) => {
		if (open && root && !root.contains(e.target as Node)) open = false;
	}}
	onkeydown={(e) => {
		if (open && e.key === 'Escape') open = false;
	}}
/>

{#if show}
	{#if cloud.user}
		<div class="relative" bind:this={root}>
			<button
				type="button"
				class="ms-1 grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 transition-transform duration-300 ease-spring active:scale-90 focus-visible:outline-3 focus-visible:outline-accent"
				aria-label={tr('Account')}
				aria-expanded={open}
				onclick={() => (open = !open)}
			>
				{#if cloud.user.photo}
					<img src={cloud.user.photo} alt="" referrerpolicy="no-referrer" class="size-8 rounded-full" />
				{:else}
					<span class="grid size-8 place-items-center rounded-full bg-fill text-[14px] font-bold text-on-fill">{cloud.user.name.slice(0, 1).toUpperCase()}</span>
				{/if}
				{#if cloud.status === 'error' || cloud.status === 'offline'}
					<span class="absolute top-1.5 end-1.5 size-2.5 rounded-full bg-err ring-2 ring-surface" aria-hidden="true"></span>
				{/if}
			</button>
			{#if open}
				<div
					class="absolute top-full end-0 z-50 mt-3 w-72 origin-top-right rtl:origin-top-left rounded-panel bg-surface p-2 shadow-raised motion-safe:animate-[xhz-pop_0.3s_var(--ease-spring)]"
				>
					<a href="{base}/account" class="mb-1 block rounded-card px-2.5 pt-2 pb-2.5 leading-tight no-underline hover:bg-sunk" onclick={() => (open = false)}>
						<b class="block truncate text-[15px] text-ink">{cloud.user.name}</b>
						{#if cloud.user.email && cloud.user.email !== cloud.user.name}<span class="block truncate text-[13px] text-muted">{cloud.user.email}</span>{/if}
						<span class="mt-1 block text-[12.5px] font-semibold text-ink">{tr('View profile →')}</span>
					</a>
					<button
						type="button"
						class="flex w-full cursor-pointer items-center gap-3 rounded-card border-0 bg-transparent px-2.5 py-2 text-start hover:bg-sunk"
						onclick={() => cloud.syncNow(true)}
					>
						<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-ink">
							{#if cloud.status === 'offline'}<CloudOff class="size-[18px]" />{:else}<Cloud class="size-[18px]" />{/if}
						</span>
						<span class="min-w-0 flex-1 leading-tight">
							<b class="block text-[14px] text-ink">{tr('Sync now')}</b>
							<span class="block truncate text-[12.5px] {cloud.status === 'error' ? 'text-err-ink' : 'text-muted'}">{status}</span>
						</span>
						<RefreshCw class="size-4 text-muted {cloud.status === 'syncing' ? 'animate-spin' : ''}" />
					</button>
					{#if cloud.status === 'error' && cloud.error}
						<div class="mx-1 mb-1 rounded-card {cloud.unconfirmed ? 'bg-sunk text-ink' : 'bg-err-soft text-err-ink'} px-3 py-2.5 text-[13px] leading-snug">
							{cloud.error}
							{#if cloud.unconfirmed}
								<button
									type="button"
									class="mt-1.5 block cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-ink underline underline-offset-4"
									onclick={async () => (sent = await cloud.resendConfirmation())}>{tr('Resend link')}</button
								>
								{#if sent}<span class="mt-1 block text-muted">{sent}</span>{/if}
							{/if}
						</div>
					{/if}
					<button
						type="button"
						class="flex w-full cursor-pointer items-center gap-3 rounded-card border-0 bg-transparent px-2.5 py-2 text-start hover:bg-sunk"
						onclick={() => {
							open = false;
							void cloud.signOut();
						}}
					>
						<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-ink"><LogOut class="size-[18px]" /></span>
						<span class="leading-tight">
							<b class="block text-[14px] text-ink">{tr('Sign out')}</b>
							<span class="block text-[12.5px] text-muted">{tr('Progress stays on this device')}</span>
						</span>
					</button>
				</div>
			{/if}
		</div>
	{:else}
		<a href={signInHref} class="{linkClass} font-semibold text-ink hover:bg-sunk aria-[current=page]:bg-sunk" aria-current={here === '/signin' ? 'page' : undefined} aria-label={tr('Sign in')}
			><span class="group-data-[squeeze=2]/bar:hidden group-data-[squeeze=3]/bar:hidden">{tr('Sign in')}</span><UserRound class="hidden size-5 group-data-[squeeze=2]/bar:block group-data-[squeeze=3]/bar:block" aria-hidden="true" /></a
		>
	{/if}
{/if}
