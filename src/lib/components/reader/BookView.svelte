<!--
  An open book, over the whole screen: the text or the PDF's pages between two
  bars, with its contents and words beside it when there is room. On a phone the
  bars fade while reading and a tap brings them back; nothing ever moves for it.
-->
<script lang="ts">
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
	import ALargeSmall from '@lucide/svelte/icons/a-large-small';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import FileText from '@lucide/svelte/icons/file-text';
	import Info from '@lucide/svelte/icons/info';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Languages from '@lucide/svelte/icons/languages';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import Square from '@lucide/svelte/icons/square';
	import TableOfContents from '@lucide/svelte/icons/table-of-contents';
	import Type from '@lucide/svelte/icons/type';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Check from '@lucide/svelte/icons/check';
	import VoiceLoading from './VoiceLoading.svelte';
	import PickerModal from '$lib/components/PickerModal.svelte';
	import WordEntry from '$lib/components/dict/WordEntry.svelte';
	import WordPopup from '$lib/components/dict/WordPopup.svelte';
	import { path, progress } from '$lib/learn/store.svelte';
	import { BookError, HANZI, type Block } from '$lib/reader/book';
	import { getBook, getContent, getFile, saveBook, type BookContent, type BookMeta } from '$lib/reader/library';
	import { countPages, findPage, guessPages } from '$lib/reader/pages';
	import type { PdfDoc } from '$lib/reader/pdf';
	import { prefs } from '$lib/reader/prefs.svelte';
	import { toCreator, withSaved } from '$lib/reader/savedWords';
	import { sentences } from '$lib/reader/segment';
	import type { Loading } from '$lib/dict/piperTts';
	import { PARAGRAPH_PAUSE } from '$lib/dict/speechAudio';
	import { hush, say, wake, type Part } from '$lib/reader/speech';
	import { pageWords, readBlocks, wakeWords, wordInfo, type PageToken, type WordInfo } from '$lib/reader/words';
	import { currentTheme } from '$lib/theme.svelte';
	import { browserBars, paintBars } from '$lib/ui/browserBars';
	import { buttonClass, ICON_BUTTON } from '$lib/ui/styles';
	import ContentsPanel from './ContentsPanel.svelte';
	import PageSlider from './PageSlider.svelte';
	import PdfPages from './PdfPages.svelte';
	import ReaderSettings from './ReaderSettings.svelte';
	import TextView, { type Spot } from './TextView.svelte';
	import WordsPanel from './WordsPanel.svelte';
	import { tr, trn } from '$lib/tr';

	interface Props {
		id: string;
		onclose: () => void;
		/** What the arrow at the top says. */
		back?: string;
		/** Who made it and its licence, for a text that comes with the site. */
		about?: Snippet;
		/** How far in the reader is, 0 to 1, each time it is saved. */
		onread?: (share: number) => void;
	}
	let { id, onclose, back, about, onread }: Props = $props();

	let book = $state.raw<BookMeta>();
	let content = $state.raw<BookContent>();
	let doc = $state.raw<PdfDoc>();
	let error = $state('');

	/** The section on screen. */
	let at = $state(-1);
	let blocks = $state.raw<Block[]>([]);
	let lines = $state.raw<PageToken[][]>([]);
	/** Blocks drawn so far. A page is about two thousand words to tap: what is on screen comes first. */
	let limit = $state(0);

	let pop = $state.raw<{ word: string; info: WordInfo; rect: DOMRect; spot: { b: number; i: number } | null; reading?: string } | null>(null);
	let full = $state<string | null>(null);
	let sheet = $state<'words' | 'contents' | 'settings' | 'about' | null>(null);

	let view = $state<TextView>();
	let pdfView = $state<PdfPages>();
	const count = $derived(content?.sections.length ?? 0);
	const title = $derived(content?.sections[at]?.title ?? '');
	const saved = $derived(new Set(book?.words ?? []));
	const words = $derived(pageWords(lines));
	const fresh = $derived(words.reduce((n, w) => n + (prefs.knows(w.info) ? 0 : 1), 0));

	let screenW = $state(1280);
	let screenH = $state(860);
	const small = $derived(screenW < 640 || screenH < 480);
	/** Room for a panel beside the text. */
	const roomy = $derived(screenW >= 1100);
	/** A PDF shows its pages on a wide screen; on a phone they are too small, so its text. */
	let wide = $state(true);
	const asPage = $derived(!!doc && (prefs.data.pdf ? prefs.data.pdf === 'page' : wide));
	/** Subtitles are a list to run down, not pages. */
	const paged = $derived(prefs.data.layout === 'pages' && book?.kind !== 'subtitle');

	/** On a phone the bars fade while reading. */
	let bars = $state(true);
	const calm = $derived(small && !bars && !sheet);

	onMount(() => {
		prefs.load();
		void path.ensure();
		wide = innerWidth >= 700;
		// Both: with one of them, a finger on the bars still scrolls the page underneath.
		const under = [document.documentElement, document.body];
		const was = under.map((el) => el.style.overflow);
		for (const el of under) el.style.overflow = 'hidden';
		void open();
		const leave = () => document.visibilityState === 'hidden' && keep(true);
		document.addEventListener('visibilitychange', leave);
		return () => {
			under.forEach((el, i) => (el.style.overflow = was[i]));
			document.removeEventListener('visibilitychange', leave);
			listening = false;
			hush();
			keep(true);
			void doc?.loadingTask.destroy();
		};
	});

	// The reader's own theme sits on <html> while a book is open, so the popup and the dialogs have it too.
	$effect(() => {
		const site = currentTheme();
		const own = prefs.data.theme;
		if (!own) return;
		const root = document.documentElement;
		root.dataset.theme = own === 'dark' ? 'dark' : 'light';
		root.toggleAttribute('data-paper', own === 'paper');
		paintBars();
		return () => {
			root.dataset.theme = site;
			root.removeAttribute('data-paper');
			paintBars();
		};
	});

	async function open() {
		try {
			const [b, c] = await Promise.all([getBook(id), getContent(id)]);
			if (!b || !c) throw new BookError(tr('This book is no longer on this device.'));
			if (b.kind === 'pdf') {
				const [file, pdf] = await Promise.all([getFile(id, 'file.pdf'), import('$lib/reader/pdf')]);
				if (!file) throw new BookError(tr('This book is no longer on this device.'));
				doc = await pdf.openPdf(await file.arrayBuffer());
			}
			book = { ...b, opened: Date.now() };
			content = c;
			void saveBook(book).catch(() => {});
			await to(Math.min(b.place.s, c.sections.length - 1), { b: b.place.b, i: b.place.i });
			document.querySelector<HTMLElement>('[data-view]')?.focus({ preventScroll: true });
		} catch (e) {
			error = e instanceof BookError ? e.message : tr('This book could not be opened.');
		}
	}

	// ─── pages ──────────────────────────────────────────────────────────────

	const blocksCache = new Map<number, Promise<Block[]>>();
	const linesCache = new Map<number, Promise<PageToken[][]>>();
	function blocksOf(i: number): Promise<Block[]> {
		let hit = blocksCache.get(i);
		if (!hit) {
			hit = doc
				? Promise.all([import('$lib/reader/pdf'), import('$lib/reader/pdfText'), doc.getPage(i + 1)]).then(async ([pdf, text, page]) => text.pdfBlocks(await pdf.pageLines(page)))
				: Promise.resolve(content!.sections[i].blocks);
			blocksCache.set(i, hit);
		}
		return hit;
	}
	function linesOf(i: number): Promise<PageToken[][]> {
		let hit = linesCache.get(i);
		if (!hit) {
			hit = blocksOf(i).then(readBlocks);
			hit.catch(() => linesCache.delete(i));
			linesCache.set(i, hit);
			if (linesCache.size > 8) linesCache.delete(linesCache.keys().next().value!);
		}
		return hit;
	}

	let turn = 0;
	/** A section is on its way: turns wait for it. */
	let coming = false;
	/**
	 * Opens section `i` at a block, or at one of its pages (-1: the last). The words
	 * are usually ready (the next section is read ahead); if not, the plain text
	 * shows and the words slide in under it.
	 */
	async function show(i: number, spot: Spot | { page: number } = { b: 0 }) {
		const mine = ++turn;
		coming = true;
		pop = null;
		const text = await blocksOf(i).catch(() => []);
		const soon = await Promise.race([linesOf(i).catch(() => null), new Promise<null>((ok) => setTimeout(ok, 300, null))]);
		if (mine !== turn) return;
		at = i;
		blocks = text;
		lines = soon ?? [];
		dictionaryFailed = false;
		limit = 'b' in spot ? spot.b + FIRST : spot.page ? text.length : FIRST;
		await tick();
		if ('b' in spot) view?.toSpot(spot);
		else view?.toPage(spot.page);
		coming = false;
		void drawRest(mine);
		keep();
		if (!soon) {
			try {
				const ready = await linesOf(i);
				if (mine !== turn) return;
				lines = ready;
			} catch {
				if (mine === turn) dictionaryFailed = true;
			}
		}
		if (i + 1 < count) setTimeout(() => mine === turn && void linesOf(i + 1).catch(() => {}), 400);
	}
	/** A PDF page came into view: its words, for the panel and for reading aloud. */
	async function arrive(i: number) {
		const mine = ++turn;
		at = i;
		keep();
		const text = await blocksOf(i).catch(() => []);
		if (mine !== turn) return;
		blocks = text;
		limit = text.length;
		try {
			const ready = await linesOf(i);
			if (mine !== turn) return;
			lines = ready;
			dictionaryFailed = false;
		} catch {
			if (mine === turn) dictionaryFailed = true;
		}
	}
	/** Opens section `i`, whichever way the book is shown. */
	async function to(i: number, spot?: Spot | { page: number }) {
		if (!asPage) return show(i, spot);
		pop = null;
		pdfView?.toPage(i);
		await arrive(i);
	}
	let dictionaryFailed = $state(false);

	const FIRST = 14;
	/** The rest of the section, a few paragraphs a frame: only ever added after, so nothing on screen moves. */
	async function drawRest(mine: number) {
		while (limit < blocks.length) {
			await new Promise((ok) => setTimeout(ok, 24));
			if (mine !== turn) return;
			limit += FIRST;
		}
	}

	/** Past the last page of a section, or before its first. */
	async function edge(step: 1 | -1) {
		if (coming) return;
		if (step > 0 && limit < blocks.length) {
			limit = blocks.length;
			await tick();
			view?.measure();
			return view?.turn(1);
		}
		const i = at + step;
		if (i < 0 || i >= count) return;
		if (listening) stop();
		stir();
		await show(i, step > 0 ? { b: 0 } : { page: -1 });
	}
	function go(step: 1 | -1) {
		if (at < 0) return;
		if (!asPage) return view?.turn(step);
		const i = at + step;
		if (i >= 0 && i < count) pdfView?.toPage(i, true);
	}
	function stir() {
		pop = null;
		if (small) bars = false;
	}

	// ─── page numbers ───────────────────────────────────────────────────────

	const pos = $derived(view?.count());
	const grid = $derived.by(() => {
		const g = doc ? null : view?.grid();
		return g ? `${g.chars} ${g.lines}` : '';
	});
	const guesses = $derived.by(() => {
		if (!grid || !content) return [];
		const [chars, lines] = grid.split(' ').map(Number);
		return content.sections.map((s) => guessPages(s.blocks, { chars, lines }));
	});
	/** Sections laid out at this size, by their real number of pages. */
	let real = $state.raw(new Map<number, number>());
	$effect(() => {
		void [grid, paged];
		real = new Map();
	});
	$effect(() => {
		if (pos?.full && pos.section === at && real.get(at) !== pos.pages) real = new Map(real).set(at, pos.pages);
	});
	const numbers = $derived(countPages(guesses, real));
	const total = $derived(doc ? count : guesses.length ? numbers.total : 0);
	/** The page on screen, from 0. */
	const now = $derived(doc ? at : Math.min(total - 1, (numbers.starts[at] ?? 0) + (pos?.page ?? 0)));
	const contents = $derived(
		content?.toc.length ? content.toc : doc || count < 2 ? [] : content!.sections.map((_, i) => ({ title: tr('Part {n}', { n: i + 1 }), at: i }))
	);
	const chapterAt = (i: number) => contents.findLast((c) => c.at <= i)?.title ?? '';
	function jump(n: number) {
		if (listening) stop();
		if (doc) return void to(n);
		const { s, page } = findPage(numbers.starts, n);
		if (s === at) view?.toPage(page);
		else void show(s, { page });
	}
	function chapter(i: number) {
		if (listening) stop();
		if (!roomy) sheet = null;
		void to(i);
	}

	// ─── the place ──────────────────────────────────────────────────────────

	let saver: ReturnType<typeof setTimeout> | undefined;
	function keep(soon = false) {
		if (!book || at < 0 || (soon && !saver)) return;
		clearTimeout(saver);
		saver = undefined;
		if (soon) return void saveBook(book).catch(() => {});
		const end = now >= total - 1 && (doc || !!pos?.full);
		if (total) book = { ...book, place: { s: at, ...(asPage || !view ? { b: 0 } : view.held()) }, read: end ? 1 : Math.max(0, now) / total };
		onread?.(book.read);
		saver = setTimeout(() => {
			saver = undefined;
			void saveBook(book!).catch(() => {});
		}, 500);
	}

	// ─── words ──────────────────────────────────────────────────────────────

	function save(list: string[], on: boolean) {
		if (!book) return;
		book = withSaved(book, list, on);
		void saveBook(book).catch(() => {});
	}
	async function look(word: string, rect: DOMRect) {
		if (listening) stop();
		pop = { word, info: await wordInfo(word), rect, spot: null };
	}
	function tapped(t: PageToken, spot: { b: number; i: number }, rect: DOMRect) {
		if (listening) stop();
		// The reading it has here, when that is not the word's usual one.
		const here = t.info?.entry?.readings.find((r) => r.pinyinPlain.trim() === t.py?.map((p) => p.s).join(' '));
		pop = { word: t.w!, info: t.info!, rect, spot, reading: here?.syllable };
	}
	const learning = (w: string) => !!progress.data.cards[w]?.b;
	const onPath = (w: string) => !!path.chapters && !!path.word(w);
	function deck() {
		toCreator(book!);
		void goto(`${base}/create`);
	}

	// ─── reading aloud ──────────────────────────────────────────────────────

	let listening = $state(false);
	let voiceLoading = $state.raw<Loading | null>(null);
	let noVoice = $state(false);
	let speaking = $state.raw<{ b: number; from: number; to: number } | null>(null);
	let lastSaid: { at: number; b: number; from: number } | null = null;

	function stop() {
		listening = false;
		speaking = null;
		voiceLoading = null;
		hush();
	}
	/** What there is to say in a section, from a place on. */
	function* spoken(from: { b: number; from: number }): Generator<Part & { b: number; from: number; to: number }> {
		for (let b = from.b; b < blocks.length; b++) {
			const chars = [...blocks[b].t];
			const parts = sentences(blocks[b].t)
				.map(([s, e]) => ({ b, from: s, to: e, text: chars.slice(s, e).join('') }))
				.filter((p) => HANZI.test(p.text));
			for (const [i, p] of parts.entries())
				if (b > from.b || p.from >= from.from) yield i === parts.length - 1 ? { ...p, pause: PARAGRAPH_PAUSE } : p;
		}
	}
	let run = 0;
	async function listen() {
		if (listening) return stop();
		listening = true;
		// Stopped and started again at once, the first run must not end the second.
		const mine = ++run;
		wake();
		// Where it stopped, if that is still on screen; else the first paragraph in view.
		const top = view?.spot().b ?? 0;
		let from = lastSaid && lastSaid.at === at && lastSaid.b >= top ? lastSaid : { b: top, from: 0 };
		try {
			while (listening && mine === run) {
				const parts = spoken(from);
				for (let now = parts.next(); !now.done; ) {
					const { b, from: s, to: e } = now.value;
					const next = parts.next();
					speaking = { b, from: s, to: e };
					if (b >= limit) limit = b + FIRST;
					lastSaid = { at, b, from: s };
					void tick().then(() => view?.follow());
					if (!(await say(now.value, next.value ?? undefined, (now) => (voiceLoading = now))) || mine !== run) return mine === run ? stop() : undefined;
					now = next;
				}
				if (at + 1 >= count) break;
				await to(at + 1);
				from = { b: 0, from: 0 };
			}
			if (mine === run) stop();
		} catch {
			if (mine !== run) return;
			stop();
			noVoice = true;
			setTimeout(() => (noVoice = false), 3000);
		}
	}
	// ─── keys ───────────────────────────────────────────────────────────────

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			// The popup and the entry close themselves on Escape.
			if (!pop && !full) sheet = null;
			return;
		}
		if (pop || full || sheet || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).matches?.('input, select')) return;
		const onButton = (e.target as Element).matches?.('button, a');
		const step = STEPS[e.key];
		if (step && (paged || !e.key.startsWith('ArrowD')) && !(e.key === ' ' && onButton)) {
			// A PDF and a scrolled text move by the screen on Space and Page Down by themselves.
			if ((asPage || !paged) && !/^Arrow(Left|Right)$/.test(e.key)) return;
			e.preventDefault();
			go(e.key === ' ' && e.shiftKey ? -1 : step);
		} else if (asPage && (e.key === '+' || e.key === '=')) zoom(prefs.data.zoom * 1.2);
		else if (asPage && e.key === '-') zoom(prefs.data.zoom / 1.2);
	}
	const STEPS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1, ' ': 1 };
	const zoom = (z: number) => ((pop = null), prefs.set({ zoom: Math.round(100 * Math.min(4, Math.max(0.5, Math.abs(z - 1) < 0.04 ? 1 : z))) / 100 }));

	// ─── panels ─────────────────────────────────────────────────────────────

	const showContents = $derived(roomy ? prefs.data.dockContents : sheet === 'contents');
	const showWords = $derived(roomy ? prefs.data.dockWords : sheet === 'words');
	function panel(name: 'contents' | 'words') {
		pop = null;
		if (!roomy) sheet = sheet === name ? null : name;
		else if (name === 'contents') prefs.set({ dockContents: !prefs.data.dockContents });
		else prefs.set({ dockWords: !prefs.data.dockWords });
	}
	/** A PDF as its pages or its text, at the same page. */
	async function flip() {
		const i = at;
		pop = null;
		if (listening) stop();
		prefs.set({ pdf: asPage ? 'text' : 'page' });
		await tick();
		await to(i);
	}

	// The dictionary is a 7 MB download the first time: start it with the file, not after it.
	untrack(() => void wakeWords().catch(() => {}));
	const tool =
		'inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-2.5 text-[15px] font-semibold text-muted transition-colors hover:bg-sunk hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-35 sm:h-10 sm:min-w-10';
	const on = 'bg-ok-soft !text-ok-ink';
	const fades = $derived(`transition-opacity duration-200 ${calm ? 'pointer-events-none opacity-0' : ''}`);
</script>

<svelte:head><title>{book ? tr('{title} · Reader', { title: book.title }) : tr('Reader')} · Anki-xiehanzi</title></svelte:head>
<svelte:window {onkeydown} bind:innerWidth={screenW} bind:innerHeight={screenH} />

<div
	use:browserBars={{ top: 'surface', bottom: asPage ? 'ground' : 'surface' }}
	class="xhz-learn fixed inset-0 z-[45] flex flex-col text-ink {asPage ? 'bg-ground' : 'bg-surface'}"
	style="padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"
	in:fade={{ duration: 120 }}
>
	<header class="relative z-10 shrink-0 border-b bg-surface transition-colors {calm ? 'border-transparent' : 'border-line'}">
		<div class="grid h-13 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 px-1 sm:h-14 sm:grid-cols-[1fr_minmax(0,auto)_1fr] sm:px-3 [@media(max-height:480px)]:h-11 {fades}" inert={calm}>
			<div class="flex items-center gap-1">
				<button type="button" class="{ICON_BUTTON} size-11 sm:size-10" aria-label={back ?? tr('Back to the shelf')} onclick={onclose}><ArrowLeft class="size-5" /></button>
				<span class="hidden sm:contents"><button type="button" class="{tool} {showContents ? on : ''}" aria-label={tr('Contents')} aria-pressed={showContents} disabled={!contents.length && !doc} onclick={() => panel('contents')}><TableOfContents class="size-[19px]" /></button></span>
			</div>
			<div class="min-w-0 px-1 sm:px-3 sm:text-center" lang="zh-Hans">
				<p class="m-0 truncate text-[15px] leading-tight font-semibold text-ink">{book?.title ?? ''}</p>
				{#if !doc && title && title !== book?.title}<p class="m-0 truncate text-[12.5px] leading-tight text-muted">{title}</p>{/if}
			</div>
			<div class="flex items-center justify-end sm:gap-1">
				{#if doc}
					<button type="button" class={tool} onclick={flip} disabled={at < 0} aria-label={asPage ? tr('Show as text') : tr('Show the pages')}>
						{#if asPage}<Type class="size-[18px]" /><span class="hidden md:inline">{tr('Text')}</span>{:else}<FileText class="size-[18px]" /><span class="hidden md:inline">{tr('Pages')}</span>{/if}
					</button>
				{/if}
				<button type="button" class="{tool} {listening ? on : ''}" aria-pressed={listening} aria-label={listening ? tr('Stop reading aloud') : tr('Read aloud')} onclick={listen} disabled={at < 0}>
					{#if listening}<Square class="size-4 fill-current" />{:else}<Volume2 class="size-[19px]" />{/if}
					{#if noVoice}<span class="text-[13px] whitespace-nowrap" role="status">{tr('No voice')}</span>{/if}
				</button>
				<button type="button" class="{tool} {showWords ? on : ''}" aria-label={tr('Words on this page')} aria-pressed={showWords} onclick={() => panel('words')} disabled={!words.length}>
					<Languages class="size-[18px]" />{#if words.length && fresh}<span class="tabular-nums">{fresh}<span class="hidden lg:inline">{` ${trn(fresh, 'new word', 'new words')}`}</span></span>{/if}
				</button>
				{#if about}<button type="button" class={tool} aria-label={tr('About this text')} onclick={() => ((pop = null), (sheet = 'about'))}><Info class="size-[19px]" /></button>{/if}
				<button type="button" class="{tool} {sheet === 'settings' ? on : ''}" data-settings aria-label={tr('Reading settings')} aria-expanded={sheet === 'settings'} onclick={() => ((pop = null), (sheet = sheet === 'settings' ? null : 'settings'))}><ALargeSmall class="size-[22px]" /></button>
			</div>
		</div>
		{#if calm}
			<button type="button" transition:fade={{ duration: 200 }} class="absolute inset-0 cursor-pointer border-0 bg-transparent px-10 text-center text-[12.5px] font-medium text-muted" aria-label={tr('Show the bars')} onclick={() => (bars = true)} lang="zh-Hans"><span class="line-clamp-1">{title || book?.title}</span></button>
		{/if}
		{#if sheet === 'settings'}<ReaderSettings page={asPage} pages={book?.kind !== 'subtitle'} onclose={() => sheet === 'settings' && (sheet = null)} />{/if}
	</header>

	<div class="flex min-h-0 flex-1">
		{#if showContents && content}
			<ContentsPanel entries={contents} {at} {doc} {count} docked={roomy} onjump={chapter} onclose={() => panel('contents')} />
		{/if}
		{#if showWords && book}
			<WordsPanel title={doc ? tr('Words on this page') : tr('Words in this part')} {words} saved={book.words} docked={roomy} onsave={save} onopen={(w) => (full = w)} ondeck={deck} onclose={() => panel('words')} />
		{/if}
		<div class="flex min-w-0 flex-1 flex-col">
			<!-- Chinese pages follow each other to the right, also for a reader of Arabic. -->
			<div class="relative min-h-0 flex-1" dir="ltr">
				{#if error}
					<div class="grid h-full place-items-center p-6 text-center">
						<div>
							<p class="mt-0 mb-4 text-lg text-ink" role="alert">{error}</p>
							<button type="button" class={buttonClass('primary')} onclick={onclose}>{back ?? tr('Back to the shelf')}</button>
						</div>
					</div>
				{:else if at < 0}
					<div class="mx-auto grid max-w-[720px] gap-5 px-6 py-10" aria-busy="true" in:fade={{ delay: 250, duration: 200 }}>
						{#each [92, 100, 84, 96, 60] as w, i (i)}<div class="h-6 animate-pulse rounded-md bg-line/70" style="width:{w}%"></div>{/each}
					</div>
				{:else if asPage && doc}
					<PdfPages bind:this={pdfView} {doc} {count} start={at} zoom={prefs.data.zoom} popped={!!pop} onzoom={zoom} onpage={arrive} onword={look} onstir={stir} onblank={() => (bars = !bars)} />
				{:else}
					<TextView
						bind:this={view}
						{id}
						section={at}
						{blocks}
						{lines}
						{limit}
						{paged}
						book={book?.kind === 'epub' || book?.kind === 'text'}
						open={pop?.spot ?? null}
						popped={!!pop}
						{saved}
						{speaking}
						onword={tapped}
						onedge={edge}
						onmove={keep}
						onstir={stir}
						onblank={() => (bars = !bars)}
					>
						{#snippet foot()}
							{#if at + 1 < count && limit >= blocks.length}
								<div class="mt-10 flex justify-center"><button type="button" class={buttonClass('primary', 'lg')} onclick={() => edge(1)}>{doc || content!.sections[at + 1].title === title ? tr('Next page') : content!.sections[at + 1].title}<ChevronRight class="size-5 shrink-0" /></button></div>
							{/if}
						{/snippet}
					</TextView>
					{#if !blocks.length}<p class="pointer-events-none absolute inset-0 m-0 grid place-items-center text-muted">{tr('No text on this page.')}</p>{/if}
				{/if}
				{#if dictionaryFailed}<p class="absolute inset-x-4 top-3 m-0 mx-auto max-w-[520px] rounded-card bg-err-soft px-4 py-2 text-err-ink shadow-raised" role="alert">{tr('The dictionary could not load.')} <button type="button" class={buttonClass('text', 'sm')} onclick={() => (asPage ? arrive(at) : show(at, view?.held()))}>{tr('Try again')}</button></p>{/if}
			</div>

			{#if total > 1 && at >= 0}
				<nav aria-label={tr('Pages')} class="relative shrink-0" dir="ltr">
					<div class="mx-auto flex h-12 max-w-[820px] items-center gap-1 px-1 sm:gap-2 sm:px-3 [@media(max-height:480px)]:h-10 {fades}" inert={calm}>
						<button type="button" class="{tool} sm:hidden" aria-label={tr('Contents')} disabled={!contents.length && !doc} onclick={() => panel('contents')}><TableOfContents class="size-[19px]" /></button>
						<button type="button" class="{ICON_BUTTON} size-11 sm:size-10" aria-label={tr('Previous page')} disabled={now <= 0} onclick={() => go(-1)}><ChevronLeft class="size-5 {now <= 0 ? 'opacity-30' : ''}" /></button>
						<PageSlider page={now} {total} label={(n) => chapterAt(doc ? n : findPage(numbers.starts, n).s) || tr('Page')} onjump={jump} />
						<span data-pages class="min-w-14 shrink-0 text-center text-[13px] font-medium text-muted tabular-nums">{now + 1} / {total}</span>
						<button type="button" class="{ICON_BUTTON} size-11 sm:size-10" aria-label={tr('Next page')} disabled={now + 1 >= total} onclick={() => go(1)}><ChevronRight class="size-5 {now + 1 >= total ? 'opacity-30' : ''}" /></button>
						{#if asPage}
							<div class="hidden items-center border-s border-line ps-2 sm:flex">
								<button type="button" class="{ICON_BUTTON} size-10" aria-label={tr('Smaller')} disabled={prefs.data.zoom <= 0.5} onclick={() => zoom(prefs.data.zoom / 1.2)}><Minus class="size-[18px]" /></button>
								<button type="button" class="{tool} !min-w-14 !px-1 text-[13px] tabular-nums" aria-label={tr('Fit the width')} onclick={() => zoom(1)}>{Math.round(prefs.data.zoom * 100)}%</button>
								<button type="button" class="{ICON_BUTTON} size-10" aria-label={tr('Bigger')} disabled={prefs.data.zoom >= 4} onclick={() => zoom(prefs.data.zoom * 1.2)}><Plus class="size-[18px]" /></button>
							</div>
						{/if}
					</div>
					{#if calm}
						<button type="button" transition:fade={{ duration: 200 }} class="absolute inset-0 cursor-pointer border-0 bg-transparent text-center text-[12.5px] font-medium text-muted tabular-nums" aria-label={tr('Show the bars')} onclick={() => (bars = true)}>{now + 1} / {total}</button>
					{/if}
				</nav>
			{/if}
		</div>
	</div>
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
	<PickerModal title={full} onclose={() => (full = null)}>
		<WordEntry word={full} onOpenWord={(w) => (full = w)}>
			{#snippet actions()}
				{@const word = full!}
				{@const on = saved.has(word)}
				<button type="button" class={buttonClass(on ? 'soft' : 'secondary', 'sm')} onclick={() => save([word], !on)}>{#if on}<BookmarkCheck class="size-4" />{tr('Saved')}{:else}<Bookmark class="size-4" />{tr('Save')}{/if}</button>
				{#if learning(word)}
					<span class={buttonClass('soft', 'sm')}><Check class="size-4" />{tr('In Learn')}</span>
				{:else if onPath(word)}
					<button type="button" class={buttonClass('secondary', 'sm')} title={tr("Add it to today's Learn reviews")} onclick={() => progress.addWord(word)}><GraduationCap class="size-4" />{tr('Learn it')}</button>
				{/if}
			{/snippet}
		</WordEntry>
	</PickerModal>
{/if}

{#if voiceLoading}
	<VoiceLoading now={voiceLoading} oncancel={stop} />
{/if}

{#if about && sheet === 'about'}
	<PickerModal title={book?.title ?? ''} onclose={() => (sheet = null)}>{@render about()}</PickerModal>
{/if}
