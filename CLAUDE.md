# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

Three loosely-coupled parts under one repo:

1. **The web app** — a SvelteKit + Vite static site (homepage, docs, and a browser-based deck generator at `/create`). All app code lives in `src/`.
2. **Pre-built Anki decks** — large `*.apkg` files at the repo root, published via GitHub Releases (not built by the web app).
3. **HSK word data** — the `HSK-3.0-words-list` git submodule (`url`: github.com/krmanik/HSK-3.0-words-list). Fixes to word/pinyin/meaning data go to *that* repo, not here.

`legacy/` (`main.ipynb` + `card-templates/`) is the *legacy* offline pipeline that
generated the released `.apkg` files (8 fields: ID, Simplified, Traditional, Pinyin, Zhuyin, PoS,
Meaning, Audio). Released decks are now built by `scripts/build-hsk-decks.mjs`, which runs the web app's own deck
code and carries every field it computes. `data/hsk-2012/` is the Old
HSK 2012 source for `npm run build:hsk`.

`templates/` holds the hand-written card designs; `/create` reads it at build time
(`$lib/templateLibrary`). One folder per design, named by purpose, edited in place: bump
`version` in `template.json`, never add a second copy. Rules: `templates/README.md`.

## Commands

```bash
npm run build:hsk    # regenerate static/data/hsk/*.json, then src/lib/dict/corrections.json, from cedict.db + the word lists
npm run build:hsk-decks  # pre-build one .apkg per HSK word list into dist-decks/ (-- --no-manifest before a release)
npm run build:meanings  # regenerate static/data/meanings/ (18 languages) from ../ink_brush_chinese
npm run build:meaning-lists  # the same meanings in HSK-3.0-words-list, a .txt per language, and per level (commit there)
npm run build:text   # the site's and the cards' words in 18 languages: data/languages/*.txt → static/data/text/, cards/
npm run build:dict   # regenerate static/data/dict/ (etymology + stroke names)
npm run build:syllables  # regenerate static/data/audio/syllables/*.mp3 (needs the Qwen TTS server + ffmpeg + librosa)
npm run build:tone-model  # train the tone trainer's 4 KB listener (ffmpeg + python3 with torch)
npm run build:radicals   # regenerate static/data/radicals/ (Wikipedia + cedict + zdic; slow first run)
npm run build:radical-deck  # build dist-decks/Anki-xiehanzi-Kangxi-Radicals.apkg
npm run preview:radical-card # render the cards to dist-decks/radical-card.html (design check)
npm run shoot:card-previews  # screenshot a deck's cards from Anki (hand tool; needs Anki + AnkiConnect)
npm run build:learn-sentences  # Learn example sentences; then build:learn-pinyin, then build:learn-audio (local Qwen TTS)
python3 scripts/build_hsk_tests.py --zip <HSK3.0.zip>  # HSK test pictures + audio; checks every paper.json against the official key
npm run build:learn-grammar  # grammar points for /learn/grammar; then build:learn-pinyin, build:learn-audio
npm run build:stories    # story library: text, pictures, recordings (ffmpeg + ImageMagick; slow first run)
python3 scripts/build_scenes.py  # redraw the site's landscapes and level pictures (src/lib/assets/scenes)
npm run build:pdf-fonts  # regenerate static/fonts/*.ttf (needs python3 + fonttools)
npm run shop:sync        # pull post links and prices into static/data/shop.json (public API)
npm run dev          # vite dev server
npm run build        # static build → build/ (adapter-static, SPA fallback 404.html), then scripts/build-redirects.mjs
npm run preview      # serve the production build
npm run check        # svelte-kit sync + svelte-check (typecheck)
npm test             # vitest run (both projects)
npm run test:watch   # vitest watch
```

Run a single test / project:
```bash
npx vitest run src/lib/tone.test.ts          # one file
npx vitest run --project node                 # fast pure-logic tests only
npx vitest run --project dom                  # jsdom + compiled Svelte tests only
```

Vitest is split into two projects (`vitest.config.ts`):
- **node** — pure logic, no DOM. Includes `src/**/*.test.ts`, excludes `*.svelte.test.ts`.
- **dom** — jsdom + compiled Svelte. Includes `src/**/*.svelte.test.ts`, setup in `src/test/setup.ts`.

Keep pure logic in `*.ts` (testable in the fast `node` project); only component/interaction tests get the `.svelte.test.ts` suffix.

## Area guides — read the one for the area you touch

Detail lives in `docs/claude/`. Open the guide before changing that area; each one records why
things are the way they are (most of it learned from a bug that shipped).

- **Deck generator** (`/create`, `deck.ts`, `deckTemplate.ts`, `noteFields.ts`) →
  `docs/claude/deck-generation.md`. Model IDs, templates and the media list must not drift:
  the exported `.apkg` bytes are checked.
- **HSK browser + prebuilt HSK decks** (`/hsk`, `build-hsk-data`, `build-hsk-decks`, PDF/xlsx
  export) → `docs/claude/hsk.md`. `/hsk` must never load `cedict.db`.
- **My words + Send to Anki + Update card design** (`/words`, `src/lib/anki/`) →
  `docs/claude/my-words-anki.md`. Every Anki write shows its target deck and asks first; test
  sends against a headless stand-in, never the user's Anki.
- **Dictionary + syllable audio** (`/dictionary`, `dict/`, `build:syllables`) →
  `docs/claude/dictionary.md`.
- **Languages** (the flag in the header, `src/lib/tr.ts`, `data/languages/`, `src/lib/meanings.ts`) →
  `docs/claude/languages.md`. **Every text on a page goes through `tr()` and needs a row in
  `data/languages/`; use `ms-`/`start-`, not `ml-`/`left-`.** Word meanings are corrected in
  `../ink_brush_chinese`, never here.
- **Learn path + progress sync** (`/learn`, `src/lib/learn/`, `firestore.rules`) →
  `docs/claude/learn.md`. Learning needs no account; sync is optional and merges, never overwrites.
- **Stories** (`/stories`, `src/lib/stories.ts`, `build-stories`) → `docs/claude/stories.md`.
  Written by people, licences checked in the build, every story credited. No CC BY-NC.
- **Reader** (`/tools/reader`, `src/lib/reader/`, `components/reader/`) →
  `docs/claude/reader.md`. Opens EPUB, PDF, text and subtitles in the browser. Check page turns
  and PDFs in iOS Safari, not only Chrome: both have broken there alone.
- **Landscapes, picture cards, section colours** (`scenes.css`, `components/scene/`,
  `build_scenes.py`) → `docs/claude/design.md`. Sections dissolve into each other; no hard edges.
- **Titles, descriptions, sitemap, prerendering** (`src/lib/seo.ts`, any new route) →
  `docs/claude/seo.md`. Every page is rendered in Node at build time and has one entry in `PAGES`.
- **Kangxi radicals + radical deck** (`/radicals`, `radicalDeck.ts`, `build-radical-*`) →
  `docs/claude/radicals.md`. Card scripts and audio rules there are unit-tested; read them first.
- **Nothing in `scripts/` or `src/` reads from `premium/`**; the free decks are not a premium subset.

## Premium (`/shop`)

No login, no accounts. `/shop` lists the products in `static/data/shop.json`
(`$lib/shop`); Buy opens the product's Patreon post (`buyUrl`) in a new tab —
details, payment and the download all live there. Premium
buttons in the HSK and radical deck modals use `PremiumLink`
(`premiumLink.svelte.ts`): the post once shop.json has loaded, `/shop?p=<id>`
until then. `npm run shop:sync` (`scripts/sync-shop.mjs`) pulls each product's
post and price from the shop's public product list (no token), matched on `pvid`.

## Build & config gotchas

These have caused real build hangs/failures — preserve them:

1. **Tailwind v4 must not scan `static/data/` binaries** (multi-MB `.db`/`.zip`/`.wasm` → build hangs on `app.css`). `src/app.css` uses `@import 'tailwindcss' source(none);` with explicit `@source '../src'` and `@source '../node_modules/flowbite-svelte/dist'`. Don't drop `source(none)`.
2. **Deep-import Lucide icons**, never the barrel: `import Download from '@lucide/svelte/icons/download'` (kebab-case). The barrel pulls ~1600 icons (~4000 modules → "stuck" transform). **flowbite-svelte is the opposite** — its per-component subpaths only define a `svelte` export condition (no `default`), so deep imports fail; keep it as the barrel `from 'flowbite-svelte'`.
3. **mdsvex layout needs an absolute path.** `svelte.config.js` passes `fileURLToPath(new URL('./src/lib/components/MarkdownLayout.svelte', ...))` — the `$lib` alias and relative paths both fail from `.md` files.
4. **GitHub Pages base path** — `kit.paths.base` is `/Anki-xiehanzi` in production, `''` in dev. Any reference to a static asset must use `base` from `$app/paths`. Tests stub `$app/paths` via `src/test/appPathsStub.ts` (aliased in `vitest.config.ts`).
5. **Node polyfills** — `vite.config.ts` shims `Buffer`/`process`/`crypto`/`stream`/`path` for genanki-js + sql.js, and excludes `jieba-wasm` from `optimizeDeps`. `.wasm` is in `assetsInclude`.
6. **`.md` is a Svelte route extension** (`extensions: ['.svelte', '.md']`) — docs pages under `src/routes/docs/` are mdsvex markdown.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages (https://krmanik.github.io/Anki-xiehanzi). `test-deploy.yml` runs on PRs.
