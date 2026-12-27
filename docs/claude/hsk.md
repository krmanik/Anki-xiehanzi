# HSK browser (`/hsk`)

Moved from CLAUDE.md; that file links here.


A separate, much lighter stack from the deck generator — it must never pull the
10 MB `cedict.db.zip` just to show a word list.

- **`scripts/build-hsk-data.mjs`** (`npm run build:hsk`) — offline generator. Reads
  `static/data/cedict.db`, the Old HSK 2012 lists in `data/hsk-2012/`, and the New
  HSK 2025 lists in the submodule, and writes `static/data/hsk/{old|new}-{level}.json`
  plus `index.json`. Committed output; rerun it when any of those sources change.
  Runs on Node's `node:sqlite` and imports `src/lib/dict/pinyinzhuyin.ts` directly
  (Node ≥22 type stripping), so pinyin/zhuyin match the deck pipeline exactly.
- **Traditional forms come from the word list, not `cedict.db`.** The database merged CC-CEDICT's
  variants and kept the last one (昰 for 是, 箇 for 個). The 2025 column was reviewed word by word;
  the 2012 levels borrow it. `/create`, the dictionary and the prebuilt decks read `cedict.db`
  with `src/lib/dict/corrections.json` laid over it (see deck-generation.md); `build:hsk` writes
  both, so the two stay in step.
- **`src/lib/hsk.ts`** — types, cached JSON loaders, and pure search / sort /
  tone-pairing helpers. Unit-tested.
- **`src/lib/hskExport.ts`** — the one field registry (`EXPORT_COLUMNS`) plus
  pure export builders: CSV, TSV, JSON and real OOXML `.xlsx` / `.docx` (JSZip).
  Every format picks from the same field list, so the picker in the UI means the
  same thing whatever format is selected.
- **`src/lib/hskPdf.ts`** — writes the PDF directly with pdf-lib; no print
  dialog. A PDF carries its own glyphs, so it embeds the subset fonts built by
  `scripts/build_pdf_fonts.py` (merged simplified+traditional Kai for hanzi and
  bopomofo, DejaVu Sans for Latin — the Kai faces have no macron/caron vowels,
  which is why tone-marked pinyin came out blank when the browser printed).
  Text is drawn run by run, one font per run. Columns are sized by measuring
  their widest value (capped), the leftover goes to the wrapping columns, and
  every row is the same height — sized to fit ~85% of rows whole, clamping the
  rest with an ellipsis, so nothing overruns its column. `PDF_FIELDS` layers
  drawing rules (type size, colouring, `wrap` for list-valued columns like part
  of speech) onto `EXPORT_COLUMNS` rather than duplicating it. All of that maths
  is pure and unit-tested.
  The CJK subset is ~4 MB and is fetched only on the first PDF export.
- **`scripts/build-hsk-decks.mjs`** (`npm run build:hsk-decks`) — offline deck
  builder. **One `.apkg` per word list**, holding the whole list with a subdeck
  per level, the successor to what `main.ipynb` used to publish. `/hsk` hands out
  the file directly instead of making every visitor generate the same deck (and
  its ~16,000 audio clips) in the browser.
  **One note and one card per word** — hanzi + audio on the front, everything on
  the back: common meaning (`SimpleMeaning`), full definitions, breakdown,
  radical, HSK level, frequency, example sentences and the stroke-practice grid.
  The released decks' four note types + four subdecks per level (`HSK 1::Audio`,
  `::Meaning`, `::Pinyin`, `::Write`) are gone: they quadrupled the notes and the
  deck tree for the same words, and per-level `.apkg` files are gone with them.
  Card layout is `src/lib/hskDeckLayout.ts` (re-exported by
  `scripts/lib/deck-layout.mjs`), so the builder, any preview script and the
  site's "update card design" describe the same deck; `hskDeckModel()` is the
  note type it builds, via the pure `deckModelProps()` in `deckTemplate.ts`.
  **The card is the app's own design** (`deck.ts` → `deckTemplate.ts` +
  `CONSTANTS.DECK_CSS`) — the `char-card` hanzi, the `modal-footer1` control bar,
  the sidebar of field switches, i.e. what `/create` exports and what the
  released v2.x decks looked like. The premium line's panel layout is a separate
  product; **nothing in `scripts/` reads from `premium/`** and the free deck is
  not a premium subset.
  **Both sides can show or hide every field.** `frontOptional` in `cardLayout` puts the
  back's fields on the front too, hidden, with switches and an "Ask with" menu
  (Hanzi / Meaning / Pinyin / Audio / Sentence). Writing is there too, off at first; its
  32 MB of stroke data loads only when switched on (`startWriter`). Example sentences come
  only from `hsk_sentences.db`; a word with no match has none. Each side saves its own choices, the
  front under `ask-` because v2.4 saved the back's under `front`. Keep it one card
  template: a second one makes Anki skip every note when a reader imports the update.
  Anki on a computer forgets the choices when it closes; `ASK_WITH` in the front
  template sets a lasting default.
  It runs the *real* browser code (`src/lib/deck.ts` → `buildDeckPackage`) under
  the Node shims in `scripts/lib/node-env.mjs`, which (a) resolve `$app/paths` to
  a stub whose `base` is the absolute path of `static/` and (b) serve every
  resulting `${base}/data/…` fetch from disk.
  **Audio is injected, not left to `deck.ts`.** Its browser path ends in Edge
  TTS, which is a browser API and fails under Node with "the file buffer is
  empty" on every word — a screenful of stack traces and a silent clip. The
  builder passes `getAudio`, which tries, in order (the submodule's clips are
  ink_brush_chinese's — audio-cmn's Yue Tan, her cloned voice for words she
  never recorded, and `words-reread.json` there for the ten she recorded in a
  reading other than the list's, 还 said huán; refresh this cache when they
  change, since it is read first): the clip cache in
  `.cache/hsk-audio` (keyed by word; clips from the older url-hash cache are
  moved across on sight) · **the submodule's own `New HSK (2025)/Audio` folder**,
  so a full build of that list needs no network · the CDN, for words the checkout
  has not got (the 2012 list has no folder of its own) · macOS `say` via
  `scripts/lib/say.mjs`, whose output is checked with `afinfo` and transcoded
  with `lame`, because the note names an `.mp3` and a valid-but-silent file
  passes every other test. Every clip in a build is reported by source.
  **Stroke data ships whole, never subset** — see `buildHanziData` in `deck.ts`:
  both list decks claim the media name `_hanzi-writer-data.json`, and Anki keys
  media by name across the collection, so two different subsets would have the
  second import strip characters from the first.
  Each deck holds eighteen more languages: `docs/claude/languages.md`. `--no-manifest` builds a
  file that is not released yet without pointing the site at it; the manifest's `options.languages`
  turns on the row about languages in the download popup.
  Output goes to `dist-decks/` (gitignored — upload as GitHub Release assets by
  hand); the only committed artefact is `static/data/hsk/decks.json`, one entry
  per list (`new`, `old`).
- **The v2.3 decks stay linked, not rebuilt.** `DeckLibrary`'s `v23` list points
  at the release assets of the four-card-type decks `main.ipynb` built. People
  mid-collection should not be pushed onto a differently-shaped deck. Those two
  downloads are an **always-open section**, not a disclosure; only the 2021
  AnkiWeb decks stay behind `<details>`. Which of the two lists to learn is
  answered **on each deck card in one line** ("Taking the exam today? Pick this
  one." / "Most textbooks still use this list.") — the separate comparison
  section was cut because the page was too much reading.
- **`scripts/shoot-card-previews.mjs`** (`npm run shoot:card-previews`) — a
  hand-run tool, wired into nothing: it asks AnkiConnect for a real note's
  `cardsInfo` — question and answer HTML exactly as Anki built them, card CSS
  included — then shoots each side in headless Chrome with a `<base href>` of
  Anki's own `collection.media`, so fonts, dictionary logos and the Hanzi Writer
  engine resolve as they do in the app. Written for a card gallery on `/hsk`
  that was then dropped (previewing the free deck beside premium argues against
  the sale), so nothing on the site reads its output today; keep it for
  screenshots of a card design without importing an `.apkg` by hand. Three
  details are load-bearing: the page is **never trimmed horizontally** (a card
  centres its hanzi and left-aligns its prose, so trimming to the ink box tips
  the whole card sideways); the wrapper sets a **sans base font**, because
  Anki's reviewer does and Chrome's default is serif; and shots are taken at
  **2×**. It needs Anki running with AnkiConnect and the deck imported into the
  open profile (premium: `node premium/run.mjs build.ts --levels 1 --audio`,
  then import).
- **`src/lib/hskDecks.ts`** — the manifest loader plus pure lookup/format
  helpers, keyed by list. A list with no entry falls back to the deck creator, so
  the manifest may lag behind the word lists.
- **`src/lib/hskHandoff.ts`** — the sessionStorage bridge into `/create`,
  consumed by `WordSourceInput`. Two producers: the dictionary's word bag, and
  the rows selected on a level page ("Add to my deck" in the bulk bar).
- Routes: `src/lib/components/DeckLibrary.svelte` holds the merged landing page,
  **kept short — readers scan it**: the two HSK download cards first (one
  download button each, level chips linking into the word-list browser, not
  into downloads; `#decks` / `#lists` both resolve there), one row of chips for
  what every deck holds, then three one-line cards for radicals · premium ·
  deck creator, then v2.3 and the folded 2021 decks. Rendered by both `/hsk`
  (canonical) and `/decks` (the older URL, kept alive). The download button
  opens `HskDeckModal`: the same word in both decks side by side (`DeckPreview`,
  pictures in `static/img/shop/preview/`), the free-vs-premium table (`deckCompare.ts`,
  `DeckCompareTable`; the shop's product dialog shows both too), then after the click a "what
  next" step (import, phone sync, follow on Patreon for update emails).
  `src/routes/hsk/[list]/[level]/+page.svelte` is the level page, built on
  `DataTable` (`$lib/ui`): filter, part-of-speech chips (capped by
  `maxFacets`, a level has 30–40 of them), sort, row checkboxes → "Add to my
  deck" / "Export". Rows show hanzi, pinyin, `listMeaning()` (CEDICT notation
  made plain: `CL:` dropped, `為|为[wei4]` → `为 [wèi]`) and part of speech;
  details live in `/dictionary`, one icon away. Audio is `hskAudio.ts` — the CDN
  recording, then syllable clips — so the page never imports `dict/cedict.ts`.
  The dynamic route needs explicit `entries()` in its `+page.ts` — the site is
  client-rendered, so the prerenderer cannot crawl to it.

