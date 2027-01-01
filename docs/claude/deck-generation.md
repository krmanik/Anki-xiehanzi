# Deck-generation architecture

Moved from CLAUDE.md; that file links here.


The deck generator is the heart of the app. Layering matters because correctness is unit-tested at the pure layer and the exported `.apkg` byte output must not drift.

- **`src/lib/deckTemplate.ts`** — pure. Builds Anki note templates + CSS from a `TemplateOpts`. No genanki-js / sql.js / DOM / `$app/paths`. This is where card layout, element ordering, groups, and per-card-type element styles are computed. Heavily unit-tested.
- **`src/lib/deck.ts`** — the impure orchestrator. Pulls in `genanki-js` (`.apkg` packaging), `sql.js` (dictionary DBs), `jieba-wasm` (segmentation), `@kingdanx/edge-tts-browser` (audio). Re-exports much of `deckTemplate.ts` for back-compat. **Model IDs, templates, and media list must stay identical** — extracted verbatim from the original React `create.tsx`.
- **`src/lib/noteFields.ts`** — pure. One word → the HTML of every note field.
  **The card leads with the reading the word list names.** CEDICT's `pinyin`
  array is not ordered by commonness (和 lists hè first, 行 lists héng first),
  and the hero leans on the order twice over: `colorChars()` colours the hanzi by
  copying the tone spans out of the *first* `.meaning-container`, while the hero
  pinyin comes from `commonReadingIndex`. When those disagreed 和 came up blue
  for the fourth tone over a hé the recording says in the second — a buyer
  reported exactly that. `commonReadingIndex(readings, listSyllable)` now takes
  the list's own reading (numbered as the 2012 lists carry it, tone-marked as the
  2025 lists do; a lowercase reading beats CEDICT's capitalised proper-noun one),
  and `buildNoteFields` reorders the four parallel per-reading arrays so that one
  reading sits at index 0 everywhere. Every reading still ships — this reorders,
  it does not drop. `lookupWord` fills `listSyllable` from the HSK 2025 list
  (`listReadingOf` in `dict/cedict.ts`: `corrections.json` first, then
  `hsk_words.json`, which is mostly the 2012 list: 了 le, 的 de) — for `/create` and the offline deck builder alike; a word on no
  HSK list falls back to the longest-definition heuristic. The `/create` word
  rows print only this reading.
  **A common meaning that repeats the definitions is blanked only beside them**
  (`commonMeaningStandsAlone`): Writing, Beginner, Reading and Sentences print it
  alone, and blanking it there left a third of the HSK 1 words with an empty front.
  **Every reading can be heard.** With `readingAudio` (decks that carry audio),
  a word with more than one reading gets a speaker after each reading's pinyin
  in the definitions box (`readingAudioButton`): the lead reading clicks the
  note's own replay button in `#audio` and falls back to its syllable clips;
  every other reading plays its syllable clips back to back. The clips ship as
  `_xhz-syl-<syllable>.mp3` (from `static/data/audio/syllables/`, identical
  bytes in every deck, so one name per clip); `readingClipMedia()` is the list a
  builder packs. The button sits *beside* `.pinyin` in a `.reading-line`, never
  inside it — the card script tone-colours `.pinyin` by rebuilding it from its
  text, which flattened the icon into the word "volume_up", and a collection
  holding an older template keeps doing that. Its onclick carries its own code.
  **Measure words and cross references print as the card does**
  (`formatDefinition`): CEDICT writes `冊|册[ce4]`, traditional first and
  numbered, and the chip said "冊/册 ce4" — it now leads with 册, keeps 冊 as an
  aside when they differ, and says cè; `書經|书经[Shu1 jing1]` becomes
  `书经 [Shū jīng]`. `toToneMarked` / `markNumberedPinyin` (`syllables.ts`) do
  the conversion. **Radical chips name the radical** (辶 chuò · walk):
  `characterBreakdown` looks each radical up in `static/data/radicals/index.json`
  via `radicalsByGlyph`, which also maps the 15 alternate glyphs cedict uses
  (⺼ → 肉, 釒 → 金, …). 阝 is two radicals: `radicalOf` reads the side it stands on, 阜 "mound" on
  the left (院), 邑 "city" on the right (都).
- **`src/lib/cardLanguage.ts` / `cardMeaning.ts`** — meanings in another language, alone or
  over English (`Word.own`). Rules in `docs/claude/languages.md`.
- **`src/lib/cardDesigns.ts` / `templateLibrary.ts`** — whole hand-written cards from the
  repo's `templates/` folder. `templateLibrary` globs the folder (Vite only: never import it
  from `scripts/`) and `ensureDesigns(tabContent)` loads the card files; `cardDesigns` is the
  pure half `buildNoteTemplates` hands over to when a card type has a `design` id. **Await
  `ensureDesigns` before building or previewing**, or the builder throws. A note type has one
  stylesheet, and a design styles the same ids as built cards, so a deck is all designs or none.
  The template files are never edited for Create: the stroke file name, the tone switches and
  hiding what needs premium-only files (dictionary, "Load more") are applied at build.
  Each template has one `styling.css` for all its cards, as Anki has one per note type: with a file
  per card, the last one restyled the others' button bar.
- **`src/lib/cardPresets.ts`** — pure data + builder for one-click front/back presets (Beginner / Intermediate / …). Chrome tokens (`CONTROL_BUTTONS_TOKEN`, `SEPARATOR_TOKEN`) default to the back side per Anki convention.
- **`src/lib/tone.ts` / `tonePresets.ts`** — pure tone-color palettes + hanzi/pinyin colorization.
  A built card's palette is set **once**, in the block at the top of the styling (`withTonePalette`);
  every tone rule reads `var(--tone-N)`. People edit that block in Anki (`/docs/studying`), and a
  second palette lower down used to undo their change. `toneColors.test.ts` makes that edit on every
  stylesheet the site ships. The writer reads colours through `CSS_COLOR_JS`: hanzi-writer throws on
  anything but hex and rgb(), so a typed `red` left the writing cell empty.
- **`src/lib/cardThemes.ts`** — pure visual theme groups + element-style merging.
- **`src/lib/dict/cedict.ts`** — impure dictionary layer. Loads `cedict.db` + `hsk_sentences.db` (SQLite via sql.js, unzipped from `static/data/*.zip`) plus JSON glosses. Provides lookup, POS, classifiers, HSK level, frequency, per-reading definitions, example sentences.
- **`src/lib/dict/corrections.ts` + `corrections.json`** — `cedict.db` and `hsk_words.json` stay as
  released; what they got wrong is laid over them at lookup: traditional forms (箇 → 個), lead
  readings and stale glosses from the 2025 list, and words no longer in the syllabus. Written by
  `scripts/build-corrections.mjs`; forms outside HSK are reviewed by hand in
  `data/traditional-fixes.json`. **`stableNoteGuid` still seeds with the forms a
  note first shipped with (`noteSeed`)**, or a re-import duplicates every corrected note;
  `data/note-id-seeds.json` holds the words whose simplified form was wrong (着名 → 著名).
- **`src/lib/dict/simplify.ts`** — traditional input to simplified. A word is looked up as typed
  first: converting blindly turned 著名 into 着名.
- **The card's menu** — `src/lib/dict/cardMenu.ts` (markup, script and `MENU_CSS`), its rows from
  `menuSections()` in `deckTemplate.ts`. Free decks, `/create` and the premium HSK decks use it;
  premium brings its own `prefKey`, `mark` and `gridRoom`, so keep those three as hooks. **Its cloze and
  chengyu decks still have the old sidebar** (`sidebarSections`, `DECK_CSS` and the scripts of
  `contants.ts`), so those exports stay as they are.
  - The header is our own landscape (`_xiehanzi-art-day.svg`, `-night.svg`, drawn by `build_scenes.py`)
    with the logo. **Our art in a deck is named `_xiehanzi-…`, and changed art gets a new name**: Anki
    has one media folder for all decks and never replaces a file that starts with `_`.
    `deckMedia.test.ts` pins each name to its picture.
  - Under the picture stands which side is being set, as a title of its own, not as a line of the logo.
  - Desktop Anki (body class `fancy`) gives every button its own shadow: the menu's take it off.
  - AnkiMobile can hold a card in a moved layer, where `position: fixed` counts from the card. A closed
    right-hand drawer waits in place, faded out; parked off the screen it made the card wider.
  - The sentence-voice module styles every `label` on the page and logs any promise nobody caught:
    keep the `.sidebar label` guards, and catch.
  - Desktop Anki forgets settings when it closes. "Keep my settings" gives a line for the front
    template (`var KEEP`); it is shown on a computer only.
  - The bottom of the menu tells us of a problem, by mail or as a GitHub issue (`REPORT_ROWS`,
    `report()`), with the word, side and language in the draft. The address is in `src/lib/contact.ts`.
    Desktop Anki asks once before it opens a mail link, so the address is printed as well.
  - One page shows many cards. A card without languages may follow one with them, so nothing may
    trust a global of the card before (`CARD_LANGUAGES` is cleared by `LANGUAGE_SLOT`).
- **`data/note-dates.txt`** — when each released note's text last changed. Anki's importer keeps the
  newer of two notes, so an unchanged note must keep its old date, or a new release would write
  over the reader's own corrections. `build-hsk-decks.mjs` reads and writes it; "0 notes have a new
  text" is what a release with only a new design must say. Commit it with the release.
- **Hiding stroke practice** — the sidebar's Writing → Show writing row (`text-writing`) puts `no-writing` on
  the body; the cell, its buttons and the other writing rows go with it.
- **Tone marks off** — "Tone marks" under a side that has Pinyin (`CardSides`) sets `frontToneMarks` /
  `backToneMarks`; `false` starts that side's pinyin plain (#84). Such a side saves its switches under
  `front-plain-` / `back-plain-`, since all card types share `front` / `back` and an ordinary card saves
  the marks as on.
- **Body classes and desktop Anki** — Anki keeps one page for the review and sets `body.className`
  again after a question's scripts have run, so classes set there (`no-hanzi-color`, `no-writing`,
  `hide-ex-pinyin`, …) were lost on every front. `keepClassesScript` puts them back from
  `onUpdateHook`. It knows them by their `no-` / `show-` / `hide-` prefix: name new ones that way.
  `.card` itself arrives only after the first card's scripts: never measure what `.card` sizes.
- **Never a `<script src>` to a server on a card** — the sentence voice (`ANKI_TTS_SCRIPT`) is a
  module on a CDN, added to `<head>` by an inline loader. As a tag it held back `DOMContentLoaded`,
  so on a slow network a card loaded as its own page got its tone colours late; desktop Anki waits
  for every script tag with a `src` before it shows the card, so there the card stayed blank.
  `async` cures only the first.
- **`src/lib/dict/sentences.ts`** — pure example-sentence ranking (difficulty + length score); DB lookup stays in `cedict.ts`.
- **`src/routes/create/+page.svelte`** — the UI orchestrator (~400 lines) wiring all of the above: word/paragraph/file input → segmentation → dict lookup → live `CardPreview` → `.apkg` export. The bulk of the UI lives in extracted components under `src/lib/components/` (`WordSourceInput`, `WordReviewTable`, `CardCustomizer`, `AppearancePanel`, `ExportPreview`, `ExportSuccess`, …).
  **Three steps: Words → Card style → Export** (`create/CreateSteps`). Words
  come first and stay mounted (hidden) on the other steps, so the `/hsk`
  hand-off and a running import are never cut off — `WordSourceInput` consumes
  the hand-off in its own `onMount` (which runs before the page's) and reports
  it through `onimport`. Card style leads with **tiles** (`STYLE_PRESETS` in
  `cardPresets.ts`: Standard = `newCard()`, Beginner, Writing, Reading,
  Tones, Sentences, HSK Exam); `matchPreset` lights the tile the deck is, and a
  hand-edited deck gets a replace/add confirm instead. A tile whose card
  carries Audio (`presetNeedsAudio`) turns the audio switch on; a tile
  without it leaves the switch alone. Under the tiles, **On the card**
  (`create/CardSides`, pure half `cardSides.ts`) shows a Front and a Back
  column of what each side prints, plus "Add to the <side>" chips; drag
  reorders or moves across, ←/→ ↑/↓ Delete from the keyboard. A column is the
  shared `order` filtered to its side, so a reorder moves the item on both
  sides. The preview beside it is one frame flipped Front/Back and follows
  the column in focus. Card types, appearance and the customiser sit under
  "Advanced". The deck name (`defaultDeckName`: "My words — 6 Nov", "HSK 3 —
  6 Nov") and download live on Export; deck ids hash the name, so a second
  export the same day updates the same deck.
  Every step ends in `create/StepBar`, pinned to the bottom of the viewport
  (Back · middle slot · Next); on Words the middle slot is the word `Pager`
  (`$lib/ui/Pager.svelte`) and the rows scroll in their own box above it.

