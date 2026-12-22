<!--
  The site's picture card: a flat picture on top with a word hanging over it, and a white half
  below for the title and the way in. Its colour comes from the section or the HSK level.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Mood } from '$lib/nav';

	interface Props {
		/** The hanging label: a word and its pinyin. */
		zh: string;
		pinyin: string;
		section?: Mood;
		level?: string;
		art: Snippet;
		children: Snippet;
		/** Loose decoration over the card's edges. */
		over?: Snippet;
		label?: string;
		class?: string;
		artClass?: string;
	}
	let { zh, pinyin, section, level, art, children, over, label, class: cls = '', artClass = 'h-[236px]' }: Props = $props();
</script>

<article
	aria-label={label}
	data-section={section}
	data-level={level}
	class="relative flex flex-col rounded-2xl bg-surface shadow-[0_18px_34px_-16px_rgb(20_60_110/0.42)] dark:shadow-raised {cls}"
>
	<div class="relative overflow-hidden rounded-t-2xl {artClass}">
		{@render art()}
		<span class="absolute top-0 left-1/2 flex -translate-x-1/2 items-baseline gap-2 rounded-b-lg bg-(--section) px-4 pt-1 pb-1.5 whitespace-nowrap text-white">
			<span class="font-zh text-[17px] font-bold" lang="zh-Hans">{zh}</span>{#if pinyin}<span class="text-[14px] font-medium">{pinyin}</span>{/if}
		</span>
	</div>
	<div class="flex flex-1 flex-col items-center px-4 pt-5 pb-6 text-center sm:px-5">{@render children()}</div>
	{@render over?.()}
</article>
