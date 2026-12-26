# Search engines and shared links

Until December 2026 every page was an empty shell filled in by script: no title, no words, no links in
the HTML, and the site was hard to find. Now every page is written out in full by `npm run build`.

## Rules

- **Every page has one title and one description, in `src/lib/seo.ts`** (`PAGES`). A page with
  parameters returns `seo` from its `load`. Never add a `<title>` or description to a page itself:
  `Seo.svelte` in the root layout writes them, with the canonical address, the shared-link card and
  the schema.org data. A new route without an entry fails `seo.test.ts`.
- Say what people type ("HSK 1 vocabulary list 2025: 300 words with pinyin"), and only what is on the
  page. No lists of keywords, no text only a search engine sees, no pages made just to rank: those get
  a site removed.
- Pages about the visitor's own data are `hidden` (noindex, not in the sitemap). A second address for
  the same page names the first as `canonical` (`/decks` → `/hsk`).
- `/sitemap.xml` is built from `PAGES` and the data files. GitHub Pages serves this site under a
  folder, so a robots.txt here would never be read: the sitemap is submitted in Search Console.

## Addresses

- The public address has no trailing slash. GitHub Pages answers 404 for `/create/` when only
  `create.html` exists, and Google knew the old Docusaurus site by addresses like that (Search Console
  reported them in December 2026). `scripts/build-redirects.mjs`, the last step of `npm run build`,
  writes a redirect page at `<page>/index.html` for every page.
- Removing or renaming a page: add its old address to `OLD` in that script. The build fails if a
  target is not a page.

## Pages are rendered in Node

- Nothing at the top of a script may touch `window`, `localStorage` or `document`; `onMount` and
  `$effect` may. `page.url.search` throws while prerendering: guard it with `browser`.
- The first render in the browser must equal the HTML. Read saved settings in `onMount`, not in `$state(…)`.
- A page's words come from `+page.server.ts` (`readData`), which runs only in the build. Return what
  the first screen shows, not the whole file: it is in the HTML twice, as text and as data. The rest
  loads as before (`/hsk/new/7-9`: 200 words, then 5,605).
- Learn pages wait for `topics.json`; `learn/+layout.server.ts` gives an `outline` to show until then.
- `paths.relative` is off, so `base` is the same in Node and in the browser.
- A library Node cannot load goes into `ssr.noExternal` or behind `import()`. Check `npm run dev` as well as
  the build: they load libraries differently.

## Books

Amazon's pages are not ours to submit to Google. Each book has a page here (`/books/<id>`, from
`books.json`) with a link to Amazon: that page is what gets indexed.
