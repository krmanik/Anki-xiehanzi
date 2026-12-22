<!-- The story library: picture stories read aloud by a person, and Chinese classics. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import LevelSelect from '$lib/components/reader/LevelSelect.svelte';
	import ClassicCard from '$lib/components/stories/ClassicCard.svelte';
	import NoAiChip from '$lib/components/stories/NoAiChip.svelte';
	import PictureCard from '$lib/components/stories/PictureCard.svelte';
	import { prefs } from '$lib/reader/prefs.svelte';
	import { coverOf, knownShare, levelName, loadLibrary, loadProgress, nextStory, storyFile, type Library, type Progress, type StoryCard } from '$lib/stories';
	import { buttonClass, FOCUS, learnChipClass, PAGE, SECTION_H2 } from '$lib/ui';

	let { data } = $props();
	let full = $state.raw<Library>();
	const library = $derived(full ?? data.library);
	let read = $state.raw<Progress>({});
	let level = $state<number | null>(null);

	onMount(() => {
		prefs.load();
		read = loadProgress();
		// Without the word lists the page still works; it only cannot say "you know 80%".
		loadLibrary(base).then((l) => (full = l), () => {});
	});

	const stories = $derived(library.stories);
	const levels = $derived([...new Set(stories.map((s) => s.level))]);
	const shown = $derived(level === null ? stories : stories.filter((s) => s.level === level));
	const pictures = $derived(shown.filter((s) => s.kind === 'picture'));
	const classics = $derived(shown.filter((s) => s.kind === 'classic'));
	const next = $derived(nextStory(stories, read));
	const begun = $derived(!!next && !!read[next.id] && !read[next.id].done);
	/** Only once the learner has said what they know: before that every story would say 0%. */
	const known = (s: StoryCard) => (prefs.level > 0 && s.words.length ? knownShare(s.words, (word, l) => prefs.knows({ word, level: l, partsLevel: null })) : null);

	/** The fan of covers beside the heading. */
	const FAN = ['0337', '0243', '0095', '0072'];
	const fan = $derived(FAN.map((id) => stories.find((s) => s.id === id)).filter((s): s is StoryCard => !!s));
	const TILT = ['-rotate-8 translate-y-6', '-rotate-2 -translate-y-1', 'rotate-3 translate-y-2', 'rotate-9 translate-y-9'];
</script>

<div class="{PAGE} pt-5 pb-20 sm:pt-7">
	<section class="relative isolate overflow-hidden rounded-[28px] bg-[#e9e4d8] text-[#1f1b14] sm:rounded-[36px] dark:bg-[#26231d] dark:text-[#f4efe4]">
		<img src={storyFile(base, 'hero.webp')} alt="" class="absolute inset-0 -z-20 size-full object-cover object-[50%_30%] dark:brightness-[0.42]" />
		<span aria-hidden="true" class="absolute inset-0 -z-10 bg-linear-to-r from-[#efebe0] via-[#efebe0]/80 to-[#efebe0]/10 max-lg:bg-linear-to-b dark:from-[#1e1b16] dark:via-[#1e1b16]/75 dark:to-transparent"></span>
		<div class="grid items-center gap-x-10 gap-y-12 px-5 py-10 sm:px-10 sm:py-14 lg:min-h-[480px] lg:grid-cols-[minmax(0,1fr)_auto] lg:px-14">
			<div>
				<NoAiChip />
				<h1 class="mt-4 mb-0 text-[44px] leading-[0.98] font-bold tracking-[-0.045em] text-balance sm:text-[60px]">Stories written by&nbsp;people</h1>
				<p class="mt-5 mb-8 max-w-[34ch] text-[17px] opacity-80 sm:text-[19px]">Hear a real voice, tap any word, check the English.</p>
				<div class="flex flex-wrap gap-3">
					<a href="{base}/stories/{next?.id ?? '0001'}" class="{buttonClass('primary', 'lg')} max-w-full"><span class="truncate">{begun ? 'Go on with' : 'Read'} <span class="font-zh" lang="zh-Hans">{next?.title ?? '一个很高的人'}</span></span><ArrowRight class="size-5 shrink-0" /></a>
					<a href="{base}/tools/reader" class={buttonClass('secondary', 'lg')}><FolderOpen class="size-[18px]" />Open my own book</a>
				</div>
			</div>
			<div class="flex justify-center px-2 pb-6 sm:pb-8 lg:pr-2">
				{#each FAN as id, i (id)}
					{@const s = fan.find((x) => x.id === id)}
					<a href="{base}/stories/{id}" aria-label={s?.en ?? 'A story'} class="{FOCUS} relative block w-[27%] max-w-[176px] rounded-[18px] bg-white p-1.5 shadow-raised transition-transform duration-300 ease-spring hover:z-10 hover:scale-[1.07] hover:rotate-0 lg:w-[168px] {i ? '-ml-5 lg:-ml-9' : ''} {TILT[i]}">
						<img src={coverOf(base, { id, kind: 'picture' })} alt="" class="block aspect-[3/4] w-full rounded-[13px] object-cover" />
					</a>
				{/each}
			</div>
		</div>
	</section>

	<div class="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
		<div class="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label="Level">
			<button type="button" class="{learnChipClass(level === null)} shrink-0" aria-pressed={level === null} onclick={() => (level = null)}>All <span class="font-medium tabular-nums opacity-70">{stories.length}</span></button>
			{#each levels as l (l)}<button type="button" class="{learnChipClass(level === l)} shrink-0" aria-pressed={level === l} onclick={() => (level = l)}>HSK {levelName(l)} <span class="font-medium tabular-nums opacity-70">{stories.filter((s) => s.level === l).length}</span></button>{/each}
		</div>
		<div class="flex items-center gap-2 text-sm text-muted">I know <LevelSelect /></div>
	</div>

	{#if pictures.length}
		<section class="mt-9 sm:mt-12" aria-labelledby="pictures-h">
			<h2 id="pictures-h" class="{SECTION_H2} mb-6">Picture stories</h2>
			<ul class="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-8 p-0 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
				{#each pictures as s, i (s.id)}
					{@const big = i === 0 && pictures.length > 4}
					<li class={big ? 'col-span-2 lg:row-span-2' : ''}><PictureCard story={s} known={known(s)} done={!!read[s.id]?.done} {big} /></li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if classics.length}
		<section class="mt-14 sm:mt-20" aria-labelledby="classics-h">
			<h2 id="classics-h" class="{SECTION_H2} mb-6">Chinese classics</h2>
			<ul class="m-0 grid list-none grid-cols-2 gap-x-5 gap-y-9 p-0 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-5">
				{#each classics as s (s.id)}<li><ClassicCard story={s} known={known(s)} done={!!read[s.id]?.done} /></li>{/each}
			</ul>
		</section>
	{/if}
	<p class="mt-14 mb-0 text-[13.5px] text-muted">Every story names its author, source and licence. Painting above: <a class="text-ink underline underline-offset-3" href={library.hero.url} target="_blank" rel="noopener noreferrer">{library.hero.title}</a>, {library.hero.artist}, {library.hero.date}, {library.hero.museum}, {library.hero.licence}.</p>
</div>
