<!--
  Which language the card's meanings are in: English, the reader's own, or both.
  "The reader's own" is the language of the site; on an English site a menu
  names one first.
-->
<script lang="ts">
	import { cardLanguage, type CardMeaning, type MeaningIn } from '$lib/cardMeaning';
	import { LANGUAGES } from '$lib/meanings';
	import { languages } from '$lib/language.svelte';
	import { tr, trn } from '$lib/tr';

	let {
		value,
		onpick,
		missing = 0,
		failed = false
	}: {
		value: CardMeaning;
		onpick: (next: CardMeaning) => void;
		/** Words of the deck the language has no text for. */
		missing?: number;
		/** Its file did not load; picking it again tries again. */
		failed?: boolean;
	} = $props();

	const inEnglish = $derived(languages.picked.code === 'en');
	const own = $derived(cardLanguage(value) ?? (inEnglish ? undefined : languages.picked));
	/** The flag in the header names the language; the menu is for a site in English, or a deck in a third one. */
	const choosable = $derived(inEnglish || own?.code !== languages.picked.code);
	const PARTS: MeaningIn[] = ['en', 'own', 'both'];
	const label = (show: MeaningIn) => (show === 'en' ? 'English' : show === 'own' ? (own?.own ?? '') : tr('Both'));

	function name(code: string) {
		onpick(code === 'en' ? { language: 'en', show: 'en' } : { language: code, show: value.show === 'en' ? 'both' : value.show });
	}
</script>

<div class="py-3">
	<div class="flex flex-wrap items-center gap-x-3.5 gap-y-2">
		<span class="min-w-24 flex-1 text-[15px] font-semibold text-ink">{tr('Meaning')}</span>
		{#if own}
			<div class="xhz-seg" role="group" aria-label={tr('Meaning')}>
				{#each PARTS as show (show)}
					<button
						type="button"
						aria-pressed={value.show === show}
						lang={show === 'en' ? 'en' : show === 'own' ? own.code : undefined}
						onclick={() => onpick({ language: own.code, show })}>{label(show)}</button
					>
				{/each}
			</div>
		{/if}
		{#if choosable}
			<select
				value={value.language}
				onchange={(e) => name(e.currentTarget.value)}
				aria-label={tr('Language')}
				class="min-h-10 rounded-full border-0 bg-sunk py-1 pe-9 ps-4 text-[14px] font-semibold text-ink focus:ring-2 focus:ring-accent"
			>
				{#each LANGUAGES as l (l.code)}
					<option value={l.code} lang={l.code}>{l.own}</option>
				{/each}
			</select>
		{/if}
	</div>
	{#if own && failed}
		<p class="m-0 mt-2 rounded-card bg-warn-soft px-4 py-3 text-[14px] text-warn-ink" role="alert">
			{tr('{language} did not load. Check the connection and pick it again.', { language: own.own })}
		</p>
	{:else if own && value.show !== 'en'}
		<p class="m-0 mt-1.5 text-[13.5px] text-muted">
			{tr('Translated by AI, not yet checked by native speakers.')}
			{#if missing}{trn(missing, '{n} word has no translation and stays in English.', '{n} words have no translation and stay in English.')}{/if}
		</p>
	{/if}
</div>
