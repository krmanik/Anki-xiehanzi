<!--
  Ready-made designs from the repo's `templates/` folder: one tile per card,
  plus one for all the cards of a template together. A design brings its own
  layout, so picking one replaces the deck's card types.
-->
<script lang="ts">
	import { cx } from '$lib/ui';
	import { CREATE_TEMPLATES, type CardTemplate } from '$lib/templateLibrary';
	import { tr } from '$lib/tr';

	let {
		selected,
		onpick
	}: {
		/** Ids of the designs the deck uses now (`designIds`). */
		selected: string[];
		onpick: (template: CardTemplate, cardIds: string[]) => void;
	} = $props();

	const tiles = (t: CardTemplate) => [
		...t.cards.map((c) => ({ label: c.name, blurb: c.about, ids: [c.id] })),
		...(t.cards.length > 1
			? [{ label: t.cards.map((c) => tr(c.name)).join(' + '), blurb: tr('{n} cards for each word', { n: t.cards.length }), ids: t.cards.map((c) => c.id) }]
			: [])
	];
	const isOn = (t: CardTemplate, ids: string[]) =>
		selected.length === ids.length && ids.every((id) => selected.includes(`${t.id}/${id}`));
</script>

{#each CREATE_TEMPLATES as t (t.id)}
	<h3 class="mt-6 mb-3 text-[17px] font-semibold text-ink">{tr(t.name)}</h3>
	<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
		{#each tiles(t) as tile (tile.label)}
			{@const on = isOn(t, tile.ids)}
			<button
				type="button"
				aria-pressed={on}
				onclick={() => onpick(t, tile.ids)}
				class={cx(
					'cursor-pointer rounded-[20px] border-0 bg-surface p-4 text-start transition-[transform,box-shadow] duration-[400ms] ease-spring focus-visible:outline-3 focus-visible:outline-accent',
					on
						? 'shadow-[0_0_0_2px_var(--xhz-accent),var(--xhz-shadow-raised)]'
						: 'shadow-object hover:-translate-y-0.5 hover:shadow-raised active:scale-[0.98]'
				)}
			>
				<span class="block text-base font-semibold text-ink">{tr(tile.label)}</span>
				<span class="block text-[13.5px] leading-snug text-muted">{tr(tile.blurb)}</span>
			</button>
		{/each}
	</div>
{/each}
