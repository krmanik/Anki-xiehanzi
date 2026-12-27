<script lang="ts">
	import { base } from '$app/paths';
	import Search from '@lucide/svelte/icons/search';
	import Download from '@lucide/svelte/icons/download';
	import Upload from '@lucide/svelte/icons/upload';
	import EmptyScene from '$lib/components/scene/EmptyScene.svelte';
	import { isLearned, MASTERED_BOX } from '$lib/learn/srs';
	import { dayKey } from '$lib/learn/progress';
	import { parseProgress } from '$lib/learn/saved';
	import { path, progress } from '$lib/learn/store.svelte';
	import { cloud, syncedAgo } from '$lib/learn/cloud.svelte';
	import { buttonClass, FIELD, FIELD_INPUT, SECTION_BUTTON, SEG } from '$lib/ui/styles';
	import WordList from '$lib/components/learn/WordList.svelte';
	import { tr, trn } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	let query = $state('');
	let filter = $state<'all' | 'learning' | 'mastered'>('all');
	let note = $state('');

	const studied = $derived(
		Object.keys(progress.data.cards)
			.filter((s) => isLearned(progress.data.cards[s]))
			.map((s) => path.word(s))
			.filter((w) => !!w)
			.sort((a, b) => progress.data.cards[b!.s].b - progress.data.cards[a!.s].b)
	);
	const shown = $derived(
		studied.filter((w) => {
			const b = progress.data.cards[w!.s].b;
			if (filter === 'mastered' && b < MASTERED_BOX) return false;
			if (filter === 'learning' && b >= MASTERED_BOX) return false;
			const q = query.trim().toLowerCase();
			return !q || w!.s.includes(q) || w!.y.toLowerCase().includes(q) || w!.m.toLowerCase().includes(q);
		}) as NonNullable<(typeof studied)[number]>[]
	);

	function backup() {
		const blob = new Blob([JSON.stringify($state.snapshot(progress.data))], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `anki-xiehanzi-learn-${dayKey(new Date())}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	}

	let fileInput = $state<HTMLInputElement>();
	async function restore(e: Event) {
		const file = (e.target as HTMLInputElement).files?.[0];
		if (!file) return;
		try {
			const next = parseProgress(JSON.parse(await file.text()));
			if (!Object.keys(next.cards).length) throw new Error('empty');
			if (!confirm(tr('Replace the progress in this browser with the backup ({n} words)?', { n: Object.keys(next.cards).length }))) return;
			progress.replace(next);
			note = tr('Backup loaded.');
		} catch {
			note = tr('That file is not a Learn backup.');
		}
	}
</script>

<header class="mb-5 flex flex-wrap items-end justify-between gap-3">
	<div>
		<h1 class="m-0 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{trn(studied.length, '{n} word learned', '{n} words learned')}</h1>
		{#if cloud.user}
			<p class="mt-1 mb-0 flex items-center gap-2 text-[15px] text-muted">
				<i class="size-2 rounded-full {cloud.status === 'synced' ? 'bg-ok' : cloud.status === 'error' || cloud.status === 'offline' ? 'bg-err' : 'bg-warn'}"></i>
				{cloud.status === 'synced' ? `${tr('Synced to your account')}${cloud.last ? ` · ${syncedAgo(cloud.last)}` : ''}` : cloud.status === 'offline' ? tr('Offline: syncs when you are back') : cloud.status === 'error' ? tr('Sync failed: saved in this browser') : tr('Syncing…')}
			</p>
		{:else}
			<p class="mt-1 mb-0 text-[15px] text-muted"><T k={'Saved in this browser. {signin} to sync, or back it up.'}>{#snippet signin()}<a href="{base}/signin?next=/learn/studied" class="font-semibold text-ink">{tr('Sign in^sentence')}</a>{/snippet}</T></p>
		{/if}
	</div>
	<div class="flex gap-2">
		<button type="button" class={buttonClass('secondary', 'sm')} onclick={backup}><Download class="size-4" />{tr('Back up')}</button>
		<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => fileInput?.click()}><Upload class="size-4" />{tr('Restore')}</button>
		<input bind:this={fileInput} type="file" accept="application/json,.json" class="hidden" onchange={restore} />
	</div>
</header>
{#if note}<p class="mb-4 rounded-card bg-sunk p-3 text-[14.5px] text-ink">{note}</p>{/if}

{#if studied.length}
	<div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
		<label class="{FIELD} flex-1">
			<Search class="size-[18px]" />
			<input class={FIELD_INPUT} placeholder={tr('Search hanzi, pinyin or meaning')} bind:value={query} />
		</label>
		<div class="{SEG} flex gap-1">
			{#each [['all', tr('All')], ['learning', tr('Learning')], ['mastered', tr('Mastered')]] as [id, label] (id)}
				<button type="button" aria-pressed={filter === id} onclick={() => (filter = id as typeof filter)}>{label}</button>
			{/each}
		</div>
	</div>
	<section class="rounded-card border border-line bg-surface p-2 shadow-object sm:p-4">
		{#if shown.length}
			<WordList words={shown} showLevel />
		{:else}
			<p class="m-3 text-muted">{tr('No words match.')}</p>
		{/if}
	</section>
{:else}
	<EmptyScene art="dictionary" zh="词" pinyin="cí" title={tr('Nothing studied yet')} text={tr('Words show up here once you start a topic.')}>
		<a href="{base}/learn/1/1" class={SECTION_BUTTON}>{tr('Start the first topic')}</a>
	</EmptyScene>
{/if}
