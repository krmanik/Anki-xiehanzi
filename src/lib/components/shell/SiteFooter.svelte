<!--
  The site footer: the last landscape running down into deep water, with the brand line, one column per top-bar
  menu (read from `$lib/nav`, so the footer never drifts from the header), the
  community links and a legal row.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Mail from '@lucide/svelte/icons/mail';
	import MessagesSquare from '@lucide/svelte/icons/messages-square';
	import { ANKI_MENU, DICTIONARY, HSK_MENU, LEARN_MENU, PRINT_MENU, READ_MENU, SHOP, stripBase, withBase, type NavItem } from '$lib/nav';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { reportLinks } from '$lib/contact';
	import { REPO, SITE } from '$lib/share.svelte';
	import { msg, tr } from '$lib/tr';
	import GitHubMark from './GitHubMark.svelte';

	/** The homepage ends in its own night river: the footer goes straight on from it. */
	let { night = false }: { night?: boolean } = $props();

	const PATREON = 'https://www.patreon.com/krmani';
	const PATREON_SHOP = 'https://www.patreon.com/cw/krmani/shop';
	const DISCORD = 'https://discord.gg/A3HGPw9UuA';
	const FORUMS = 'https://forums.ankiweb.net/';

	const columns: { label: string; items: NavItem[] }[] = [
		{ label: msg('Learn'), items: [...LEARN_MENU.children!, DICTIONARY] },
		{ label: READ_MENU.label, items: READ_MENU.children! },
		{ label: 'HSK', items: HSK_MENU.children! },
		{ label: msg('Anki decks'), items: ANKI_MENU.children! },
		{ label: msg('Print'), items: [...PRINT_MENU.children!, SHOP] }
	];

	type Social = { label: string; href: string; icon: 'github' | 'discord' | 'patreon' | 'forums' };
	const socials: Social[] = [
		{ label: 'GitHub', href: REPO, icon: 'github' },
		{ label: 'Discord', href: DISCORD, icon: 'discord' },
		{ label: msg('Anki Forums'), href: FORUMS, icon: 'forums' },
		{ label: 'Patreon', href: PATREON, icon: 'patreon' }
	];

	const heading = 'm-0 mb-4 text-[16px] font-bold tracking-[-0.01em] text-[#ffd766]';
	const link =
		'inline-flex items-center gap-2.5 rounded-md text-[15px] text-white/90 no-underline underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-3 focus-visible:outline-white';
	const small =
		'text-[12.5px] font-medium tracking-[0.12em] text-white/80 uppercase no-underline transition-colors hover:text-white';

	/** A draft that says which page it is about. The pages are built without a `?q=`, so that part comes later. */
	let search = $state('');
	afterNavigate(() => (search = page.url.search));
	const report = $derived(reportLinks(SITE + stripBase(page.url.pathname, base) + search));

	function toTop() {
		const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
	}
</script>

{#snippet brandIcon(icon: Social['icon'])}
	{#if icon === 'forums'}
		<MessagesSquare class="size-[18px]" />
	{:else if icon === 'github'}
		<GitHubMark class="size-[18px]" />
	{:else}
		<svg viewBox="0 0 24 24" class="size-[18px]" fill="currentColor" aria-hidden="true">
			{#if icon === 'discord'}
				<path
					d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.86-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.64 12.64 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-1.99a.08.08 0 0 0-.04-.1 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.12l.37-.3a.07.07 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.07.07 0 0 1 .08 0l.37.3a.08.08 0 0 1 0 .13c-.6.35-1.22.65-1.88.9a.08.08 0 0 0-.04.1c.36.7.77 1.36 1.23 1.99a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"
				/>
			{:else}
				<rect x="1.5" y="1.5" width="4.2" height="21" rx="0.6" />
				<circle cx="15.2" cy="9.3" r="7.6" />
			{/if}
		</svg>
	{/if}
{/snippet}

{#if !night}
	<div class="xhz-scene mt-10 h-[340px] [--mist:210px] sm:h-[420px] sm:[--mist:260px]" data-shape="shore" data-mood="dusk" data-fade="top" aria-hidden="true"></div>
{/if}
<footer class="xhz-deep text-white" data-night={night || undefined}>
	<div class="mx-auto max-w-[1180px] px-4 sm:px-7">
		<div class="grid gap-x-10 gap-y-12 pt-10 sm:pt-12 lg:grid-cols-[1.25fr_2fr]">
			<div>
				<a
					href="{base}/"
					class="inline-flex items-center gap-2.5 text-lg font-bold tracking-[-0.02em] text-white no-underline"
				>
					<img src="{base}/img/brand/mark-64.png" alt="" width="32" height="32" class="size-8" />
					Anki-xiehanzi
				</a>
				<p class="mt-5 max-w-[22ch] text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-white sm:text-[30px]">
					{tr('Learn Chinese in the browser, in Anki and on paper.')}
				</p>
				<a
					href={PATREON_SHOP}
					target="_blank"
					rel="noopener"
					class="mt-7 inline-flex h-11 items-center gap-2.5 rounded-full bg-gold px-5 text-[15px] font-semibold text-on-gold no-underline transition-transform duration-300 ease-spring hover:-translate-y-0.5"
				>
					{@render brandIcon('patreon')}
					{tr('Premium decks')}
				</a>
			</div>

			<div class="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
				{#each columns as col (col.label)}
					<nav aria-label={tr(col.label)}>
						<h2 class={heading}>{tr(col.label)}</h2>
						<ul class="m-0 flex list-none flex-col gap-3 p-0">
							{#each col.items as item (item.path)}
								<li><a class={link} href={withBase(item.path, base)}>{tr(item.label)}</a></li>
							{/each}
						</ul>
					</nav>
				{/each}
				<div>
					<h2 class={heading}>{tr('Community')}</h2>
					<ul class="m-0 flex list-none flex-col gap-3 p-0">
						{#each socials as s (s.label)}
							<li>
								<a class={link} href={s.href} target="_blank" rel="noopener">
									{@render brandIcon(s.icon)}{tr(s.label)}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>

		<div
			class="mt-14 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/20 pt-6"
		>
			<span class="text-[12.5px] font-medium tracking-[0.12em] text-white/80 uppercase"
				>© {new Date().getFullYear()} Anki-xiehanzi</span
			>
			<a class={small} href="{base}/docs">{tr('Docs')}</a>
			<a class={small} href="{base}/docs/privacy">{tr('Privacy')}</a>
			<a class={small} href="{base}/docs/terms">{tr('Terms')}</a>
			<button
				type="button"
				onclick={toTop}
				class="{small} ms-auto inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0"
			>
				{tr('Back to top')} <ArrowUp class="size-3.5" />
			</button>
			<p class="m-0 flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-white">
				<b class="font-semibold">{tr('Found an issue?')}</b>
				<a class={link} href={report.mail}><Mail class="size-[18px]" />{tr('Send an email')}</a>
				<a class={link} href={report.issue} target="_blank" rel="noopener"><GitHubMark class="size-[18px]" />{tr('Open an issue on GitHub')}</a>
			</p>
			<p class="m-0 w-full pb-8 text-[12.5px] text-white/80">{tr('Not affiliated with Anki or Ankitects.')}</p>
		</div>
	</div>
</footer>
