<!-- The head of every page: title, description, address and shared-link card (`$lib/seo`). -->
<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { stripBase } from '$lib/nav';
	import { absolute, BRAND, fullTitle, jsonLd, PAGES, type PageSeo } from '$lib/seo';
	import { tr } from '$lib/tr';

	const path = $derived(stripBase(page.url.pathname, base));
	const seo = $derived((page.data.seo as PageSeo | undefined) ?? PAGES[page.route.id ?? '']);
	const url = $derived(absolute(seo?.canonical ?? path));
	const ld = $derived(seo && jsonLd(path, seo));
</script>

<svelte:head>
	{#if seo}
		<!-- The tab, in the reader's language; everything below is what search engines and shared links read. -->
		<title>{fullTitle({ ...seo, title: tr(seo.title) })}</title>
		<meta name="description" content={seo.description} />
		{#if seo.hidden}<meta name="robots" content="noindex" />{:else}<link rel="canonical" href={url} />{/if}
		<meta property="og:site_name" content={BRAND} />
		<meta property="og:type" content="website" />
		<meta property="og:title" content={seo.title} />
		<meta property="og:description" content={seo.description} />
		<meta property="og:url" content={url} />
		<meta property="og:image" content={absolute(seo.image ?? '/img/brand/share.png')} />
		<meta name="twitter:card" content="summary_large_image" />
		{#if ld}{@html `<script type="application/ld+json">${ld}</` + `script>`}{/if}
	{:else}
		<title>{BRAND}</title>
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>
