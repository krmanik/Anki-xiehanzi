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
	import { accuracy, bestStreak, dayKey, streakInfo } from '$lib/learn/progress';
	import { isLearned, isMastered } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import { buttonClass, FIELD, FIELD_INPUT, SECTION_BUTTON } from '$lib/ui/styles';
	import EmptyScene from '$lib/components/scene/EmptyScene.svelte';
	import LearnSettings from '$lib/components/learn/LearnSettings.svelte';
	import ActivityCalendar from '$lib/components/learn/ActivityCalendar.svelte';
	import { dateLocale, tr, trn } from '$lib/tr';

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

	const levels = $derived(
		(path.chapters ?? []).map((c) => {
			const words = c.topics.flatMap((t) => t.words);
			return { level: c.level, total: words.length, learned: words.filter((w) => isLearned(d.cards[w.s])).length };
		})
	);

	const stats = $derived([
		{ label: tr('Words learned'), value: learned.toLocaleString() },
		{ label: tr('Mastered'), value: mastered.toLocaleString() },
		{ label: tr('Days in a row'), value: String(run.days) },
		{ label: tr('Best run'), value: `${best} ${best === 1 ? 'day' : 'days'}` },
		{ label: tr('Accuracy'), value: acc === null ? '–' : `${acc}%` },
		{ label: tr('Answers'), value: answers.toLocaleString() }
	]);

	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});
	const syncLine = $derived(
		cloud.status === 'syncing' || cloud.status === 'connecting'
			? tr('Syncing…')
			: cloud.status === 'offline'
				? tr('Offline · syncs when back')
				: cloud.status === 'error'
					? cloud.error || tr('Sync failed')
					: cloud.last
						? tr('Synced {when}', { when: syncedAgo(cloud.last, now) })
						: tr('Synced')
	);
	const since = $derived(cloud.user?.since ? new Date(cloud.user.since).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' }) : '');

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

<section class="mx-auto max-w-[880px] px-4 pt-6 pb-16 sm:px-7 sm:pt-10">
	{#if deleted}
		<div class="{CARD} text-center">
			<h1 class="mt-0 mb-2 text-[26px] font-bold tracking-[-0.03em] text-ink">{tr('Account deleted')}</h1>
			<p class="mt-0 mb-6 text-[15px] text-muted">{tr('Your account and synced progress are gone. Progress in this browser stays.')}</p>
			<a href="{base}/learn" class={buttonClass('primary', 'md')}>{tr('Back to Learn')}</a>
		</div>
	{:else if !cloud.user}
		{#if cloud.status === 'connecting'}
			<div class="{CARD} text-center"><p class="m-0 text-[15px] text-muted">{tr('Loading your profile…')}</p></div>
		{:else}
			<h1 class="sr-only">{tr('Your profile')}</h1>
			<EmptyScene art="learn" zh="我" pinyin="wǒ" title={tr('Your profile')} text={tr('Sign in to keep your progress on every device.')}>
				<a href="{base}/signin?next=/account" class={SECTION_BUTTON}>{tr('Sign in')}</a>
			</EmptyScene>
		{/if}
	{:else}
		<!-- Who -->
		<div class="{CARD} flex flex-wrap items-center gap-5">
			{#if cloud.user.photo}
				<img src={cloud.user.photo} alt="" referrerpolicy="no-referrer" class="size-[72px] shrink-0 rounded-full" />
			{:else}
				<span class="grid size-[72px] shrink-0 place-items-center rounded-full bg-fill text-[30px] font-bold text-on-fill">{cloud.user.name.slice(0, 1).toUpperCase()}</span>
			{/if}
			<div class="min-w-0 flex-1">
				<h1 class="mt-0 mb-1 truncate text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink">{cloud.user.name}</h1>
				{#if cloud.user.email && cloud.user.email !== cloud.user.name}<p class="mt-0 mb-2.5 truncate text-[15px] text-muted">{cloud.user.email}</p>{/if}
				<div class="flex flex-wrap gap-1.5 text-[12.5px] font-semibold">
					<span class="rounded-full bg-sunk px-2.5 py-1 text-ink">{cloud.user.password ? tr('Email account') : tr('Google account')}</span>
					{#if since}<span class="rounded-full bg-sunk px-2.5 py-1 text-muted">{tr('Since {since}', { since })}</span>{/if}
				</div>
			</div>
			<div class="flex w-full items-center gap-3 rounded-card bg-sunk px-3.5 py-2.5 sm:w-auto">
				{#if cloud.status === 'offline'}<CloudOff class="size-[18px] text-muted" />{:else}<Cloud class="size-[18px] text-muted" />{/if}
				<span class="min-w-0 flex-1 text-[13.5px] {cloud.status === 'error' ? 'text-err-ink' : 'text-ink'}">{syncLine}</span>
				<button
					type="button"
					class="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-surface hover:text-ink"
					aria-label={tr('Sync now')}
					onclick={() => cloud.syncNow(true)}><RefreshCw class="size-4 {cloud.status === 'syncing' ? 'animate-spin' : ''}" /></button
				>
			</div>
		</div>

		<!-- How it's going -->
		<div class="mt-5 grid grid-cols-2 overflow-hidden rounded-panel bg-surface shadow-object sm:grid-cols-3 lg:grid-cols-6">
			{#each stats as s, i (s.label)}
				<div class="border-line px-5 py-4 {i % 2 ? 'border-s' : ''} {i >= 2 ? 'border-t' : ''} sm:border-t-0 sm:border-s sm:first:border-s-0 sm:[&:nth-child(4)]:border-s-0 sm:[&:nth-child(n+4)]:border-t lg:[&:nth-child(4)]:border-s lg:[&:nth-child(n+4)]:border-t-0">
					<span class="block text-[12.5px] text-muted">{s.label}</span>
					<b class="block text-[22px] leading-tight font-extrabold tracking-[-0.03em] text-ink tabular-nums">{s.value}</b>
				</div>
			{/each}
		</div>

		<div class="{CARD} mt-5">
			<div class="mb-4 flex items-baseline justify-between gap-3">
				<h2 class="{H2} !mb-0">{tr('Activity')}</h2>
				<span class="text-[13px] text-muted">{trn(activeDays, '{n} active day', '{n} active days')}{run.rest ? ` · ${trn(run.rest, '{n} rest day saved', '{n} rest days saved')}` : ''}</span>
			</div>
			<ActivityCalendar hist={d.hist} {today} weeks={53} />
		</div>

		{#if levels.length}
			<div class="{CARD} mt-5">
				<h2 class={H2}>{tr('HSK progress')}</h2>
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
			<button type="button" class="flex cursor-pointer items-center gap-3 rounded-card border-0 bg-surface px-4 py-3.5 text-start shadow-object hover:shadow-raised" onclick={() => (settingsOpen = true)}>
				<span class="grid size-9 place-items-center rounded-xl bg-sunk text-ink"><Settings class="size-[18px]" /></span>
				<span class="flex-1 leading-tight"><b class="block text-[14.5px] text-ink">{tr('Learning settings')}</b><span class="text-[12.5px] text-muted">{tr('{newPerDay} new words a day · goal {goal}', { newPerDay: d.prefs.newPerDay, goal: d.goal })}</span></span>
				<ChevronRight class="size-4 text-muted" />
			</button>
			<a href="{base}/learn/studied" class="flex items-center gap-3 rounded-card bg-surface px-4 py-3.5 no-underline shadow-object hover:shadow-raised">
				<span class="grid size-9 place-items-center rounded-xl bg-sunk text-ink"><Archive class="size-[18px]" /></span>
				<span class="flex-1 leading-tight"><b class="block text-[14.5px] text-ink">{tr('Your words and backup')}</b><span class="text-[12.5px] text-muted">{tr('Browse, back up or restore')}</span></span>
				<ChevronRight class="size-4 text-muted" />
			</a>
		</div>

		<!-- Account -->
		<div class="{CARD} mt-5">
			<h2 class={H2}>{tr('Account')}</h2>
			{#if !deleting}
				<div class="flex flex-wrap items-center gap-3">
					<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => cloud.signOut()}>{tr('Sign out')}</button>
					<button type="button" class="{buttonClass('text', 'sm')} text-err-ink" onclick={() => (deleting = true)}>{tr('Delete account')}</button>
				</div>
				<p class="mt-3 mb-0 text-[13px] text-muted">{tr('Signing out keeps your progress in this browser.')}</p>
			{:else}
				<p class="mt-0 mb-4 text-[15px] text-ink">
					{tr('Delete {account} and its synced progress for good? Progress in this browser stays.', { account: cloud.user.email || tr('your account') })}
				</p>
				<form class="grid max-w-[400px] gap-3" onsubmit={remove}>
					{#if cloud.user.password}
						<label for="delete-password" class="block text-[13.5px] font-semibold text-ink">{tr('Password, to confirm')}</label>
						<div class={FIELD}>
							<input id="delete-password" class={FIELD_INPUT} type="password" autocomplete="current-password" required bind:value={password} />
						</div>
					{:else}
						<p class="m-0 text-[13px] text-muted">{tr("Google will ask you to confirm it's you.")}</p>
					{/if}
					{#if deleteError}<p class="m-0 rounded-card bg-err-soft px-3.5 py-2.5 text-[14px] text-err-ink" role="alert">{deleteError}</p>{/if}
					<div class="flex flex-wrap gap-2">
						<button type="submit" class="{buttonClass('primary', 'sm')} !bg-err !text-white" disabled={working}>{working ? tr('Deleting…') : tr('Delete my account')}</button>
						<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => (deleting = false)}>{tr('Keep it')}</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>

{#if settingsOpen}<LearnSettings onclose={() => (settingsOpen = false)} />{/if}
