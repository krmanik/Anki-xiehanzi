# Optimized card templates (by M. Rizki, @rizkym389)

Hand-tuned versions of the deck's note types. Paste each folder's
`Front-Template.txt`, `Back-Template.txt` and `Styling.css` into the matching
card type in Anki (Tools → Manage Note Types → Cards).

- `voc.v-optim/recognition` — recognition card
- `voc.v-optim/writing` — writing card
- `cloze.v-optim` — cloze card

Adds ruby pinyin over hanzi in Definitions and Dictionary (tap to cycle
simplified / traditional / both, ruby on/off, tone marks or numbers). Colours,
fonts and sizes are CSS variables at the top of each `Styling.css`.

## Media these templates expect

Put these in the collection's media folder. Without them the feature
falls back or shows "unavailable":

| File | Used for | Without it |
| --- | --- | --- |
| `_xhz-cedict.json` | Dictionary | "Dictionary unavailable" |
| `_xhz-sentences.json` | Example sentences ("Load more") | no extra sentences |
| `_xhz-strokes.json` | Stroke order | loads from jsDelivr (needs internet) |
| `_phonemize.js` | Piper offline voice | Piper voice off |
| `_MaterialIcons-Regular.woff2`, `_press.mp3`, link icons | icons, sounds | missing icons |

The decks made at `/create` don't ship the first four files.
