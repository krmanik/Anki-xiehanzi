<!-- For one level: a question from its test to try, and what on this site prepares for it. -->
<script lang="ts">
	import { base } from '$app/paths';
	import BookA from '@lucide/svelte/icons/book-a';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Download from '@lucide/svelte/icons/download';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Puzzle from '@lucide/svelte/icons/puzzle';
	import type { ComponentProps } from 'svelte';
	import { LEVEL_PAPERS } from '$lib/learn/hskTest';
	import { FOCUS, levelChip } from '$lib/ui/styles';
	import TryQuestion from './TryQuestion.svelte';

	interface Props {
		level: string;
		onpick: (level: string) => void;
		sample: ComponentProps<typeof TryQuestion>['sample'];
		prepare: { words: number; topics: number; grammar: number };
	}
	let { level, onpick, sample, prepare }: Props = $props();
	const name = $derived(`HSK ${level.replace('-', '–')}`);
	const words = $derived(prepare.words.toLocaleString('en'));

	/** The colour field behind each link's picture, and its paler disc. */
	const WELLS = [
		['#74dabd', '#90e3cb'],
		['#b9a6f5', '#c8b9f8'],
		['#7cc6f6', '#97d2f9'],
		['#f7a27c', '#f9b495']
	];
	/** `cover` stands in for the icon. */
	const links = $derived<{ title: string; line: string; href: string; icon?: typeof BookA; cover?: string }[]>(
		prepare.topics
			? [
					{ title: 'Learn the words', line: `${words} words in topics`, href: `/learn/${level}`, icon: GraduationCap },
					{ title: 'Learn the grammar', line: `${prepare.grammar} grammar points`, href: `/learn/grammar?level=${level}`, icon: Puzzle },
					{ title: 'Get the Anki deck', line: 'Free, with audio', href: '/hsk#decks', icon: Download },
					{ title: 'Write by hand', line: `${name} workbook`, href: `/books/hsk${level}-workbook`, cover: `/img/books/hsk${level}-workbook.jpg` }
				]
			: [
					{ title: 'See the words', line: `${words} words`, href: `/hsk/new/${level}`, icon: GraduationCap },
					{ title: 'Get the Anki deck', line: 'Free, with audio', href: '/hsk#decks', icon: Download },
					{ title: 'Read real texts', line: 'Books, news, subtitles', href: '/tools/reader', icon: BookOpen },
					{ title: 'Look up a word', line: 'Meaning and strokes', href: '/dictionary', icon: BookA }
				]
	);
</script>

<section aria-labelledby="prep">
	<div class="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
		<h2 id="prep" data-level={level} class="m-0 text-[28px] leading-tight font-bold tracking-[-0.03em] text-(--section-ink) sm:text-[36px]">Get ready for {name}</h2>
		<div class="grid grid-cols-7 gap-1.5 max-sm:w-full" role="group" aria-label="Level">
			{#each LEVEL_PAPERS as l (l.level)}
				<button type="button" aria-label="HSK {l.level}" aria-pressed={l.level === level} onclick={() => onpick(l.level)} class="{FOCUS} min-h-11 min-w-11 cursor-pointer rounded-lg border-0 px-1 text-[16px] font-bold whitespace-nowrap tabular-nums transition-colors {l.level === level ? levelChip(l.level) : 'bg-surface text-ink ring-1 ring-line hover:ring-edge'}">{l.level.replace('-', '–')}</button>
			{/each}
		</div>
	</div>

	{#key level}<TryQuestion {level} {sample} />{/key}

	<div class="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6" data-level={level}>
		{#each links as l, i (l.title)}
			<a href="{base}{l.href}" class="{FOCUS} xhz-lift flex flex-col overflow-hidden rounded-2xl bg-surface text-center no-underline shadow-[0_18px_34px_-16px_rgb(20_60_110/0.42)]">
				<span class="xhz-field grid h-28 place-items-center sm:h-32" style="--field: {WELLS[i][0]}; --field-disc: {WELLS[i][1]}; --disc: 50% 60%">
					{#if l.cover}<img src="{base}{l.cover}" alt="" class="h-20 w-auto rounded-[5px] shadow-raised sm:h-24" />
					{:else}{@const Icon = l.icon!}<Icon class="size-11 sm:size-13" strokeWidth={1.7} />{/if}
				</span>
				<span class="px-3 pt-4 pb-5"><span class="block text-[17px] leading-snug font-bold text-(--section-ink) sm:text-[19px]">{l.title}</span><span class="mt-0.5 block text-[14px] leading-snug text-muted sm:text-[15px]">{l.line}</span></span>
			</a>
		{/each}
	</div>
</section>
