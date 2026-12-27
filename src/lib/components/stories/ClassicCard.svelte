<!-- A classic: an old painting, with the title down a paper slip as on a thread-bound book. -->
<script lang="ts">
	import { base } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import { coverOf, levelName, minutes, type StoryCard } from '$lib/stories';
	import { FOCUS, levelChip } from '$lib/ui/styles';
	import NoAiChip from './NoAiChip.svelte';
	import { tr } from '$lib/tr';

	let { story, known, done = false }: { story: StoryCard; known: number | null; done?: boolean } = $props();
</script>

<a href="{base}/stories/{story.id}" class="{FOCUS} group block rounded-lg text-ink no-underline">
	<span class="relative block aspect-[3/4] overflow-hidden rounded-[4px_12px_12px_4px] shadow-object transition-[transform,box-shadow] duration-300 ease-spring group-hover:-translate-y-1.5 group-hover:shadow-raised">
		<img src={coverOf(base, story)} alt="" loading="lazy" class="absolute inset-0 size-full object-cover" />
		<span class="absolute top-[6%] end-[8%] flex max-h-[80%] justify-center overflow-hidden rounded-[2px] bg-[#fbf6e9] px-[0.32em] py-[0.55em] font-['Songti_SC','STSong','Noto_Serif_CJK_SC','SimSun',serif] leading-[1.15] font-bold tracking-[0.06em] text-[#2b241a] shadow-sm ring-1 ring-black/10 [writing-mode:vertical-rl] {story.title.length > 6 ? 'text-[17px] sm:text-[18px]' : 'text-[22px] sm:text-[25px]'}" lang="zh-Hans">{story.title}</span>
		<NoAiChip ai={story.ai} class="absolute bottom-3 start-3 shadow-sm" />
		{#if done}<span class="absolute top-3 start-3 grid size-7 place-items-center rounded-full bg-ok text-white shadow-sm" title={tr('Read^done')}><Check class="size-4" strokeWidth={3} /><span class="sr-only">{tr('Read^done')}</span></span>{/if}
		<span aria-hidden="true" class="absolute inset-y-0 start-0 w-[7%] bg-linear-to-r rtl:bg-linear-to-l from-black/30 via-black/5 to-transparent"></span>
	</span>
	<span class="mt-3 block px-0.5">
		<span class="line-clamp-2 text-[15.5px] leading-snug font-semibold" lang="en">{story.en}</span>
		<span class="mt-0.5 block text-[14px] text-muted"><span lang="zh-Hans">{story.author}</span>, {story.year}</span>
		<span class="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-medium text-muted tabular-nums">
			<span class="rounded-full px-2 py-0.5 text-[12px] font-semibold {levelChip(levelName(story.level), false)}">HSK {levelName(story.level)}</span>
			<span>{tr('{minutes} min', { minutes: minutes(story) })}</span>
			{#if known !== null}<span>{tr('{known}% known', { known })}</span>{/if}
		</span>
	</span>
</a>
