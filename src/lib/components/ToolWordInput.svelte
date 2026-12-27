<script lang="ts">
	/**
	 * A light-weight word-list textarea for the worksheet/flashcard tools —
	 * deliberately not `WordSourceInput.svelte`, which binds `deck.ts`'s `Word[]`
	 * and drags in genanki-js/sql.js for a job that only needs a list of strings.
	 */
	import { btnSecondary } from '$lib/buttonStyles';
	import { loadHskIndex, levelLabel, type HskIndex } from '$lib/hsk';
	import { loadHskLevel } from '$lib/hsk';
	import { tr } from '$lib/tr';

	let { value = $bindable('') }: { value: string } = $props();

	let index = $state<HskIndex | null>(null);
	let listId = $state('new');
	let level = $state('');
	let filling = $state(false);
	let error = $state('');

	$effect(() => {
		if (index) return;
		loadHskIndex()
			.then((idx) => {
				index = idx;
				const first = idx.lists.find((l) => l.id === listId) ?? idx.lists[0];
				listId = first?.id ?? listId;
				level = first?.levels[0]?.level ?? '';
			})
			.catch((e) => (error = e instanceof Error ? e.message : String(e)));
	});

	const levels = $derived(index?.lists.find((l) => l.id === listId)?.levels ?? []);

	async function fill() {
		if (!level) return;
		filling = true;
		error = '';
		try {
			const entries = await loadHskLevel(listId, level);
			value = entries.map((e) => e.s).join('\n');
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			filling = false;
		}
	}
</script>

<div class="overflow-hidden rounded-[20px] bg-surface shadow-raised ring-1 ring-line ring-inset focus-within:ring-2 focus-within:ring-accent">
	<textarea
		bind:value
		rows={6}
		placeholder={tr('One word or character per line — or paste a list')}
		class="block w-full resize-y border-0 bg-transparent px-5 pt-4 pb-2 font-zh text-[18px] leading-relaxed text-ink outline-none placeholder:font-sans placeholder:text-[15px] placeholder:text-muted/70 focus:ring-0"
		lang="zh-Hans"
	></textarea>

	{#if index}
		<div class="flex flex-wrap items-center gap-2.5 border-t border-line px-4 py-3">
			<span class="text-[13px] font-medium text-muted">
				{tr('Or fill from')}
			</span>
			<select
				bind:value={listId}
				onchange={() => (level = levels[0]?.level ?? '')}
				class="min-h-10 rounded-card border-0 bg-surface py-1.5 pe-9 ps-3 text-sm text-ink ring-1 ring-line ring-inset transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent"
			>
				{#each index.lists as list (list.id)}
					<option value={list.id}>{tr(list.name)}</option>
				{/each}
			</select>
			<select bind:value={level} class="min-h-10 rounded-card border-0 bg-surface py-1.5 pe-9 ps-3 text-sm text-ink ring-1 ring-line ring-inset transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent">
				{#each levels as l (l.level)}
					<option value={l.level}>{levelLabel(l.level)} · {l.count}</option>
				{/each}
			</select>
			<button type="button" onclick={fill} disabled={filling} class="{btnSecondary} px-4 py-1.5 text-sm">
				{filling ? tr('Loading…') : tr('Fill')}
			</button>
		</div>
	{/if}

	{#if error}<p class="m-0 px-5 pb-3 text-xs text-err-ink">{error}</p>{/if}
</div>
