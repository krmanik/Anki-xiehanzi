<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import Download from '@lucide/svelte/icons/download';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Search from '@lucide/svelte/icons/search';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Check from '@lucide/svelte/icons/check';
	import { Button, chipClass, FIELD, FIELD_INPUT, ICON_BUTTON, PAGE, SECTION_H2 } from '$lib/ui';
	import HeroStudyCard from '$lib/components/home/HeroStudyCard.svelte';
	import { NAV_ICONS } from '$lib/components/shell/navIcons';
	import { ANKI_MENU, LEARN_MENU, PRINT_MENU, searchHref, withBase, type NavItem } from '$lib/nav';
	import { topicIconSrc } from '$lib/learn/art';
	import { allBooks, loadBooks, type Book } from '$lib/books';
	import BookCard from '$lib/components/BookCard.svelte';
	import { findDeck, loadHskDecks, type HskDeckEntry } from '$lib/hskDecks';

	// Word and level counts come from the deck manifest, so they never drift
	// from what the download holds.
	let deck = $state<HskDeckEntry | null>(null);
	/** Every book, the ones on Amazon first. */
	let books = $state<Book[]>([]);
	onMount(async () => {
		const [decks, catalog] = await Promise.all([loadHskDecks(), loadBooks()]);
		deck = findDeck(decks, 'new');
		books = allBooks(catalog);
	});

	/**
	 * The three ways to study, one per top-bar menu: the links are the menu's
	 * own entries, so a page added to a menu shows up here too.
	 */
	const ways: { id: string; title: string; line: string; menu: NavItem; cta: string }[] = [
		{ id: 'browser', title: 'In your browser', line: 'A path of topics from 你好 to HSK 6. Nothing to install.', menu: LEARN_MENU, cta: 'Start learning' },
		{ id: 'anki', title: 'In Anki', line: 'Ready-made decks for every level, or one from your own words.', menu: ANKI_MENU, cta: 'Get a deck' },
		{ id: 'paper', title: 'On paper', line: 'Workbooks in paperback, worksheets and flashcards to print.', menu: PRINT_MENU, cta: 'See the books' }
	];
	/** The browser tile's sample words, coloured by the tone of their first syllable. */
	const sampleWords = [
		{ h: '你好', tone: 3 },
		{ h: '谢谢', tone: 4 },
		{ h: '再见', tone: 4 },
		{ h: '请', tone: 3 }
	];

	const shots = [
		{ src: 'ankimobile0.PNG', alt: 'A card front in AnkiMobile: 今天 with its pinyin and audio', caption: 'The word, with audio' },
		{ src: 'ankimobile1.PNG', alt: 'A card back in AnkiMobile: meaning, character breakdown and examples', caption: 'Meaning, breakdown, examples' },
		{ src: 'ankimobile2.png', alt: 'Example sentences with audio on a card back in AnkiMobile', caption: 'Sentences you can hear' }
	];

	/** What a card teaches: an ink_cast picture each, on a wash of one tone colour. */
	const features = [
		{ id: 'write', title: 'Write it', text: 'Stroke order, traced or from memory.', tone: 3, icon: 'pen' },
		{ id: 'hear', title: 'Hear it', text: 'A native recording for every word.', tone: 1, icon: 'speech' },
		{ id: 'read', title: 'Read it', text: 'Common meaning first, full dictionary behind.', tone: 2, icon: 'book' },
		{ id: 'apart', title: 'Take it apart', text: 'Parts and radical for every character.', tone: 4, icon: 'bricks' }
	];

	/** The maker's iPhone apps, a quiet row near the end. */
	const apps = [
		{ name: 'Hanzi Popup', line: 'Tap any Chinese word on a web page for pinyin and meaning.', icon: 'hanzi-popup.webp', href: 'https://apps.apple.com/us/app/hanzi-popup/id6739193193' },
		{ name: 'Ink Brush Chinese', line: 'Learn Chinese inside a story, and write every character.', icon: 'ink-brush-chinese.webp', href: 'https://apps.apple.com/us/app/ink-brush-chinese/id6819712823' }
	];

	let shelf = $state<HTMLElement>();
	/** Move the book row by about two cards. */
	function slide(dir: 1 | -1) {
		shelf?.scrollBy({ left: dir * 560, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	}

	let query = $state('');
	function lookUp(e: SubmitEvent) {
		e.preventDefault();
		const href = searchHref(query, base);
		if (href) goto(href);
	}
</script>

<svelte:head>
	<title>Anki-xiehanzi — learn to read and write Chinese</title>
	<meta
		name="description"
		content="Learn to read and write Chinese: a free HSK 1–9 path in your browser, Anki decks with stroke order and native audio, and workbooks to print."
	/>
</svelte:head>

<div class={PAGE}>
	<!-- hero: a sky-tinted panel -->
	<section
		class="mt-3 grid items-center gap-10 overflow-hidden rounded-[28px] px-5 py-10 ring-1 ring-line sm:rounded-[36px] sm:px-10 md:grid-cols-[1fr_auto] md:gap-14 md:py-16 lg:px-14 bg-[#e8f2fb] dark:bg-surface"
	>
		<div>
			<h1 class="m-0 text-[44px] leading-[0.98] font-bold tracking-[-0.045em] text-balance text-ink sm:text-[64px]">
				Learn to read and write&nbsp;Chinese.
			</h1>
			<p class="mt-5 mb-8 max-w-[36ch] text-[17px] text-muted sm:text-[19px]">
				Free HSK lessons, Anki decks and practice sheets, with stroke order and native audio.
			</p>
			<div class="flex flex-wrap items-center gap-3">
				<Button size="lg" href="{base}/learn">Start learning<ArrowRight class="size-5" /></Button>
				<Button size="lg" variant="secondary" href="{base}/hsk#decks"
					><Download class="size-[18px]" />Download free HSK deck</Button
				>
			</div>
			<p class="mt-6 mb-0 text-[15px] text-muted">
				{deck ? `${deck.words.toLocaleString()} words` : 'Every HSK word'} · HSK 1–9 · Browser, iPhone, Android, desktop ·
				Free and open source
			</p>
		</div>
		<div class="flex justify-center md:justify-end">
			<HeroStudyCard />
		</div>
	</section>

	<!-- three ways to study -->
	<section class="mt-10 sm:mt-16" aria-labelledby="ways-h">
		<h2 id="ways-h" class="{SECTION_H2} mb-6">Three ways to study</h2>
		<div class="grid gap-4 lg:grid-cols-3">
			{#each ways as w (w.id)}
				<article class="xhz-lift flex flex-col rounded-[24px] bg-surface p-2 shadow-object ring-1 ring-line sm:rounded-tile">
					<!-- the picture: real pages and products, not icons -->
					<a
						href={withBase(w.menu.children![0].path, base)}
						class="relative block h-[220px] overflow-hidden rounded-[18px] bg-sunk ring-1 ring-line ring-inset sm:rounded-[22px] focus-visible:outline-3 focus-visible:outline-accent"
						aria-label={w.cta}
						tabindex="-1"
					>
						{#if w.id === 'browser'}
							<!-- a Learn topic card, drawn live so it stays sharp in both themes -->
							<div
								class="absolute top-6 left-1/2 w-[78%] -translate-x-1/2 rounded-[22px] bg-surface p-4 shadow-object ring-1 ring-line"
							>
								<div class="flex items-center gap-3">
									<img src={topicIconSrc('hello')} alt="" width="112" height="112" class="size-11 rounded-xl bg-sunk p-1" />
									<div class="min-w-0">
										<span class="block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">HSK 1 · Topic 1</span>
										<span class="block truncate text-[15px] font-bold text-ink">Greetings</span>
									</div>
								</div>
								<div class="mt-3 flex flex-wrap gap-1.5 font-zh text-[19px] leading-none font-semibold">
									{#each sampleWords as wd (wd.h)}
										<span class="rounded-lg bg-sunk px-2 py-1.5" style="color: var(--xhz-t{wd.tone})">{wd.h}</span>
									{/each}
								</div>
								<div class="mt-3 h-1.5 overflow-hidden rounded-full bg-sunk">
									<div class="h-full w-2/5 rounded-full bg-ok"></div>
								</div>
								<span class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-on-accent"
									>Learn 10 new words<ArrowRight class="size-3.5" /></span
								>
							</div>
						{:else if w.id === 'anki'}
							<img
								src="{base}/img/ankimobile0.PNG"
								alt=""
								class="absolute top-6 left-1/2 w-[62%] -translate-x-1/2 rounded-[22px] shadow-object"
							/>
						{:else}
							<div class="absolute inset-0 flex items-end justify-center pb-0">
								{#each ['picture-dictionary-1.jpg', 'hsk1-workbook.jpg', 'kangxi-radicals.jpg'] as c, i (c)}
									<img
										src="{base}/img/books/{c}"
										alt=""
										class="relative w-[36%] rounded-lg shadow-object {i === 0
											? '-mr-8 translate-y-10 -rotate-6'
											: i === 1
												? 'z-10 translate-y-4'
												: '-ml-8 translate-y-10 rotate-6'}"
									/>
								{/each}
							</div>
						{/if}
					</a>
					<div class="flex flex-1 flex-col px-4 pt-5 pb-4 sm:px-5">
						<h3 class="m-0 text-[22px] font-bold tracking-[-0.025em] text-ink">{w.title}</h3>
						<p class="mt-1 mb-4 text-[15px] text-muted">{w.line}</p>
						<ul class="m-0 grid list-none gap-1 p-0">
							{#each w.menu.children! as item (item.path)}
								{@const Icon = NAV_ICONS[item.icon]}
								<li>
									<a
										href={withBase(item.path, base)}
										class="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] font-semibold text-ink no-underline transition-colors hover:bg-sunk focus-visible:outline-3 focus-visible:outline-accent"
									>
										<Icon class="size-[18px] shrink-0 text-muted" />
										<span class="flex-1">{item.label}</span>
										<ChevronRight class="size-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<!-- dictionary: search from here, one step to an answer -->
	<section class="mt-4">
		<div
			class="grid items-center gap-5 rounded-[24px] bg-surface p-5 shadow-object ring-1 ring-line sm:rounded-tile sm:p-8 md:grid-cols-[1fr_1.2fr] md:gap-10"
		>
			<div class="flex items-center gap-4">
				<span
					class="grid size-16 shrink-0 place-items-center rounded-[18px] bg-sunk font-zh text-[36px] leading-none font-semibold text-tone-4 sm:size-[72px] sm:text-[40px]"
					aria-hidden="true">字</span
				>
				<div>
					<h2 class="m-0 text-[26px] leading-none font-bold tracking-[-0.035em] text-ink sm:text-[32px]">Look up any word</h2>
					<p class="mt-2 mb-0 text-[15px] text-muted">Hanzi, pinyin or English. Stroke order, etymology and audio.</p>
				</div>
			</div>
			<form onsubmit={lookUp} role="search" class="min-w-0">
				<label class="{FIELD} rounded-full! py-1.5 pr-1.5 pl-5">
					<Search class="size-5 shrink-0" aria-hidden="true" />
					<span class="sr-only">Search the dictionary</span>
					<input bind:value={query} type="search" placeholder="汉字, hanzi, character" class="{FIELD_INPUT} text-[17px]!" />
					<Button type="submit" size="sm">Search</Button>
				</label>
				<div class="mt-3 flex flex-wrap gap-2">
					{#each ['你好', '学习', 'xièxie', 'friend'] as q (q)}
						<a href={searchHref(q, base)} class={chipClass(false)}>{q}</a>
					{/each}
				</div>
			</form>
		</div>
	</section>

	<!-- the Anki card -->
	<section class="mt-14 sm:mt-[88px]" aria-labelledby="shots-h">
		<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
			<h2 id="shots-h" class="{SECTION_H2} m-0">Inside every Anki card</h2>
			<a
				href="{base}/hsk#decks"
				class="inline-flex items-center gap-0.5 text-[15px] font-semibold text-ink underline-offset-4 hover:underline"
				>HSK decks<ChevronRight class="size-4" /></a
			>
		</div>
		<div
			class="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0"
		>
			{#each shots as s (s.src)}
				<figure class="xhz-lift m-0 w-[78%] shrink-0 snap-start rounded-tile bg-surface p-3 pb-4 shadow-object sm:w-auto">
					<img
						src="{base}/img/{s.src}"
						alt={s.alt}
						loading="lazy"
						width="1290"
						height="2796"
						class="block h-auto w-full rounded-[22px]"
					/>
					<figcaption class="mt-3 px-1 text-[15px] font-semibold text-ink">{s.caption}</figcaption>
				</figure>
			{/each}
		</div>
		<div class="mt-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
			{#each features as f (f.id)}
				<div class="flex flex-col rounded-[22px] bg-surface p-2.5 shadow-object ring-1 ring-line">
					<!-- the stage: the topic picture on a faint wash of the card's tone colour -->
					<div
						class="grid h-[120px] place-items-center rounded-[16px] sm:h-[136px]"
						style="background: color-mix(in srgb, var(--xhz-t{f.tone}) 10%, var(--xhz-surface))"
						aria-hidden="true"
					>
						<img src={topicIconSrc(f.icon)} alt="" width="112" height="112" class="size-[84px] sm:size-24" />
					</div>
					<div class="px-1.5 pt-3 pb-1.5">
						<h3 class="m-0 text-base font-semibold text-ink">{f.title}</h3>
						<p class="m-0 text-[14px] leading-snug text-muted">{f.text}</p>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<!-- books -->
	{#if books.length}
		<section class="mt-14 sm:mt-[88px]" aria-labelledby="books-h">
			<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
				<h2 id="books-h" class="{SECTION_H2} m-0">Books</h2>
				<div class="flex items-center gap-2">
					<a
						href="{base}/books"
						class="mr-2 inline-flex items-center gap-0.5 text-[15px] font-semibold text-ink underline-offset-4 hover:underline"
						>All books<ChevronRight class="size-4" /></a
					>
					<button type="button" class="{ICON_BUTTON} max-sm:hidden" aria-label="Earlier books" onclick={() => slide(-1)}
						><ChevronLeft class="size-5" /></button
					>
					<button type="button" class="{ICON_BUTTON} max-sm:hidden" aria-label="More books" onclick={() => slide(1)}
						><ChevronRight class="size-5" /></button
					>
				</div>
			</div>
			<div
				bind:this={shelf}
				class="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pt-1 pb-5 [scrollbar-width:none] sm:-mx-7 sm:scroll-px-7 sm:gap-4 sm:px-7 [&::-webkit-scrollbar]:hidden"
			>
				{#each books as b (b.id)}
					<BookCard book={b} class="w-[72%] shrink-0 snap-start sm:w-[264px]" />
				{/each}
			</div>
		</section>
	{/if}

	<!-- premium -->
	<section class="mt-14 sm:mt-[88px]">
		<div
			class="grid items-center gap-8 rounded-[24px] bg-surface p-6 shadow-object sm:rounded-tile sm:p-10 md:grid-cols-[1fr_1.1fr]"
		>
			<div>
				<span class="inline-flex items-center gap-2 text-sm font-semibold text-ink"
					><span class="size-2 rounded-full bg-gold shadow-[0_0_0_3px_var(--xhz-gold-soft)]" aria-hidden="true"
					></span>Premium</span
				>
				<h2 class="mt-3 mb-0 text-[30px] leading-[1.05] font-bold tracking-[-0.035em] text-ink sm:text-[38px]">
					Separate writing cards, a dictionary inside every card
				</h2>
				<ul class="my-6 grid list-none gap-2.5 p-0">
					{#each ['Recognition and Writing cards for each word', 'Sentence audio for every example', 'Show or hide any field from a sidebar'] as line (line)}
						<li class="flex items-center gap-2.5 text-ink">
							<Check class="size-[18px] shrink-0 text-ok-ink" aria-hidden="true" />{line}
						</li>
					{/each}
				</ul>
				<Button variant="premium" href="{base}/shop"><Sparkles class="size-[18px]" />See Premium</Button>
			</div>
			<img
				src="{base}/img/shop/hsk-word-decks.jpg"
				alt="The premium HSK card: hanzi beside its readings, meaning, breakdown and example sentences"
				loading="lazy"
				class="block h-auto w-full rounded-[22px] ring-1 ring-line"
			/>
		</div>
	</section>

	<!-- the maker's iPhone apps: a quiet row, not a pitch -->
	<section class="mt-14 sm:mt-[72px]" aria-labelledby="apps-h">
		<h2 id="apps-h" class="m-0 mb-3 text-[15px] font-semibold text-muted">Also from us, on iPhone and iPad</h2>
		<div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
			{#each apps as a (a.name)}
				<a
					href={a.href}
					target="_blank"
					rel="noopener noreferrer"
					class="xhz-lift group flex items-center gap-4 rounded-[20px] bg-surface p-3.5 pr-5 no-underline shadow-object ring-1 ring-line focus-visible:outline-3 focus-visible:outline-accent"
				>
					<img src="{base}/img/apps/{a.icon}" alt="" width="56" height="56" class="size-14 shrink-0 rounded-[14px] ring-1 ring-line" />
					<span class="min-w-0 flex-1">
						<span class="block text-base font-semibold text-ink">{a.name}</span>
						<span class="block text-[14px] leading-snug text-muted">{a.line}</span>
					</span>
					<span class="hidden shrink-0 items-center gap-1 text-sm font-semibold text-ink group-hover:underline sm:inline-flex"
						>App Store<ArrowUpRight class="size-4" /></span
					>
				</a>
			{/each}
		</div>
	</section>
</div>
