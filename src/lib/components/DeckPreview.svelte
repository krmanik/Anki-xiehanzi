<script lang="ts">
	/**
	 * One word in the free and in the premium HSK deck, side by side, so a reader sees what
	 * each has and lacks before downloading or buying. The pictures are of the finished decks
	 * (`premium/shop-shots.mjs`, kept outside this repo): `<deck>-<view>-<day|night>.webp`.
	 */
	import { base } from '$app/paths';
	import { SEG } from '$lib/ui';
	import { msg, tr } from '$lib/tr';
	import Minus from '@lucide/svelte/icons/minus';

	/** `buying`: on a phone, where one deck fills the width, premium comes first. */
	let { buying = false }: { buying?: boolean } = $props();

	const VIEWS = [
		{ id: 'front', name: msg('Front') },
		{ id: 'back', name: msg('Back^side') },
		{ id: 'writing', name: msg('Writing') },
		{ id: 'dictionary', name: msg('Dictionary') },
		{ id: 'menu', name: msg('Menu') }
	];
	const DECKS = [
		{ id: 'free', name: msg('Free'), lacks: ['writing', 'dictionary'] },
		{ id: 'premium', name: msg('Premium'), lacks: [] as string[] }
	];
	let view = $state('back');
	const viewName = $derived(tr(VIEWS.find((v) => v.id === view)!.name));
</script>

<div>
	<div class="{SEG} max-w-full" role="group" aria-label={tr('Preview')}>
		{#each VIEWS as v (v.id)}
			<button type="button" class="max-sm:!px-2.5" aria-pressed={view === v.id} onclick={() => (view = v.id)}>{tr(v.name)}</button>
		{/each}
	</div>
	<!-- On a phone the second deck stands half in view: one swipe, no tap. -->
	<div class="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible">
		{#each DECKS as deck (deck.id)}
			<figure class="m-0 w-[78%] shrink-0 snap-start sm:w-auto {buying && deck.id === 'premium' ? 'max-sm:order-first' : ''}">
				<figcaption
					class="mb-2 inline-block rounded-lg px-2.5 py-1 text-sm font-semibold {deck.id === 'premium'
						? 'bg-gold-soft text-gold-ink'
						: 'bg-sunk text-muted'}">{tr(deck.name)}</figcaption
				>
				<div class="h-[min(56vh,430px)] overflow-y-auto rounded-2xl border border-line bg-sunk">
					{#if deck.lacks.includes(view)}
						<div class="grid h-full place-content-center justify-items-center gap-2 p-5 text-center text-[15px] text-muted">
							<Minus class="size-7" />{tr('Not in the free deck')}
						</div>
					{:else}
						{#each ['day', 'night'] as light (light)}
							<img
								src="{base}/img/shop/preview/{deck.id}-{view}-{light}.webp"
								alt="{tr(deck.name)} · {viewName}"
								loading="lazy"
								class="w-full {light === 'day' ? 'block dark:hidden' : 'hidden dark:block'}"
							/>
						{/each}
					{/if}
				</div>
			</figure>
		{/each}
	</div>
</div>
