# Reader (`/tools/reader`)

Open an EPUB, PDF, text or subtitle file (or paste text) and tap any word. Files are read in the
browser and kept in IndexedDB (`xhz-reader`); nothing is uploaded.

## Where things are

- `src/lib/reader/` — the logic. Pure and unit-tested (`reader.test.ts`): `book` (types,
  `paginate`), `text`, `subtitles`, `pdfText`, `segment`, `pages`. The rest touches the browser:
  `epub`, `pdf` (pdf.js), `library` (IndexedDB), `words` (segmenter + `cedict.db`), `prefs`, `speech`.
- `src/lib/components/reader/` — `Shelf`, and `BookView` over the whole screen: `TextView` (pages
  or a scroll) or `PdfPages`, with `ContentsPanel`, `WordsPanel`, `ReaderSettings`, `PageSlider`.
- The open book is in the address (`?book=<id>`), so Back closes it and a reload keeps the place.
  The id is a hash of the file, so the same file twice is one book.

## Pages of text

- `TextView` lays a section out in CSS columns inside a sideways scroller with snap points, so a
  finger drags the page itself. Two pages side by side from 960 px.
- **Set a column count and a width.** With a count of one alone Safari makes no columns, and
  everything after the first page is unreachable.
- **The page turn is our own animation**, with snapping off while it runs. The browser's smooth
  scroll loses a turn when the next key comes before it is done.
- `hold` is the word to come back to after a resize, a new size or a late font. Only a move by
  the reader changes it; otherwise the place creeps back a little with every resize.
- A section is at most about 2,400 characters (`paginate`): each word is an element, and a longer
  one takes a slow phone too long. The first paragraphs are drawn first, the rest is only ever
  added after them, and the next section is read ahead.
- Page numbers cover the whole book. The open section's count is real, the others are guessed by
  lines (`pages.ts`) and replaced once seen, so the total may move by one or two.

## PDF

- `PdfPages` places every page by arithmetic and draws only those near the window. A canvas is
  emptied when its page goes: Safari keeps the memory otherwise.
- **Do not call pdf.js's `getTextContent()`**: it loops over a stream with `for await`, which iOS
  Safari cannot. `pageLines` reads the stream by hand.
- Text in a named Chinese encoding needs the character maps bundled in `pdf.ts`.
- Phones show a PDF as text at first; the button in the bar shows the pages.
- A scan has no text to tap; `parsePdf` says so when it is opened.

## Rules

- The bars keep their space when they fade on a phone, so nothing moves.
- The reader's theme is put on `<html>` while a book is open and taken off again on closing. Paper
  is the light theme plus `data-paper` (`app.css`).
- The phone's status bar and toolbar take the page's colour through `$lib/ui/browserBars`
  (`use:browserBars` on any full-screen room). Safari from iOS 26 ignores `theme-color` and looks
  only at newly fixed elements, so a new theme makes new edge strips.
- Storage reads give up after 8 s with a message: a stuck transaction in another tab would
  otherwise leave the page waiting forever.
- Words up to the chosen HSK level, marked by hand, or mastered in Learn count as known; the rest
  get pinyin and an underline.
- Reading aloud is Piper (`$lib/dict/piperTts`, 92 MB once: voice, speech data, runtime); the device's own voice only when Piper
  cannot load. The model stays loaded and the next sentence is made while one plays: loading per
  sentence left a second or more after every full stop.
- `VoiceLoading` covers the book whenever the voice loads, with one bar over all three files; Cancel stops the download.
- Pauses are ours (`$lib/dict/speechAudio`): each clause is spoken alone, trimmed to its sound, and
  followed by a set silence. The voice itself runs over commas.
- `wake()` must stay inside the tap, and there is one audio element: phones block any other.
