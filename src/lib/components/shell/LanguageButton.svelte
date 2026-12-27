<!--
  The reader's language: a flag in the header, and a menu of all nineteen, each
  by its own name. It changes the site's words and the meanings of the Chinese
  ones, and is what /create starts a new deck in; the guides, files and
  ready-made decks stay in English.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { LANGUAGES, type Language } from '$lib/meanings';
	import { languages } from '$lib/language.svelte';
	import { tr } from '$lib/tr';
	import Flag from './Flag.svelte';

	let {
		buttonClass
	}: {
		/** The header's round icon-button classes. */
		buttonClass: string;
	} = $props();

	let open = $state(false);
	let root = $state<HTMLElement>();
	let button = $state<HTMLButtonElement>();

	async function toggle() {
		open = !open;
		if (!open) return;
		await tick();
		root?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
	}
	function pick(language: Language) {
		open = false;
		button?.focus();
		void languages.pick(language);
	}
</script>

<svelte:window
	onpointerdown={(e) => {
		if (open && root && !root.contains(e.target as Node)) open = false;
	}}
	onkeydown={(e) => {
		if (!open || e.key !== 'Escape') return;
		open = false;
		button?.focus();
	}}
/>

<!-- Not `relative`: the menu hangs from the header bar, which is as wide as a phone allows. -->
<div bind:this={root}>
	<button
		bind:this={button}
		type="button"
		class="{buttonClass} relative"
		aria-label="{tr('Language')}: {languages.picked.own}"
		title="{tr('Language')}: {languages.picked.own}"
		aria-expanded={open}
		aria-controls="language-menu"
		onclick={toggle}
	>
		<Flag language={languages.picked} />
		{#if languages.failed}<span class="absolute top-1.5 end-1.5 size-2.5 rounded-full bg-err ring-2 ring-surface" aria-hidden="true"></span>{/if}
	</button>
	{#if open}
		<div
			id="language-menu"
			role="group"
			aria-label={tr('Language')}
			class="absolute top-full end-0 z-50 mt-3 max-h-[calc(100dvh-100px)] w-full max-w-[590px] origin-top-right rtl:origin-top-left overflow-y-auto rounded-panel bg-surface p-2 shadow-raised motion-safe:animate-[xhz-pop_0.3s_var(--ease-spring)]"
		>
			<p class="m-0 px-2.5 pt-1.5 pb-2 text-[13px] font-semibold text-muted">{tr('Language')}</p>
			<div class="grid grid-cols-2 gap-0.5 sm:grid-cols-3">
				{#each LANGUAGES as l (l.code)}
					{@const on = l === languages.picked}
					<button
						type="button"
						aria-pressed={on}
						title={l.en}
						onclick={() => pick(l)}
						class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-card border-0 px-2.5 py-1 text-start text-[15px] text-ink transition-colors focus-visible:outline-3 focus-visible:outline-accent {on
							? 'bg-sunk font-semibold'
							: 'bg-transparent font-medium hover:bg-sunk'}"
					>
						<Flag language={l} /><span class="min-w-0 leading-tight" lang={l.code}>{l.own}</span>
					</button>
				{/each}
			</div>
			{#if languages.failed}
				<p class="m-0 mt-2 rounded-card bg-err-soft px-3 py-2 text-[13px] text-err-ink" role="status">{tr('{language} did not load. Check the connection and pick it again.', { language: languages.picked.own })}</p>
			{/if}
			<p class="m-0 mt-1 px-2.5 py-2 text-[12.5px] leading-snug text-muted">{tr('Translated by AI, not yet checked by native speakers. Guides stay in English.')}</p>
		</div>
	{/if}
</div>
