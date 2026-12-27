<!-- The HSK level whose words count as known. -->
<script lang="ts">
	import { prefs } from '$lib/reader/prefs.svelte';
	import { msg, tr } from '$lib/tr';
	const LEVELS = [msg('no words yet'), 'HSK 1', 'HSK 1–2', 'HSK 1–3', 'HSK 1–4', 'HSK 1–5', 'HSK 1–6', 'HSK 1–9'];
</script>

<select
	aria-label={tr('Words I know')}
	class="min-h-10 sm:min-h-9 cursor-pointer rounded-[10px] border-0 bg-sunk py-1 pe-9 ps-3 text-base font-semibold sm:text-sm text-ink focus:ring-2 focus:ring-accent"
	value={prefs.level}
	onchange={(e) => prefs.set({ known: Number(e.currentTarget.value) })}
>
	{#each LEVELS as name, n (n)}<option value={n}>{n ? name : tr(name)}</option>{/each}
</select>
