# Design: the river landscapes and picture cards

The whole site is one river journey, drawn by us. Bright flat pictures, white cards, no beige, no
photos of paintings, no cast characters in new work.

## Scenes

- `scripts/build_scenes.py` draws every landscape and writes `src/lib/assets/scenes/*.svg`. Change the
  script, never the SVGs (only `hills.svg` and `hills-night.svg` are by hand).
  - `river-*`: the homepage's tall view. `strip-*`: above every other page. `shore-*`: over the footer,
    the only ones with a near shore. `level-1` to `level-7`: one picture per HSK level (boat, bridge,
    village, bamboo, pavilion, pagoda, summit at night).
- `src/lib/scenes.css` puts them on the page: `.xhz-scene` with `data-mood` (the light),
  `data-shape` (which drawing) and `data-fade` (which edge dissolves). The skies are CSS gradients;
  the drawings are transparent. Dark mode turns every mood into the same night.
- **No hard edges between sections.** `data-fade` follows a smooth curve over `--mist` (300px on the
  homepage). A scene that meets the page ends in open water: fading a solid green shore looked dirty,
  and a wave-cut edge read as a line.
- The homepage is one day: morning, sky, sunset, evening behind the books (`.xhz-evening`), night,
  and the footer goes on from that night (`<SiteFooter night>`).
- `+layout.svelte` draws the strip above each page: `full` for top pages, `low` for lessons, stories
  and papers, none for the homepage. Titles stand below it, so no text sits on the drawing.
- **The landscape belongs to the page, never to a card.** Put inside cards too, every page showed the
  same river twice (tried, rejected). A card has its own picture when that picture means something
  (its section, its level), otherwise a plain white face or `.xhz-tint`.

## Colours

- One colour per section, the same on its homepage card, its landscape and its titles: `moodOf()` in
  `nav.ts` picks the mood, `[data-section]` in `scenes.css` gives `--section` (under white text) and
  `--section-ink` (text on the surface, lighter in dark mode).
- `[data-level]` does the same for an HSK level, from the `--xhz-level-n` tokens.
- Inside either one the working tokens follow: `--xhz-fill` (primary buttons, picked chips and tabs),
  `--xhz-accent` (rings, links, bars), `--xhz-sunk` and `--xhz-line` (wells and hairlines, a tint
  instead of grey). So use `bg-fill`, `text-accent`, `bg-sunk` and never a section's colour by name.
  Green (`ok`) stays for right answers and progress. Level 4 takes its wells from the sky:
  a tint of orange is beige. No brown: HSK was amber, which under white text is brown; it is violet now. An open book on paper keeps its own.

## Pieces (`src/lib/components/scene/`)

- `SceneCard`: picture on top, a hanging label with a Chinese word, a white half with a centred title.
  Buttons in it: `SECTION_BUTTON`, and `SECTION_LINK` for the quieter one.
- `CardArt`: the six section pictures. `LevelArt`: a level's picture with its brush number.
- `EmptyScene`: a page with nothing on it yet, and the error page (`+error.svelte`).
- `PaperArt`: the small pictures on the worksheet and flashcard templates, one per template id. A new
  template needs its rows (`SHEETS`) or its two sides (`CARDS`) there.
- `.xhz-tint`: a tile in a soft wash of its section. `.xhz-glow`: the same colour as a glow behind a
  picture on the open page (stories, reader). Large filled colour boxes there were rejected as heavy.
- The Learn tabs keep the scroll position (`data-sveltekit-noscroll`; `learn/+layout.svelte` stops at
  the new page's start): scrolling to the top brought the tall landscape back on every click.
- A bar that sticks under the nav is a floating card like the nav itself; a full-width band showed as a box against the landscape.
- `Puff`: a cloud over a card's edge. Keep it off text and links.
- `LevelRoute` (homepage): the levels as stops on a river, each a link to its level, with a boat that
  sails to the one pointed at. One colour only; seven coloured buttons were tried and dropped.
- The homepage's three buttons (Start learning, Create a deck, Free Anki deck) stand under the headline.
  Nothing in the drawing may stand behind them: check the pagoda and the boats at every width.
