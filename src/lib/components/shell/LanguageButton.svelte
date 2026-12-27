<!--
  The language of the word meanings: a flag in the header, and a menu of all
  nineteen, each by its own name. Only the meanings change; the pages, files
  and Anki decks stay in English.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { LANGUAGES, type Language } from '$lib/meanings';
	import { meanings } from '$lib/meanings.svelte';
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
		void meanings.pick(language);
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
		aria-label="Word meanings in {meanings.picked.en}"
		title="Word meanings in {meanings.picked.en}"
		aria-expanded={open}
		aria-controls="language-menu"
		onclick={toggle}
	>
		<Flag language={meanings.picked} />
		{#if meanings.failed}<span class="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-err ring-2 ring-surface" aria-hidden="true"></span>{/if}
	</button>
	{#if open}
		<div
			id="language-menu"
			role="group"
			aria-label="Word meanings in"
			class="absolute top-full right-0 z-50 mt-3 max-h-[calc(100dvh-100px)] w-full max-w-[590px] origin-top-right overflow-y-auto rounded-panel bg-surface p-2 shadow-raised motion-safe:animate-[xhz-pop_0.3s_var(--ease-spring)]"
		>
			<p class="m-0 px-2.5 pt-1.5 pb-2 text-[13px] font-semibold text-muted">Word meanings in</p>
			<div class="grid grid-cols-2 gap-0.5 sm:grid-cols-3">
				{#each LANGUAGES as l (l.code)}
					{@const on = l === meanings.picked}
					<button
						type="button"
						aria-pressed={on}
						title={l.en}
						onclick={() => pick(l)}
						class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-card border-0 px-2.5 py-1 text-left text-[15px] text-ink transition-colors focus-visible:outline-3 focus-visible:outline-accent {on
							? 'bg-sunk font-semibold'
							: 'bg-transparent font-medium hover:bg-sunk'}"
					>
						<Flag language={l} /><span class="min-w-0 leading-tight" lang={l.code}>{l.own}</span>
					</button>
				{/each}
			</div>
			{#if meanings.failed}
				<p class="m-0 mt-2 rounded-card bg-err-soft px-3 py-2 text-[13px] text-err-ink" role="status">{meanings.picked.en} did not load. Check the connection and pick it again.</p>
			{/if}
			<p class="m-0 mt-1 px-2.5 py-2 text-[12.5px] leading-snug text-muted">HSK words, translated by AI and not yet checked by native speakers. Files and Anki decks stay in English.</p>
		</div>
	{/if}
</div>
