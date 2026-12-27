# Languages (the flag in the header)

Nineteen languages: English and the eighteen of Ink Brush Chinese. The choice is
one browser setting, `xhz.lang`.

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

## The menu

- Both Chinese entries have the China flag; the names tell them apart. The flags
  are in `static/img/flags/` (circle-flags, MIT).
- A phone's header has room for sign-in, the flag and the menu button. Below
  480 px the theme button is in the drawer only, below 360 px the logo is its mark
  alone. Check 320 px after adding anything there.
