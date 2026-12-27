<!--
  The words in the deck: one row each, paged, with a bulk delete once rows are
  ticked. The rows scroll inside their own box; the pager is bound out so the
  page can pin it to the bottom bar beside Next.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import WordCard from '$lib/components/WordCard.svelte';
	import { buttonClass } from '$lib/ui';
	import { playWordAudio, type Word } from '$lib/deck';
	import type { TemplateOpts } from '$lib/deck';
	import { tr, trn } from '$lib/tr';

	let {
		words = $bindable(),
		page = $bindable(1),
		pageSize = $bindable(25),
		template,
		hskWordsDict,
		actions
	}: {
		words: Word[];
		page?: number;
		pageSize?: number;
		template: TemplateOpts;
		hskWordsDict: Set<string>;
		/** Buttons at the right of the header, when no rows are ticked. */
		actions?: Snippet;
	} = $props();

	let selected = $state<Set<Word>>(new Set());

	function toggleRow(word: Word) {
		const next = new Set(selected);
		if (next.has(word)) next.delete(word);
		else next.add(word);
		selected = next;
	}

	function deleteSelected() {
		words = words.filter((w) => !selected.has(w));
		selected = new Set();
	}

	function deleteWord(word: Word) {
		words = words.filter((w) => w !== word);
		if (selected.has(word)) {
			const next = new Set(selected);
			next.delete(word);
			selected = next;
		}
	}

	let pagedWords = $derived(words.slice((page - 1) * pageSize, page * pageSize));

	// A new page starts at its first row, not wherever the last one was scrolled to.
	let box = $state<HTMLDivElement>();
	$effect(() => {
		void page;
		void pageSize;
		box?.scrollTo?.({ top: 0 });
	});
</script>

{#if words.length === 0}
	<p class="xhz-tint m-0 rounded-[24px] px-4 py-10 text-center text-[16px] text-muted">{tr('No words yet.')}</p>
{:else}
	<div class="mb-3 flex min-h-9 flex-wrap items-center gap-2">
		<h3 class="m-0 text-base font-semibold text-ink">
			{trn(words.length, '{n} word', '{n} words')}
		</h3>
		{#if selected.size}
			<span class="text-sm text-muted">{tr('· {n} selected', { n: selected.size })}</span>
			<button type="button" class="{buttonClass('secondary', 'sm')} ms-auto" onclick={() => (selected = new Set())}
				>{tr('Clear')}</button
			>
			<button
				type="button"
				class={buttonClass('danger', 'sm')}
				onclick={deleteSelected}>{tr('Delete {n}', { n: selected.size })}</button
			>
		{:else if actions}
			<div class="ms-auto flex gap-2">{@render actions()}</div>
		{/if}
	</div>

	<div
		bind:this={box}
		class="-mx-1 grid max-h-[max(18rem,calc(100dvh-16rem))] grid-cols-1 gap-2 overflow-y-auto overscroll-contain px-1 py-0.5"
	>
		{#each pagedWords as word (word)}
			<WordCard
				{word}
				selected={selected.has(word)}
				colorize={!template.mono && template.colorHanzi}
				onToggle={() => toggleRow(word)}
				onDelete={() => deleteWord(word)}
				onPlay={() => void playWordAudio(word.Simplified, hskWordsDict)}
			/>
		{/each}
	</div>
{/if}
