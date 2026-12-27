<script lang="ts">
	import { onMount } from 'svelte';
	import FileUp from '@lucide/svelte/icons/file-up';
	import { buttonClass, chipClass } from '$lib/ui';
	import { takePendingWords, type PendingWords } from '$lib/hskHandoff';
	import { mergeWords, splitTypedWords } from '$lib/myWords';
	import BreakWordsModal from '$lib/components/BreakWordsModal.svelte';
	import {
		cutParagraph,
		lookupWord,
		lookupWordWithFallback,
		wordsByLevel,
		wordsByBct,
		wordsByYct,
		type Word
	} from '$lib/deck';
	import { msg, tr, trn } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	let {
		words = $bindable(),
		busy = $bindable(false),
		onimport,
		ondone
	}: {
		words: Word[];
		/** True while any batch (file, list, paragraph, hand-off) is being looked up. */
		busy?: boolean;
		/** A list handed over from /hsk or the dictionary is being loaded. */
		onimport?: (pending: PendingWords) => void;
		/** A batch finished (not a single typed word) — the page may fold the panel. */
		ondone?: () => void;
	} = $props();

	// Progress/status are reactive $state; writing them every word forces a Svelte
	// re-render + style/layout per iteration. Update once per stride instead — the
	// bar still moves smoothly but DOM work drops ~25x on large batches.
	const PROGRESS_STRIDE = 25;

	const selectionTypes = [
		{ value: 'Word', name: msg('Type words') },
		{ value: 'Paragraph', name: msg('Paste text') },
		{ value: 'File', name: msg('File') },
		{ value: 'HSK', name: 'HSK' },
		{ value: 'BCT', name: 'BCT' },
		{ value: 'YCT', name: 'YCT' }
	];
	let selectType = $state('Word');

	/** Append to the deck; returns how many words were new to it. */
	function appendWords(added: Word[]): number {
		const before = words.length;
		words = mergeWords(words, added);
		return words.length - before;
	}

	// ---- single word ----
	let wordValue = $state('');
	let wordStatus = $state('');
	/** One word or several (`你好 谢谢，学习`) — each looked up and added once. */
	async function searchAndAdd(text: string) {
		const todo = splitTypedWords(text).filter((w) => !words.some((x) => x.Simplified === w));
		if (!todo.length) return (wordValue = '');
		const added: Word[] = [];
		const failed: string[] = [];
		for (const w of todo) {
			try {
				added.push(await lookupWord(w));
			} catch {
				failed.push(w);
			}
		}
		appendWords(added);
		wordValue = failed.join(' ');
		wordStatus = failed.length ? tr('Not found: {join}', { join: failed.join(', ') }) : '';
	}

	// ---- file ----
	let fileStatus = $state('');
	let fileProgress = $state(0);
	let fileProcessing = $state(false);

	async function generateWords(file: File) {
		fileStatus = tr('Processing...');
		fileProcessing = true;
		fileProgress = 0;
		const text = await file.text();
		const lines = text.split('\n').filter((l) => l.trim());
		const added: Word[] = [];
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			fileProgress = Math.round(((i + 1) / lines.length) * 100);
			if (words.some((w) => w.Simplified === line.trim())) continue;
			if (added.some((w) => w.Simplified === line.trim())) continue;
			try {
				added.push(await lookupWord(line));
			} catch {
				// Skip a line that fails to look up rather than aborting the batch.
			}
		}
		appendWords(added);
		fileProgress = 100;
		fileProcessing = false;
		fileStatus = tr('Completed');
		ondone?.();
	}

	function handleFileChange(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		fileName = file?.name ?? '';
		if (file) generateWords(file);
	}

	// ---- HSK levels ----
	const HSK_LEVELS = ['1', '2', '3', '4', '5', '6', '7+'];
	let selectedLevels = $state<Set<string>>(new Set());
	let hskProcessing = $state(false);
	let hskProgress = $state(0);
	let hskStatus = $state('');

	function toggleLevel(lvl: string) {
		const next = new Set(selectedLevels);
		if (next.has(lvl)) next.delete(lvl);
		else next.add(lvl);
		selectedLevels = next;
	}

	/** Look every word up and append the ones not already in the deck. */
	async function addWordList(list: string[]): Promise<number> {
		const existing = new Set(words.map((w) => w.Simplified));
		const todo = list.filter((w) => !existing.has(w));
		const added: Word[] = [];
		for (let i = 0; i < todo.length; i++) {
			if ((i + 1) % PROGRESS_STRIDE === 0 || i === todo.length - 1) {
				hskProgress = Math.round(((i + 1) / todo.length) * 100);
				hskStatus = `Adding ${i + 1} / ${todo.length}…`;
			}
			try {
				added.push(await lookupWord(todo[i]));
			} catch {
				// Skip a word that fails to look up rather than aborting the batch.
			}
		}
		return appendWords(added);
	}

	async function addWordsByLevel() {
		if (hskProcessing || selectedLevels.size === 0) return;
		hskProcessing = true;
		hskProgress = 0;
		hskStatus = tr('Loading word list…');
		try {
			const count = await addWordList(await wordsByLevel([...selectedLevels]));
			hskProgress = 100;
			hskStatus = trn(count, 'Added {n} word.', 'Added {n} words.');
		} finally {
			hskProcessing = false;
		}
		ondone?.();
	}

	// A level opened from /hsk hands its word list over in sessionStorage — too
	// many words for a query string. Consume it once, on arrival.
	let importedFrom = $state('');
	onMount(() => {
		const pending = takePendingWords();
		if (pending) void importPending(pending);
	});

	/** Load a handed-over list (or a restored draft) with the HSK progress bar. */
	export async function importPending(pending: PendingWords) {
		onimport?.(pending);
		selectType = 'HSK';
		importedFrom = pending.label;
		hskProcessing = true;
		hskProgress = 0;
		hskStatus = tr('Loading {label}…', { label: pending.label });
		try {
			const count = await addWordList(pending.words);
			hskProgress = 100;
			hskStatus = trn(count, 'Added {n} word from {list}.', 'Added {n} words from {list}.', { list: pending.label });
		} finally {
			hskProcessing = false;
		}
		ondone?.();
	}

	/** Start over: back to an empty panel, nothing left of the last batch. */
	let fileKey = $state(0);
	let fileName = $state('');
	export function reset() {
		selectType = 'Word';
		wordValue = wordStatus = '';
		fileStatus = '';
		fileProgress = 0;
		fileKey++;
		fileName = '';
		selectedLevels = new Set();
		hskProgress = 0;
		hskStatus = '';
		importedFrom = '';
		selectedBctLevels = new Set();
		bctProgress = 0;
		bctStatus = '';
		selectedYctLevels = new Set();
		yctProgress = 0;
		yctStatus = '';
		texAreaValue = '';
		paragraphProgress = 0;
		paragraphStatus = '';
		translateFailedWords = [];
		showBreakToast = false;
	}

	// ---- BCT levels ----
	const BCT_LEVELS = ['A', 'B'];
	let selectedBctLevels = $state<Set<string>>(new Set());
	let bctProcessing = $state(false);
	let bctProgress = $state(0);
	let bctStatus = $state('');

	function toggleBctLevel(lvl: string) {
		const next = new Set(selectedBctLevels);
		if (next.has(lvl)) next.delete(lvl);
		else next.add(lvl);
		selectedBctLevels = next;
	}

	async function addWordsByBct() {
		if (bctProcessing || selectedBctLevels.size === 0) return;
		bctProcessing = true;
		bctProgress = 0;
		bctStatus = tr('Loading word list…');
		try {
			const list = await wordsByBct([...selectedBctLevels]);
			const existing = new Set(words.map((w) => w.Simplified));
			const todo = list.filter((w) => !existing.has(w));
			const added: Word[] = [];
			for (let i = 0; i < todo.length; i++) {
				if ((i + 1) % PROGRESS_STRIDE === 0 || i === todo.length - 1) {
					bctProgress = Math.round(((i + 1) / todo.length) * 100);
					bctStatus = `Adding ${i + 1} / ${todo.length}…`;
				}
				try {
					added.push(await lookupWord(todo[i]));
				} catch {
					// Skip a word that fails to look up rather than aborting the batch.
				}
			}
			const count = appendWords(added);
			bctProgress = 100;
			bctStatus = trn(count, 'Added {n} word.', 'Added {n} words.');
		} finally {
			bctProcessing = false;
		}
		ondone?.();
	}

	// ---- YCT levels ----
	const YCT_LEVELS = ['1', '2', '3', '4'];
	let selectedYctLevels = $state<Set<string>>(new Set());
	let yctProcessing = $state(false);
	let yctProgress = $state(0);
	let yctStatus = $state('');

	function toggleYctLevel(lvl: string) {
		const next = new Set(selectedYctLevels);
		if (next.has(lvl)) next.delete(lvl);
		else next.add(lvl);
		selectedYctLevels = next;
	}

	async function addWordsByYct() {
		if (yctProcessing || selectedYctLevels.size === 0) return;
		yctProcessing = true;
		yctProgress = 0;
		yctStatus = tr('Loading word list…');
		try {
			const list = await wordsByYct([...selectedYctLevels]);
			const existing = new Set(words.map((w) => w.Simplified));
			const todo = list.filter((e) => !existing.has(e.word));
			const added: Word[] = [];
			for (let i = 0; i < todo.length; i++) {
				if ((i + 1) % PROGRESS_STRIDE === 0 || i === todo.length - 1) {
					yctProgress = Math.round(((i + 1) / todo.length) * 100);
					yctStatus = `Adding ${i + 1} / ${todo.length}…`;
				}
				try {
					added.push(await lookupWordWithFallback(todo[i].word, todo[i].meaning));
				} catch {
					// Skip a word that fails to look up rather than aborting the batch.
				}
			}
			const count = appendWords(added);
			yctProgress = 100;
			yctStatus = trn(count, 'Added {n} word.', 'Added {n} words.');
		} finally {
			yctProcessing = false;
		}
		ondone?.();
	}

	// ---- paragraph + break flow ----
	let texAreaValue = $state('');
	let paragraphProgress = $state(0);
	let paragraphProcessing = $state(false);
	let paragraphStatus = $state('');
	let translateFailedWords = $state<string[]>([]);
	let showBreakToast = $state(false);

	async function generateFromParagraph() {
		const cutWords = cutParagraph(texAreaValue);
		if (cutWords.length === 0) return;

		paragraphProcessing = true;
		paragraphProgress = 0;
		paragraphStatus = '';
		showBreakToast = false;
		translateFailedWords = [];

		const added: Word[] = [];
		const failed: string[] = [];
		const seen = new Set(words.map((w) => w.Simplified));

		for (let i = 0; i < cutWords.length; i++) {
			const word = cutWords[i];
			if ((i + 1) % PROGRESS_STRIDE === 0 || i === cutWords.length - 1) {
				paragraphProgress = Math.round(((i + 1) / cutWords.length) * 100);
				paragraphStatus = tr('Adding {n} of {all}…', { n: i + 1, all: cutWords.length });
			}
			const key = word.trim();
			if (seen.has(key)) continue;
			seen.add(key);
			try {
				added.push(await lookupWord(word));
			} catch {
				failed.push(word);
			}
		}

		const count = appendWords(added);
		paragraphProcessing = false;
		paragraphStatus = trn(count, 'Added {n} word.', 'Added {n} words.') + (failed.length ? ` ${tr('{n} could not be looked up.', { n: failed.length })}` : '');

		if (failed.length > 0) {
			translateFailedWords = failed;
			showBreakToast = true;
		} else ondone?.();
	}

	$effect(() => {
		busy = fileProcessing || hskProcessing || bctProcessing || yctProcessing || paragraphProcessing;
	});

	const field =
		'block w-full min-w-0 rounded-card border-0 bg-sunk px-4 min-h-12 text-[15px] text-ink placeholder:text-muted transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent';
	const hint = 'mt-2 mb-3 text-[13.5px] text-muted';
</script>

{#snippet progress(label: string, pct: number)}
	<div class="mt-3" role="status">
		<div class="mb-1 flex justify-between text-[13px] text-muted">
			<span>{label}</span><span>{pct}%</span>
		</div>
		<div class="h-2 overflow-hidden rounded-full bg-sunk">
			<div class="h-full rounded-full bg-accent transition-[width]" style="width:{pct}%"></div>
		</div>
	</div>
{/snippet}

{#snippet levels(all: string[], picked: Set<string>, prefix: string, toggle: (l: string) => void)}
	<div class="xhz-seg" role="group" aria-label={`${tr(prefix)}: ${tr('Levels')}`}>
		{#each all as lvl (lvl)}
			<button type="button" aria-pressed={picked.has(lvl)} onclick={() => toggle(lvl)}>
				{prefix}
				{lvl}
			</button>
		{/each}
	</div>
{/snippet}

<div class="xhz-seg mb-4" role="group" aria-label={tr('Where the words come from')}>
	{#each selectionTypes as st (st.value)}
		<button
			type="button"
			aria-pressed={selectType === st.value}
			onclick={() => (selectType = st.value)}>{tr(st.name)}</button
		>
	{/each}
</div>

{#if selectType === 'Word'}
	<form
		class="flex gap-2"
		onsubmit={(e) => {
			e.preventDefault();
			searchAndAdd(wordValue);
		}}
	>
		<input
			class={field}
			placeholder={tr('Type words, e.g. 你好 谢谢 学习')}
			aria-label={tr('Word')}
			bind:value={wordValue}
		/>
		<button type="submit" class={buttonClass()}>{tr('Add')}</button>
	</form>
	{#if wordStatus}<p class={hint}>{wordStatus}</p>{/if}
{/if}

{#if selectType === 'File'}
	<!-- A label styled as the button: the native file button clipped its own
	     left edge and cannot take the site's button style. -->
	<div class="flex flex-wrap items-center gap-3">
		<label class="{buttonClass('secondary')} cursor-pointer focus-within:ring-2 focus-within:ring-accent">
			<FileUp class="size-4" />{tr('Choose file')}
			{#key fileKey}<input
				type="file"
				accept="text/*"
				aria-label={tr('Word list file')}
				onchange={handleFileChange}
				class="sr-only"
			/>{/key}
		</label>
		<span class="min-w-0 truncate text-sm text-muted">{fileName || tr('No file chosen')}</span>
	</div>
	{#if fileProcessing || fileProgress > 0}
		{@render progress(fileProcessing ? tr('Processing…') : tr('Done'), fileProgress)}
	{:else}
		<p class={hint}>{fileStatus || tr('A text file, one word per line.')}</p>
	{/if}
{/if}

{#if selectType === 'HSK'}
	{#if importedFrom}
		<p class="mt-0 mb-3 rounded-card bg-ok-soft px-4 py-2.5 text-[15px] text-ok-ink">
			<T k={'From {list}'}>{#snippet list()}<strong>{importedFrom}</strong>{/snippet}</T>
		</p>
	{/if}
	{@render levels(HSK_LEVELS, selectedLevels, 'HSK', toggleLevel)}
	<p class={hint}>{tr('Every word at those levels, most common first.')}</p>
	<button class={buttonClass()} onclick={addWordsByLevel} disabled={selectedLevels.size === 0 || hskProcessing}>
		{hskProcessing ? tr('Adding…') : tr('Add words')}
	</button>
	{#if hskProcessing || hskProgress > 0}{@render progress(hskStatus, hskProgress)}{/if}
{/if}

{#if selectType === 'BCT'}
	{@render levels(BCT_LEVELS, selectedBctLevels, 'BCT', toggleBctLevel)}
	<p class={hint}>{tr('A is 600 words, B is 4,000.')}</p>
	<button class={buttonClass()} onclick={addWordsByBct} disabled={selectedBctLevels.size === 0 || bctProcessing}>
		{bctProcessing ? tr('Adding…') : tr('Add words')}
	</button>
	{#if bctProcessing || bctProgress > 0}{@render progress(bctStatus, bctProgress)}{/if}
{/if}

{#if selectType === 'YCT'}
	{@render levels(YCT_LEVELS, selectedYctLevels, 'YCT', toggleYctLevel)}
	<p class={hint}>{tr('Every word at those levels.')}</p>
	<button class={buttonClass()} onclick={addWordsByYct} disabled={selectedYctLevels.size === 0 || yctProcessing}>
		{yctProcessing ? tr('Adding…') : tr('Add words')}
	</button>
	{#if yctProcessing || yctProgress > 0}{@render progress(yctStatus, yctProgress)}{/if}
{/if}

{#if selectType === 'Paragraph'}
	<textarea
		class="{field} min-h-36 py-3"
		rows={6}
		aria-label={tr('Chinese text')}
		placeholder={tr('Paste Chinese text — it is split into words.')}
		bind:value={texAreaValue}
	></textarea>
	<button
		class="{buttonClass()} mt-2"
		onclick={generateFromParagraph}
		disabled={!texAreaValue.trim() || paragraphProcessing}
	>
		{paragraphProcessing ? tr('Processing…') : tr('Split into words')}
	</button>
	{#if paragraphProcessing || paragraphProgress > 0}{@render progress(paragraphStatus, paragraphProgress)}{/if}
{/if}

{#if showBreakToast}
	<BreakWordsModal
		bind:words
		failedWords={translateFailedWords}
		ondismiss={() => {
			showBreakToast = false;
			translateFailedWords = [];
			ondone?.();
		}}
		onadd={(n) => (paragraphStatus += ` ${trn(n, 'Added {n} character.', 'Added {n} characters.')}`)}
	/>
{/if}
