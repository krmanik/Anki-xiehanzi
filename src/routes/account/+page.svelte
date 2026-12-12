<!--
  The learner's profile: who is signed in, how their learning is going, their
  settings and data, and (last, out of the way) signing out or deleting the
  account. Stats come from the progress in this browser, which sync keeps
  the same on every device.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import Cloud from '@lucide/svelte/icons/cloud';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Settings from '@lucide/svelte/icons/settings-2';
	import Archive from '@lucide/svelte/icons/archive';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { cloud, syncedAgo } from '$lib/learn/cloud.svelte';
	import { accuracy, bestStreak, dayKey, heatmap, streakInfo } from '$lib/learn/progress';
	import { isLearned, isMastered } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import { buttonClass, FIELD, FIELD_INPUT } from '$lib/ui/styles';
	import LearnSettings from '$lib/components/learn/LearnSettings.svelte';

	onMount(() => {
		progress.load();
		void path.ensure();
	});

	const today = dayKey(new Date());
	const d = $derived(progress.data);
	const cardList = $derived(Object.values(d.cards));
	const learned = $derived(cardList.filter(isLearned).length);
	const mastered = $derived(cardList.filter(isMastered).length);
	const acc = $derived(accuracy(d.cards));
	const answers = $derived(Object.values(d.hist).reduce((n, v) => n + v, 0));
	const activeDays = $derived(Object.values(d.hist).filter((v) => v > 0).length);
	const run = $derived(streakInfo(d.hist, today));
	const best = $derived(bestStreak(d.hist));
	const cells = $derived(heatmap(d.hist, today, 26));
	const HEAT = ['bg-line/70', 'bg-ok/30', 'bg-ok/55', 'bg-ok/80', 'bg-ok'];

	const levels = $derived(
		(path.chapters ?? []).map((c) => {
			const words = c.topics.flatMap((t) => t.words);
			return { level: c.level, total: words.length, learned: words.filter((w) => isLearned(d.cards[w.s])).length };
		})
	);

	const stats = $derived([
		{ label: 'Words learned', value: learned.toLocaleString() },
		{ label: 'Mastered', value: mastered.toLocaleString() },
		{ label: 'Days in a row', value: String(run.days) },
		{ label: 'Best run', value: `${best} ${best === 1 ? 'day' : 'days'}` },
		{ label: 'Accuracy', value: acc === null ? '–' : `${Math.round(acc * 100)}%` },
		{ label: 'Answers', value: answers.toLocaleString() }
	]);

	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});
	const syncLine = $derived(
		cloud.status === 'syncing' || cloud.status === 'connecting'
			? 'Syncing…'
			: cloud.status === 'offline'
				? 'Offline · syncs when back'
				: cloud.status === 'error'
					? cloud.error || 'Sync failed'
					: cloud.last
						? `Synced ${syncedAgo(cloud.last, now)}`
						: 'Synced'
	);
	const since = $derived(cloud.user?.since ? new Date(cloud.user.since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '');

	let settingsOpen = $state(false);
	let deleting = $state(false);
	let password = $state('');
	let deleteError = $state('');
	let deleted = $state(false);
	let working = $state(false);
	async function remove(e: SubmitEvent) {
		e.preventDefault();
		working = true;
		deleteError = await cloud.deleteAccount(password);
		working = false;
		if (!deleteError) deleted = true;
	}

	const CARD = 'rounded-panel bg-surface p-5 shadow-object sm:p-7';
	const H2 = 'mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink';
</script>

<svelte:head><title>Profile · Anki-xiehanzi</title></svelte:head>

<section class="mx-auto max-w-[880px] px-4 pt-6 pb-16 sm:px-7 sm:pt-10">
	{#if deleted}
		<div class="{CARD} text-center">
			<h1 class="mt-0 mb-2 text-[26px] font-bold tracking-[-0.03em] text-ink">Account deleted</h1>
			<p class="mt-0 mb-6 text-[15px] text-muted">Your account and synced progress are gone. Progress in this browser stays.</p>
			<a href="{base}/learn" class={buttonClass('primary', 'md')}>Back to Learn</a>
		</div>
	{:else if !cloud.user}
		<div class="{CARD} text-center">
			{#if cloud.status === 'connecting'}
				<p class="m-0 text-[15px] text-muted">Loading your profile…</p>
			{:else}
				<h1 class="mt-0 mb-2 text-[26px] font-bold tracking-[-0.03em] text-ink">Your profile</h1>
				<p class="mt-0 mb-6 text-[15px] text-muted">Sign in to keep your progress on every device.</p>
				<a href="{base}/signin?next=/account" class={buttonClass('primary', 'md')}>Sign in</a>
			{/if}
		</div>
	{:else}
		<!-- Who -->
		<div class="{CARD} flex flex-wrap items-center gap-5">
			{#if cloud.user.photo}
				<img src={cloud.user.photo} alt="" referrerpolicy="no-referrer" class="size-[72px] shrink-0 rounded-full" />
			{:else}
				<span class="grid size-[72px] shrink-0 place-items-center rounded-full bg-ink text-[30px] font-bold text-surface">{cloud.user.name.slice(0, 1).toUpperCase()}</span>
			{/if}
			<div class="min-w-0 flex-1">
				<h1 class="mt-0 mb-1 truncate text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink">{cloud.user.name}</h1>
				{#if cloud.user.email && cloud.user.email !== cloud.user.name}<p class="mt-0 mb-2.5 truncate text-[15px] text-muted">{cloud.user.email}</p>{/if}
				<div class="flex flex-wrap gap-1.5 text-[12.5px] font-semibold">
					<span class="rounded-full bg-sunk px-2.5 py-1 text-ink">{cloud.user.password ? 'Email account' : 'Google account'}</span>
					{#if since}<span class="rounded-full bg-sunk px-2.5 py-1 text-muted">Since {since}</span>{/if}
				</div>
			</div>
			<div class="flex w-full items-center gap-3 rounded-card bg-sunk px-3.5 py-2.5 sm:w-auto">
				{#if cloud.status === 'offline'}<CloudOff class="size-[18px] text-muted" />{:else}<Cloud class="size-[18px] text-muted" />{/if}
				<span class="min-w-0 flex-1 text-[13.5px] {cloud.status === 'error' ? 'text-err-ink' : 'text-ink'}">{syncLine}</span>
				<button
					type="button"
					class="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-surface hover:text-ink"
					aria-label="Sync now"
					onclick={() => cloud.syncNow(true)}><RefreshCw class="size-4 {cloud.status === 'syncing' ? 'animate-spin' : ''}" /></button
				>
			</div>
		</div>

		<!-- How it's going -->
		<div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
			{#each stats as s (s.label)}
				<div class="rounded-card bg-surface px-4 py-3.5 shadow-object">
					<b class="block text-[24px] leading-tight font-bold tracking-[-0.02em] text-ink tabular-nums">{s.value}</b>
					<span class="text-[13px] text-muted">{s.label}</span>
				</div>
			{/each}
		</div>

		<div class="{CARD} mt-5">
			<div class="mb-4 flex items-baseline justify-between gap-3">
				<h2 class="{H2} !mb-0">Activity</h2>
				<span class="text-[13px] text-muted">{activeDays} active {activeDays === 1 ? 'day' : 'days'}</span>
			</div>
			<div class="grid grid-flow-col grid-rows-7 justify-start gap-[3px] overflow-hidden" role="img" aria-label="Answers per day, last 26 weeks">
				{#each cells as c (c.key)}
					<i class="size-[11px] rounded-[2.5px] {c.future ? 'invisible' : HEAT[c.level]} {c.key === today ? 'ring-1 ring-ink/35' : ''}" title="{c.key}: {c.count}"></i>
				{/each}
			</div>
		</div>

		{#if levels.length}
			<div class="{CARD} mt-5">
				<h2 class={H2}>HSK progress</h2>
				<div class="grid gap-3">
					{#each levels as l (l.level)}
						<a href="{base}/learn/{l.level}" class="grid grid-cols-[64px_1fr_auto] items-center gap-3 no-underline">
							<span class="text-[14px] font-semibold text-ink">HSK {l.level}</span>
							<span class="h-2 overflow-hidden rounded-full bg-sunk"><span class="block h-full rounded-full bg-ok" style="width:{l.total ? (100 * l.learned) / l.total : 0}%"></span></span>
							<span class="text-[13px] text-muted tabular-nums">{l.learned}/{l.total}</span>
						</a>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Settings and data -->
		<div class="mt-5 grid gap-3 sm:grid-cols-2">
			<button type="button" class="flex cursor-pointer items-center gap-3 rounded-card border-0 bg-surface px-4 py-3.5 text-left shadow-object hover:shadow-raised" onclick={() => (settingsOpen = true)}>
				<span class="grid size-9 place-items-center rounded-xl bg-sunk text-ink"><Settings class="size-[18px]" /></span>
				<span class="flex-1 leading-tight"><b class="block text-[14.5px] text-ink">Learning settings</b><span class="text-[12.5px] text-muted">{d.prefs.newPerDay} new words a day · goal {d.goal}</span></span>
				<ChevronRight class="size-4 text-muted" />
			</button>
			<a href="{base}/learn/studied" class="flex items-center gap-3 rounded-card bg-surface px-4 py-3.5 no-underline shadow-object hover:shadow-raised">
				<span class="grid size-9 place-items-center rounded-xl bg-sunk text-ink"><Archive class="size-[18px]" /></span>
				<span class="flex-1 leading-tight"><b class="block text-[14.5px] text-ink">Your words and backup</b><span class="text-[12.5px] text-muted">Browse, back up or restore</span></span>
				<ChevronRight class="size-4 text-muted" />
			</a>
		</div>

		<!-- Account -->
		<div class="{CARD} mt-5">
			<h2 class={H2}>Account</h2>
			{#if !deleting}
				<div class="flex flex-wrap items-center gap-3">
					<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => cloud.signOut()}>Sign out</button>
					<button type="button" class="{buttonClass('text', 'sm')} text-err-ink" onclick={() => (deleting = true)}>Delete account</button>
				</div>
				<p class="mt-3 mb-0 text-[13px] text-muted">Signing out keeps your progress in this browser.</p>
			{:else}
				<p class="mt-0 mb-4 text-[15px] text-ink">
					Delete {cloud.user.email || 'your account'} and its synced progress for good? Progress in this browser stays.
				</p>
				<form class="grid max-w-[400px] gap-3" onsubmit={remove}>
					{#if cloud.user.password}
						<label for="delete-password" class="block text-[13.5px] font-semibold text-ink">Password, to confirm</label>
						<div class={FIELD}>
							<input id="delete-password" class={FIELD_INPUT} type="password" autocomplete="current-password" required bind:value={password} />
						</div>
					{:else}
						<p class="m-0 text-[13px] text-muted">Google will ask you to confirm it's you.</p>
					{/if}
					{#if deleteError}<p class="m-0 rounded-card bg-err-soft px-3.5 py-2.5 text-[14px] text-err-ink" role="alert">{deleteError}</p>{/if}
					<div class="flex flex-wrap gap-2">
						<button type="submit" class="{buttonClass('primary', 'sm')} !bg-err !text-white" disabled={working}>{working ? 'Deleting…' : 'Delete my account'}</button>
						<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => (deleting = false)}>Keep it</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>

{#if settingsOpen}<LearnSettings onclose={() => (settingsOpen = false)} />{/if}
