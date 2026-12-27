<script lang="ts">
	import { btnPrimary, btnSecondary } from '$lib/buttonStyles';
	import { resolveWithSegmentation, type Word } from '$lib/deck';
	import { tr, trn } from '$lib/tr';

	let {
		words = $bindable(),
		failedWords,
		ondismiss,
		onadd
	}: {
		words: Word[];
		failedWords: string[];
		// Called when the user skips / cancels / finishes — parent clears failedWords.
		ondismiss: () => void;
		// Called after words are added, with the count, so the parent can update status.
		onadd?: (count: number) => void;
	} = $props();

	let breakPreviewing = $state(false);
	let showBreakModal = $state(false);
	let breakPreviewWords = $state<Word[]>([]);
	let breakSelectedWords = $state<Set<string>>(new Set());

	async function previewBreakWords() {
		breakPreviewing = true;
		const existing = new Set(words.map((w) => w.Simplified));
		const seen = new Set<string>();
		const preview: Word[] = [];

		for (const failedWord of failedWords) {
			const resolved = await resolveWithSegmentation(failedWord);
			for (const w of resolved) {
				if (seen.has(w.Simplified) || existing.has(w.Simplified)) continue;
				seen.add(w.Simplified);
				preview.push(w);
			}
		}

		breakPreviewWords = preview;
		breakSelectedWords = new Set(preview.map((w) => w.Simplified));
		breakPreviewing = false;
		showBreakModal = true;
	}

	function toggleBreakWord(simplified: string) {
		const next = new Set(breakSelectedWords);
		if (next.has(simplified)) next.delete(simplified);
		else next.add(simplified);
		breakSelectedWords = next;
	}

	function toggleAllBreakWords() {
		if (breakSelectedWords.size === breakPreviewWords.length) {
			breakSelectedWords = new Set();
		} else {
			breakSelectedWords = new Set(breakPreviewWords.map((w) => w.Simplified));
		}
	}

	function reset() {
		showBreakModal = false;
		breakPreviewWords = [];
		breakSelectedWords = new Set();
	}

	function addSelectedBreakWords() {
		const toAdd = breakPreviewWords.filter((w) => breakSelectedWords.has(w.Simplified));
		words = [...words, ...toAdd];
		onadd?.(toAdd.length);
		reset();
		ondismiss();
	}

	function cancel() {
		reset();
		ondismiss();
	}
</script>

<div class="fixed bottom-6 left-1/2 z-50 w-full max-w-md -translate-x-1/2 rounded-panel bg-surface px-5 py-4 shadow-raised">
	<p class="mt-0 mb-3 text-sm font-medium text-ink">
		{trn(failedWords.length, 'Google Translate failed for {n} word.', 'Google Translate failed for {n} words.')}
		{tr('Break into single characters and look them up in the dictionary?')}
	</p>
	<div class="flex gap-2">
		<button class={btnPrimary} onclick={previewBreakWords} disabled={breakPreviewing}>
			{breakPreviewing ? tr('Loading…') : tr('Preview')}
		</button>
		<button class={btnSecondary} onclick={ondismiss}>{tr('Skip')}</button>
	</div>
</div>

{#if showBreakModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-scrim backdrop-blur-[2px] p-4">
		<div class="flex w-full max-w-sm flex-col rounded-panel bg-surface shadow-raised">
			<div class="flex items-center justify-between border-b border-line px-4 py-3">
				<h3 class="font-semibold text-ink">
					{trn(breakPreviewWords.length, '{n} character found', '{n} characters found')}
				</h3>
				<button
					class="text-xs text-muted hover:text-ink"
					onclick={toggleAllBreakWords}
				>
					{breakSelectedWords.size === breakPreviewWords.length ? tr('Deselect all') : tr('Select all')}
				</button>
			</div>
			{#if breakPreviewWords.length === 0}
				<p class="px-4 py-6 text-center text-sm text-muted">{tr('No characters found in dictionary.')}</p>
			{:else}
				<ul class="max-h-72 overflow-y-auto divide-y divide-line">
					{#each breakPreviewWords as w (w.Simplified)}
						<li class="flex items-center gap-3 px-4 py-2">
							<input
								type="checkbox"
								checked={breakSelectedWords.has(w.Simplified)}
								onchange={() => toggleBreakWord(w.Simplified)}
								class="h-4 w-4 rounded border-line accent-accent"
							/>
							<span class="text-xl font-medium">{w.Simplified}</span>
							<span class="text-xs text-muted truncate">{w.Pinyin} — {w.Definitions.split(' │ ')[0]}</span>
						</li>
					{/each}
				</ul>
			{/if}
			<div class="flex gap-2 border-t border-line px-4 py-3">
				<button
					class={btnPrimary}
					onclick={addSelectedBreakWords}
					disabled={breakSelectedWords.size === 0}
				>
					{tr('Add selected ({n})', { n: breakSelectedWords.size })}
				</button>
				<button class={btnSecondary} onclick={cancel}>{tr('Cancel')}</button>
			</div>
		</div>
	</div>
{/if}
