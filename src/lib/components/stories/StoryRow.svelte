<!-- A row of picture stories, with a way to all of them. Shows nothing until they are here. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { loadLibrary, loadProgress, type StoryCard } from '$lib/stories';
	import { SECTION_H2 } from '$lib/ui/styles';
	import PictureCard from './PictureCard.svelte';
	import { tr } from '$lib/tr';

	let { title, class: cls = '' }: { title?: string; class?: string } = $props();
	let stories = $state.raw<StoryCard[]>([]);
	onMount(async () => {
		const all = (await loadLibrary(base).catch(() => null))?.stories ?? [];
		const read = loadProgress();
		const pictures = all.filter((s) => s.kind === 'picture');
		stories = [...pictures.filter((s) => !read[s.id]?.done), ...pictures.filter((s) => read[s.id]?.done)].slice(0, 8);
	});
</script>

{#if stories.length}
	<section class={cls} aria-label={title ?? tr('Or read a story')}>
		<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
			<h2 class={SECTION_H2}>{title ?? tr('Or read a story')}</h2>
			<a href="{base}/stories" class="inline-flex items-center gap-0.5 text-[15px] font-semibold text-ink underline-offset-4 hover:underline">{tr('All stories')}<ChevronRight class="size-4" /></a>
		</div>
		<ul class="-mx-4 -mt-3 mb-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-3 pb-4 [scrollbar-width:none] sm:-mx-7 sm:scroll-px-7 sm:gap-6 sm:px-7">
			{#each stories as s (s.id)}<li class="w-[62%] shrink-0 snap-start sm:w-[230px]"><PictureCard story={s} known={null} /></li>{/each}
		</ul>
	</section>
{/if}
