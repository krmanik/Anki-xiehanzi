<!--
  The header's right side: the theme toggle. GitHub is in the footer.
-->
<script lang="ts">
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { currentTheme, toggleTheme } from '$lib/theme.svelte';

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
		class={buttonClass}
		aria-label={currentTheme() === 'dark' ? 'Light mode' : 'Dark mode'}
		onclick={toggleTheme}
	>
		{#if currentTheme() === 'dark'}
			<Sun class="size-5" />
		{:else}
			<Moon class="size-5" />
		{/if}
	</button>
{/if}
