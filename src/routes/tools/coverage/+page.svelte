<script lang="ts">
	import { PageHeader } from '$lib/ui';
	/**
	 * HSK coverage analyzer: segment pasted text, classify each unique word
	 * against an HSK standard, and show what fraction of the text each level
	 * covers plus everything that falls outside the list.
	 */
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { initJieba, cutParagraph } from '$lib/deck';
	import { buildHskLookup, classifyWords, type CoverageResult, type HskListId } from '$lib/hskCoverage';
	import { levelLabel, loadHskIndex, type HskIndex } from '$lib/hsk';
	import { setPendingWords } from '$lib/hskHandoff';
	import { btnPrimary } from '$lib/buttonStyles';
	import PickerModal from '$lib/components/PickerModal.svelte';
	import WordEntry from '$lib/components/dict/WordEntry.svelte';
	import WordPopup from '$lib/components/dict/WordPopup.svelte';
	import { num, tr, trn } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	let text = $state('');
	let listId = $state<HskListId>('new');
	let index = $state<HskIndex | null>(null);
	let result = $state<CoverageResult | null>(null);
	let selected = $state<string | null>(null);
	let anchor = $state<DOMRect | null>(null);
	let fullWord = $state<string | null>(null);
	let jiebaReady = false;
	let analyzing = $state(false);
	let error = $state('');

	// Mixed on purpose: everyday words, upper-level ones and a few the lists
	// lack (人工智能, 大数据), so every part of the result has something in it.
	const SAMPLE =
		'随着人工智能技术的迅速发展，越来越多的企业开始利用大数据来分析消费者的需求。专家认为，这种趋势不仅改变了传统行业的经营模式，也给普通人的日常生活带来了深远的影响。';

	function loadSample() {
		text = SAMPLE;
		analyze();
	}

	function openWord(w: string, rect: DOMRect) {
		selected = w;
		anchor = rect;
	}

	function showMore() {
		fullWord = selected;
		selected = null;
	}

	onMount(() => {
		loadHskIndex()
			.then((idx) => (index = idx))
			.catch(() => {});
	});

	const listName = $derived(index?.lists.find((l) => l.id === listId)?.name ?? listId);

	async function analyze() {
		if (!text.trim() || analyzing) return;
		analyzing = true;
		error = '';
		try {
			if (!jiebaReady) {
				await initJieba();
				jiebaReady = true;
			}
			const words = cutParagraph(text);
			const lookup = await buildHskLookup(listId);
			result = classifyWords(words, lookup);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			analyzing = false;
		}
	}

	function sendUnknown() {
		if (!result?.unknown.length) return;
		setPendingWords({
			label: `${tr('Beyond {list}', { list: listName })} · ${trn(result.unknown.length, '{n} word', '{n} words')}`,
			words: result.unknown,
			options: { audio: true, examples: true },
			then: 'export'
		});
		goto(`${base}/create`);
	}

	const knownCount = $derived(result ? result.total - result.unknown.length : 0);
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6">
	<PageHeader title={tr('HSK coverage')} subtitle={tr('How much of a text sits inside each HSK level.')} />

	<!-- one composer: the text, then its tools in a bar along the bottom -->
	<div class="rounded-[20px] bg-surface shadow-raised ring-1 ring-line transition-shadow ring-inset focus-within:ring-2 focus-within:ring-accent">
		<textarea
			bind:value={text}
			rows={6}
			placeholder={tr('粘贴一段中文… Paste any Chinese text: an article, a song, a chat.')}
			lang="zh-Hans"
			class="block w-full resize-y rounded-t-[20px] border-0 bg-transparent px-5 pt-4 pb-2 font-zh text-[18px] leading-relaxed text-ink outline-none placeholder:font-sans placeholder:text-[15px] placeholder:text-muted/70 focus:ring-0"
		></textarea>
		<div class="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2.5">
			{#if index}
				<select bind:value={listId} aria-label={tr('Word list')} class="min-h-9 rounded-full border-0 bg-sunk py-1 pe-8 ps-3.5 text-[13.5px] font-semibold text-ink focus:ring-2 focus:ring-accent">
					{#each index.lists as list (list.id)}
						<option value={list.id}>{tr(list.name)}</option>
					{/each}
				</select>
			{/if}
			{#if text}
				<span class="text-[13px] text-muted tabular-nums">{tr('{n} characters', { n: [...text.replace(/\s/g, '')].length })}</span>
				<button type="button" onclick={() => (text = '')} class="cursor-pointer rounded-full border-0 bg-transparent px-2.5 py-1.5 text-[13px] font-semibold text-muted hover:bg-sunk hover:text-ink">{tr('Clear')}</button>
			{:else}
				<button type="button" onclick={loadSample} class="cursor-pointer rounded-full border-0 bg-sunk px-3.5 py-1.5 text-[13px] font-semibold text-accent hover:brightness-95">{tr('Try a sample')}</button>
			{/if}
			<button type="button" onclick={analyze} disabled={analyzing || !text.trim()} class="{btnPrimary} ms-auto">
				{analyzing ? tr('Analyzing…') : tr('Analyze')}
			</button>
		</div>
	</div>
	{#if error}<p class="mt-2 text-sm text-err-ink">{error}</p>{/if}

	{#if result}
		<div class="mt-6 rounded-[20px] bg-surface p-5 shadow-object sm:p-7">
			<p class="mt-0 text-[15.5px] text-muted">
				<T k={'{known} of {all} different words are in {list} ({n}%).'}>
					{#snippet known()}<strong>{num(knownCount)}</strong>{/snippet}
					{#snippet all()}<strong>{num(result!.total)}</strong>{/snippet}
					{#snippet list()}{tr(listName)}{/snippet}
					{#snippet n()}{result!.total ? Math.round((knownCount / result!.total) * 100) : 0}{/snippet}
				</T>
			</p>

			<div class="mt-4 space-y-2">
				{#each result.byLevel as row (row.level)}
					<div class="flex items-center gap-3" data-level={row.level}>
						<span class="w-20 shrink-0 text-[14px] font-semibold text-accent">
							{levelLabel(row.level)}
						</span>
						<div class="h-3 flex-1 overflow-hidden rounded-full bg-sunk">
							<div class="h-full rounded-full bg-fill" style="width:{row.percent}%"></div>
						</div>
						<span class="w-16 shrink-0 text-end text-xs text-muted">
							{row.count} · {Math.round(row.percent)}%
						</span>
					</div>
				{/each}
			</div>

			{#if result.unknown.length}
				<div class="mt-8">
					<div class="flex items-center justify-between gap-3">
						<h2 class="text-[13px] text-muted font-semibold">
							{`${tr('Beyond {list}', { list: listName })} (${num(result.unknown.length)})`}
						</h2>
						<button type="button" onclick={sendUnknown} class={btnPrimary}>
							{tr('Send to deck creator')}
						</button>
					</div>
					<div class="mt-3 flex flex-wrap gap-2" lang="zh-Hans">
						{#each result.unknown as word (word)}
							<button
								type="button"
								onclick={(e) => openWord(word, (e.currentTarget as HTMLElement).getBoundingClientRect())}
								class="rounded-md border border-line px-2.5 py-1 text-lg transition hover:border-accent"
							>
								{word}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

{#if selected && anchor}
	{#key selected}
		<WordPopup
			word={selected}
			{anchor}
			onclose={() => (selected = null)}
			onMore={showMore}
			onOpenWord={(w) => (selected = w)}
		/>
	{/key}
{/if}

{#if fullWord}
	<PickerModal title={fullWord} onclose={() => (fullWord = null)}>
		<WordEntry word={fullWord} onOpenWord={(w) => (fullWord = w)} />
	</PickerModal>
{/if}
