<script lang="ts">
	/**
	 * The single HSK destination, ordered by what a visitor came for:
	 *
	 *   1. the two free HSK decks — **one click per list**, each `.apkg` holding
	 *      every level as a subdeck (see `$lib/hskDecks`); level chips link into
	 *      the word-list browser, not into downloads;
	 *      Each card says in one line which list to learn; a row of chips says
	 *      what every deck holds. Kept short on purpose — readers scan this page;
	 *   2. what else the project makes — radicals, premium, the deck creator;
	 *   3. the v2.3 downloads (always open) and the 2021 AnkiWeb decks (folded).
	 *
	 * Rendered by both `/hsk` (canonical) and `/decks` (the older URL, kept
	 * working); `#decks` and `#lists` still resolve.
	 */
	import { base } from '$app/paths';
	import { levelLabel, type HskIndex, type HskListMeta } from '$lib/hsk';
	import HskDeckModal from '$lib/components/HskDeckModal.svelte';
	import CardArt, { type ArtId } from '$lib/components/scene/CardArt.svelte';
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import type { Mood } from '$lib/nav';
	import SceneCard from '$lib/components/scene/SceneCard.svelte';
	import { SECTION_BUTTON, SECTION_LINK } from '$lib/ui/styles';
	import CardTour from '$lib/components/home/CardTour.svelte';
	import {
		findDeck,
		formatBytes,
		roundWords,
		type HskDeckEntry,
		type HskDeckManifest
	} from '$lib/hskDecks';
	import { Badge, Button, buttonClass, cx, PAGE, SECTION_H2 } from '$lib/ui';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Download from '@lucide/svelte/icons/download';
	import { msg, tr, trn } from '$lib/tr';

	let { index, decks }: { index: HskIndex; decks: HskDeckManifest } = $props();
	let chosen = $state<{ list: HskListMeta; deck: HskDeckEntry } | null>(null);

	// New HSK first — it is the current standard.
	const lists = $derived.by(() => {
		return [...index.lists].sort((a, b) => (a.id === 'new' ? -1 : b.id === 'new' ? 1 : 0));
	});

	/** The hero's hanzi stickers, each in its tone colour. */
	const STICKERS = [
		{ c: '学', p: 'xué', tone: 'text-tone-2' },
		{ c: '写', p: 'xiě', tone: 'text-tone-3' },
		{ c: '中', p: 'zhōng', tone: 'text-tone-1' },
		{ c: '字', p: 'zì', tone: 'text-tone-4' },
		{ c: '好', p: 'hǎo', tone: 'text-tone-3' },
		{ c: '了', p: 'le', tone: 'text-tone-5' }
	];

	/** The word on each list's hanging label. */
	const TAB: Record<string, { zh: string; pinyin: string }> = { new: { zh: '新', pinyin: 'xīn' }, old: { zh: '旧', pinyin: 'jiù' } };

	const levelHref = (list: HskListMeta, level: string) => `${base}/hsk/${list.id}/${level}`;

	/** Which list to learn, said on the card itself rather than in a section of its own. */
	const PICK: Record<string, string> = {
		new: msg('Taking the exam today? Pick this one.'),
		old: msg('Most textbooks still use this list.')
	};

	const more: { href: string; title: string; text: string; go: string; zh: string; pinyin: string; section: Mood; art?: ArtId }[] = [
		{ href: `${base}/radicals`, title: msg('Kangxi radicals'), text: msg('The 214 building blocks of every character.'), go: msg('See the radicals'), zh: '部首', pinyin: 'bùshǒu', section: 'spring', art: 'dictionary' },
		{ href: `${base}/create`, title: msg('Your own words'), text: msg('Any word list, the same card design.'), go: msg('Create a deck'), zh: '词', pinyin: 'cí', section: 'sunset', art: 'anki' },
		{ href: `${base}/shop`, title: msg('Premium'), text: msg('Writing cards and a dictionary in every card.'), go: msg('See Premium'), zh: '写字', pinyin: 'xiězì', section: 'night' }
	];

	const rel = 'https://github.com/krmanik/Anki-xiehanzi/releases';

	// The v2.3 release, still the deck a lot of people are studying: four card
	// types per level, built by the legacy main.ipynb pipeline. Kept as a direct
	// download because the current deck is a different shape, not a strict
	// improvement for someone mid-collection.
	const v23 = [
		{
			name: msg('New HSK (2025)'),
			desc: msg('HSK 1–9 with simplified, traditional, pinyin, zhuyin, audio, meanings and writing.'),
			url: 'https://github.com/krmanik/Anki-xiehanzi/releases/download/v2.3/Anki-xiehanzi.-.New.HSK.2025.apkg'
		},
		{
			name: msg('New HSK (2025) with sentences'),
			desc: msg('The same deck with example sentences added to each note.'),
			url: 'https://github.com/krmanik/Anki-xiehanzi/releases/download/v2.3/Anki-xiehanzi.-.New.HSK.2025.with.sentences.apkg'
		}
	];

	const previous = [
		{
			name: msg('Type 1'),
			tag: msg('Recommended'),
			desc: msg('Separate decks per type: strokes, meaning, pinyin/zhuyin, audio. Frequency sorted.'),
			ankiweb: 'https://ankiweb.net/shared/info/1351435439'
		},
		{
			name: msg('Type 2'),
			tag: msg('Recommended'),
			desc: msg('Five card types per HSK level note, incl. tone marks. Frequency sorted.'),
			ankiweb: 'https://ankiweb.net/shared/info/239300382'
		},
		{
			name: msg('Type 3'),
			tag: '',
			desc: msg('Five card types, sorted in alphabetical pinyin order (not frequency).'),
			ankiweb: 'https://ankiweb.net/shared/info/1063372083'
		},
		{
			name: msg('Type 4'),
			tag: '',
			desc: msg('Single note type. Front: pinyin + meaning. Back: writing component.'),
			ankiweb: 'https://ankiweb.net/shared/info/536858343'
		}
	];

	const tile = 'relative overflow-hidden rounded-[24px] bg-surface p-[22px] shadow-object sm:rounded-tile sm:p-[30px]';
</script>

<div class={PAGE}>
	<!-- Hero: a few hanzi stickers around one line. -->
	<section class="relative pt-[150px] pb-10 text-center sm:pt-24 sm:pb-[72px]">
		{#each STICKERS as st, i (st.c)}
			<div class="sticker sticker-{i + 1} xhz-float" aria-hidden="true">
				<b class="font-zh {st.tone}">{st.c}</b><small class={st.tone}>{st.p}</small>
			</div>
		{/each}
		<h1
			class="relative mx-auto mt-0 mb-[18px] max-w-[11em] text-[46px] leading-[0.98] font-bold tracking-[-0.045em] text-balance text-ink sm:text-[76px]"
		>
			{tr('Every HSK word, ready for Anki.')}
		</h1>
		<p class="relative mt-0 mb-[30px] text-[17px] text-muted sm:text-[19px]">{tr('Free. One file per list, every level inside.')}</p>
		<div class="relative flex flex-wrap justify-center gap-3">
			<a href="#decks" class={buttonClass('primary', 'lg')}><Download class="size-5" />{tr('Get the decks')}</a>
			<a href="{base}/hsk/new/1" class={buttonClass('secondary', 'lg')}>{tr('Browse words')}</a>
		</div>
	</section>

	<!-- The two free decks. -->
	<section id="decks" class="scroll-mt-24" aria-label={tr('HSK decks')}>
		<span id="lists" class="block scroll-mt-24"></span>
		<div class="grid gap-6 md:grid-cols-2 lg:gap-8">
			{#each lists as list, li (list.id)}
				{@const deck = findDeck(decks, list.id)}
				{@const tab = TAB[list.id] ?? { zh: '词', pinyin: 'cí' }}
				<SceneCard zh={tab.zh} pinyin={tab.pinyin} section={li === 0 ? 'day' : 'jade'} label={tr(list.name)} artClass="h-[190px] sm:h-[220px]">
					{#snippet art()}<CardArt id={li === 0 ? 'hsk' : 'print'} />{/snippet}
					<h2 class="m-0 text-[34px] leading-none font-bold tracking-[-0.04em] text-(--section-ink) sm:text-[40px]">{tr(list.name)}</h2>
					<p class="mt-2.5 mb-0 text-[17px] font-medium text-ink">{tr(PICK[list.id] ?? list.subtitle)}</p>
					<!-- The deck's own word count when there is a deck: the list total
					     differs (words with no dictionary data are left out). -->
					<p class="mt-0.5 mb-5 text-[15px] text-muted">{list.year} · {tr('{n} words^about', { n: roundWords(deck?.words ?? list.total) })} · {trn(list.levels.length, '{n} level', '{n} levels')}</p>

					{#if deck && decks}
						<button type="button" class="{SECTION_BUTTON} max-sm:w-full" onclick={() => (chosen = { list, deck })}>
							<Download class="size-5" />{tr('Download free deck')} <span class="font-medium">{formatBytes(deck.bytes)}</span>
						</button>
					{:else}
						<p class="m-0 text-[15px] text-muted">
							{tr('Deck coming soon.')}
							<a href="{base}/create" class="font-semibold text-inherit underline underline-offset-4">{tr('Build it yourself')}</a>
						</p>
					{/if}

					<nav class="mt-6 flex flex-wrap justify-center gap-2" aria-label={`${tr('Word lists')}: ${tr(list.name)}`}>
						{#each list.levels as lvl (lvl.level)}
							<a href={levelHref(list, lvl.level)} class="xhz-key" aria-label={`${levelLabel(lvl.level)}, ${trn(lvl.count, '{n} word', '{n} words')}`}
								>{lvl.level.replace('-', '–')}<small>{lvl.count.toLocaleString()}</small></a
							>
						{/each}
					</nav>

					<p class="mt-auto mb-0 pt-5 text-[15px] text-muted">
						{tr('Writing cards?')}
						<a href="{base}/shop" class="ms-1.5 inline-flex items-center gap-1.5 font-semibold text-ink no-underline hover:underline hover:underline-offset-4"
							><span class="size-2 rounded-full bg-gold" aria-hidden="true"></span>{tr('See Premium')}</a
						>
					</p>
				</SceneCard>
			{/each}
		</div>
	</section>

	<!-- What every deck holds, shown rather than listed. -->
	<section class="mt-14 sm:mt-[88px]" aria-labelledby="every-h">
		<h2 id="every-h" class="{SECTION_H2} mb-6">{tr('In every deck')}</h2>
		<CardTour />
	</section>

	<!-- What else the project makes. -->
	<section class="mt-14 sm:mt-[88px]" aria-labelledby="more-h">
		<h2 id="more-h" class="{SECTION_H2} mb-6">{tr('More decks')}</h2>
		<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
			{#each more as m (m.href)}
				<SceneCard zh={m.zh} pinyin={m.pinyin} section={m.section} artClass="h-[200px]">
					{#snippet art()}{#if m.art}<CardArt id={m.art} />{:else}<LevelArt level="7-9" number={false} />{/if}{/snippet}
					<h3 class="m-0 text-[24px] font-bold tracking-[-0.03em] text-(--section-ink)">{tr(m.title)}</h3>
					<p class="mt-1 mb-5 text-[15px] text-muted">{tr(m.text)}</p>
					<a href={m.href} class="{SECTION_LINK} mt-auto">{tr(m.go)}<ChevronRight class="size-4" /></a>
				</SceneCard>
			{/each}
		</div>
	</section>

	<!-- Always open: people mid-collection on v2.3 should find their deck without hunting. -->
	<section class="mt-14 sm:mt-[88px]" aria-labelledby="v23-h">
		<h2 id="v23-h" class="{SECTION_H2} mb-2">{tr('Previous version')}</h2>
		<p class="mt-0 mb-6 text-muted">{tr('v2.3 · still on the four-card deck? Keep using it.')}</p>
		<div class="grid gap-2.5 sm:grid-cols-2 md:gap-4">
			{#each v23 as d (d.url)}
				<div class="flex items-center justify-between gap-3 rounded-panel bg-surface p-4 ps-5 shadow-object" title={tr(d.desc)}>
					<h3 class="m-0 text-base font-semibold text-ink">{tr(d.name)}</h3>
					<Button variant="secondary" size="sm" href={d.url} aria-label={tr('Download {name} (v2.3)', { name: tr(d.name) })}>
						<Download class="size-4" />.apkg
					</Button>
				</div>
			{/each}
		</div>
	</section>

	<details class="group mt-4 rounded-panel bg-surface shadow-object">
		<summary class="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 font-semibold text-ink">
			{tr('Older decks (HSK 2.0, 2021)')}
			<ChevronDown class="size-5 text-muted transition group-open:rotate-180" />
		</summary>
		<div class="grid gap-2 px-2.5 pb-2.5">
			{#each previous as p (p.name)}
				<div class="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-sunk p-4">
					<div class="min-w-0">
						<div class="flex items-center gap-2">
							<h3 class="m-0 text-base font-semibold text-ink">{tr(p.name)}</h3>
							{#if p.tag}<Badge tint="mint">{tr(p.tag)}</Badge>{/if}
						</div>
						<p class="mt-0.5 mb-0 text-[15px] text-muted">{tr(p.desc)}</p>
					</div>
					<div class="flex gap-2">
						<Button variant="secondary" size="sm" href={p.ankiweb}>AnkiWeb</Button>
						<Button variant="secondary" size="sm" href={rel}>GitHub</Button>
					</div>
				</div>
			{/each}
		</div>
	</details>

	{#if chosen && decks}
		<HskDeckModal
			list={chosen.list}
			manifest={decks}
			deck={chosen.deck}
			onClose={() => (chosen = null)}
		/>
	{/if}
</div>

<style>
	/* Hero stickers: hanzi as objects scattered around the headline. */
	.sticker {
		position: absolute;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		width: 66px;
		height: 76px;
		border-radius: 20px;
		background: var(--xhz-surface);
		box-shadow: var(--xhz-shadow-raised);
		transition: transform 0.4s var(--ease-spring);
	}
	.sticker:hover {
		transform: scale(1.12);
		rotate: 0deg !important;
	}
	.sticker b {
		font-size: 32px;
		font-weight: 700;
		line-height: 1;
	}
	.sticker small {
		font-size: 11px;
		font-weight: 650;
	}
	.sticker-1 { left: 0; top: 20px; rotate: -10deg; }
	.sticker-2 { display: none; }
	.sticker-3 { right: 0; top: 28px; rotate: 9deg; animation-delay: -1s; }
	.sticker-4 { display: none; }
	.sticker-5 { left: 30%; top: 4px; width: 56px; height: 64px; rotate: 4deg; animation-delay: -4s; }
	.sticker-6 { right: 26%; top: 54px; width: 56px; height: 64px; rotate: -5deg; animation-delay: -5s; }
	.sticker-5 b,
	.sticker-6 b { font-size: 28px; }
	@media (min-width: 761px) {
		.sticker { width: 92px; height: 104px; border-radius: 26px; }
		.sticker b { font-size: 46px; }
		.sticker small { font-size: 13px; }
		.sticker-1 { left: 2%; top: 60px; }
		.sticker-2 { display: flex; left: 11%; top: 250px; rotate: 7deg; animation-delay: -2s; }
		.sticker-3 { right: 3%; top: 48px; }
		.sticker-4 { display: flex; right: 12%; top: 240px; rotate: -6deg; animation-delay: -3s; }
		.sticker-5 { left: 22%; top: 8px; width: 70px; height: 80px; }
		.sticker-6 { right: 23%; top: 6px; width: 70px; height: 80px; }
		.sticker-5 b,
		.sticker-6 b { font-size: 34px; }
	}
</style>
