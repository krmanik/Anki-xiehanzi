<!--
  The tools stand in the top bar's menus; this page only catches old links to /tools, so it is
  the same four, as picture cards.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CardArt, { type ArtId } from '$lib/components/scene/CardArt.svelte';
	import SceneCard from '$lib/components/scene/SceneCard.svelte';
	import { type Mood, TOOLS, withBase } from '$lib/nav';
	import { PAGE, PageHeader, SECTION_LINK } from '$lib/ui';
	import { tr } from '$lib/tr';

	const LOOK: Record<string, { zh: string; pinyin: string; section: Mood; art: ArtId }> = {
		'/tools/reader': { zh: '阅读', pinyin: 'yuèdú', section: 'jade', art: 'read' },
		'/tools/coverage': { zh: '生词', pinyin: 'shēngcí', section: 'spring', art: 'dictionary' },
		'/tools/worksheets': { zh: '写字', pinyin: 'xiězì', section: 'dusk', art: 'print' },
		'/tools/flashcards': { zh: '卡片', pinyin: 'kǎpiàn', section: 'sunset', art: 'anki' }
	};
</script>

<div class="{PAGE} pb-10">
	<PageHeader title={tr('Tools')} />
	<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
		{#each TOOLS as tool (tool.path)}
			{@const look = LOOK[tool.path]}
			<SceneCard zh={look.zh} pinyin={look.pinyin} section={look.section} artClass="h-[170px]">
				{#snippet art()}<CardArt id={look.art} />{/snippet}
				<h2 class="m-0 text-[22px] font-bold tracking-[-0.03em] text-(--section-ink)">{tr(tool.label)}</h2>
				<p class="mt-1 mb-5 text-[15px] text-muted">{tr(tool.blurb)}</p>
				<a href={withBase(tool.path, base)} class="{SECTION_LINK} mt-auto w-full">{tr('Open')}<ChevronRight class="size-4" /></a>
			</SceneCard>
		{/each}
	</div>
</div>
