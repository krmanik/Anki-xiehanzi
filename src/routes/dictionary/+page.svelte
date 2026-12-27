<script lang="ts">
	/**
	 * The dictionary — search by hanzi, pinyin or English, and read everything
	 * the project knows about the result: readings and senses, the characters it
	 * is written with, how each of those is written and built, where the glyph
	 * came from, what else uses it, and the word in real sentences.
	 *
	 * Search runs against cedict.db (10 MB zipped), the same database the deck
	 * creator uses. It is fetched once per session, in the background, from the
	 * moment the page opens — so unlike `/hsk` and `/radicals`, this page does
	 * pull the big database, because a dictionary that only knows a word list is
	 * not a dictionary.
	 */
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import WordEntry from '$lib/components/dict/WordEntry.svelte';
	import Meaning from '$lib/components/Meaning.svelte';
	import { loadCedict, searchDictionary } from '$lib/dict/cedict';
	import { autoPick, levelLabels, queryKind, selectOnSearch, type SearchHit } from '$lib/dictionary';
	import { colorizeHanzi } from '$lib/tone';
	import { setPendingWords } from '$lib/hskHandoff';
	import { BAG_KEY } from '$lib/myWords';
	import { buttonClass, chipClass, FIELD, PAGE, PageHeader } from '$lib/ui';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import Plus from '@lucide/svelte/icons/plus';
	import Check from '@lucide/svelte/icons/check';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Layers from '@lucide/svelte/icons/layers';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { path, progress } from '$lib/learn/store.svelte';
	import { dayKey, wordOfTheDay } from '$lib/learn/progress';
	import { playHskWord } from '$lib/hskAudio';

	const RECENT_KEY = 'xiehanzi:dict-recent';

	const EXAMPLES = ['好', '分', '爱', 'nihao', 'xue2', 'water', 'to love'];

	let query = $state('');
	let hits = $state<SearchHit[]>([]);
	let selected = $state<string | null>(null);
	/** The query `selected` was picked under; a different query replaces it. */
	let selectedFor: string | null = null;
	/**
	 * Below lg there is room for one of the two. A word the reader named — by
	 * link or exact hanzi — is the entry; anything to choose from is
	 * the list.
	 */
	let view = $state<'list' | 'entry'>('list');
	let searching = $state(false);
	let ready = $state(false);
	let loadError = $state('');
	let recent = $state<string[]>([]);
	let bag = $state<string[]>([]);

	const kind = $derived(queryKind(query));
	const KIND_LABELS: Record<string, string> = {
		hanzi: 'hanzi',
		pinyin: 'pinyin',
		english: 'english',
		both: 'pinyin + english'
	};
	const kindLabel = $derived(KIND_LABELS[kind] ?? '');

	function readList(key: string): string[] {
		try {
			const raw = localStorage.getItem(key);
			const parsed = raw ? JSON.parse(raw) : [];
			return Array.isArray(parsed) ? parsed.map(String) : [];
		} catch {
			return [];
		}
	}

	function writeList(key: string, value: string[]): void {
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch {
			/* storage disabled — the list simply does not persist */
		}
	}

	// Restore + load exactly once. Not an `$effect`: the effect would read
	// `page.url`, which this page rewrites on every keystroke, and re-run the
	// search each time it did.
	onMount(() => {
		// The Learn path (120 KB): the Learn button and the word of the day.
		progress.load();
		void path.ensure();
		recent = readList(RECENT_KEY);
		bag = readList(BAG_KEY);
		const initial = page.url.searchParams.get('q') ?? '';
		const word = page.url.searchParams.get('w');
		if (initial) query = initial;
		// A link to `?q=学生` names its word: that word is the answer, and it is
		// shown now, not after the database has been searched.
		const named = word ?? (queryKind(initial) === 'hanzi' ? initial.trim() : null);
		if (named) {
			selected = named;
			selectedFor = initial;
			view = 'entry';
		}
		loadCedict()
			.then(() => {
				ready = true;
				if (query)
					void run(query).then(() => {
						if (named && selected === named) remember(named);
					});
			})
			.catch((e) => (loadError = e instanceof Error ? e.message : String(e)));
	});

	let timer: ReturnType<typeof setTimeout> | null = null;
	let latest = 0;

	async function run(q: string): Promise<void> {
		const token = ++latest;
		if (!q.trim()) {
			hits = [];
			searching = false;
			view = 'list';
			return;
		}
		searching = true;
		try {
			const found = await searchDictionary(q, 60);
			if (token === latest) {
				hits = found;
				// 你好 typed → 你好 open, no "Pick a result" in between; a new
				// query never leaves the last query's word on screen.
				const next = selectOnSearch(q, found, { word: selected, query: selectedFor });
				if (selectedFor !== q || next !== selected) view = autoPick(q, found) ? 'entry' : 'list';
				selectedFor = q;
				if (next !== selected) {
					selected = next;
					syncUrl(q, next);
				}
			}
		} finally {
			if (token === latest) searching = false;
		}
	}

	function onInput(value: string): void {
		query = value;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => ready && void run(value), 180);
		syncUrl(value, selected);
	}

	function syncUrl(q: string, word: string | null): void {
		const params = new URLSearchParams();
		if (q.trim()) params.set('q', q.trim());
		if (word) params.set('w', word);
		const search = params.toString();
		void goto(`${base}/dictionary${search ? `?${search}` : ''}`, {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	}

	function remember(word: string): void {
		recent = [word, ...recent.filter((w) => w !== word)].slice(0, 12);
		writeList(RECENT_KEY, recent);
	}

	function showList(): void {
		view = 'list';
		window.scrollTo?.({ top: 0 });
	}

	async function open(word: string): Promise<void> {
		selected = word;
		selectedFor = query;
		view = 'entry';
		remember(word);
		syncUrl(query, word);
		// After the phone layout has swapped the list for the entry;
		// `scrollIntoView` is missing in jsdom and old webviews.
		await tick();
		const entry = document.getElementById('entry');
		entry?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	}

	function search(value: string): void {
		onInput(value);
		void run(value);
	}

	function toggleBag(word: string): void {
		bag = bag.includes(word) ? bag.filter((w) => w !== word) : [...bag, word];
		writeList(BAG_KEY, bag);
	}

	/** Hand the bag to the deck creator through the sessionStorage bridge. */
	function makeDeck(): void {
		if (!bag.length) return;
		setPendingWords({
			label: `Dictionary · ${bag.length} word${bag.length === 1 ? '' : 's'}`,
			words: bag,
			options: { audio: true, examples: true },
			then: 'export'
		});
		void goto(`${base}/create`);
	}

	const entryOnly = $derived(view === 'entry' && selected !== null);

	/** Today's word, from the Learn path: the same one all day for everyone. */
	const daily = $derived(path.chapters ? wordOfTheDay(path.chapters.flatMap((c) => c.topics.flatMap((t) => t.words)), dayKey(new Date())) : undefined);
	/** Whether a word is on the Learn path, and whether it is in the reviews already. */
	const onPath = (w: string) => !!path.chapters && !!path.word(w);
	const learning = (w: string) => !!progress.data.cards[w]?.b;

	const chip = 'rounded-full bg-sunk px-2.5 py-0.5 text-xs font-semibold text-muted';
</script>

<div class={PAGE}>
	<div class={entryOnly ? 'max-lg:sr-only' : ''}>
		<PageHeader title="Dictionary" subtitle="Hanzi, pinyin or English. Tap a character to see how it is written." />
	</div>

	<!-- Search -->
	<div class="sticky top-[76px] z-20 sm:top-[84px] rounded-[20px] bg-surface/90 p-2.5 shadow-raised backdrop-blur-md sm:rounded-[24px] sm:p-3">
		<div class="{FIELD} min-h-14 ring-transparent">
			<Search size={18} class="shrink-0 text-muted" />
			<input
				value={query}
				oninput={(e) => onInput(e.currentTarget.value)}
				placeholder="好 · nihao · to love"
				aria-label="Search the dictionary"
				class="w-full border-0 bg-transparent p-0 text-lg text-ink outline-none placeholder:text-muted focus:ring-0"
			/>
			{#if kindLabel}
				<span class="{chip} shrink-0">{kindLabel}</span>
			{/if}
			{#if query}
				<button
					type="button"
					onclick={() => search('')}
					aria-label="Clear search"
					class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted transition hover:bg-sunk hover:text-ink"
				>
					<X size={16} />
				</button>
			{/if}
		</div>

		<div class="mt-2 flex flex-wrap items-center gap-2 not-has-[*]:hidden">
			{#if entryOnly && (hits.length > 1 || !query)}
				<button
					type="button"
					onclick={showList}
					class="-ml-1 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-1 text-sm font-semibold text-muted hover:text-ink lg:hidden"
				>
					<ArrowLeft size={15} />
					{query ? `${hits.length} results` : 'Search'}
				</button>
			{/if}
			{#if !ready && !loadError}
				<span class="text-xs text-muted">Loading the full dictionary (10 MB, once)…</span>
			{:else if loadError}
				<span class="text-xs text-err-ink">Dictionary failed to load: {loadError}</span>
			{:else if searching}
				<span class="text-xs text-muted">Searching…</span>
			{:else if query && hits.length}
				<span class="text-xs text-muted {entryOnly ? 'max-lg:hidden' : ''}">{hits.length} result{hits.length === 1 ? '' : 's'}</span>
			{/if}
			{#if bag.length}
				<button type="button" onclick={makeDeck} class="{buttonClass('primary', 'sm')} ml-auto">
					<Layers class="size-4" /> Make a deck ({bag.length})
				</button>
			{/if}
		</div>
	</div>

	<div class="mt-4 grid grid-cols-1 gap-6 {entryOnly ? 'max-lg:mt-1' : ''} lg:grid-cols-[320px_1fr]">
		<!-- Results -->
		<aside class="{entryOnly ? 'max-lg:hidden' : ''} lg:sticky lg:top-[180px] lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto">
			{#if hits.length}
				<ul class="m-0 grid list-none gap-0.5 rounded-tile bg-surface p-2 shadow-object">
					{#each hits as hit (hit.simplified + hit.syllables)}
						{@const levels = levelLabels(hit.level)}
						<li class="flex items-stretch gap-1">
							<button
								type="button"
								onclick={() => open(hit.simplified)}
								class="flex-1 cursor-pointer rounded-[18px] border-0 bg-transparent px-3 py-2.5 text-left transition-colors
								{selected === hit.simplified ? 'bg-sunk!' : 'hover:bg-sunk'}"
							>
								<span class="flex items-baseline gap-2">
									<!-- Tone colours on the list too, not only inside an entry: the
									     colour is half of what a learner recognizes a word by. -->
									<span class="font-zh text-[22px] font-semibold" lang="zh-Hans">
										{#each colorizeHanzi(hit.simplified, hit.syllables) as part, i (i)}<span
												class="tone{part.tone}">{part.ch}</span
											>{/each}
									</span>
									<span class="text-[13px] text-muted">{hit.pinyin}</span>
									{#each levels.slice(0, 1) as lvl (lvl)}
										<span class="rounded-full bg-sunk px-2 py-0.5 text-xs font-semibold text-ink">
											{lvl}
										</span>
									{/each}
								</span>
								<span class="mt-0.5 line-clamp-2 block text-sm text-muted"><Meaning word={hit.simplified} english={hit.meaning} /></span>
							</button>
							<button
								type="button"
								onclick={() => toggleBag(hit.simplified)}
								aria-label={bag.includes(hit.simplified)
									? `Remove ${hit.simplified} from the deck list`
									: `Add ${hit.simplified} to the deck list`}
								title={bag.includes(hit.simplified) ? 'In your deck list' : 'Add to deck'}
								class="shrink-0 cursor-pointer rounded-[18px] border-0 bg-transparent px-2.5 text-muted transition hover:bg-sunk hover:text-ink"
							>
								{#if bag.includes(hit.simplified)}
									<Check size={15} class="text-ok-ink" />
								{:else}
									<Plus size={15} />
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			{:else if query && ready && !searching}
				<p class="text-sm text-muted">
					Nothing matched “{query}”. Try pinyin without tones, or a single character.
				</p>
			{:else if !query}
				<div class="grid gap-5">
					<div>
						<h2 class="text-[13px] text-muted font-semibold">
							Try
						</h2>
						<div class="mt-2 flex flex-wrap gap-1.5">
							{#each EXAMPLES as ex (ex)}
								<button
									type="button"
									onclick={() => search(ex)}
									class={chipClass(false)}
								>
									{ex}
								</button>
							{/each}
						</div>
					</div>

					{#if recent.length}
						<div>
							<h2 class="text-[13px] text-muted font-semibold">
								Recent
							</h2>
							<div class="mt-2 flex flex-wrap gap-1.5">
								{#each recent as word (word)}
									<button
										type="button"
										onclick={() => open(word)}
										class="{chipClass(false)} font-zh text-base font-medium text-ink"
										lang="zh-Hans"
									>
										{word}
									</button>
								{/each}
							</div>
						</div>
					{/if}
				</div>
			{/if}
		</aside>

		<!-- Entry -->
		<section id="entry" class="min-w-0 scroll-mt-[190px] {!entryOnly && (hits.length || selected) ? 'max-lg:hidden' : ''}">
			{#if selected}
				{@const inBag = bag.includes(selected)}
				{#key selected}
					<WordEntry word={selected} onOpenWord={open}>
						{#snippet actions()}
							<button
								type="button"
								aria-pressed={inBag}
								onclick={() => toggleBag(selected!)}
								class={buttonClass(inBag ? 'soft' : 'secondary')}
							>
								{#if inBag}<Check class="size-4" /> In your deck list{:else}<Plus class="size-4" /> Add to deck{/if}
							</button>
							{#if onPath(selected!)}
								{#if learning(selected!)}
									<a href="{base}/learn" class={buttonClass('soft')} title="It comes up in your Learn reviews"><Check class="size-4" /> In Learn</a>
								{:else}
									<button type="button" onclick={() => progress.addWord(selected!)} class={buttonClass('secondary')} title="Add it to today's Learn reviews">
										<GraduationCap class="size-4" /> Learn it
									</button>
								{/if}
							{/if}
						{/snippet}
					</WordEntry>
				{/key}
			{:else if hits.length}
				<p class="text-sm text-muted">Pick a result to see the full entry.</p>
			{:else}
				<div class="overflow-hidden rounded-tile bg-surface shadow-object">
					{#if daily}
						<div class="grid items-stretch sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
							<button type="button" onclick={() => open(daily.s)} class="xhz-tint grid cursor-pointer place-items-center border-0 px-5 py-9" aria-label="Open {daily.s}">
								<span class="rounded-2xl bg-surface px-7 py-6 font-zh leading-none font-bold shadow-raised {daily.s.length > 2 ? 'text-[44px] sm:text-[56px]' : 'text-[72px] sm:text-[88px]'}" lang="zh-Hans">
									{#each colorizeHanzi(daily.s, daily.p) as part, i (i)}<span class="tone{part.tone}">{part.ch}</span>{/each}
								</span>
							</button>
							<div class="min-w-0 self-center p-6 sm:p-8">
								<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Word of the day · HSK {daily.level}</div>
								<div class="mt-2 flex items-center gap-2 text-[24px] font-semibold text-ink">
									{daily.y}
									<button type="button" onclick={() => playHskWord(daily.s, daily.p)} class="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-sunk text-ink hover:bg-line" aria-label="Play {daily.s}"><Volume2 class="size-4" /></button>
								</div>
								<p class="mt-1 mb-4 text-[16px] text-muted"><Meaning word={daily.s} level={daily.level} pinyin={daily.p} english={daily.m} /></p>
								<div class="flex flex-wrap gap-2">
									<button type="button" onclick={() => open(daily.s)} class={buttonClass('primary', 'sm')}>Open entry</button>
									{#if learning(daily.s)}
										<span class={buttonClass('soft', 'sm')}><Check class="size-4" /> In Learn</span>
									{:else}
										<button type="button" onclick={() => progress.addWord(daily.s)} class={buttonClass('secondary', 'sm')}><GraduationCap class="size-4" /> Learn it</button>
									{/if}
								</div>
							</div>
						</div>
					{/if}
					<div class="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line/70 bg-sunk/40 px-6 py-4 text-[14px] sm:px-9">
						<a href="{base}/hsk" class="font-semibold text-ink no-underline hover:underline">HSK word lists →</a>
						<a href="{base}/radicals" class="font-semibold text-ink no-underline hover:underline">214 radicals →</a>
						<a href="{base}/create" class="font-semibold text-ink no-underline hover:underline">Make a deck from your words →</a>
					</div>
				</div>
			{/if}
		</section>
	</div>
</div>
