<!-- A story as plain text: what is on the page before the picture book or the reader opens over it. -->
<script lang="ts">
	import { base } from '$app/paths';
	import { coverOf, levelName, type Story } from '$lib/stories';
	import { PAGE } from '$lib/ui';
	import StoryCredit from './StoryCredit.svelte';
	import { tr } from '$lib/tr';

	let { story }: { story: Story } = $props();
</script>

<article class="{PAGE} pt-6 pb-16">
	<div class="mx-auto max-w-[680px]">
		<a href="{base}/stories" class="text-[15px] font-semibold text-muted no-underline hover:text-ink">{tr('Chinese stories')}</a>
		<h1 class="mt-3 mb-1 font-zh text-[34px] leading-tight font-bold text-ink sm:text-[44px]" lang="zh-Hans">{story.title}</h1>
		<p class="mt-0 mb-6 text-[17px] text-muted"><span lang="en">{story.en}</span> · HSK {levelName(story.level)}</p>
		<img src={coverOf(base, story)} alt="" class="mb-8 w-full rounded-card" />
		{#each story.pages?.slice(1) ?? [] as p (p.n)}
			<p class="mt-0 mb-1 font-zh text-[21px] leading-relaxed text-ink" lang="zh-Hans">{p.t}</p>
			<p class="mt-0 mb-6 text-[15px] text-muted" lang="en">{p.en}</p>
		{/each}
		{#each story.lines ?? [] as line, i (i)}<p class="mt-0 mb-4 font-zh text-[20px] leading-loose text-ink" lang="zh-Hans">{line}</p>{/each}
		<div class="mt-10 border-t border-line pt-6"><StoryCredit credit={story.credit} ai={story.ai} /></div>
	</div>
</article>
