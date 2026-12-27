<!--
  A picture story over the whole screen: a page's picture beside its words, read
  aloud by a person. Play goes on by itself to the end; a swipe or an arrow key
  turns the page. After the last page: who made it, its new words, the next story.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { base } from '$app/paths';
	import ALargeSmall from '@lucide/svelte/icons/a-large-small';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Info from '@lucide/svelte/icons/info';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import PickerModal from '$lib/components/PickerModal.svelte';
	import WordEntry from '$lib/components/dict/WordEntry.svelte';
	import WordPopup from '$lib/components/dict/WordPopup.svelte';
	import ReaderSettings from '$lib/components/reader/ReaderSettings.svelte';
	import ReaderText from '$lib/components/reader/ReaderText.svelte';
	import { loadBag, storeBag } from '$lib/myWords';
	import type { Block } from '$lib/reader/book';
	import { prefs } from '$lib/reader/prefs.svelte';
	import { pageWords, readBlocks, wordInfo, type PageToken, type WordInfo } from '$lib/reader/words';
	import { coverOf, levelName, loadProgress, markStory, storyFile, type Story, type StoryCard } from '$lib/stories';
	import { browserBars } from '$lib/ui/browserBars';
	import { buttonClass, ICON_BUTTON, levelChip } from '$lib/ui/styles';
	import StoryCredit from './StoryCredit.svelte';
	import { tr, trn } from '$lib/tr';

	let { story, next, onclose }: { story: Story; next?: StoryCard; onclose: () => void } = $props();

	const pages = $derived(story.pages!);
	const file = (n: string, ext: string) => storyFile(base, `${story.id}/${n}.${ext}`);

	/** The page on screen; one past the last is the end. */
	let at = $state(0);
	const page = $derived(pages[at]);
	const ended = $derived(at >= pages.length);
	const blocks = $derived<Block[]>(page ? [{ t: page.t, ...(at === 0 && { h: true as const }) }] : []);
	/** Every page as words, once the dictionary is here; the plain text shows until then. */
	let lines = $state.raw<PageToken[][]>([]);
	const line = $derived(lines[at] ? [lines[at]] : []);
	const words = $derived(pageWords(lines));
	const fresh = $derived(words.filter((w) => !prefs.knows(w.info) && (w.info.level !== null || w.info.partsLevel !== null)).map((w) => w.info.word));

	let sheet = $state<'settings' | 'about' | null>(null);
	let pop = $state.raw<{ word: string; info: WordInfo; rect: DOMRect; spot: { b: number; i: number } | null; reading?: string } | null>(null);
	let full = $state<string | null>(null);
	let bag = $state.raw<string[]>([]);
	const saved = $derived(new Set(bag));
	/** Twenty at a time, the most frequent first: more is a list nobody learns. */
	const unsaved = $derived(fresh.filter((w) => !saved.has(w)).slice(0, 20));
	let failed = $state(false);
	let screenW = $state(1280);
	const wide = $derived(screenW >= 1024);

	const PREFS = 'xhz.stories.view';
	let english = $state(false);
	let speed = $state(1);
	const SPEEDS = [1, 0.8, 0.6];

	onMount(() => {
		prefs.load();
		bag = loadBag();
		try {
			const v = JSON.parse(localStorage.getItem(PREFS) ?? '{}');
			english = v.english === true;
			if (SPEEDS.includes(v.speed)) speed = v.speed;
		} catch {
			// Unreadable: the defaults.
		}
		const mark = loadProgress()[story.id];
		if (mark && !mark.done && mark.page < pages.length) at = mark.page;
		void cut();
		const under = [document.documentElement, document.body];
		const was = under.map((el) => el.style.overflow);
		for (const el of under) el.style.overflow = 'hidden';
		return () => {
			under.forEach((el, i) => (el.style.overflow = was[i]));
			clearTimeout(pause);
			audio?.pause();
		};
	});
	async function cut() {
		failed = false;
		try {
			lines = await readBlocks(untrack(() => pages).map((p) => ({ t: p.t })));
		} catch {
			failed = true;
		}
	}
	function keepView() {
		try {
			localStorage.setItem(PREFS, JSON.stringify({ english, speed }));
		} catch {
			// Private window.
		}
	}

	// ─── pages ──────────────────────────────────────────────────────────────

	let main = $state<HTMLElement>();
	function to(i: number) {
		if (i < 0 || i > pages.length || i === at) return;
		clearTimeout(pause);
		pop = null;
		at = i;
		main?.scrollTo(0, 0);
		if (i === pages.length) {
			stop();
			markStory(story.id, 0, true);
		} else {
			markStory(story.id, i);
			if (playing) void start();
			else audio?.pause();
		}
		const ahead = pages[i + 1];
		if (ahead) new Image().src = file(ahead.n, 'webp');
	}

	// ─── the voice ──────────────────────────────────────────────────────────

	let audio = $state<HTMLAudioElement>();
	let playing = $state(false);
	let noSound = $state(false);
	let pause: ReturnType<typeof setTimeout> | undefined;
	/** The same element all through: a phone lets only the one the finger started go on by itself. */
	async function start() {
		if (!audio || !page) return;
		const src = file(page.n, 'mp3');
		if (audio.dataset.src !== src) {
			audio.dataset.src = src;
			audio.src = src;
		}
		audio.playbackRate = speed;
		playing = true;
		noSound = false;
		try {
			await audio.play();
		} catch (e) {
			// Paused or turned before it began is not a failure.
			if ((e as Error).name === 'AbortError') return;
			playing = false;
			noSound = true;
		}
	}
	function stop() {
		playing = false;
		clearTimeout(pause);
		audio?.pause();
	}
	function toggle() {
		if (playing) return stop();
		if (ended) to(0);
		void start();
	}
	function over() {
		if (playing) pause = setTimeout(() => to(at + 1), 700);
	}
	function slower() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		if (audio) audio.playbackRate = speed;
		keepView();
	}

	// ─── words ──────────────────────────────────────────────────────────────

	function save(list: string[], on: boolean) {
		const change = new Set(list);
		const rest = loadBag().filter((w) => !change.has(w));
		bag = on ? [...rest, ...list] : rest;
		storeBag(bag);
	}
	function tapped(t: PageToken, spot: { b: number; i: number }, rect: DOMRect) {
		stop();
		const here = t.info?.entry?.readings.find((r) => r.pinyinPlain.trim() === t.py?.map((p) => p.s).join(' '));
		pop = { word: t.w!, info: t.info!, rect, spot, reading: here?.syllable };
	}
	async function look(word: string, rect: DOMRect) {
		pop = { word, info: await wordInfo(word), rect, spot: null };
	}

	// ─── keys and fingers ───────────────────────────────────────────────────

	function onkeydown(e: KeyboardEvent) {
		if (pop || full || sheet === 'about' || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).matches?.('input, select')) return;
		if (e.key === 'Escape') return sheet ? void (sheet = null) : onclose();
		if (e.key === 'ArrowRight' || e.key === 'PageDown') to(at + 1);
		else if (e.key === 'ArrowLeft' || e.key === 'PageUp') to(at - 1);
		else if (e.key === ' ' && !(e.target as Element).matches?.('button, a')) toggle();
		else return;
		e.preventDefault();
	}
	let touch: { x: number; y: number } | null = null;
	function lift(e: TouchEvent) {
		if (!touch) return;
		const dx = e.changedTouches[0].clientX - touch.x;
		const dy = e.changedTouches[0].clientY - touch.y;
		touch = null;
		if (Math.abs(dx) > 50 && Math.abs(dx) > 1.8 * Math.abs(dy) && !getSelection()?.toString()) to(at + (dx < 0 ? 1 : -1));
	}

	const tool =
		'inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-2.5 text-[15px] font-semibold text-muted transition-colors hover:bg-sunk hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:h-10 sm:min-w-10';
	const on = 'bg-ok-soft !text-ok-ink';
</script>

<svelte:window {onkeydown} bind:innerWidth={screenW} />

<div
	use:browserBars={{ top: 'surface', bottom: 'surface' }}
	class="xhz-learn fixed inset-0 z-[45] flex flex-col bg-surface text-ink"
	style="padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"
	in:fade={{ duration: 120 }}
>
	<header class="relative z-10 grid h-13 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 border-b border-line bg-surface px-1 sm:h-14 sm:grid-cols-[1fr_minmax(0,auto)_1fr] sm:px-3 [@media(max-height:480px)]:h-11">
		<button type="button" class="{ICON_BUTTON} size-11 sm:size-10" aria-label={tr('Back to the stories')} onclick={onclose}><ArrowLeft class="size-5" /></button>
		<div class="min-w-0 px-1 sm:px-3 sm:text-center">
			<p class="m-0 truncate text-[15px] leading-tight font-semibold" lang="zh-Hans">{story.title}</p>
			<p class="m-0 truncate text-[12.5px] leading-tight text-muted" lang="en">{story.en}</p>
		</div>
		<div class="flex items-center justify-end sm:gap-1">
			<button type="button" class="{tool} {english ? on : ''}" aria-pressed={english} aria-label={tr('English')} onclick={() => ((english = !english), keepView())}><span class="sm:hidden">{tr('EN')}</span><span class="max-sm:hidden">{tr('English')}</span></button>
			<button type="button" class={tool} aria-label={tr('About this story')} onclick={() => (stop(), (sheet = 'about'))}><Info class="size-[19px]" /></button>
			<button type="button" class="{tool} {sheet === 'settings' ? on : ''}" data-settings aria-label={tr('Reading settings')} aria-expanded={sheet === 'settings'} onclick={() => ((pop = null), (sheet = sheet === 'settings' ? null : 'settings'))}><ALargeSmall class="size-[22px]" /></button>
		</div>
		{#if sheet === 'settings'}<ReaderSettings page={false} pages={false} onclose={() => sheet === 'settings' && (sheet = null)} />{/if}
	</header>

	<main bind:this={main} class="relative min-h-0 flex-1 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain" ontouchstart={(e) => (touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)} ontouchend={lift}>
		{#if ended}
			<div class="mx-auto grid min-h-full max-w-[980px] content-center gap-x-14 gap-y-9 px-5 py-9 md:grid-cols-2 md:px-8" in:fade={{ duration: 200 }}>
				<div>
					<p class="m-0 font-zh text-[40px] leading-none font-bold sm:text-[52px]" lang="zh-Hans">读完了！</p>
					<div class="mt-6 flex flex-wrap gap-2.5">
						{#if unsaved.length}
							<button type="button" class={buttonClass('secondary')} onclick={() => save(unsaved, true)}><Bookmark class="size-4" />{trn(unsaved.length, 'Save {n} new word', 'Save {n} new words')}</button>
						{:else if fresh.length}
							<a href="{base}/words" class={buttonClass('secondary')}><BookmarkCheck class="size-4 text-ok-ink" />{tr('Saved. Open My words')}</a>
						{/if}
						<button type="button" class={buttonClass('ghost')} onclick={() => to(0)}><RotateCcw class="size-4" />{tr('Read again')}</button>
					</div>
					{#if next}
						<a href="{base}/stories/{next.id}" class="group mt-8 flex items-center gap-4 rounded-panel bg-sunk p-3 pe-5 text-ink no-underline transition-shadow hover:shadow-raised focus-visible:outline-3 focus-visible:outline-accent">
							<img src={coverOf(base, next)} alt="" class="size-24 shrink-0 rounded-2xl bg-white object-cover" />
							<span class="min-w-0 flex-1">
								<span class="text-[13px] font-semibold text-muted">{tr('Next story')}</span>
								<span class="line-clamp-2 font-zh text-[19px] leading-tight font-bold" lang="zh-Hans">{next.title}</span>
								<span class="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[12px] font-semibold {levelChip(levelName(next.level), false)}">HSK {levelName(next.level)}</span>
							</span>
							<ArrowRight class="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
						</a>
					{/if}
				</div>
				<div class="self-center md:border-s md:border-line md:ps-12"><StoryCredit credit={story.credit} ai={story.ai} /></div>
			</div>
		{:else}
			{#key at}
				<div class="grid min-h-full grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1" in:fade={{ duration: 220 }}>
					<!-- The picture, lying on a blur of itself. -->
					<div class="relative isolate grid place-items-center overflow-hidden bg-sunk px-4 py-4 md:py-8">
						<img src={file(page.n, 'webp')} alt="" aria-hidden="true" class="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-60 blur-2xl dark:opacity-35" />
						<img
							src={file(page.n, 'webp')}
							alt={page.alt}
							width={page.w}
							height={page.h}
							style="--r: {page.w / page.h}"
							class="block h-auto w-[min(100%,calc(41dvh*var(--r)))] rounded-[18px] bg-white shadow-raised md:w-[min(100%,580px,calc((100dvh-210px)*var(--r)))] md:rounded-[24px]"
						/>
					</div>
					<div class="flex flex-col justify-center px-5 py-6 sm:px-8 md:px-12 lg:px-16">
						<div class="mx-auto w-full max-w-[600px]">
							<ReaderText id={story.id} {blocks} lines={line} limit={1} open={pop?.spot ?? null} {saved} speaking={null} book={false} scale={wide ? 1.4 : 1.15} onword={tapped} />
							{#if english}<p class="mt-2 mb-0 text-[17px] leading-relaxed text-muted sm:text-[18px]" lang="en" in:fade={{ duration: 120 }}>{page.en}</p>{/if}
							{#if at === 0}<p class="mt-4 mb-0 text-[14.5px] text-muted">{tr('{author}. Pictures: {illustrator}. Voice: {reader}.', { author: story.credit.author, illustrator: story.credit.illustrator, reader: story.credit.reader })}</p>{/if}
							{#if failed}<p class="mt-4 mb-0 rounded-card bg-err-soft px-4 py-2 text-[15px] text-err-ink" role="alert">{tr('The dictionary could not load.')} <button type="button" class={buttonClass('text', 'sm')} onclick={cut}>{tr('Try again')}</button></p>{/if}
							{#if noSound}<p class="mt-4 mb-0 text-[15px] text-err-ink" role="alert">{tr('The sound did not play. Check the connection.')}</p>{/if}
						</div>
					</div>
				</div>
			{/key}
		{/if}
	</main>

	<nav aria-label={tr('Pages')} dir="ltr" class="shrink-0 border-t border-line bg-surface px-3 pt-2 pb-2 sm:px-5">
		<div class="mx-auto flex max-w-[980px] gap-1" role="group" aria-label={tr('Page')}>
			{#each pages as p, i (p.n)}
				<button type="button" aria-label={tr('Page {n}', { n: i + 1 })} aria-current={i === at ? 'page' : undefined} onclick={() => to(i)} class="group h-5 min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-accent"><span class="block h-1.5 rounded-full transition-colors {i <= at ? 'bg-ok' : 'bg-line group-hover:bg-edge/60'}"></span></button>
			{/each}
		</div>
		<div class="mx-auto grid max-w-[980px] grid-cols-[1fr_auto_1fr] items-center">
			<span class="ps-1 text-[13px] font-medium text-muted tabular-nums">{ended ? tr('End') : `${at + 1} / ${pages.length}`}</span>
			<div class="flex items-center gap-3">
				<button type="button" class="{ICON_BUTTON} size-12 rounded-full" aria-label={tr('Previous page')} disabled={at === 0} onclick={() => to(at - 1)}><ChevronLeft class="size-6 {at === 0 ? 'opacity-30' : ''}" /></button>
				<button type="button" class="{buttonClass('primary')} !size-14 !min-h-0 !p-0 [@media(max-height:480px)]:!size-11" aria-label={playing ? tr('Pause') : tr('Listen')} onclick={toggle}>{#if playing}<Pause class="size-6 fill-current" strokeWidth={0} />{:else}<Play class="ms-0.5 size-6 fill-current" strokeWidth={0} />{/if}</button>
				<button type="button" class="{ICON_BUTTON} size-12 rounded-full" aria-label={tr('Next page')} disabled={ended} onclick={() => to(at + 1)}><ChevronRight class="size-6 {ended ? 'opacity-30' : ''}" /></button>
			</div>
			<button type="button" class="{tool} justify-self-end !text-[14px] tabular-nums {speed === 1 ? '' : on}" aria-label={tr('Speed: {speed}×', { speed })} onclick={slower}>{speed}×</button>
		</div>
	</nav>
	<audio bind:this={audio} onended={over} preload="none"></audio>
</div>

{#if pop}
	{#key pop}
		<WordPopup
			word={pop.word}
			anchor={pop.rect}
			reading={pop.reading}
			colorize={prefs.data.colorize}
			onclose={() => (pop = null)}
			onMore={() => ((full = pop!.word), (pop = null))}
			onOpenWord={(word) => look(word, pop!.rect)}
			saved={saved.has(pop.word)}
			onToggleSave={() => save([pop!.word], !saved.has(pop!.word))}
			known={prefs.marked(pop.word)}
			onToggleKnown={pop.info.entry && (!prefs.knows(pop.info) || prefs.marked(pop.word)) ? () => prefs.mark(pop!.word, !prefs.marked(pop!.word)) : undefined}
		/>
	{/key}
{/if}
{#if full}
	<PickerModal title={full} onclose={() => (full = null)}><WordEntry word={full} onOpenWord={(w) => (full = w)} /></PickerModal>
{/if}
{#if sheet === 'about'}
	<PickerModal title={story.en} onclose={() => (sheet = null)}><StoryCredit credit={story.credit} ai={story.ai} /></PickerModal>
{/if}
