<!-- The practice rooms as a row of tabs, from the Practice menu. -->
<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { activeEntry, PRACTICE_MENU, stripBase, withBase } from '$lib/nav';
	import { NAV_ICONS } from '$lib/components/shell/navIcons';

	let row = $state<HTMLElement>();
	const here = $derived(activeEntry(stripBase(page.url.pathname, base)));
	/** On a phone the open room may be past the edge. */
	$effect(() => {
		const on = here && row?.querySelector<HTMLElement>('[aria-current]');
		if (on) row!.scrollLeft = on.offsetLeft - row!.offsetLeft - 16;
	});
</script>

{#if here && PRACTICE_MENU.children!.includes(here)}
	<nav bind:this={row} aria-label="Practice" class="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
		{#each PRACTICE_MENU.children! as it (it.path)}
			{@const Icon = NAV_ICONS[it.icon]}
			<a href={withBase(it.path, base)} aria-current={it === here ? 'page' : undefined} class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold no-underline transition-colors focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-accent {it === here ? 'bg-fill text-on-fill' : 'text-muted hover:bg-line/60 hover:text-ink'}">
				<Icon class="size-[17px]" />{it.label}
			</a>
		{/each}
	</nav>
{/if}
