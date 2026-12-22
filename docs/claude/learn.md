# Learn (`/learn`) and progress sync

## Today's session
- `todayPlan()` (`src/lib/learn/progress.ts`) decides the one "Start today"
  session: due reviews oldest first, capped at `REVIEW_CAP` (30), then up to
  `NEW_PER_DAY` (10) new words less those already started today
  (`SavedProgress.started`). Over `BACKLOG_PAUSE` (60) due, new words pause.
  Why: a missed week must not turn into a wall of reviews (the most common
  reason people quit Anki-style apps).
- `streakInfo()` forgives: every `REST_EVERY` (7) days studied earn a rest
  day (max 2) that covers a missed day. Today never breaks a streak.
- Overview (`/learn`): each action is offered once. With work due, the top card
  is today's session. Once the day is done it shrinks to one row (title, cards
  today, reviews tomorrow, weak-word drill) and the Continue card carries the
  `nextStep()` button. The streak pill and goal ring sit by the greeting. The
  card's foot shows 3 days back, today, then 3 days ahead with reviews due
  (`dueByDay()`, by calendar day; tomorrow adds what `REVIEW_CAP` left over).
- `ActivityCalendar`: `weeks` is the minimum shown; a wider card shows more
  weeks (up to 53) so it fills the width instead of leaving it empty.
- Every session's result screen offers one next step (`nextStep()` in
  `session.svelte.ts`): more new words → topic check → next topic.

## Look
- The sidebar (`LearnNav side`) shows only on the pages of the Learn menu: overview, path, studied,
  stats. Practice rooms have tabs, tests have nothing; both use the full width.
- Colour: `--xhz-fill` (buttons) and `--xhz-level-1…7` (HSK levels, 7 = HSK 7–9) are muted tones of one
  lightness, each at least 4.5:1 under white text. Buttons were black once: the owner rejected it.
- One card rule on every Learn page (`LEARN_CARD`, `LEARN_CARD_LINK`,
  `LEARN_TILE` in `$lib/ui/styles`): cards and tiles stay the surface colour
  and hover only lifts them. Grey tiles that turned white or darker grey on
  hover read as broken.
- The cast (`Cast.svelte`): ink_cast people in a pose with a matching face,
  rendered by `python3 scripts/learn-art.py` (Flutter, inside
  `../ink_brush_chinese`, via `scripts/learn_cast_test.dart`), cut to the
  figure. Each pose has a `-blink` twin (eyes shut, same box); CSS lays it
  over the still for two short blinks in ink_cast's 3.6 s idle loop and
  breathes the figure from the feet. Not animated WebP: 1.1 MB a pose. A new
  pose goes in the Dart file and `CastPose` (`art.ts`) together.
- Never in tests (exam, test, level test): a score ring (`ScoreRing`) instead.
- Where they appear: only inside a session. One of
  the cast in the answer bar (cheer on right, think/shrug on wrong, Lin every
  fifth right in a row), Chen Jia on listening, Lin on the result screen. The pages around it
  (overview, stats, studied) use the scene pictures instead (`docs/claude/design.md`).

## Example sentences
- Three steps, in order; each writes `static/data/learn/sentences-<N>.json`
  (`[hanzi, pinyin, english, audioId?]`, one sentence per word):
  1. `npm run build:learn-sentences`: picks from `hsk_sentences.db.zip`, the
     word as a whole token, nothing above its level (then one level up, then
     any level ≤ 20 chars). Scores toward ~9 characters and away from a
     sentence already used in the level: shortest-wins gave 我是你 and one
     sentence for ten words. Rejects non-Han, Cantonese, untidy English.
     `scripts/data/learn-sentences-curated.json` `replace` wins over the
     corpus (about 3,200 hand-written: wrong sense, dark, Taiwan-only, too
     hard); the word must be a substring, or Fill the gap breaks. A key
     `word@level` wins over `word` in that level, for a word taught in two
     senses (喂 "hello" in HSK 1, "to feed" in HSK 5).
  2. `npm run build:learn-pinyin` (python, pypinyin): corpus pinyin kept,
     hand-written get pypinyin; then erhua joined, the word list's reading
     for its words (neutral tones), 一/不 citation tones, and polyphone rules
     (努力地 de, 这只猫 zhī, 我得去 děi …). One-offs go in the curated
     file's `readings`: `"给我[量]了体温": "liáng"`.
  3. `npm run build:learn-audio`: one mp3 per sentence (~8 KB) in
     `static/data/learn/audio/`, local Qwen3-TTS with the syllable clips'
     voice, each take checked by Whisper (up to 4 takes, best kept); ones
     still off are listed in `.cache/learn-audio-review.json`. The check
     compares toned pinyin, not characters: Whisper writes homophones,
     digits and drops erhua, which a character check flagged by the hundred
     while missing a wrong tone. A sentence that keeps failing (摇 read
     yǎo, 民歌 read míng) is reworded in the curated file. Only new or
     changed sentences are read; stale files are removed. Piper was tried:
     flat, and its g2pW reads Taiwan's standard.
- The client plays the recording (`exampleAudio.ts`) and falls back to the
  syllable clips when a sentence has none. Flashcard backs and Fill the gap
  use the sentences; Fill the gap keeps only words that have one.

## Saved progress
- localStorage `xhz-learn-v1`, shape `SavedProgress` (`saved.ts`). `t` is the
  last change on this device. New fields need a default in `emptyProgress()`:
  `parseProgress` spreads saved data over it.
- `prefs` (new words a day, tone colours) live in the progress so they sync;
  `parseProgress` merges saved prefs over the defaults.
- `progress.save()` stamps `t` and calls `onSave` (the sync hook);
  `progress.persist()` writes without either: use it for data a sync brought in.

## Sync (optional, free; no account needed to learn)
- `merge.ts` (pure, tested): per word the copy with more answers wins; days
  and checks take the max (never sum: syncing twice must not double); topic and
  goal come from the later `t`. Merging again changes nothing.
- `sync.ts` `syncWith(local, backend, today)`: pull → merge → push only if
  the account lacks something, compared in wire form (so hour-rounded due
  times never cause a push). Tested with a fake backend.
- `wire.ts` (pure, tested): what the account stores. Only progress, never word
  data; a word is `[box, due hour, right, missed]`, history is a first day +
  daily counts, `started` keeps today + yesterday; gzipped. ~7x smaller than
  the localStorage JSON (1,000 words: ~7 KB; all HSK words, 2 years: ~38 KB). Change the shape →
  bump `v` and keep reading the old one.
- `cloud.svelte.ts`: Google or email/password sign-in + Firestore `users/{uid}`, field `p`
  (the packed bytes, < 200 KB; email accounts must confirm their email first). Firebase is a
  dynamic import: visitors who never sign in never download it. Flag
  `xhz-sync` marks a signed-in browser so the next visit reconnects.
  `syncStep()` keeps it cheap: a full pull–merge–push on sign-in, on load,
  when the last pull is over 10 min old, or on returning to the tab (at most
  every 5 min); otherwise a push only if `t` changed, else nothing. Pushes
  30 s after the last answer, at session end, on tab hide, on reconnect.
  Pushing without pulling is safe: every device keeps its own copy and
  merges it back at its next full sync.
- `firestore.rules` (repo root): a learner touches only their own doc and
  only `p` (bytes) + `updated`. A learner may delete their own doc (Delete account). A future subscription `plan` field would be
  server-written only.
- UI: `shell/AccountButton.svelte` in the site header (top right, before the
  theme toggle): "Sign in" → `/signin?next=<page>`; signed in → avatar menu
  with sync state, Sync now, Sign out. `/signin` is a full page: Google,
  then email + password (create account, reset link), back to `next` after.
  The root layout calls `cloud.resume()`; `#sync()` calls `progress.load()`
  first, because merging into a not-yet-read store would lose local progress.
- `npm run test:firebase` (needs Java): the rules and the sign-up → confirm →
  sync → delete flow against the emulators (demo project, nothing real).
  Run it after any change to `firestore.rules` or the sign-in code.
- `/account` is the profile: stats, settings, sign out, delete account.
- Off until `src/lib/learn/firebaseConfig.ts` has a config; the header button
  still shows in `npm run dev` so it can be styled.

### Turning sync on
Project `anki-xiehanzi` (`.firebaserc`; `firebase.json` points at the rules).
1. Web app: `npx firebase-tools apps:create WEB anki-xiehanzi-web`, then
   `apps:sdkconfig WEB <appId>` → paste into `firebaseConfig.ts`.
2. Console → Authentication → Sign-in method → enable Google and
   Email/Password. Settings → Authorized domains → add `krmanik.github.io`.
3. Firestore Database → create (production mode), then
   `npx firebase-tools deploy --only firestore:rules`.
The free Spark plan covers this; a subscription later (Stripe extension,
Cloud Functions) needs the pay-as-you-go Blaze plan.

## Scheduling and session feedback

- `srs.ts` is FSRS-5 with default parameters, 90% target recall. A card keeps `s`
  (stability), `k` (difficulty), `l` (last review); `b` is a 0–5 strength worked out from
  `s` for word lists and "mastered". Cards saved before FSRS (box only) are read by
  mapping the box to a stability, so old progress keeps scheduling.
- The account copy (`wire.ts`) appends `[s×100, k×100, last hour]` to each word; older
  copies without them still read.
- `sfx.svelte.ts`: Web Audio tones, no files. The mute switch is per browser
  (`xhz-learn-sound`), not synced.
- Result screen: "+N learned" counts up to the next word milestone; a passed topic check
  stamps a 合格 seal; a session with no misses turns the bar warm.
- Undo (Z / Backspace, or the top-bar button) takes back flashcard ratings: `progress.answer`
  returns the before-state, `progress.undo` restores the card and the day's counts.
- The cast speaks in bubbles (`Bubble.svelte`); lines and personalities live in `art.ts`
  (`castLine`, `endLine`), short HSK 1–2 Chinese. Cast motion stays simple: blink and a 1px
  breath, plain fades on pose swaps. A talking bob and spring pops were tried and read as
  jittery.
- New words open revealed (nothing to recall yet); reviews keep the Show answer step.
- `/learn/stats` (pure numbers in `stats.ts`): memory now is FSRS retrievability averaged.
- Learn headings use the site font. The rounded Fredoka went in December 2026: it read as childish.

## HSK tests (`/learn/tests`)

- `static/data/tests/<id>/paper.json` is the source, edited by hand (types in `hskTest.ts`).
  `scripts/build_hsk_tests.py --zip <papers.zip>` makes its audio and pictures and stops if an
  answer differs from the official key. Hand-run.
- Speaking: `say` is the tone-to-tone stretch of the recording; in an exam the microphone opens and
  closes by itself then. Voices stay in the page's memory: never saved, never sent, never scored.
- The list: one Exam/Test switch (remembered) for every card; in exam mode the cards name the minutes.
  Each level is a picture card (`SceneCard` + `LevelArt`, see `design.md`). The level test's card
  fills the last row (first on a phone).
- Under the list: `LevelPrep` (one level: a real listening question, and the pages that prepare for it)
  and `TestTable`. The question per level is `SHOWN` in `+page.server.ts`: pick ones that make sense
  without the questions around them.
- Level test (`levelTest.ts`, `/learn/tests/level`): a Bayes estimate over HSK 1–6, 12–24 words
  (5 when none are known); "Not sure" counts as unknown without guess allowance.
- `hskTest.ts` is pure (scoring, which part the recording is on); `hskTestStore.svelte.ts` keeps
  attempts and best scores in this browser (`xhz-hsk-tests`, not synced).
- Exam mode: the recording's own position is the clock, so a stalled download never costs time.
  No pause button; if the system pauses it, the exam waits. Listening closes when reading opens.
- Test mode: each question plays its own slice (`at`, seconds) of the one recording.
- `play()` must run inside the Start tap: phones block a later start.
- Letters follow the paper. In a shared bank the example's letter is spent.

## Grammar (`/learn/grammar`)

- `scripts/data/grammar-points.txt`: one point a line (level, pattern, name, one-line note, what to
  match), from the HSK 3.0 syllabus. `npm run build:learn-grammar` finds up to 6 sentences for each in
  the sentence DB; sentences are never written by hand. Read new ones: a regex also matches wrong
  senses (问问题 is not 问问). Rejected sentences go in `grammar-block.txt`.
- `grammar.ts` makes the drills: gaps are the regex groups; wrong choices share no character with the
  answer. Word order allows "Mine is fine too": Chinese often has a second order.
- The rooms are found through the top bar's menus (`nav.ts`), not a row of tabs on the page: the two said
  the same thing twice. Drills, sounds and grammar sit in Learn; listening in Read & listen.

## Listening (`/learn/listening`)

- The recorded example sentences, one at a time: listen (Auto is hands-free), dictation, shadowing.
  `listening.ts` is pure: play order, dictation marking (longest common run), tiles.
- `mic.svelte.ts` records to memory only. `PitchLines` lays the two melodies over each other, each in
  semitones around its own median, both stretched to the same length. No score: it is for looking.
- `xhz-listening` keeps level, mode and the sentences written right (played last).

## Pinyin & tones (`/learn/sounds`)

- Chart and drills play the syllable clips and the HSK recordings. `sounds.ts` is pure: the chart, drill
  words (no 3–3, 不, 一 or 儿: they are not said as written), which word comes next (missed patterns
  come up to four times as often).
- `toneModel.ts` hears a tone: pitch from `pitch.ts`, 19 numbers a syllable, a net with one layer of 24.
  `npm run build:tone-model` trains it on the features the browser computes, so change them together.
  Rules by hand refused 15% of right tones (58% of final 3rds); the net refuses about 3% and passes 4%
  of wrong ones, on new words and on a voice it never heard. Not yet measured on learners.
- The training adds full textbook 3rds (dip and rise): the recordings mostly have the short low one.
- `Mic.record(seconds, quiet)` stops by itself after the voice. Voices are never saved or sent.
