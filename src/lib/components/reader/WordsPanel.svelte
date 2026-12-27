<!-- The words of the open page: how many are known, the new ones, the saved ones. -->
<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
	import Check from '@lucide/svelte/icons/check';
	import X from '@lucide/svelte/icons/x';
	import ScoreRing from '$lib/components/learn/ScoreRing.svelte';
	import { path } from '$lib/learn/store.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { prefs } from '$lib/reader/prefs.svelte';
	import { wordInfo, type PageWord, type WordInfo } from '$lib/reader/words';
	import { buttonClass, chipClass, ICON_BUTTON, levelChip, SEG } from '$lib/ui/styles';
	import { untrack } from 'svelte';
	import LevelSelect from './LevelSelect.svelte';
	import Panel from './Panel.svelte';
	import { tr, trn } from '$lib/tr';

	interface Props {
		title: string;
		words: PageWord[];
		docked: boolean;
		saved: string[];
		onsave: (words: string[], on: boolean) => void;
		onopen: (word: string) => void;
		ondeck: () => void;
		onclose: () => void;
	}
	let { title, words, docked, saved, onsave, onopen, ondeck, onclose }: Props = $props();

	type Tab = 'new' | 'saved' | 'all';
	let tab = $state<Tab>('new');
	/** As they were when this page's words came: a word marked known stays in its row, so nothing jumps under the finger. */
	const markedBefore = $derived.by(() => {
		void words;
		return new Set(untrack(() => prefs.data.words));
	});
	const fresh = $derived(words.filter(({ info }) => !prefs.knows(info) || (prefs.marked(info.word) && !markedBefore.has(info.word) && (info.level ?? info.partsLevel ?? 9) > prefs.level)));

	const savedSet = $derived(new Set(saved));
	let savedInfo = $state.raw<WordInfo[]>([]);
	$effect(() => {
		const list = saved;
		void Promise.all(list.map(wordInfo)).then((r) => (savedInfo = r.reverse()));
	});
	const rows = $derived<{ info: WordInfo; n: number }[]>(tab === 'new' ? fresh : tab === 'all' ? words : savedInfo.map((info) => ({ info, n: 0 })));
	const LIMIT = 150;
	let more = $state(false);

	const total = $derived(words.reduce((n, w) => n + w.n, 0));
	const share = $derived(total ? Math.round((100 * words.reduce((n, w) => n + (prefs.knows(w.info) ? w.n : 0), 0)) / total) : 0);
	const toSave = $derived(fresh.filter((w) => !prefs.knows(w.info) && !savedSet.has(w.info.word)).map((w) => w.info.word));
	const TABS = $derived<[Tab, string, number][]>([
		['new', tr('New'), fresh.length],
		['saved', tr('Saved'), saved.length],
		['all', tr('All'), words.length]
	]);
</script>

<Panel label={title} side="right" {docked} {onclose}>
	<header class="flex items-center gap-3 py-4 pe-3 ps-5">
		<ScoreRing pct={share} class="size-16"><span class="block text-center leading-none"><b class="block text-[16px] tabular-nums">{share}%</b><span class="text-[10px] font-semibold text-muted">{tr('known')}</span></span></ScoreRing>
		<div class="min-w-0 flex-1">
			<h2 class="m-0 text-[18px] leading-tight font-bold text-ink">{title}</h2>
			<div class="mt-1.5 flex items-center gap-2 text-sm whitespace-nowrap text-muted">{tr('I know')} <LevelSelect /></div>
		</div>
		<button type="button" class="{ICON_BUTTON} -mt-6" aria-label={tr('Close')} onclick={onclose}><X class="size-5" /></button>
	</header>
	<div class="px-5 pb-3">
		<div class={SEG} role="group" aria-label={tr('Show')}>
			{#each TABS as [id, name, n] (id)}<button type="button" class={chipClass(tab === id)} aria-pressed={tab === id} onclick={() => ((tab = id), (more = false))}>{name} <span class="font-medium tabular-nums opacity-70">{n}</span></button>{/each}
		</div>
	</div>
	<ul class="m-0 min-h-40 flex-1 list-none overflow-y-auto overscroll-contain border-t border-line p-0 px-3">
		{#each more ? rows : rows.slice(0, LIMIT) as { info, n } (info.word)}
			{@const isSaved = savedSet.has(info.word)}
			{@const known = prefs.knows(info)}
			<li class="flex items-center gap-1 border-b border-line/70 last:border-0">
				<button type="button" onclick={() => onopen(info.word)} class="min-w-0 flex-1 cursor-pointer rounded-lg border-0 bg-transparent px-2 py-2.5 text-start focus-visible:outline-3 focus-visible:outline-accent">
					<span class="flex flex-wrap items-baseline gap-x-2.5">
						<span class="font-zh text-[20px] font-semibold text-ink" lang="zh-Hans">{info.word}</span>
						<span class="text-sm font-medium">{#each info.py as p, i (i)}{i ? ' ' : ''}<span class={prefs.data.colorize ? `tone${p.tone}` : 'text-muted'}>{p.s}</span>{/each}</span>
						{#if info.level}<span class="rounded-full px-1.5 text-[11px] font-semibold {levelChip(info.level === 7 ? '7-9' : String(info.level), false)}">HSK {info.level === 7 ? '7–9' : info.level}</span>{/if}
						{#if n > 1}<span class="text-xs text-muted">×{n}</span>{/if}
					</span>
					<span class="mt-0.5 line-clamp-1 text-sm text-muted"><Meaning word={info.word} english={path.word(info.word)?.m || info.gloss} /></span>
				</button>
				<button type="button" class="{ICON_BUTTON} size-11 sm:size-10 {known ? '!text-ok-ink' : ''}" aria-pressed={known} title={known ? tr('Known') : tr('I know it')} aria-label={tr('I know {word}', { word: info.word })} disabled={known && !prefs.marked(info.word)} onclick={() => prefs.mark(info.word, !prefs.marked(info.word))}><Check class="size-[18px]" /></button>
				<button type="button" class="{ICON_BUTTON} size-11 sm:size-10 {isSaved ? '!text-ok-ink' : ''}" aria-pressed={isSaved} title={isSaved ? tr('Saved') : tr('Save')} aria-label={tr('Save {word}', { word: info.word })} onclick={() => onsave([info.word], !isSaved)}>
					{#if isSaved}<BookmarkCheck class="size-[18px]" />{:else}<Bookmark class="size-[18px]" />{/if}
				</button>
			</li>
		{:else}
			<li class="grid h-36 place-items-center text-center text-[15px] text-muted">{tab === 'saved' ? tr('Save a word and it shows here.') : tab === 'new' ? tr('No new words here.') : tr('No Chinese words here.')}</li>
		{/each}
		{#if !more && rows.length > LIMIT}<li class="py-3 text-center"><button type="button" class={buttonClass('soft', 'sm')} onclick={() => (more = true)}>{tr('Show all {n}', { n: rows.length })}</button></li>{/if}
	</ul>
	{#if (tab === 'new' && toSave.length) || (tab === 'saved' && saved.length)}
		<footer class="flex gap-2 border-t border-line p-4" style="padding-bottom: max(1rem, env(safe-area-inset-bottom))">
			{#if tab === 'new'}
				<button type="button" class="{buttonClass('primary')} flex-1" onclick={() => onsave(toSave, true)}><Bookmark class="size-4" />{trn(toSave.length, 'Save {n} word', 'Save {n} words')}</button>
			{:else}
				<button type="button" class="{buttonClass('primary')} flex-1" onclick={ondeck}>{tr('Make an Anki deck')}</button>
			{/if}
		</footer>
	{/if}
</Panel>
