<!-- The tests of all levels side by side: questions per part, and minutes. -->
<script lang="ts">
	import { LEVEL_PAPERS } from '$lib/learn/hskTest';
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Clock from '@lucide/svelte/icons/clock';
	import Headphones from '@lucide/svelte/icons/headphones';
	import Languages from '@lucide/svelte/icons/languages';
	import Mic from '@lucide/svelte/icons/mic';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import { msg, tr } from '$lib/tr';

	/** Section names and question counts by paper. */
	let { sections }: { sections: Record<string, { title: string; questions: number }[]> } = $props();
	const PARTS = [
		{ name: msg('Listening'), icon: Headphones, hue: '#7cc6f6' },
		{ name: msg('Reading'), icon: BookOpen, hue: '#74dabd' },
		{ name: msg('Writing'), icon: PenLine, hue: '#f7a27c' },
		{ name: msg('Translation'), icon: Languages, hue: '#b9a6f5' },
		{ name: msg('Speaking'), icon: Mic, hue: '#f3a0c8' }
	];
	const rows = $derived(
		LEVEL_PAPERS.map(({ level, papers }) => {
			const all = papers.flatMap((p) => sections[p.id]);
			return { level, parts: PARTS.map((t) => all.find((s) => s.title === t.name)?.questions), minutes: papers.reduce((n, p) => n + p.minutes, 0) };
		})
	);
	/** Only HSK 7–9 has it: no room for the column on a phone. */
	const wide = (i: number) => (PARTS[i]?.name === 'Translation' ? 'max-sm:hidden' : '');
</script>

<section data-section="autumn" aria-label={tr('What each test asks')} class="rounded-2xl bg-surface px-4 pt-7 pb-6 text-center shadow-raised sm:px-6 sm:pt-9">
	<h2 class="m-0 text-[28px] leading-tight font-bold tracking-[-0.03em] text-(--section-ink) sm:text-[36px]">{tr('What each test asks')}</h2>
	<p class="mt-1 mb-5 text-[15px] text-muted sm:text-[16px]">{tr('Questions in each part. Minutes include speaking.')}</p>
	<table class="w-full border-separate border-spacing-x-0 border-spacing-y-2 text-center tabular-nums">
		<thead>
			<tr class="text-[14px] font-semibold text-ink sm:text-[15px]">
				<th class="sr-only">{tr('Level')}</th>
				{#each PARTS as p, i (p.name)}
					<th class="px-0.5 pb-1 font-semibold {wide(i)}">
						<span class="mx-auto mb-1.5 grid size-9 place-items-center rounded-xl text-[#1c1c1c] sm:size-11" style="background: {p.hue}"><p.icon class="size-[18px] sm:size-5" /></span>
						<span class="max-sm:text-[11px]">{tr(p.name)}</span>
					</th>
				{/each}
				<th class="px-0.5 pb-1 font-semibold">
					<span class="mx-auto mb-1.5 grid size-9 place-items-center rounded-xl bg-(--section) text-white sm:size-11"><Clock class="size-[18px] sm:size-5" /></span>
					<span class="max-sm:text-[11px]">{tr('Minutes')}</span>
				</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as r (r.level)}
				<tr data-level={r.level} class="[&>*]:bg-[color-mix(in_srgb,var(--section)_9%,var(--xhz-surface))]">
					<th class="w-[74px] rounded-s-xl p-0 text-start sm:w-[190px]">
						<span class="flex items-center gap-3.5">
							<LevelArt level={r.level} number={false} class="h-14 w-16! shrink-0 rounded-s-xl sm:h-[62px] sm:w-[104px]!" />
							<span class="text-[19px] font-bold tracking-[-0.02em] whitespace-nowrap text-(--section-ink) max-sm:sr-only">HSK {r.level.replace('-', '–')}</span>
						</span>
					</th>
					{#each r.parts as n, i (i)}<td class="text-[17px] font-bold sm:text-[20px] {n ? 'text-ink' : 'text-muted/60'} {wide(i)}">{#if n}{n}{:else}<span aria-label={tr('none')}>·</span>{/if}</td>{/each}
					<td class="rounded-e-xl text-[17px] font-bold text-(--section-ink) sm:text-[20px]">{r.minutes}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>
