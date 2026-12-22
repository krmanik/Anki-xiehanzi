<script lang="ts">
	import '@fontsource-variable/fredoka';
	import { onMount } from 'svelte';
	import { PAGE } from '$lib/ui';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { activeEntry, LEARN_MENU, stripBase } from '$lib/nav';
	import PracticeTabs from '$lib/components/learn/PracticeTabs.svelte';
	import LearnNav from '$lib/components/learn/LearnNav.svelte';
	import Session from '$lib/components/learn/Session.svelte';
	import { session } from '$lib/learn/session.svelte';
	import { path, progress } from '$lib/learn/store.svelte';

	let { children } = $props();
	/** The sidebar belongs to the path: tests and practice rooms use the full width. */
	const side = $derived(LEARN_MENU.children!.includes(activeEntry(stripBase(page.url.pathname, base))!));

	onMount(() => {
		progress.load();
		void path.ensure();
	});

	// Lock the page behind an open session.
	$effect(() => {
		document.body.style.overflow = session.spec ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

<div class="xhz-learn {PAGE} pt-5 pb-16 sm:pt-7">
	<div class={side ? 'lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-8' : ''}>
		<LearnNav {side} />
		<div class="min-w-0">
			<PracticeTabs />
			{#if path.error}
				<p class="rounded-card bg-err-soft p-4 text-err-ink">The path could not load ({path.error}). Check the connection and reload.</p>
			{:else if !path.chapters}
				<div class="grid grid-cols-1 gap-4" aria-busy="true">
					<div class="h-10 w-64 animate-pulse rounded-xl bg-line/70"></div>
					<div class="h-48 animate-pulse rounded-card border border-line bg-surface"></div>
					<div class="h-32 animate-pulse rounded-card border border-line bg-surface"></div>
				</div>
			{:else}
				{@render children()}
			{/if}
		</div>
	</div>
</div>

{#if session.spec}
	{#key session.run}
		<Session spec={session.spec} />
	{/key}
{/if}
