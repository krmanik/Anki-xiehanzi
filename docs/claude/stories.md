# Stories (`/stories`)

A library of stories written by people: 29 picture books read aloud in Mandarin, and 10 short
Chinese classics. `scripts/data/stories.mjs` is the list, `npm run build:stories` writes
`static/data/stories/`.

## What may go in

- **Only what the licence allows.** The site sells things, so CC BY-NC is out, and a credit line does
  not replace a licence. The big free story sites copy texts whose authors they cannot name (one says so
  on its copyright page): nothing comes from there.
- Picture books: Storybooks Canada, CC BY only. The build reads the licence from each story's page and
  stops on any other. Eleven of the forty there are CC BY-NC.
- Classics: public domain in China (author dead over 50 years) **and** in the United States
  (published before 1931, or already free in China in 1996). Lao She is free in China, not in the US.
- Covers and backgrounds of the classics: CC0 paintings from the Cleveland Museum of Art.
- Every story shows author, illustrator, translator, reader, source address and licence
  (`StoryCredit`), and a chip: "No AI", or "AI" when `ai: true`. No story is AI today.

## How it works

- `index.json` has the cards and each story's words with their level, so a card can say how much of
  it the learner knows without the dictionary. `<id>.json` has the text.
- The level is the lowest HSK list that covers four words in five. Names are left out.
- A picture story opens in `StoryView`. One `<audio>` element plays every page: a phone lets only the
  one a finger started go on by itself.
- A classic is put on the reader's shelf (`addStory`) and opens in `BookView`, which keeps its place.
  A changed text does not reach a shelf that already has it.
- 许地山 writes 底 for 的; the build prints 的, or the pinyin would be wrong. The credit says so.
- The recordings' server is small and stalls when pushed: one story at a time, two pages at once.
- Progress is in `localStorage` (`xhz.stories`).
