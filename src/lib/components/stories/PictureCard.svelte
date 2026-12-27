<!-- A picture story: the artist's picture, then its title. `big` is the lead story. -->
<script lang="ts">
	import { base } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import Headphones from '@lucide/svelte/icons/headphones';
	import { coverOf, levelName, minutes, type StoryCard } from '$lib/stories';
	import { FOCUS, levelChip } from '$lib/ui/styles';
	import NoAiChip from './NoAiChip.svelte';
	import { tr } from '$lib/tr';

	let { story, known, done = false, big = false }: { story: StoryCard; known: number | null; done?: boolean; big?: boolean } = $props();
	/** A figure standing on white is shown whole: cropped, it lost its head. */
	const whole = $derived(!!story.cover && story.cover[0] / story.cover[1] < 0.75);
</script>

<a href="{base}/stories/{story.id}" class="{FOCUS} group flex h-full flex-col rounded-xl text-ink no-underline">
	<span class="relative block overflow-hidden rounded-xl bg-white ring-1 ring-black/5 transition-shadow duration-300 ring-inset group-hover:shadow-raised {big ? 'aspect-square lg:aspect-auto lg:min-h-0 lg:flex-1' : 'aspect-square'}">
		<img src={coverOf(base, story)} alt="" loading="lazy" class="absolute inset-0 size-full {whole ? 'object-contain p-4' : 'object-cover'} transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
		<NoAiChip ai={story.ai} class="absolute top-3 start-3 shadow-sm" />
		{#if done}<span class="absolute top-3 end-3 grid size-7 place-items-center rounded-full bg-ok text-white shadow-sm" title={tr('Read^done')}><Check class="size-4" strokeWidth={3} /><span class="sr-only">{tr('Read^done')}</span></span>{/if}
	</span>
	<span class="mt-3 block px-1">
		<span class="line-clamp-2 font-zh leading-tight font-bold {big ? 'text-[26px] sm:text-[32px]' : 'text-[19px]'}" lang="zh-Hans">{story.title}</span>
		<span class="mt-0.5 line-clamp-1 text-muted {big ? 'text-[17px]' : 'text-[14.5px]'}" lang="en">{story.en}</span>
		<span class="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-medium text-muted tabular-nums">
			<span class="rounded-full px-2 py-0.5 text-[12px] font-semibold {levelChip(levelName(story.level), false)}">HSK {levelName(story.level)}</span>
			<span class="inline-flex items-center gap-1"><Headphones class="size-3.5" aria-label={tr('Read aloud')} />{tr('{minutes} min', { minutes: minutes(story) })}</span>
			{#if known !== null}<span>{tr('{known}% known', { known })}</span>{/if}
		</span>
	</span>
</a>
