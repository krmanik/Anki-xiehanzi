# Languages (the flag in the header)

Nineteen languages: English and the eighteen of Ink Brush Chinese. The choice is
one browser setting, `xhz.lang`. It changes two things: the site's own words
(`tr.ts`) and what Chinese words mean (`meanings.svelte.ts`).

## The site's own words

- **Every text a reader sees goes through `$lib/tr`.** It is written in English
  where it is used, and that English is its key:

  ```svelte
  {tr('Download deck')}                          {tr('Topic {n} of {all}', { n, all })}
  {trn(count, '{n} word', '{n} words')}          <T k={'Read {link} first'}>…</T>
  ```

- **A new or reworded text needs its row** in `data/languages/*.txt`, one line for
  all eighteen languages, then `npm run build:text`. The build stops at a wrong
  row and lists the texts without one; `src/lib/texts.test.ts` fails until there
  are none. `app.txt` is made from the app's sheets: correct it there.
- **A constant takes `msg('…')`, and `tr(x.label)` where it is drawn.** `tr` in a
  constant keeps the language the page started in. `msg` alone shows English, and
  nothing fails: check a new one with another language picked. Keep comparing,
  storing and naming by the English (tab ids, file names, deck names).
- **Never build a sentence out of pieces.** Word order differs; use one text with
  {holes}. A number that decides the form is `trn`: Russian has three, Arabic four.
- **`^` tells two uses of an English word apart**: `Back` goes back, `Back^side` is
  the back of a card. What follows it is never shown.
- **`~` only separates plural forms** in a sheet. Write ranges with –.
- Texts in data files are looked up the same way. `scripts/text-keys.mjs` knows
  which: topics, grammar (`^grammar`, `^slot`), exam papers, radicals (`^radical`),
  books, shop, card templates. A new file with texts is added there.
- **Tone:** informal where an app would be (tú, du, tu, je, ти, sen, 你), polite where
  it has to be (vous, вы, आप, です/ます, 해요체). Deck, card, review and radical have
  one word in each language: look in the sheets before adding another.

**Stays in English on purpose:** docs, Privacy and Terms, titles of books, products and
decks, names of card types and note fields, exported lists (on a card of `/create`
only the meanings are in the reader's language, below; the ready-made decks have more),
CC-CEDICT definitions of words outside the HSK, translations of example sentences
and stories, `<meta>` descriptions. `/books` and `/shop` say in one line that the
books and cards are in English. There are no addresses per language: every page is
prerendered in English, so search engines see one site.

## Reading direction

Arabic turns the page round (`dir="rtl"` on `<html>`).

- **Write `ms- me- ps- pe- start- end- text-start border-s rounded-e`, never `ml- mr-
  left- right- text-left`**, or the page is half turned. What has no logical form
  (gradients, `translate-x`, `origin`) takes an `rtl:` variant.
- Chinese, pinyin and English inside it run left to right: give them their `lang`.
  `app.css` turns the direction for `[lang^=zh]` and `[lang=en]`, and mirrors
  Lucide's arrows and chevrons.
- Cards, book pages, the PDF view, landscapes and docs are `dir="ltr"` in every language.
- `scrollLeft` is negative in Arabic.

## Room for long words

French and Russian labels run half as long again as English ones. Let a label wrap
(`line-clamp-2`, not `truncate`; no fixed height). A row that must stay one line — the header,
the Learn tabs — takes `{@attach squeezeToFit(steps, texts.language)}` (`$lib/ui/squeezeToFit`):
it sets `data-squeeze` only when the words do not fit, and the row's classes say what each step
gives up (closer links, then "Sign in" as a picture). Check a new row in French, Russian and
Arabic at 360 and 1280 px.

## Loading

`app.html` fetches the texts of a language picked earlier before the page's code, and
holds the page back for them (`data-language="waiting"`, 1.2 s at most), so nobody
sees English first. A file that fails leaves the page in English; the menu says so.

## Word meanings

- **The texts come from Ink Brush Chinese and are corrected there.**
  `npm run build:meanings` reads `../ink_brush_chinese/data/source/languages/`
  (`INK_BRUSH=<path>` for another checkout) and writes
  `static/data/meanings/<code>.json`, one file a language, 160-250 KB gzipped,
  fetched only when that language is picked. They are AI translations no native
  speaker has read; the menu says so.
- **A text belongs to a level and a reading.** A word with one text and one
  reading is a plain string. Any other is rows of `[levels, pinyin, text]`: 长 is
  "long" as chang2 at level 2 and "to grow" as zhang3 at level 3. Pass what the
  page knows: `<Meaning word level pinyin english />`.
- **Characters taught in one use only.** A course teaches 白 as "in vain" and 场
  as a measure word: right at that level, wrong in a dictionary or an old list.
  `characters.txt` in the app has a row for 45 of them with what they mean on
  their own ("white"). Their taught rows end in a `1` and show at their level
  only. Found another one? Add its row there; both products pick it up.
- 128 words of the Old HSK have no text and stay in English.
- `meanings.ts` is the pure half (tested in Node), `meanings.svelte.ts` the state.
  The words stay in the old language until the new file is here, so a page never
  goes blank.
- **Learn asks in the picked language.** `path.chapters` carries it in `m`, with
  the English in `en`; `sameMeaning()` keeps two words that come out alike from
  being choices for one question.
- Show a meaning in a `<bdi lang>`: Arabic keeps its brackets and full stops in
  place inside a left-to-right line.

## Meanings on the cards of `/create`

- **English, the reader's language, or both** (`create/MeaningChoice`): an English
  site names the language in a menu, any other starts in "both". `cardMeaning.ts` is
  the choice (light: saved decks carry it), `cardLanguage.ts` puts the texts on the
  words as `Word.own`, and `buildNoteFields`, the previews and the CSV read them there.
- **A deck in English must not change by a byte.** So nothing is added to the card's
  CSS or templates: `lang`, `dir` and the smaller English line are in the field itself.
- Definitions, common meaning, character breakdown, and with "own" the parts of
  speech. A reading or word without a text stays in English, and the page counts those.
  Titles on the card, radical names and sentence translations are English.
- A build waits for the texts and stops when they do not load: it never falls back
  to English unasked. A deck saved before the choice existed is reopened in English.
- `npm run build:meaning-lists` writes the same texts for the
  HSK-3.0-words-list repo, one `.txt` per language with every New HSK level, and one per level.

## The ready-made decks

- **One deck, nineteen languages.** The notes are the English ones, byte for byte. The other
  languages are files packed beside the stroke data, two each: the meanings
  (`static/data/meanings/`) and the words on the card (`static/data/cards/`), 3.4 MB for all.
  So a deck that already sits in a collection gains them by an import that touches no note.
- `src/lib/dict/cardLanguages.ts` is the script on the card: "Language" is the menu's, any mix of
  "Meanings in" goes under it. It starts in the language of the computer or phone.
- **It finds a meaning the way the site does** (`meaningOf`, `readingMeaning`); the test runs both
  over every word of both lists. Change one and the other has to follow.
- **The file names carry a stamp** (`cardFiles.ts`), because Anki never replaces a `_` file under
  the same name. `scripts/build-card-texts.mjs` writes both, after `build:text` and `build:meanings`.
- A missing or late file never stops the card: English shows, and the menu says to sync.
- **A reader's correction** is a line `fr: text` in SimpleMeaning or Definitions, made with
  "Fix a meaning". It syncs and it stays (see `data/note-dates.txt` in `deck-generation.md`).
- The card's texts are in `data/languages/card.txt`; every `msg()` in the files listed in
  `build-card-texts.mjs` is picked up. A menu tile has room for about ten letters on a line.
- 128 words are only on the Old HSK list and have no translation: they show English.
- Sentence translations are English: there are no others.

## The menu

- GitHub is the last picture at the top right. `squeezeToFit` drops it first in the longest languages
  at 1120 px; the footer and a phone's ☰ menu have it too.
- Both Chinese entries have the China flag; the names tell them apart. The flags
  are in `static/img/flags/` (circle-flags, MIT).
- A phone's header has room for sign-in, the flag and the menu button. Below
  480 px the theme button is in the drawer only, below 360 px the logo is its mark
  alone. Check 320 px after adding anything there.
