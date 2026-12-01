# My words (`/words`) and Send to Anki

Moved from CLAUDE.md; that file links here.


- **`src/lib/myWords.ts`** — pure parsing/merging plus thin localStorage
  helpers. Three things live there: **saved decks** (every Download or Send
  on `/create` saves the words + card settings under the **deck name**, which
  is the key because the deck id hashes the name — one entry is one deck in
  Anki), the **draft** (the words on `/create` right now, auto-restored on the
  next visit with a "Start over" button; cleared once the deck is saved) and
  the dictionary's **word bag** (`BAG_KEY`, written by `/dictionary`). Words
  are stored as strings and looked up again on reopen — a `Word` carries every
  field's HTML and thousands would not fit. A draft about to be replaced by a
  hand-off is saved as a deck first, never thrown away. Backup / Restore is a
  JSON file; restore **merges** (same name → newer `savedAt` wins, and a
  winner with no settings keeps the loser's).
- **The hand-off carries a next step** (`PendingWords.then`): `export` lands
  on Export once the words are in (the level page's "Add to my deck", the
  dictionary, a reopened deck), `send` also presses Send. A reopened deck
  carries `deckName` + `settings` (validated by `parseSettings` — all or
  nothing). `WordSourceInput.importPending()` is the one import path.
- **Send never goes blind** (user ask, 2026-11-06: a click "may overwrite or
  save to another deck"). Send opens `SendToAnkiModal`: Anki's own decks
  (`sendableDecks` — filtered decks are left out, and a typed name that is or
  sits under one is refused, `targetProblem`: Anki's importer makes
  "Name 1730…" beside a filtered deck), or a new deck by name (pre-filled with
  the page's name; a name Anki already has resolves to that deck,
  case-insensitively). **Every Send opens it — there is no way to skip it**: it
  counts the notes the chosen deck holds (`countNotes`), shows the caller's
  `checkTarget` line if any, the apricot "May overwrite" note, and sends only on
  "Confirm and send" / "Create and send". The HSK modal uses it `fixed`.
  Pure half: `src/lib/anki/sendTarget.ts`.
- **Every `/create` deck has a note type of its own** (user choice,
  2026-11-06: "every deck complete"). `deckNoteTypeId(deckName)` seeds the id
  (in [4·10⁹, 4·10⁹+2³²), clear of `DECK_MODELS` and Anki's timestamp ids) and
  note GUIDs are seeded on it, so every word of a send lands in the chosen deck,
  the same word in two decks is two notes, one deck's design never restyles
  another, and re-sending a deck updates it in place. Its fields are fixed
  (`DECK_NOTE_FIELDS`, all 13) whatever the card shows. **Why, measured on
  Anki 25.09 with the app's own packages:** Anki's (legacy) importer — the one
  AnkiConnect's `importPackage` runs — matches a note type on field names *in
  order* plus card names; any difference makes it add a renamed copy
  ("…-92c22") and **skip every incoming note whose GUID it already has**, with
  no error. With fields following the card layout and one shared id for every
  deck (and the HSK release), dragging a field, picking another tile, or
  having the HSK deck installed made a send silently drop the words.
  The prebuilt HSK decks keep the shared `DECK_MODELS` (no `deckName` passed).
  Decks sent before this change get their words a second time on the first
  re-send; the modal says so (`legacyNote`), and the HSK modal warns when the
  collection holds its shared note type in another layout (`layoutNote`).
- **A re-send lines the note type up first** (`anki/noteTypeAlign.ts`): card
  types new in the design are added to Anki's copy (`modelTemplateAdd`), card
  types the design dropped are **kept** (put back into the package as Anki has
  them — deleting a card type deletes its reviews), missing fields are added and
  reordered; a field Anki's copy has that the package does not fill refuses the
  send. Then the importer sees the same schema and updates.
- **Cards go through a holding deck** (`holdingDeckName`, `_xhz-incoming-…`):
  the package is built into it and `sendPackage`'s `moveTo` moves the cards to
  the chosen deck and deletes it (never before it is empty). The importer copies
  the package deck's (empty) description onto a deck of the same name, so
  importing straight into a reader's deck wiped its description. It also gives
  the exact count: notes in the holding deck that were not on the note type
  before (`noteType`) are the new ones — the result line (`sentNote`) says
  "N added; M already there, updated in place".
- **Anki 25.09 duplicates cards by itself** after a template edit when a note
  type's cards are not stored note by note (a card type added later) and SQLite
  reads them in id order — which it does in a *small* collection once stats
  exist. Reproduced with Anki's stock "Basic", 20 notes: add a card type, edit a
  template, 40 cards → 80; with 1,500 other notes it does not happen. A send
  that changes the design edits templates, so `hasDuplicateCards` checks
  afterwards (card count per card type vs note count — not `cardsInfo`, which
  ships every card's HTML) and the result tells the reader to run Tools → Check
  Database, which deletes them. An unchanged re-send or a CSS-only change never
  sets it off.
- **Test sends headless, never with an Anki window**: a stand-in server that
  answers AnkiConnect's actions with code copied from the add-on, over
  `anki.collection.Collection` + `AnkiPackageImporter` in Anki's venv python,
  with the real TS client driven from Node (`scripts/lib/node-env.mjs`). See
  memory: test Anki.
- **Anki freezes while it receives a send** — AnkiConnect reads the request
  body 1 KB at a time on Anki's main thread (15 MB took 11–50 s, nonlinear).
  `sendPackage` therefore drops every media file the collection already has
  (`trimPackage`; the importer would keep the existing file anyway), and
  `/create` passes `fetchFromUrl` so Anki downloads the 32 MB stroke file
  itself (~7 s, once per collection). Measured on a test Anki: first send
  40 s → 4 s stall, re-send 11 s → 0.3 s. The HSK modal's `url` send still
  has Anki download the whole release file on its main thread.

- **Update card design** (`src/lib/anki/designSync.ts`, `UpdateDesignModal`;
  "Already have it? Update its card design" in `HskDeckModal`, desktop only).
  Re-importing does not fix an old design: Anki's importer refreshes a note
  type only when field *and* card names match exactly, otherwise it adds a
  renamed copy and leaves the existing notes on the old one. So this reads the
  installed note type **by id** (`findModelsById`, so a renamed one is found)
  and pushes into it, addressing every later call by the installed *name*
  (the add-on's model actions look up by name): helper files first
  (`storeMediaFile` — icon font, logos, persistence, writer engine), missing
  fields appended (`modelFieldAdd`, never removed or renamed), the fronts and
  backs of card types both sides share (`updateModelTemplates`), then the CSS.
  Card types the design adds are **left out** (adding one makes new cards to
  review). **A note type holding a card the design doesn't know is refused**
  — the CSS is one sheet per note type, so it would restyle that card too;
  on the user's real collection the no-audio type held a `/create` deck's
  "Standard" card. The confirm step names the note type, its note count and
  decks, and says notes and reviews are kept, hand edits replaced.
  **Three entry points, one modal**: the HSK deck modal (by model id), each
  saved deck on My words (a paintbrush, desktop only) and the radical deck
  modal. A My words deck is rebuilt from its saved settings
  (`savedDeckModel`) and its note type is found **through the deck's notes**
  (`readInstalledForDeck`), not by id: a deck sent before each deck got its own
  note type sits on the shared HSK id, and Anki re-numbers an imported note
  type whenever its fields or card names differ. The radical deck passes **both** note types (Recognize,
  Write — `radicalModelProps`, which both radical builders also package) with
  the options picked in the modal; one the collection lacks is skipped, media
  is stored once, and a media file's bytes are checked (`check`) before it is
  stored. The write path has been run against a real Anki — a second
  instance with its own base folder, never the user's collection (see
  memory: test Anki).

