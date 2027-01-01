/**
 * Runs after `vite build`: small pages that send an address with no page of its own to the right one.
 *
 * GitHub Pages serves `create.html` at /create but answers 404 at /create/, and it has no redirect
 * rules. The site before June 2026 (Docusaurus, now under /v1) used a trailing slash everywhere, so
 * Google and old links still ask for those addresses. `create/index.html` answers them; /create itself
 * keeps being served from `create.html`.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BUILD = join(ROOT, 'build');
const SITE = readFileSync(join(ROOT, 'src/lib/seo.ts'), 'utf8').match(/SITE = '([^']+)'/)[1];

/** Pages of the old site whose address is gone. A /v1 target is still only there. */
const OLD = {
	'docs/intro': 'docs',
	'docs/category/getting-started': 'docs',
	'docs/gettings-started/download': 'hsk',
	'docs/gettings-started/import': 'docs/faq',
	'docs/gettings-started/install': 'docs',
	// The old guide's palette is not the decks' any more.
	'docs/customization/change-tone-color': 'docs/studying',
	...Object.fromEntries(
		[
			'docs/category/customization',
			'docs/customization/add-fonts',
			'docs/customization/add-more-info-button',
			'docs/customization/change-prefs',
			'docs/customization/load-hanzi-data-offline',
			'docs/License',
			'blog',
			'blog/2022/09/30/create-deck-from-scratch',
			'blog/xiehanzi-hsk-3.0'
		].map((p) => [p, `v1/${p}/`])
	)
};

const stub = (url) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Page moved</title>
<link rel="canonical" href="${url}" />
<script>location.replace(${JSON.stringify(url)} + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url=${url}" />
</head>
<body>This page is now at <a href="${url}">${url}</a>.</body>
</html>
`;

function write(from, to) {
	const file = join(BUILD, from, 'index.html');
	if (existsSync(file)) throw new Error(`redirect would replace a page: /${from}/`);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, stub(`${SITE}/${to}`));
}

// Files copied from static/ (Google's verification file) are not pages of the app.
const pages = readdirSync(BUILD, { recursive: true, withFileTypes: true })
	.filter((e) => e.isFile() && e.name.endsWith('.html'))
	.map((e) => relative(BUILD, join(e.parentPath ?? e.path, e.name)).split(sep).join('/'))
	.filter((f) => f !== 'index.html' && f !== '404.html' && !existsSync(join(ROOT, 'static', f)))
	.map((f) => f.slice(0, -'.html'.length));

for (const page of pages) write(page, page);
for (const [from, to] of Object.entries(OLD)) {
	if (!to.startsWith('v1/') && !pages.includes(to)) throw new Error(`/${from}/ redirects to /${to}, which is not a page`);
	write(from, to);
}
console.log(`redirects: ${pages.length} pages with a trailing slash, ${Object.keys(OLD).length} old addresses`);
