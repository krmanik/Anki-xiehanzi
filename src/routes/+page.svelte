<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import Download from '@lucide/svelte/icons/download';
	import Plus from '@lucide/svelte/icons/plus';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Search from '@lucide/svelte/icons/search';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Blocks from '@lucide/svelte/icons/blocks';
	import Check from '@lucide/svelte/icons/check';
	import { Button, FIELD, FIELD_INPUT, ICON_BUTTON, PAGE, SECTION_H2 } from '$lib/ui';
	import BrushUnderline from '$lib/components/BrushUnderline.svelte';
	import LevelRoute from '$lib/components/home/LevelRoute.svelte';
	import HeroStudyCard from '$lib/components/home/HeroStudyCard.svelte';
	import { NAV_ICONS } from '$lib/components/shell/navIcons';
	import { ANKI_MENU, DICTIONARY, HSK_MENU, LEARN_MENU, moodOf, PRINT_MENU, READ_MENU, searchHref, withBase, type NavItem } from '$lib/nav';
	import { allBooks, loadBooks, type Book } from '$lib/books';
	import CardArt, { type ArtId } from '$lib/components/scene/CardArt.svelte';
	import SceneCard from '$lib/components/scene/SceneCard.svelte';
	import Puff from '$lib/components/scene/Puff.svelte';
	import StoryRow from '$lib/components/stories/StoryRow.svelte';
	import BookCard from '$lib/components/BookCard.svelte';
	import { msg, tr } from '$lib/tr';
	import T from '$lib/components/T.svelte';

	/** Every book, the ones on Amazon first. */
	let books = $state<Book[]>([]);
	onMount(async () => {
		books = allBooks(await loadBooks());
	});

	let { data } = $props();

	/**
	 * One card per top bar menu, so the page is grouped the way the bar is and a page added to a
	 * menu shows up here too. Learn's own-progress pages (studied words, stats) mean nothing yet
	 * to a new visitor.
	 */
	interface Group {
		id: ArtId;
		line: string;
		/** The word on the hanging label, with its pinyin. */
		zh: string;
		pinyin: string;
		menu: NavItem;
	}
	const groups: Group[] = [
		{ id: 'learn', line: msg('Words, tones and grammar, topic by topic.'), zh: '学习', pinyin: 'xuéxí', menu: { ...LEARN_MENU, children: LEARN_MENU.children!.slice(0, 4) } },
		{ id: 'read', line: msg('Tap any word to see what it means.'), zh: '阅读', pinyin: 'yuèdú', menu: READ_MENU },
		{ id: 'hsk', line: msg('Find your level, then sit a full paper.'), zh: '考试', pinyin: 'kǎoshì', menu: HSK_MENU },
		{ id: 'anki', line: msg('Ready-made, or from your own words.'), zh: '卡片', pinyin: 'kǎpiàn', menu: ANKI_MENU },
		{ id: 'print', line: msg('Paperback workbooks, and sheets to print.'), zh: '打印', pinyin: 'dǎyìn', menu: PRINT_MENU },
		{ id: 'dictionary', line: msg('Stroke order, word parts and audio.'), zh: '词典', pinyin: 'cídiǎn', menu: DICTIONARY }
	];

	const shots = [
		{ src: 'ankimobile0.PNG', alt: msg('A card front in AnkiMobile: 今天 with its pinyin and audio') },
		{ src: 'ankimobile1.PNG', alt: msg('A card back in AnkiMobile: meaning, character breakdown and examples') },
		{ src: 'ankimobile2.png', alt: msg('Example sentences with audio on a card back in AnkiMobile') }
	];

	/** What a card teaches. */
	const features = [
		{ title: msg('Write it'), text: msg('Stroke order, traced or from memory.'), icon: PenLine, tile: 'bg-level-5' },
		{ title: msg('Hear it'), text: msg('A native recording for every word.'), icon: Volume2, tile: 'bg-level-2' },
		{ title: msg('Read it'), text: msg('Common meaning first, full dictionary behind.'), icon: BookOpen, tile: 'bg-level-1' },
		{ title: msg('Take it apart'), text: msg('Parts and radical for every character.'), icon: Blocks, tile: 'bg-level-3' }
	];

	/** The maker's iPhone apps, a quiet row near the end. */
	const apps = [
		{ name: 'Hanzi Popup', line: msg('Tap any Chinese word on a web page for pinyin and meaning.'), icon: 'hanzi-popup.webp', href: 'https://apps.apple.com/us/app/hanzi-popup/id6739193193' },
		{ name: 'Ink Brush Chinese', line: msg('Learn Chinese inside a story, and write every character.'), icon: 'ink-brush-chinese.webp', href: 'https://apps.apple.com/us/app/ink-brush-chinese/id6819712823' }
	];

	let shelf = $state<HTMLElement>();
	/** Move the book row by about two cards. */
	function slide(dir: 1 | -1) {
		shelf?.scrollBy({ left: dir * 560, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	}

	const CARD = 'rounded-xl bg-surface shadow-object ring-1 ring-line';

	let query = $state('');
	function lookUp(e: SubmitEvent) {
		e.preventDefault();
		const href = searchHref(query, base);
		if (href) goto(href);
	}
</script>

<!-- hero: a river morning behind the headline and the bar. From 768px it is placed so
     that its pagoda, boats and birds never stand behind the text or the buttons. -->
<section class="xhz-scene isolate [--mist:240px] sm:[--mist:300px] max-md:[--art:1000px] max-md:[--from:8%] md:max-lg:[--from:min(-217px,100vw_-_1040px)] lg:[--art:1750px]! -mt-[68px] pt-[68px] sm:-mt-[72px] sm:pt-[72px]" data-shape="river" data-fade="bottom">
	<div class="{PAGE} grid gap-x-10 pt-10 pb-[430px] sm:pt-14 sm:pb-[460px] md:min-h-[790px] md:grid-cols-[1fr_auto] md:pb-0">
		<div class="lg:pt-4">
			<h1 class="m-0 text-[46px] leading-[1.02] font-bold tracking-[-0.045em] text-balance text-ink sm:text-[62px] lg:text-[72px]">
				<T k={'Learn to read and {write} Chinese.'}>
					{#snippet write()}<span class="relative whitespace-nowrap">{tr('write^headline')}<BrushUnderline /></span>{/snippet}
				</T>
			</h1>
			<p class="mt-6 mb-0 max-w-[36ch] text-[18px] font-medium text-ink/85 sm:text-[20px]">
				{tr('Free HSK lessons, stories and Anki decks, with stroke order and native audio.')}
			</p>
			<!-- one row beside the card; on a narrow column Start takes the first row and the other two share the next -->
			<div class="mt-7 flex flex-wrap gap-2.5 max-lg:max-w-[400px]">
				<Button size="lg" href="{base}/learn" class="max-lg:w-full">{tr('Start learning')}<ArrowRight class="size-5" /></Button>
				<Button size="lg" variant="secondary" href="{base}/create" class="max-lg:flex-1 max-lg:px-2!"><Plus class="size-[18px]" />{tr('Create a deck')}</Button>
				<Button size="lg" variant="secondary" href="{base}/hsk#decks" class="max-lg:flex-1 max-lg:px-2!"><Download class="size-[18px]" />{tr('Free Anki deck')}</Button>
			</div>
		</div>
		<div class="hidden pb-28 md:block lg:pe-6"><HeroStudyCard /></div>
	</div>
</section>

<section class="relative -mt-[300px] flow-root overflow-x-clip pb-[230px] sm:pb-[280px]" aria-labelledby="groups-h">
	<div class="xhz-sky absolute inset-0" data-fade="both" aria-hidden="true"></div>
	<!-- the levels, on the river bank: each stop opens its level -->
	<div class="{PAGE} relative mt-[70px] sm:mt-[118px]">
		<div class="rounded-3xl bg-surface p-5 shadow-raised sm:px-9 sm:py-7">
			<div class="mb-3 flex items-baseline justify-between gap-4">
				<h2 class="m-0 text-[20px] font-bold tracking-[-0.02em] text-ink sm:text-[24px]">{tr('Where do you start?')}</h2>
				<a href="{base}/learn/tests/level" class="shrink-0 text-[15px] font-medium text-muted underline underline-offset-4 hover:text-ink">{tr('Find my level')}</a>
			</div>
			<LevelRoute levels={data.levels} />
		</div>
	</div>

	<!-- one card per menu, and the dictionary, hung in the sky -->
	<div class="{PAGE} relative pt-16 sm:pt-20">
		<h2 id="groups-h" class="{SECTION_H2} mx-auto mb-10 max-w-[18ch] text-center text-balance leading-[1.05]! sm:mb-12">{tr('Everything you need to learn Chinese')}</h2>
		<div class="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:pb-12">
			{#each groups as g, n (g.id)}
				<SceneCard zh={g.zh} pinyin={g.pinyin} section={moodOf(g.menu.path)} class={n % 3 === 1 ? 'lg:translate-y-12' : ''}>
					{#snippet art()}<CardArt id={g.id} />{/snippet}
						<h3 class="m-0 text-[25px] font-bold tracking-[-0.03em] text-(--section-ink)">{tr(g.menu.label)}</h3>
						<p class="mt-1 mb-4 text-[15px] text-balance text-muted">{tr(g.line)}</p>
						{#if g.menu.children}
							<!-- equal buttons, two to a row; an odd last one takes the row -->
							<ul class="m-0 mt-auto grid w-full max-w-[340px] list-none grid-cols-2 gap-2 p-0">
								{#each g.menu.children as item (item.path)}
									{@const Icon = NAV_ICONS[item.icon]}
									<li class="last:odd:col-span-2">
										<a
											href={withBase(item.path, base)}
											class="flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 py-1 text-[14px] leading-tight xl:gap-2 xl:text-[15px] font-semibold text-ink no-underline ring-1 ring-line transition-colors hover:bg-(--section) hover:text-white hover:ring-(--section) focus-visible:outline-3 focus-visible:outline-accent"
										>
											<Icon class="size-[17px] shrink-0" />{tr(item.label)}
										</a>
									</li>
								{/each}
							</ul>
						{:else}
							<form onsubmit={lookUp} role="search" class="mt-auto w-full max-w-[340px]">
								<label class="{FIELD} rounded-full! py-1 pe-1 ps-4">
									<Search class="size-[18px] shrink-0" aria-hidden="true" />
									<span class="sr-only">{tr('Search the dictionary')}</span>
									<input bind:value={query} type="search" placeholder={tr('汉字, hanzi, English')} class={FIELD_INPUT} />
									<Button type="submit" size="sm">{tr('Search')}</Button>
								</label>
								<p class="m-0 mt-3 flex justify-center gap-4 text-[15px]">
									{#each ['你好', '学习', 'friend'] as q (q)}
										<a href={searchHref(q, base)} class="font-semibold text-(--section-ink) underline underline-offset-4">{q}</a>
									{/each}
								</p>
							</form>
						{/if}
					{#snippet over()}
					{#if n === 0}<Puff class="-bottom-16 -left-28 w-[180px] max-lg:hidden" />{/if}
					{#if n === 1}<Puff class="top-[150px] -right-16 w-[118px] max-lg:hidden" flip />{/if}
					{#if n === 2}<Puff class="-right-28 -bottom-8 w-[170px] max-lg:hidden" flip />{/if}
					{#if n === 3}<Puff class="top-[168px] -left-16 w-[120px] max-lg:hidden" />{/if}
					{#if n === 5}<Puff class="-right-28 -bottom-16 w-[180px] max-lg:hidden" flip />{/if}
					{/snippet}
				</SceneCard>
			{/each}
		</div>
	</div>
</section>

<div class={PAGE}>
	<!-- stories -->
	<StoryRow title={tr('Stories written by people')} class="-mt-[90px]" />

</div>

<!-- the Anki card, at sunset -->
<section class="xhz-scene -mt-6 [--mist-b:300px] [--mist:260px]" data-shape="river" data-mood="sunset" data-fade="both" aria-labelledby="shots-h">
	<div class="{PAGE} grid gap-8 pt-[190px] pb-[230px] sm:pt-[220px] sm:pb-[260px] lg:grid-cols-[1fr_1.5fr] lg:gap-14">
		<div>
			<h2 id="shots-h" class="{SECTION_H2} m-0 leading-[1.02]!">{tr('Inside every Anki card')}</h2>
			<div class="mt-7 rounded-2xl bg-surface p-5 shadow-raised sm:p-6">
				<ul class="m-0 mb-6 grid list-none gap-4 p-0">
					{#each features as f (f.title)}
						<li class="flex items-center gap-4">
							<span class="grid size-12 shrink-0 place-items-center rounded-xl text-white {f.tile}"><f.icon class="size-6" /></span>
							<span class="leading-snug"><b class="block text-[17px] font-bold text-ink">{tr(f.title)}</b><span class="text-[15px] text-muted">{tr(f.text)}</span></span>
						</li>
					{/each}
				</ul>
				<Button href="{base}/hsk#decks" class="w-full"><Download class="size-[18px]" />{tr('Get a free HSK deck')}</Button>
			</div>
		</div>
		<div class="flex items-start gap-3 sm:gap-5">
			{#each shots as s, n (s.src)}
				<img src="{base}/img/{s.src}" alt={tr(s.alt)} loading="lazy" width="1290" height="2796" class="block h-auto min-w-0 flex-1 rounded-2xl shadow-raised ring-4 ring-surface sm:rounded-3xl {n === 1 ? 'lg:mt-10' : ''}" />
			{/each}
		</div>
	</div>
</section>

<!-- the end of the day: books in the last light, Premium at night -->
<div class="relative isolate">
<div class={PAGE}>
	<!-- books -->
	{#if books.length}
		<section class="-mt-[60px]" aria-labelledby="books-h">
			<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
				<h2 id="books-h" class="{SECTION_H2} m-0">{tr('Books')}</h2>
				<div class="flex items-center gap-2">
					<a
						href="{base}/books"
						class="me-2 inline-flex items-center gap-0.5 text-[15px] font-semibold text-ink underline-offset-4 hover:underline"
						>{tr('All books')}<ChevronRight class="size-4" /></a
					>
					<button type="button" class="{ICON_BUTTON} max-sm:hidden" aria-label={tr('Earlier books')} onclick={() => slide(-1)}
						><ChevronLeft class="size-5" /></button
					>
					<button type="button" class="{ICON_BUTTON} max-sm:hidden" aria-label={tr('More books')} onclick={() => slide(1)}
						><ChevronRight class="size-5" /></button
					>
				</div>
			</div>
			<div
				bind:this={shelf}
				class="-mx-4 -mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pt-3 pb-5 [scrollbar-width:none] sm:-mx-7 sm:scroll-px-7 sm:gap-4 sm:px-7 [&::-webkit-scrollbar]:hidden"
			>
				{#each books as b (b.id)}
					<BookCard book={b} class="w-[72%] shrink-0 snap-start sm:w-[264px]" />
				{/each}
			</div>
		</section>
	{/if}

	<!-- the maker's iPhone apps: a quiet row, not a pitch -->
	<section class="mt-14 sm:mt-[72px]" aria-labelledby="apps-h">
		<h2 id="apps-h" class="m-0 mb-3 text-[15px] font-semibold text-ink">{tr('Also from us, on iPhone and iPad')}</h2>
		<div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
			{#each apps as a (a.name)}
				<a
					href={a.href}
					target="_blank"
					rel="noopener noreferrer"
					class="xhz-lift group flex items-center gap-4 rounded-xl bg-surface p-3.5 pe-5 no-underline shadow-object ring-1 ring-line focus-visible:outline-3 focus-visible:outline-accent"
				>
					<img src="{base}/img/apps/{a.icon}" alt="" width="56" height="56" class="size-14 shrink-0 rounded-[14px] ring-1 ring-line" />
					<span class="min-w-0 flex-1">
						<span class="block text-base font-semibold text-ink">{a.name}</span>
						<span class="block text-[14px] leading-snug text-muted">{tr(a.line)}</span>
					</span>
					<span class="hidden shrink-0 items-center gap-1 text-sm font-semibold text-ink group-hover:underline sm:inline-flex"
						>App Store<ArrowUpRight class="size-4" /></span
					>
				</a>
			{/each}
		</div>
	</section>
</div>

<!-- premium, at night -->
<section class="relative text-white" aria-labelledby="premium-h">
	<div class="xhz-evening absolute inset-x-0 -top-[760px] bottom-0 -z-10" aria-hidden="true"></div>
	<div class="{PAGE} grid items-center gap-10 pt-[210px] pb-6 sm:pt-[230px] md:grid-cols-[1fr_1.15fr]">
		<div>
			<span class="inline-flex items-center gap-2 rounded-full bg-gold px-3.5 py-1 text-sm font-bold text-on-gold"><Sparkles class="size-4" aria-hidden="true" />{tr('Premium')}</span>
			<h2 id="premium-h" class="mt-4 mb-0 text-[32px] leading-[1.05] font-bold tracking-[-0.035em] text-balance text-white sm:text-[42px]">
				{tr('Separate writing cards, a dictionary inside every card')}
			</h2>
			<ul class="my-7 grid list-none gap-3 p-0">
				{#each [tr('Recognition and Writing cards for each word'), tr('Sentence audio for every example'), tr('Show or hide any field from a sidebar')] as line (line)}
					<li class="flex items-center gap-3 text-[17px] text-white">
						<Check class="size-5 shrink-0 text-gold" aria-hidden="true" />{line}
					</li>
				{/each}
			</ul>
			<Button variant="premium" size="lg" href="{base}/shop"><Sparkles class="size-[18px]" />{tr('See Premium')}</Button>
		</div>
		<img
			src="{base}/img/shop/hsk-word-decks.jpg"
			alt={tr('The premium HSK card: hanzi beside its readings, meaning, breakdown and example sentences')}
			loading="lazy"
			class="block h-auto w-full rounded-2xl shadow-raised ring-4 ring-white/15"
		/>
	</div>
	<div class="xhz-scene h-[210px] sm:h-[280px] sm:[--art:2150px]" data-mood="night" data-sky="none" aria-hidden="true"></div>
</section>
</div>
