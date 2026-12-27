<script lang="ts">
	/** Free beside premium, a row for each thing a deck can hold. */
	import type { CompareRow } from '$lib/deckCompare';
	import { tr } from '$lib/tr';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';

	let { rows }: { rows: CompareRow[] } = $props();
</script>

<div class="overflow-hidden rounded-[20px] bg-sunk">
	<table class="w-full border-collapse text-[15px]">
		<thead>
			<tr class="text-sm">
				<th class="px-3.5 py-2.5 text-start font-semibold text-muted">{tr('What you get')}</th>
				<th class="w-20 px-2 py-2.5 text-center font-semibold text-muted">{tr('Free')}</th>
				<th class="w-24 bg-gold-soft px-2 py-2.5 text-center font-semibold text-gold-ink">{tr('Premium')}</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.label)}
				<tr>
					<td class="px-3.5 py-2">{row.label}</td>
					<td class="px-2 py-2 text-center">
						{#if row.free}
							<Check class="mx-auto size-[18px] text-ok-ink" aria-label={tr('Included')} />
						{:else}
							<Minus class="mx-auto size-[18px] text-muted" aria-label={tr('Not included')} />
						{/if}
					</td>
					<td class="bg-gold-soft px-2 py-2 text-center">
						<Check class="mx-auto size-[18px] text-ok-ink" aria-label={tr('Included')} />
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
