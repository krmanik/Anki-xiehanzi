<script lang="ts">
	import { onMount } from 'svelte';
	import { PAGE } from '$lib/ui';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { activeEntry, PATH_PAGES, stripBase } from '$lib/nav';
	import LearnNav from '$lib/components/learn/LearnNav.svelte';
	import OutlineView from '$lib/components/learn/OutlineView.svelte';
	import Session from '$lib/components/learn/Session.svelte';
	import { session } from '$lib/learn/session.svelte';
	import { path, progress } from '$lib/learn/store.svelte';
	import { tr } from '$lib/tr';

	let { children, data } = $props();
	/** The sidebar belongs to the path: tests and practice rooms use the full width. */
	const side = $derived(PATH_PAGES.includes(activeEntry(stripBase(page.url.pathname, base))?.path ?? ''));

	onMount(() => {
		progress.load();
		void path.ensure();
	});

	/** Changing tab keeps the place on the page (the nav's links do not scroll); further down than
	    the new page's start, it goes to that start, under the top bar, not back up to the landscape. */
	const BAR = 64;
	let box = $state<HTMLElement>();
	afterNavigate(({ type }) => {
		if (type !== 'link' || !box) return;
		const start = box.getBoundingClientRect().top - BAR;
		if (start < 0) scrollBy({ top: start, behavior: 'instant' });
	});

	// Lock the page behind an open session.
	$effect(() => {
		document.body.style.overflow = session.spec ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

<div bind:this={box} class="xhz-learn {PAGE} min-h-dvh pt-5 pb-16 sm:pt-7">
	<div class={side ? 'lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-8' : ''}>
		<LearnNav {side} />
		<div class="min-w-0">
			{#if path.error}
				<p class="rounded-card bg-err-soft p-4 text-err-ink">{tr('The path could not load ({error}). Check the connection and reload.', { error: path.error })}</p>
			{:else if !path.chapters}
				<OutlineView outline={data.outline} />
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
