# Card templates

Each folder is one Anki card design. The [Create page](https://krmanik.github.io/Anki-xiehanzi/create)
reads this folder when the site is built, so a merged change is live after the next deploy.

| Folder | For | Cards |
| --- | --- | --- |
| [`vocabulary`](vocabulary) | Create page | Recognition, Writing |
| [`radicals`](radicals) | Kangxi radical deck | Recognize, Write |
| [`cloze`](cloze) | Cloze deck | Cloze |

## Use a template

- **New deck:** open Create, go to *Card style*, and pick it under *Ruby pinyin*.
- **Deck you already have:** in Anki, open Tools → Manage Note Types → Cards.
  1. Paste `front.html` and `back.html` into each card.
  2. Paste the CSS into *Styling*. All cards of a note type share this one box, so use
     `merged-styling.css` if the note type has both cards, or the card's own `styling.css` if it
     has only one.

  The note type needs the same field names.

`radicals` and `cloze` are not on the Create page, because their fields belong to those decks.

## Layout

```
templates/
  vocabulary/
    template.json        name, version, cards
    merged-styling.css   CSS for all its cards, to paste into Anki
    recognition/         one folder per card
      front.html
      back.html
      styling.css
    writing/
      …
```

`vocabulary` and `radicals` have a `merged-styling.css`. `cloze` has one card, so it does not need
one. The Create page does not read this file: it uses the `styling.css` in each card folder.

## Change a template

1. Edit the files in place. Do not add a copy, a `v2` folder or a date in a file name.
   `merged-styling.css` is the only exception.
2. If you change a `styling.css`, make the same change in `merged-styling.css`. `npm test` does not
   compare them.
3. Set `version` in `template.json` to today's date, `YYYY.MM.DD`.
4. Open a pull request.

Older versions are in the git history: open the folder on GitHub and press **History**. Commits
from before December 2026 are under the old path, `card templates/`. On a file's
history page GitHub links to them with *Browse history*, or run `git log --follow <file>`.

## Add a template

1. Make a folder named after what it is for, not after a person.
2. Add `template.json`:

   ```json
   {
   	"name": "Ruby pinyin",
   	"about": "One line on what makes it different",
   	"version": "2026.12.22",
   	"for": "create",
   	"cards": [{ "id": "recognition", "name": "Recognition", "about": "Word → reading and meaning" }]
   }
   ```

3. Add one folder per card, named after its `id`, with the three files and nothing else.
4. If it has more than one card, add a `merged-styling.css` next to `template.json`.
5. Run `npm test`. It checks every folder here, including that a `create` template only uses fields
   a Create deck has: `Simplified`, `Traditional`, `Pinyin`, `Zhuyin`, `PartOfSpeech`,
   `SimpleMeaning`, `Definitions`, `Breakdown`, `Radical`, `HskLevel`, `Frequency`, `Examples`,
   `Audio`.

## Media

Colours, fonts and sizes are CSS variables at the top of each `styling.css` and
`merged-styling.css`. File names are set in the `XHZ` block at the top of the script in each front
and back.

| File | Used for | In a Create deck |
| --- | --- | --- |
| `_MaterialIcons-Regular.woff2` | Icons | Yes |
| `_xhz-strokes.json` | Writing quiz | Yes, as `_hanzi-writer-data.json` |
| `_xhz-sentences.json` | "Load more" sentences | No, button hidden |
| `_xhz-cedict.json` | Dictionary | No, link hidden |
| `_press.mp3` | Button sound | No, silent |

The radical templates need only `_xhz-hanzi-writer.js`, which the Kangxi radical deck ships.
