<!--
  The header's right side: the theme toggle, then GitHub in the corner. A phone's
  header has no room for them beside the flag; there both are in the ☰ menu. The
  longest languages leave GitHub to the footer (`squeezeToFit`, its last step).
-->
<script lang="ts">
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { currentTheme, toggleTheme } from '$lib/theme.svelte';
	import { REPO } from '$lib/share.svelte';
	import { tr } from '$lib/tr';
	import GitHubMark from './GitHubMark.svelte';

	let {
		buttonClass,
		showThemeToggle = false
	}: {
		/** The header's round icon-button classes. */
		buttonClass: string;
		showThemeToggle?: boolean;
	} = $props();
</script>

{#if showThemeToggle}
	<button
		type="button"
		class="{buttonClass} max-[479px]:hidden"
		aria-label={currentTheme() === 'dark' ? tr('Light mode') : tr('Dark mode')}
		onclick={toggleTheme}
	>
		{#if currentTheme() === 'dark'}
			<Sun class="size-5" />
		{:else}
			<Moon class="size-5" />
		{/if}
	</button>
{/if}
<a
	href={REPO}
	target="_blank"
	rel="noopener noreferrer"
	class="{buttonClass} no-underline max-[479px]:hidden group-data-[squeeze=3]/bar:hidden"
	aria-label="GitHub"
	title="GitHub"
>
	<GitHubMark class="size-5" />
</a>
