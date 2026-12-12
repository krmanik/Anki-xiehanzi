<script lang="ts">
	import { base } from '$app/paths';
	import Search from '@lucide/svelte/icons/search';
	import Download from '@lucide/svelte/icons/download';
	import Upload from '@lucide/svelte/icons/upload';
	import { castSrc } from '$lib/learn/art';
	import { isLearned, MASTERED_BOX } from '$lib/learn/srs';
	import { dayKey } from '$lib/learn/progress';
	import { parseProgress } from '$lib/learn/saved';
	import { path, progress } from '$lib/learn/store.svelte';
	import { buttonClass, chipClass, FIELD, FIELD_INPUT, SEG } from '$lib/ui/styles';
	import WordList from '$lib/components/learn/WordList.svelte';
	import SyncCard from '$lib/components/learn/SyncCard.svelte';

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
			if (!confirm(`Replace the progress in this browser with the backup (${Object.keys(next.cards).length} words)?`)) return;
			progress.replace(next);
			note = 'Backup loaded.';
		} catch {
			note = 'That file is not a Learn backup.';
		}
	}
</script>

<svelte:head><title>Studied words · Learn · Anki-xiehanzi</title></svelte:head>

<header class="mb-5 flex flex-wrap items-end justify-between gap-3">
	<div>
		<h1 class="m-0 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{studied.length} words studied</h1>
		<p class="mt-1 mb-0 text-[15px] text-muted">Saved in this browser. Sign in to sync, or back it up.</p>
	</div>
	<div class="flex gap-2">
		<button type="button" class={buttonClass('secondary', 'sm')} onclick={backup}><Download class="size-4" />Back up</button>
		<button type="button" class={buttonClass('secondary', 'sm')} onclick={() => fileInput?.click()}><Upload class="size-4" />Restore</button>
		<input bind:this={fileInput} type="file" accept="application/json,.json" class="hidden" onchange={restore} />
	</div>
</header>
{#if note}<p class="mb-4 rounded-card bg-sunk p-3 text-[14.5px] text-ink">{note}</p>{/if}
<div class="mb-4 lg:hidden"><SyncCard /></div>

{#if studied.length}
	<div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
		<label class="{FIELD} flex-1">
			<Search class="size-[18px]" />
			<input class={FIELD_INPUT} placeholder="Search hanzi, pinyin or meaning" bind:value={query} />
		</label>
		<div class="{SEG} flex gap-1">
			{#each [['all', 'All'], ['learning', 'Learning'], ['mastered', 'Mastered']] as [id, label] (id)}
				<button type="button" class={chipClass(filter === id)} aria-pressed={filter === id} onclick={() => (filter = id as typeof filter)}>{label}</button>
			{/each}
		</div>
	</div>
	<section class="rounded-panel bg-surface p-2 shadow-object sm:p-4">
		{#if shown.length}
			<WordList words={shown} note={(w) => `HSK ${w.level}`} />
		{:else}
			<p class="m-3 text-muted">No words match.</p>
		{/if}
	</section>
{:else}
	<section class="flex flex-col items-center rounded-panel bg-surface p-8 text-center shadow-object">
		<img src={castSrc('anna-read')} alt="" class="h-40 w-auto" />
		<h2 class="mt-3 mb-1 text-xl font-bold text-ink">Nothing studied yet</h2>
		<p class="mt-0 mb-4 text-muted">Words show up here once you start a topic.</p>
		<a href="{base}/learn" class={buttonClass('primary', 'md')}>Start the first topic</a>
	</section>
{/if}
