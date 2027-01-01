---
title: Studying cards
---

<script>
	import { base } from '$app/paths';
</script>

# Studying cards in Anki

The writing grid, audio and every switch below work while you review.

## Buttons on the card

- **Menu** — what the card shows and how it looks (below).
- **Play audio** — the word again.
- **Show the character**, **Start again**, **Next character** — on cards with the writing grid.
- **Voice** — pick a voice for the example sentences, on cards that have them.
- **Dictionaries** — look the word up elsewhere.

## Menu

Front and back each keep their own settings, from one card to the next. A card lists only
what it can show.

| Section | What you can change |
| --- | --- |
| **Language** | The language of the menu and the meanings, in decks that carry several. |
| **Ask with** | What the front asks with: hanzi, meaning, pinyin, audio or a sentence. |
| **On the card** | Show or hide each field: simplified, traditional, pinyin, zhuyin, meanings and more. |
| **Appearance** | Color hanzi, color pinyin, tone marks, text size. |
| **Writing** | Simplified or traditional, grid, outline, stroke tone color, grid size, stroke width, and how many misses before a hint. |
| **Example sentences** | Pinyin, translation and tone colors of the sentences. |

**Reset** undoes your changes. Anki on a computer forgets the menu when it closes:
**Keep my settings** shows how to make them stay.

Names and order differ a little between decks, and older decks have a shorter menu.

<h2 id="change-the-tone-colors">Change the tone colors</h2>

On a computer, in Anki:

1. Open **Browse** and select a card of the deck.
2. Click **Cards…**, then **Styling**.
3. Near the top, change the five color values and save.

```css
/* Tone colors: change them here */
:root {
  --tone-1: #f44336;
  --tone-2: #fbc02d;
  --tone-3: #4caf50;
  --tone-4: #03a9f4;
  --tone-5: #858585;
}
```

Characters, pinyin, example sentences and strokes all follow, in night mode too. If the deck has more than
one note type (Recognition and Writing), do it once for each.

Use hex values like `#e10000`: in older decks a name like `red` stops the writing grid. To go back to plain text, use **Color hanzi** and
**Color pinyin** in the card's menu.

**Nothing changes?** In decks made before January 2027 a second set of colors further down
wins. Leave the top as it is and paste this at the very **end** of the styling instead, with
your colors:

```css
:root, .card, .card.night_mode, .card.nightMode {
  --tone-1: #f44336;
  --tone-2: #fbc02d;
  --tone-3: #4caf50;
  --tone-4: #03a9f4;
  --tone-5: #858585;
}
.tone1, .ex-tone1, .t1 { color: var(--tone-1); }
.tone2, .ex-tone2, .t2 { color: var(--tone-2); }
.tone3, .ex-tone3, .t3 { color: var(--tone-3); }
.tone4, .ex-tone4, .t4 { color: var(--tone-4); }
.tone5, .ex-tone5, .t5 { color: var(--tone-5); }
```

Keep a copy of your colors. Importing the deck again, or updating its card design, replaces
the styling, so you have to put them in again.

## Writing practice

Draw each stroke in the grid. Strokes are checked in order, and after a few misses the next
one is shown as a hint. **Start again** clears the character.

## Dictionaries

- [Pleco](https://www.pleco.com/) — dictionary (on phone)
- [Youdao](http://dict.youdao.com) — meaning
- [HanziCraft](https://hanzicraft.com/) — character breakdown
- [CharacterPop](https://characterpop.com) — stroke order and stories
- [rtega.be/chmn](http://rtega.be/chmn/) — mnemonics
- [Tatoeba](https://tatoeba.org/en/) — example sentences
- [Wiktionary](https://en.wiktionary.org/) — origin and usage

## Night mode

Cards follow Anki's night mode. Themes set to **auto** switch their colors to the
dark variant automatically; light- or dark-locked themes keep their look.

> **Note:** some changes take effect from the next card, not the one on screen.
