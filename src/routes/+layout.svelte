<script lang="ts">
	// Self-hosted fonts (bundled by Vite, so they resolve under the Pages base path).
	// Noto Sans SC is split by unicode-range: only the chunks a page renders load.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/noto-sans-sc';
	import '../app.css';
	import { onMount, tick } from 'svelte';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import ShareModal from '$lib/components/ShareModal.svelte';
	import AccountButton from '$lib/components/shell/AccountButton.svelte';
	import HeaderLinks from '$lib/components/shell/HeaderLinks.svelte';
	import LanguageButton from '$lib/components/shell/LanguageButton.svelte';
	import { cloud } from '$lib/learn/cloud.svelte';
	import Seo from '$lib/components/shell/Seo.svelte';
	import Logo from '$lib/components/shell/Logo.svelte';
	import NavMenu from '$lib/components/shell/NavMenu.svelte';
	import NavDropdown from '$lib/components/shell/NavDropdown.svelte';
	import SiteFooter from '$lib/components/shell/SiteFooter.svelte';
	import { initSharePrefs, popupHidden } from '$lib/share.svelte';
	import { initTheme } from '$lib/theme.svelte';
	import { languages, texts } from '$lib/language.svelte';
	import { directionOf } from '$lib/meanings';
	import { isActive, moodOf, SHOP, stripBase, TOPBAR, withBase } from '$lib/nav';
	import { ICON_BUTTON, SCRIM } from '$lib/ui/styles';
	import { squeezeToFit } from '$lib/ui/squeezeToFit';
	import { tr } from '$lib/tr';

	let { children } = $props();

	const showThemeToggle = true;

	let drawerOpen = $state(false);
	let showShare = $state(false);
	let drawer = $state<HTMLElement>();
	let menuButton = $state<HTMLButtonElement>();

	const current = $derived(stripBase(page.url.pathname, base));

	/** The homepage draws its own, taller landscape. Lessons, stories and papers get a low one. */
	const scene = $derived(current === '/' ? 'none' : current.split('/').length > 3 ? 'low' : 'full');

	onMount(() => {
		// The Share entry appears only after the visitor dismisses the
		// export-success popup with "Do not show again".
		initSharePrefs();
		initTheme();
		void languages.ready().then(() => delete document.documentElement.dataset.language);
		// Reconnect a learner who signed in before (loads Firebase only for them).
		void cloud.resume();
	});

	afterNavigate(() => (drawerOpen = false));

	// The page says what it is written in, once it is: fonts, hyphens, screen
	// readers and the side it is read from follow.
	$effect(() => {
		document.documentElement.lang = texts.language.code;
		document.documentElement.dir = directionOf(texts.language.code);
	});

	// Lock the page behind the open drawer.
	$effect(() => {
		document.body.style.overflow = drawerOpen ? 'hidden' : '';
	});

	async function openDrawer() {
		drawerOpen = true;
		await tick();
		drawer?.querySelector<HTMLElement>('a, button, input')?.focus();
	}

	function closeDrawer() {
		drawerOpen = false;
		menuButton?.focus();
	}

	const onshare = $derived(
		popupHidden()
			? () => {
					drawerOpen = false;
					showShare = true;
				}
			: undefined
	);

	const iconButton = ICON_BUTTON;
	const link =
		'inline-flex h-10 items-center rounded-xl px-2.5 whitespace-nowrap text-[15px] font-medium xl:px-3.5 group-data-squeeze/bar:px-2! no-underline transition-colors focus-visible:outline-3 focus-visible:outline-accent';
</script>

<Seo />

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && drawerOpen) closeDrawer();
	}}
/>

{#if scene !== 'none'}
	<div
		class="xhz-scene absolute inset-x-0 top-0 {scene === 'full' ? 'h-[270px] [--mist:150px] sm:h-[370px] sm:[--art:2150px] sm:[--mist:190px]' : 'h-[180px] [--art:1100px] [--mist:110px] sm:h-[200px]'}"
		data-mood={moodOf(current)}
		data-fade="bottom"
		aria-hidden="true"
	></div>
{/if}

<header class="sticky top-3 z-40 mx-auto mt-3 max-w-[1180px] px-3 sm:px-7">
	<!-- Long words: first the links move closer, then "Sign in" is a picture, then GitHub goes. -->
	<div
		{@attach squeezeToFit(3, texts.language, cloud.user)}
		class="group/bar flex h-14 items-center gap-0.5 rounded-[18px] bg-surface/85 pe-2 ps-3 shadow-object backdrop-blur-md sm:h-[60px] sm:rounded-[22px] sm:ps-[18px]"
	>
		<Logo narrow />
		<nav aria-label={tr('Main')} class="ms-3 hidden items-center gap-0.5 min-[1120px]:flex xl:ms-8 group-data-squeeze/bar:ms-2!">
			{#each TOPBAR as item (item.path)}
				{@const on = isActive(current, item)}
				{#if item.children}
					<NavDropdown {item} {current} linkClass={link} />
				{:else}
					<a
						href={withBase(item.path, base)}
						aria-current={on ? 'page' : undefined}
						class="{link} {on ? 'bg-sunk font-semibold text-ink' : 'text-muted hover:bg-sunk hover:text-ink'}"
						>{tr(item.label)}</a
					>
				{/if}
			{/each}
		</nav>
		<div class="ms-auto flex items-center gap-0.5">
			<span class="hidden min-[1120px]:contents">
				<a
					href={withBase(SHOP.path, base)}
					aria-current={isActive(current, SHOP) ? 'page' : undefined}
					class="{link} gap-2 font-semibold text-ink hover:bg-sunk aria-[current=page]:bg-sunk"
					><span class="size-2 rounded-full bg-gold shadow-[0_0_0_3px_var(--xhz-gold-soft)]" aria-hidden="true"
					></span>{tr(SHOP.label)}</a
				>
			</span>
			<AccountButton linkClass={link} />
			<LanguageButton buttonClass={iconButton} />
			<HeaderLinks buttonClass={iconButton} {showThemeToggle} />
			<button
				bind:this={menuButton}
				type="button"
				class="{iconButton} min-[1120px]:hidden"
				aria-label={tr('Open menu')}
				aria-expanded={drawerOpen}
				aria-controls="site-drawer"
				onclick={openDrawer}
			>
				<Menu class="size-5" />
			</button>
		</div>
	</div>
</header>

<main
	data-section={scene === 'none' ? undefined : moodOf(current)}
	class="relative min-h-[70vh] {scene === 'full' ? 'pt-[136px] sm:pt-[214px]' : scene === 'low' ? 'pt-[60px] sm:pt-[78px]' : ''}"
>{@render children()}</main>
<SiteFooter night={current === '/'} />

{#if drawerOpen}
	<div class="fixed inset-0 z-50 min-[1120px]:hidden">
		<button
			type="button"
			class="absolute inset-0 border-0 {SCRIM}"
			aria-label={tr('Close menu')}
			tabindex="-1"
			onclick={closeDrawer}
		></button>
		<div
			bind:this={drawer}
			id="site-drawer"
			role="dialog"
			aria-modal="true"
			aria-label={tr('Menu')}
			class="absolute inset-y-2 end-2 w-[min(320px,88vw)] overflow-y-auto rounded-tile bg-surface shadow-raised"
		>
			<button
				type="button"
				class="{iconButton} absolute top-4 end-3"
				aria-label={tr('Close menu')}
				onclick={closeDrawer}
			>
				<X class="size-5" />
			</button>
			<NavMenu {current} onnavigate={() => (drawerOpen = false)} {onshare} {showThemeToggle} />
		</div>
	</div>
{/if}

{#if showShare}
	<ShareModal onClose={() => (showShare = false)} />
{/if}
