# Optimized card templates (by M. Rizki, @rizkym389)

Hand-tuned versions of the deck's note types. Paste each folder's
`Front-Template.txt`, `Back-Template.txt` and `Styling.css` into the matching
card type in Anki (Tools → Manage Note Types → Cards).

- `voc.v-optim/recognition` — recognition card
- `voc.v-optim/writing` — writing card
- `rad.v-optim/recognition` — Kangxi radical deck, Recognize card
- `rad.v-optim/writing` — Kangxi radical deck, Write card
- `cloze.v-optim` — cloze card

Adds ruby pinyin over hanzi in Definitions and Dictionary (tap to cycle
simplified / traditional / both, ruby on/off, tone marks or numbers). Colours,
fonts and sizes are CSS variables at the top of each `Styling.css`.

## Media these templates expect

Put these in the collection's media folder. File names are set in the `XHZ`
config block at the top of each Front/Back template.

| File | Used for |
| --- | --- |
| `_xhz-cedict.json` | Dictionary (shows "Dictionary unavailable" without it) |
| `_xhz-sentences.json` | Example sentences, "Load more" |
| `_xhz-strokes.json` | Writing quiz stroke data |
| `_press.mp3` | Writing quiz button sound |
| `_MaterialIcons-Regular.woff2` | Icons |

The decks made at `/create` don't ship the three `_xhz-*.json` files.

The radical templates (`rad.v-optim`) need only `_xhz-hanzi-writer.js`, which
the Kangxi radical deck already ships.
