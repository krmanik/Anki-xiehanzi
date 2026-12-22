var e=`/* ==================================================================
   voc-merged.v-optim (recognition + writing) | 22 December 2026
   One file for both card types.

   A. Custom (this section): color, font, radius, size, spacing
   B. Foundation (bottom): layout & behavior, minimize
   ================================================================== */

/* ===================== 1. Token (change here) ==================== */
.card {
  /* Font */
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif;
  --font-hanzi: var(--font-ui);      /* example: "AR PL KaitiM GB", serif */
  --font-size: 20px;
  --font-size-word: 3.4em;           /* hanzi in the word panel */

  /* Size */
  --card-w: min(92%, 640px);
  --wide-w: min(94%, 1120px);        /* two columns, screens from 900px */
  --panel-gap: 8px;                  /* space between panels */
  --bar-step: 56px;                  /* distance between control buttons */

  /* Corner */
  --radius-panel: 12px;              /* word, writing grid, definition, breakdown */
  --radius-grid: 10px;               /* each writing square */
  --radius-chip: 999px;              /* HSK chip, POS, radical */
  --radius-button: 8px;              /* icon button, dropdown */
  --radius-menu: 14px;               /* menu groups in the drawer */

  /* Basic colors */
  --page: #f2f3f5;
  --panel: #ffffff;
  --line: rgba(17, 17, 26, 0.1);
  --text1: rgb(48, 48, 48);
  --text2: rgb(94, 94, 94);
  --accent: #2f6d9e;
  --on-accent: #ffffff;
  --soft: rgb(249, 249, 249);        /* chip classifier, small round buttons */
  --soft-line: rgb(212, 212, 212);   /* chip line, button hover */
  --note: var(--text2);              /* notes (...) and [...] */
  --panel-top-border: none;          /* panel top line: 1px solid var(--line) */

  /* Writing grid (the writing engine reads these: #hex, rgb() or a color name) */
  --hanzi-grid: var(--soft);         /* square background */
  --grid-line: var(--soft-line);     /* guide lines */
  --stroke: var(--text1);            /* finished strokes */
  --outline: var(--soft-line);       /* faint outline of the character */
  --drawing: var(--text1);           /* your finger or mouse */
  --status-wait: #ea2322;            /* stroke data loading */
  --status-ok: #4caf50;              /* stroke data loaded */

  /* Chip */
  --hsk-bg: #e7f0f8;
  --hsk-fg: #2c6693;
  --freq-bg: #fbf0dc;
  --freq-fg: #94640f;
  --pos-bg: #e6f2ec;
  --pos-fg: #2b6d56;
  --pos-main-bg: #2b6d56;
  --pos-main-fg: #ffffff;
  --radical-bg: #f1ebf8;

  /* Tone color */
  --tone-1: #f44336;
  --tone-2: #fbc02d;
  --tone-3: #4caf50;
  --tone-4: #03a9f4;
  --tone-5: #858585;

  /* Menu (drawer) */
  --sunk: rgba(120, 120, 128, 0.1);
  --track: rgba(120, 120, 128, 0.42);
  --sky: #3384fe;
  --sky-soft: rgba(51, 132, 254, 0.1);
  --sky-ink: #0b5fcc;
  --mint: #08ba87;
  --lav-soft: rgba(120, 57, 230, 0.09);
  --lav-ink: #7839e6;

  font-family: var(--font-ui);
  font-size: var(--font-size);
  line-height: 1.5;
  text-align: center;
  color: var(--text1);
  padding-bottom: 32px;
}

/* Night mode */
.card.night_mode,
.card.nightMode {
  --page: #171717;
  --panel: #232323;
  --line: rgba(255, 255, 255, 0.12);
  --text1: rgb(240, 240, 240);
  --text2: rgb(184, 184, 184);
  --accent: #8ab4d8;
  --soft: rgb(48, 48, 48);
  --soft-line: rgb(59, 59, 59);
  --note: #c2c2c2;
  --hsk-bg: rgba(122, 178, 224, 0.18);
  --hsk-fg: #93bde1;
  --freq-bg: rgba(230, 168, 74, 0.18);
  --freq-fg: #e0ae6b;
  --pos-bg: rgba(106, 190, 157, 0.16);
  --pos-fg: #7fc7a7;
  --pos-main-bg: #3f8a6d;
  --pos-main-fg: #f2f7f5;
  --radical-bg: rgba(178, 140, 220, 0.18);
  --sunk: rgba(255, 255, 255, 0.07);
  --track: rgba(255, 255, 255, 0.26);
  --sky-soft: rgba(94, 163, 255, 0.16);
  --sky-ink: #8cb9ff;
  --lav-soft: rgba(168, 140, 255, 0.16);
  --lav-ink: #c0b0fe;
}

.card,
.card.night_mode,
.card.nightMode,
body {
  background-color: var(--page);
}

/* Desktop Anki: brush-style hanzi when the font is installed */
.win .xhz-body, .win .xhz-dict,
.mac .xhz-body, .mac .xhz-dict,
.linux:not(.android) .xhz-body, .linux:not(.android) .xhz-dict {
  --font-hanzi: "AR PL KaitiM GB", "AR PL KaitiM Big5", var(--font-ui);
}

/* Flat appearance. Remove this rule if you want to use box-shadow. */
.card,
.card * {
  box-shadow: none !important;
}

/* Common elements (can appear in field content) */
img { border-radius: 10%; }
hr { width: 100%; height: 0; border: 0; border-bottom: 1px solid var(--soft-line); }
small { line-height: 1.5; }

/* ===================== 2. Word ==================================== */
.xhz-body { padding-top: 6px; }
.xhz-hero,
.xhz-writer,
.info-card,
.meaning-card { margin: var(--panel-gap) auto 0; }
.xhz-hero {
  gap: 20px;
  padding: 18px 20px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  text-align: left;
}
.hero-side { gap: 3px; padding-left: 20px; border-left: 1px solid var(--line); }
.hero-solo,
.hero-solo .hero-col { text-align: center; }
.hero-solo .hero-side { border-left: none; padding-left: 0; }
.reading-row { gap: 8px; }
.word-hanzi {
  font-family: var(--font-hanzi);
  font-size: var(--font-size-word);
  line-height: 1.15;
  letter-spacing: 0.02em;
}
.word-pinyin { font-size: 1.05em; }
.word-zhuyin { font-size: 0.85em; color: var(--text2); }
.word-trad { font-family: var(--font-hanzi); font-size: 1em; color: var(--text2); }
.word-meaning { margin-top: 6px; font-size: 0.95em; font-weight: 600; line-height: 1.45; color: var(--text1); }
@media (max-width: 560px) {
  .xhz-hero { --font-size-word: 3em; gap: 10px; text-align: center; }
  .hero-side { padding-left: 0; border-left: none; }
}

/* Word play button */
.speak { width: 26px; height: 26px; border-radius: 50%; color: var(--text2); }
.speak i { font-size: 17px; }
.speak:active { color: var(--accent); }

/* Format meaning: separator, note, +N button */
.sm-sep { color: var(--text2); opacity: 0.6; }
.sm-slash { color: var(--text2); margin: 0 0.06em; }
.sm-note { color: var(--note); font-style: italic; font-size: 0.93em; }
.sm-more {
  min-width: 2.4em;
  margin-left: 0.2em;
  padding: 0.2em 0.8em;
  font-size: 0.78em;
  font-style: normal;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.3;
  text-align: center;
  text-decoration: none;
  color: var(--accent);
  border: 1px solid var(--line);
  border-radius: var(--radius-chip);
}
.sm-more:active { opacity: 0.5; }

/* ===================== 3. Writing grid ============================ */
.xhz-writer {
  padding: 16px 20px 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
}
#back .xhz-writer { padding-top: 12px; }
#back.practising .xhz-writer { padding-top: 16px; }
.grid-color {
  border: 1px solid var(--line);
  border-radius: var(--radius-grid);
  background-color: var(--hanzi-grid);
}
.char-grid line { stroke: var(--grid-line); }
.char-grid .grid-diag { stroke-width: 0.5; stroke-dasharray: 3 3; opacity: 0.4; }
.char-grid .grid-axis { stroke-width: 0.7; stroke-dasharray: 3 4; }
#ch_load_status { color: var(--status-wait); }
#ch_load_status.is-ok { color: var(--status-ok); }

/* ===================== 4. Control buttons ========================= */
.modal-footer1 { margin: 18px auto 0; padding-top: 14px; border-top: 1px solid var(--line); }   /* recognition */
.xhz-writer > .modal-footer1 { margin-top: 14px; padding-top: 6px; }                             /* writing */
.icon {
  width: 2rem;
  height: 2rem;
  margin: 3px;
  color: var(--text2);
  background-color: transparent;
  border: none;
  border-radius: var(--radius-button);
  transition: all 0.3s ease;
}
.icon:hover,
.icon:focus { background-color: var(--soft-line); }
.icon .material-icons { font-size: 1rem; transition: all 0.3s ease; }

/* ===================== 5. Detail panel ============================ */
.info-card,
.meaning-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-top: var(--panel-top-border);
  border-radius: var(--radius-panel);
}
.xhz-meta { padding: 12px 16px; border-top: 1px solid var(--line); }

/* Chip */
.xhz-meta .meta-row { gap: 6px; }
.pos-chip,
.meta-badge {
  font-size: 0.66em;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1;
  padding: 5px 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-chip);
}
.pos-chip { margin-left: 2px; background: var(--pos-bg); color: var(--pos-fg); }
.pos-chip.pos-dominant { background: var(--pos-main-bg); color: var(--pos-main-fg); border-bottom: 0; }
.meta-hsk { background: var(--hsk-bg); color: var(--hsk-fg); }
.meta-freq { background: var(--freq-bg); color: var(--freq-fg); }

/* Panel title */
.meaning-bar,
.info-card-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text2);
}
.meaning-bar { gap: 6px; padding: 8px 12px; }
.info-card-title { padding: 12px 16px 0; text-align: left; }
.meaning-title { padding: 4px; letter-spacing: 0.14em; }
.meaning-arrow { transition: transform 0.18s ease; }
.meaning-bar.collapsed .meaning-arrow { transform: rotate(-90deg); }

/* Definition */
.meaning-content { padding: 4px 14px 14px; text-align: left; }
.meaning-content .meaning-container + .meaning-container {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}
.pinyin,
.zhuyin { font-size: 16px; }
.meaning { text-align: left; }
.meaning-content .char { font-family: var(--font-hanzi); font-size: 1.2em; }
.meaning-content .pinyin { font-size: 0.95em; }
.meaning-content .zhuyin { font-size: 0.85em; color: var(--text2); }
.meaning-content .meaning { font-size: 0.95em; line-height: 1.5; margin-top: 2px; }
.def-num { font-size: 0.7em; font-weight: 700; color: var(--text2); }
.reading-line { gap: 6px; }
.reading-say { width: 24px; height: 24px; border: none; border-radius: 50%; color: var(--accent); background: transparent; }
.reading-say i { font-size: 15px; }
.reading-say:active { background: var(--line); }
.cl-row { gap: 6px; margin-top: 10px; }
.cl-label { font-size: 0.62em; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text2); }
.cl-chip {
  gap: 4px;
  padding: 3px 10px;
  font-size: 0.85em;
  border: 1px solid var(--soft-line);
  border-radius: var(--radius-chip);
  background: var(--soft);
}
.cl-trad { font-size: 0.85em; color: var(--text2); }
.cl-pin { font-size: 0.7em; letter-spacing: 0.02em; color: var(--text2); }

/* Ruby pinyin in definition */
.xr-h { font-weight: 600; }
.xr-ruby-on .xr-c { padding: 0 0.06em; }
.xr-ruby-on .xr-rt {
  font-size: 0.54em;
  font-weight: 600;
  font-style: normal;
  line-height: 0.24;
  margin-top: 6px;
  letter-spacing: 0;
}
.xr-note .xr-rt { left: 0.3em; }
.xr-a,
.xr-br { color: var(--text2); }
.xr-state {
  padding: 1px 10px;
  font-size: 0.85em;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  color: var(--text2);
  border-radius: var(--radius-chip);
}

/* Character breakdown */
.breakdown-row { gap: 8px; padding: 12px; }
.bd-item {
  gap: 3px;
  min-width: 56px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
}
.bd-char { font-family: var(--font-hanzi); font-size: 1.5em; font-weight: 600; line-height: 1; }
.bd-py { font-size: 0.7em; color: var(--text2); }
.bd-def { font-size: 0.66em; line-height: 1.2; text-align: center; color: var(--text2); }

/* Radical */
.radical-row { gap: 6px; padding: 12px; }
.radical-chip {
  gap: 8px;
  padding: 6px 12px;
  font-size: 0.85em;
  color: var(--text2);
  border: 1px solid transparent;
  border-radius: var(--radius-chip);
  background: var(--radical-bg);
}
.radical-chip .radical-char { font-family: var(--font-hanzi); font-size: 1.1em; font-weight: 700; color: var(--text1); }
.radical-chip .radical-rad { padding-left: 8px; border-left: 1px solid var(--soft-line); font-size: 1.35em; line-height: 1; }
.radical-chip .radical-name { line-height: 1.15; text-align: left; }
.radical-chip .radical-py { font-size: 0.85em; font-weight: 600; }
.radical-chip .radical-mean { font-size: 0.75em; opacity: 0.85; }

/* ===================== 6. Example sentences ======================= */
.examples-card .meaning-content { gap: 14px; padding-bottom: 12px; }
.example-item { padding-right: 34px; font-size: 0.92em; line-height: 1.6; }
.example-item + .example-item { padding-top: 14px; border-top: 1px solid var(--line); }
.example-sim,
.example-trad { font-family: var(--font-hanzi); }
.example-pinyin,
.example-translation { margin-top: 2px; font-size: 0.88em; color: var(--text2); }
.example-tts-btn {
  top: 2px;
  right: 0;
  width: 26px;
  height: 26px;
  color: var(--text2);
  background: var(--soft);
  border: none;
  border-radius: 50%;
}
.example-item + .example-item .example-tts-btn { top: 16px; }
.example-tts-btn i { font-size: 16px; }
.example-tts-btn:active { background: var(--soft-line); }
.ex-more { margin: 0 14px; padding: 12px 0 14px; text-align: left; border-top: 1px solid var(--line); }
.ex-more-btn {
  padding: 6px 14px;
  font-size: 0.72em;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--accent);
  border: 1px solid var(--line);
  border-radius: var(--radius-chip);
}
.ex-more-btn:active { opacity: 0.5; }
.ex-more-btn.is-done { color: var(--text2); border-color: transparent; }

/* ===================== 7. Dictionary ============================== */
.xhz-dict { background: var(--panel); text-align: left; }
.dict-head {
  gap: 8px;
  padding: 8px 8px 8px 18px;
  background: var(--panel);
  border-bottom: 1px solid var(--line);
}
.dict-input {
  padding: 8px 2px;
  font-size: 0.8em;
  color: var(--text1);
  background: transparent;
  border: none;
  outline: none;
}
.dict-input::placeholder { color: var(--text2); opacity: 0.7; }
.dict-close {
  width: 24px;
  height: 24px;
  color: var(--text2);
  background: var(--sunk);
  border-radius: var(--radius-chip);
}
.dict-close:hover { color: var(--text1); background: var(--line); }
.dict-results { padding: 0 18px 32px; }
.dict-empty { padding: 32px 8px; text-align: center; font-size: 0.72em; color: var(--text2); }
.dict-item { padding: 16px 0; border-bottom: 1px solid var(--line); }
.dict-item:last-child { border-bottom: none; }
.dict-line { gap: 8px; }
.dict-word { font-family: var(--font-hanzi); font-size: 1.3em; }
.dict-trad { font-family: var(--font-hanzi); font-size: 0.85em; color: var(--text2); }
.dict-hsk {
  padding: 3px 8px;
  font-size: 0.55em;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--hsk-fg);
  background: var(--hsk-bg);
  border-radius: var(--radius-chip);
}
.dict-pinyin { margin-top: 4px; font-size: 0.75em; }
.dict-def { margin-top: 4px; font-size: 0.7em; line-height: 1.55; color: var(--text2); }

/* Dictionary: ruby without tone colors, italic ( ) and [ ] notes, display-state chip */
.dict-def .xr-h { font-weight: 500; font-style: normal; }
.xr-ruby-on .dict-def .xr-c { padding: 0 0.12em; }
.xr-ruby-on .dict-def .xr-rt { font-size: 0.72em; font-weight: 500; line-height: 0.2; margin-top: 8px; }
.dict-def .xr-bk { font-style: italic; color: var(--note); }
.dict-def .sm-note .xr-h { font-style: italic; }
.dict-def .xr-br { color: inherit; }
.dict-head .xr-state { padding: 4px 10px; font-size: 0.5em; }
@media (min-width: 760px) {
  .xhz-dict { padding: 28px 20px; background: var(--page); }
  .dict-panel { max-width: 680px; margin: 0 auto; border: 1px solid var(--line); border-radius: var(--radius-panel); }
  .dict-head { border-radius: var(--radius-panel) var(--radius-panel) 0 0; }
}

/* ===================== 8. Drawer Menu ============================= */
.sidebar,
.more-info-sidebar {
  font-family: var(--font-ui);
  font-size: 14px;
  line-height: 1.4;
  text-align: left;
  color: var(--text1);
  background: var(--panel);
  scrollbar-color: var(--track) transparent;
}
.sidebar { width: 250px; max-width: 88vw; }
.more-info-sidebar { width: 200px; max-width: 80vw; }
@media (min-width: 900px) {
  .sidebar { width: 280px; }
  .more-info-sidebar { width: 220px; }
}
.sidebar::-webkit-scrollbar,
.more-info-sidebar::-webkit-scrollbar { width: 6px; }
.sidebar::-webkit-scrollbar-track,
.more-info-sidebar::-webkit-scrollbar-track { background: transparent; }
.sidebar::-webkit-scrollbar-thumb,
.more-info-sidebar::-webkit-scrollbar-thumb { background: var(--track); border-radius: 3px; }
.sidebar.xd-open { border-right: 1px solid var(--line); animation: xd-in-left 0.2s ease-out; }
.more-info-sidebar.xd-open { border-left: 1px solid var(--line); animation: xd-in-right 0.2s ease-out; }
@keyframes xd-in-left {
  from { opacity: 0; transform: translateX(-16px); }
  to { opacity: 1; transform: none; }
}
@keyframes xd-in-right {
  from { opacity: 0; transform: translateX(16px); }
  to { opacity: 1; transform: none; }
}

/* Header drawer */
.xhz-drawer-head { gap: 8px; padding: 14px 12px 6px; background: var(--panel); }
.xhz-brand-chip {
  gap: 7px;
  padding: 4px 12px 4px 4px;
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.005em;
  color: var(--sky-ink);
  background: var(--sky-soft);
  border-radius: var(--radius-chip);
}
.xhz-brand-mark {
  width: 24px;
  height: 24px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  color: var(--on-accent);
  background: var(--sky);
  border-radius: var(--radius-chip);
}
.xhz-drawer-close {
  width: 32px;
  height: 32px;
  color: var(--text2);
  background: var(--sunk);
  border-radius: var(--radius-chip);
}
.xhz-drawer-close:hover { color: var(--text1); background: var(--line); }
.xd-ico-close { width: 16px; height: 16px; stroke-width: 2.4; }

/* Left drawer contents */
.sidebar section { padding: 0 12px; }
.xhz-side-note { margin: 8px 0 4px; padding: 10px 12px; background: var(--sky-soft); border-radius: var(--radius-panel); }
.xhz-side-note-title { font-size: 13px; font-weight: 650; color: var(--sky-ink); }
.xhz-side-note-sub { margin-top: 2px; font-size: 12px; line-height: 1.4; color: var(--text2); }
.sidebar-section-title { padding: 16px 4px 6px; font-size: 13px; font-weight: 600; color: var(--text2); }
.sidebar fieldset { border: none; border-radius: var(--radius-menu); background: var(--sunk); }
.sidebar .fieldset-item { gap: 10px; padding: 10px 12px 10px 14px; transition: background 0.2s ease; }
.sidebar .fieldset-item + .fieldset-item { border-top: 1px solid var(--panel); }
.sidebar .fieldset-item label { font-size: 14px; font-weight: 500; line-height: 1.35; color: var(--text1); }
.sidebar .fieldset-item.practice { gap: 8px; }

/* Switch */
.sidebar input[type="checkbox"] {
  width: 38px;
  height: 22px;
  outline: none;
  border-radius: var(--radius-chip);
  background: var(--track);
  transition: background 0.15s ease;
}
.sidebar input[type="checkbox"]:checked { background: var(--mint); }
.sidebar input[type="checkbox"]::before {
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--on-accent);
  transition: left 0.15s ease;
}
.sidebar input[type="checkbox"]:checked::before { left: 18px; }
.sidebar input[type="checkbox"]:focus-visible { outline: 3px solid var(--sky); outline-offset: 2px; }

/* Number and dropdown */
.sidebar input[type="number"] {
  width: 56px;
  height: 30px;
  padding: 0 6px;
  outline: none;
  font-size: 13px;
  text-align: end;
  color: var(--text1);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-button);
}
.sidebar input[type="number"]:focus-visible { border-color: var(--sky); }
.sidebar select {
  height: 34px;
  padding: 0 6px;
  outline: none;
  font-size: 13px;
  color: var(--text1);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-button);
}
.sidebar select > option { font-size: 13px; color: var(--text1); background: var(--panel); }
.sidebar .xhz-action:active { background: var(--line); }
.sidebar .xhz-action-mark { font-size: 18px; line-height: 1; color: var(--text2); }

/* Footer drawer */
.xhz-drawer-foot { margin: 0 12px; padding: 18px 0 16px; }
.xhz-foot-link {
  gap: 10px;
  padding: 10px 12px 10px 14px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  color: var(--text1);
  background: var(--sunk);
  border-radius: var(--radius-menu);
}
.xhz-foot-link:hover { background: var(--line); }
.xhz-foot-link svg { color: var(--text2); }
.xd-ico-github { width: 18px; height: 18px; }
.xd-ico-arrow { width: 14px; height: 14px; stroke-width: 2.2; }
.xhz-foot-meta { gap: 8px; margin-top: 12px; padding: 0 4px; font-size: 12px; color: var(--text2); }
.xhz-tier-chip {
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 650;
  color: var(--lav-ink);
  background: var(--lav-soft);
  border-radius: var(--radius-chip);
}
@media screen and (max-height: 450px) {
  .xhz-foot-link { font-size: 16px; }
}

/* Right drawer (dictionary and links) */
.dict-link {
  gap: 10px;
  margin: 8px 12px 0;
  padding: 10px 14px;
  text-decoration: none;
  color: var(--sky-ink);
  background: var(--sky-soft);
  border-radius: var(--radius-menu);
}
.dict-link small { font-size: 14px; font-weight: 600; color: var(--sky-ink); }
.dict-icon { width: 22px; height: 22px; }
.xhz-links { margin: 8px 12px 16px; border-radius: var(--radius-menu); background: var(--sunk); }
.xhz-links a {
  gap: 10px;
  padding: 10px 14px;
  text-decoration: none;
  color: var(--text1);
  transition: background 0.2s ease;
}
.xhz-links a + a { border-top: 1px solid var(--panel); }
.xhz-links a:hover { background: var(--line); }
.xhz-links img { width: 22px; height: 22px; border-radius: 6px; }
.xhz-links small { font-size: 14px; font-weight: 500; color: var(--text1); }

/* ===================== 9. Voice Panel (TTS) ======================= */
#ttsConfigContainer {
  --xt-bg: #ffffff;
  --xt-fg: #1b1b1b;
  --xt-line: rgba(0, 0, 0, 0.22);
  --xt-field: #f2f2f2;
  color-scheme: light;
  width: 448px;
  max-width: calc(92vw - 34px);   /* 92vw including padding & lines */
  padding: 14px 16px;
  text-align: left;
  color: var(--xt-fg);
  background: var(--xt-bg);
  border: 1px solid var(--xt-line);
  border-radius: 10px;
}
.xhz-dark #ttsConfigContainer,
.night_mode #ttsConfigContainer,
.nightMode #ttsConfigContainer,
.night-mode #ttsConfigContainer {
  --xt-bg: #121212;
  --xt-fg: #e8e8e8;
  --xt-line: rgba(255, 255, 255, 0.2);
  --xt-field: #1e1e1e;
  color-scheme: dark;
}
#ttsConfigContainer label { margin: 12px 0 2px; font-size: 13px; font-weight: 600; }
#relayRow label { margin: 8px 0 0; font-size: 11.5px; font-weight: 400; opacity: 0.75; }
#ttsConfigContainer select,
#ttsConfigContainer input {
  margin: 4px 0 2px;
  padding: 6px;
  font: inherit;
  color: var(--xt-fg);
  background: var(--xt-field);
  border: 1px solid var(--xt-line);
  border-radius: 5px;
}
#ttsConfigContainer select { outline: none; }
#ttsConfigContainer option,
#ttsConfigContainer optgroup { color: var(--xt-fg); background: var(--xt-bg); }
#closeBtn,
#clearLogBtn { color: var(--xt-fg); opacity: 0.6; border-radius: 4px; }
#closeBtn { padding: 2px; }
#clearLogBtn { padding: 3px; background: none; border: none; }
#closeBtn:hover,
#clearLogBtn:hover { opacity: 1; background: rgba(128, 128, 128, 0.15); }
#ttsStatus { min-height: 16px; margin-top: 6px; font-size: 12px; opacity: 0.75; }
#ttsProgress { margin: 4px 0; }
#ttsLogSection { margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(128, 128, 128, 0.25); }
#ttsLogTitle { gap: 6px; font-size: 13px; font-weight: 600; }
#ttsLogControls { gap: 4px; }
#ttsLogChevron { transition: transform 0.15s ease; }
#ttsLogSection.open #ttsLogChevron { transform: rotate(180deg); }
#ttsLogBody { margin-top: 8px; }
#ttsLogPanel { max-height: 220px; padding: 6px 8px; background: rgba(128, 128, 128, 0.08); border-radius: 6px; }
.ttsLogEmpty { padding: 4px 2px; font-size: 11.5px; opacity: 0.5; }
.ttsLogLine {
  gap: 8px;
  padding: 3px 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.4;
  border-bottom: 1px solid rgba(128, 128, 128, 0.1);
}
.ttsLogLine:last-child { border-bottom: none; }
.ttsLogTime { opacity: 0.45; }
.ttsLogBadge {
  padding: 1px 5px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.03em;
  background: rgba(128, 128, 128, 0.18);
  border-radius: 3px;
}
.ttsLogLine.warn .ttsLogBadge { color: #c99500; background: rgba(201, 153, 0, 0.2); }
.ttsLogLine.error .ttsLogBadge { color: #ee3333; background: rgba(230, 51, 51, 0.18); }
.ttsLogLine.error .ttsLogMsg { color: #ee3333; }

/* ===================== 10. Tone Color =============================
   It should stay below, so that it wins over the plain text color. */
.tone1, .ex-tone1, .char-tone1 { color: var(--tone-1); }
.tone2, .ex-tone2, .char-tone2 { color: var(--tone-2); }
.tone3, .ex-tone3, .char-tone3 { color: var(--tone-3); }
.tone4, .ex-tone4, .char-tone4 { color: var(--tone-4); }
.tone5, .ex-tone5, .char-tone5 { color: var(--tone-5); }

/* ====================== B. Foundation (don't change) ====================== */
@font-face{font-family:"Material Icons";font-style:normal;font-weight:300;src:local("Material Icons"),local("MaterialIcons-Regular"),url(_MaterialIcons-Regular.woff2) format("woff2")}.material-icons{font-family:"Material Icons";font-weight:400;font-style:normal;font-size:24px;display:inline-block;line-height:1;text-transform:none;letter-spacing:normal;word-wrap:normal;white-space:nowrap;direction:ltr;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;-moz-osx-font-smoothing:grayscale;font-feature-settings:"liga"}.tappable{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.xhz-body{display:flex;flex-direction:column;align-items:center;box-sizing:border-box;width:100%}.xhz-body button{margin:0}.xhz-col{box-sizing:border-box;width:100%}@media(min-width:900px){.xhz-body{--card-w: 100%;flex-direction:row;align-items:flex-start;justify-content:center;gap:20px;width:var(--wide-w);margin:0 auto}.xhz-col{width:auto}.xhz-col-main{flex:1 1 46%;min-width:0}.xhz-col-detail{flex:1 1 54%;min-width:0}.xhz-body.detail-empty{width:min(94%,640px)}}.xhz-hero,.xhz-writer,.info-card,.meaning-card{width:var(--card-w);max-width:var(--card-w);box-sizing:border-box}.col-empty{display:none!important}.xhz-off{display:none!important}.xhz-away{display:none!important}.xhz-hero{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center}.hero-col{min-width:0}.hero-main{flex:0 1 auto;display:flex;align-items:center}.hero-side{flex:1 1 160px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center}.hero-side>:empty{display:none}.hero-solo{justify-content:center}.hero-solo .hero-col{align-items:center;justify-content:center}.hero-solo .hero-side{align-items:center}.word-hanzi,.word-trad{word-break:break-word}#char_simple .info-card-title{display:none}.reading-row{display:flex;align-items:center}.speak{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}.sm-rest{display:none}.sm-open .sm-rest{display:inline}.sm-more{display:inline-block;white-space:nowrap;vertical-align:0.05em;cursor:pointer;-webkit-tap-highlight-color:transparent}@media(max-width:560px){.xhz-hero{flex-direction:column;justify-content:center}.hero-main{justify-content:center}.hero-side{flex:0 0 auto;align-items:center}}.xhz-writer{position:relative}.grid-color{display:block;margin:0;padding:0;touch-action:none}.no-grid .char-grid{display:none}#character-target-div{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:40px;cursor:pointer;animation:hwGridFadeIn 0.35s ease-out}#character-target-div:empty{display:none}#character-target-div>div{display:none}#character-target-div>div.on{display:block}#onfinish-character-target-div{animation:hwGridFadeIn 0.35s ease-out}#onfinish-character-target-div::-webkit-scrollbar{width:0;height:0}#onfinish-character-target-div.strip{position:static;display:flex;justify-content:center;flex-wrap:nowrap;overflow:auto}#onfinish-character-target-div.strip .grid-color{margin:6px}#onfinish-character-target-div.column{position:absolute;left:0;width:calc(50% - var(--grid-size, 260px) / 2);display:flex;flex-direction:column;align-items:flex-end}#onfinish-character-target-div.column .grid-color{margin:2px}#onfinish-character-target-div.column>span{display:none}#onfinish-character-target-div.column>span.on{display:inline}#ch_load_status{display:none;margin-top:-36px;pointer-events:none}#ch_load_status.is-on{display:block}#back #character-target-div,#back #ch_load_status{display:none}#back.practising #character-target-div{display:flex}#back.practising #ch_load_status.is-on{display:block}@keyframes hwGridFadeIn{from{opacity:0}to{opacity:1}}.modal-footer1{display:grid;justify-content:center;align-items:center}.xhz-col>.modal-footer1{grid-template-columns:repeat(2,var(--bar-step));box-sizing:border-box;width:var(--card-w);max-width:var(--card-w)}.xhz-writer>.modal-footer1{grid-template-columns:repeat(5,var(--bar-step))}.modal-footer1>.btn{margin:0;justify-self:center}.xhz-writer>.modal-footer1>:nth-child(1){grid-column:1}.xhz-writer>.modal-footer1>:nth-child(2){grid-column:2}.xhz-writer>.modal-footer1>:nth-child(3){grid-column:3}.xhz-writer>.modal-footer1>:nth-child(4){grid-column:4}.xhz-writer>.modal-footer1>:nth-child(5){grid-column:5}.modal-footer1.quiz-done #btnRevealChar,.modal-footer1.quiz-done #btnGoNextCard{display:none!important}.icon{display:inline-flex;align-items:center;justify-content:center}.info-card,.meaning-card{overflow:hidden}.info-card:empty{display:none}.xhz-meta .meta-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start}.xhz-meta .pos-row{display:contents}.pos-chip,.meta-badge{display:inline-flex;align-items:center}.meta-badge:empty{display:none}.meaning-bar{display:flex;align-items:center;justify-content:flex-start;cursor:pointer;-webkit-user-select:none;user-select:none}.meaning-arrow{display:inline-block}.meaning-bar.collapsed~.meaning-content,.meaning-bar.collapsed~.ex-more{display:none}.meaning{display:block}.def-num{vertical-align:middle}.reading-line{display:flex;align-items:center}.reading-say{display:inline-flex;flex:none;align-items:center;justify-content:center;padding:0;cursor:pointer}.cl-row{display:flex;flex-wrap:wrap;align-items:center}.cl-chip{display:inline-flex;align-items:baseline}.breakdown-row,.radical-row{display:flex;flex-wrap:wrap;justify-content:flex-start}.bd-item{display:flex;flex-direction:column;align-items:center}.radical-chip{display:inline-flex;align-items:center}.radical-name{display:inline-flex;flex-direction:column}.xr-rt{display:none}.xr-ruby-on .xr-c{display:inline-block;vertical-align:baseline;text-align:center}.xr-ruby-on .xr-rt{display:block;white-space:nowrap}.xr-ruby-on .xr-h{display:block}.xr-note .xr-rt{position:relative}.xr-v.xr-t,.xr-a{display:none}.xr-trad-on .xr-v.xr-t{display:inline}.xr-trad-on .xr-v.xr-s{display:none}.xr-all-on .xr-v.xr-t,.xr-all-on .xr-v.xr-s,.xr-all-on .xr-a{display:inline}.xr-n{display:none}.xr-num-on .xr-n{display:inline}.xr-num-on .xr-m{display:none}.xr-tap{-webkit-tap-highlight-color:transparent;cursor:pointer}.xr-state{flex:none;margin-left:auto;white-space:nowrap;cursor:pointer}.examples-card .meaning-content{display:flex;flex-direction:column}.example-item{position:relative}.example-tts-btn{position:absolute;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.ex-more-btn{display:inline-block;cursor:pointer;-webkit-tap-highlight-color:transparent}.ex-more-btn.is-done{cursor:default;pointer-events:none}.xhz-dict{display:none;box-sizing:border-box;width:100%;min-height:100vh}@supports (min-height: 100dvh){.xhz-dict{min-height:100dvh}}.xhz-dict.open{display:block}.dict-panel{box-sizing:border-box;width:100%}.dict-head{position:-webkit-sticky;position:sticky;top:0;z-index:2;display:flex;align-items:center}.dict-input{flex:1 1 auto;min-width:0;font-family:inherit;-webkit-appearance:none;appearance:none}.dict-input::-webkit-search-cancel-button,.dict-input::-webkit-search-decoration{-webkit-appearance:none;display:none}.dict-close{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;cursor:pointer;-webkit-user-select:none;user-select:none}.dict-line{display:flex;flex-wrap:wrap;align-items:baseline}.sidebar,.more-info-sidebar{position:fixed;top:0;bottom:0;z-index:20;display:none;flex-direction:column;box-sizing:border-box;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;-webkit-tap-highlight-color:transparent}.sidebar{left:0}.more-info-sidebar{right:0;left:auto}.sidebar.xd-flow,.more-info-sidebar.xd-flow{position:absolute;bottom:auto;min-height:100vh;overflow-y:visible;overflow-x:clip}@supports (min-height: 100dvh){.sidebar.xd-flow,.more-info-sidebar.xd-flow{min-height:100dvh}}.sidebar.xd-open,.more-info-sidebar.xd-open{display:flex}@media(prefers-reduced-motion:reduce){.sidebar.xd-open,.more-info-sidebar.xd-open{animation:none}}.sidebar>*,.more-info-sidebar>*{flex-shrink:0}.xhz-drawer-head{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;margin:0;white-space:nowrap}.xhz-brand-chip{display:inline-flex;align-items:center;min-width:0}.xhz-brand-mark{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}.xhz-drawer-close{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;margin:0;padding:0;cursor:pointer;text-decoration:none}.xd-ico{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}.xd-ico-github{fill:currentColor;stroke:none}.sidebar section{display:block;margin:0}.sidebar fieldset{display:block;margin:0;padding:0;overflow:hidden}.sidebar .fieldset-item{display:flex;align-items:center;justify-content:space-between}.sidebar .input-stack{display:block;min-width:0}.sidebar .fieldset-item label{display:block;margin:0;padding:0;cursor:pointer}.sidebar .fieldset-item.practice{flex-direction:column;align-items:stretch}.sidebar input[type=checkbox]{-webkit-appearance:none;appearance:none;position:relative;flex:0 0 auto;margin:0;cursor:pointer}.sidebar input[type=checkbox]::before{content:"";position:absolute}.sidebar input[type=number]{flex:0 0 auto;box-sizing:border-box;margin:0}.sidebar select{flex:0 0 auto;box-sizing:border-box;width:100%;max-width:100%;margin:0}.sidebar .xhz-action{cursor:pointer}.xhz-drawer-foot{margin-top:auto}.xhz-foot-link{display:flex;align-items:center}.xhz-foot-link span{flex:1 1 auto}.xhz-foot-link svg{flex:0 0 auto}.xhz-foot-meta{display:flex;align-items:center;justify-content:space-between;white-space:nowrap}.xhz-tier-chip{display:inline-flex;align-items:center}.dict-link{display:flex;align-items:center;cursor:pointer;white-space:nowrap}.dict-icon{display:block;flex:0 0 auto}.xhz-links{overflow:hidden}.xhz-links a{display:flex;align-items:center;white-space:nowrap}.xhz-links img{flex:0 0 auto;margin:0}#ttsConfigContainer{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:99999999999;max-height:85vh;overflow-y:auto}#ttsConfigContainer label{display:block}#ttsConfigContainer select,#ttsConfigContainer input{box-sizing:border-box;width:100%}#xhzAnkiRow{display:none}.xhz-anki #xhzAnkiRow{display:block}.xhz-anki #localeSelectLabel,.xhz-anki #localeSelect,.xhz-anki #voiceSelectLabel,.xhz-anki #voiceSelect,.xhz-anki #speakerRow,.xhz-anki #relayRow{display:none!important}#closeBtn{float:right;cursor:pointer}#clearLogBtn{display:inline-flex;align-items:center;cursor:pointer}#ttsProgress{display:none;width:100%}#ttsLogToggleRow{display:flex;align-items:center;justify-content:space-between;cursor:pointer;user-select:none}#ttsLogTitle,#ttsLogControls{display:flex;align-items:center}#ttsLogBody{display:none}#ttsLogPanel{overflow-y:auto}.ttsLogLine{display:flex;align-items:baseline}.ttsLogTime,.ttsLogBadge{flex-shrink:0}.ttsLogMsg{word-break:break-word;white-space:pre-wrap}#audio,#ttsSettingsContainer,#ttsButtonContainer,#ttsPlayButton,#ttsStopButton,#ttsPlaybackProgress,#char_meaning[data-empty],#char_examples[data-empty],.xhz-h-text-sim #char_sim,.xhz-h-text-sim #char-sim-id,.xhz-h-text-trad #char_trad,.xhz-h-text-trad #char-trad-id,.xhz-h-text-trad .sep,.xhz-h-text-pinyin #char_pinyin,.xhz-h-text-pinyin .pinyin,.xhz-h-text-pinyin .pinyin+.reading-say,.xhz-h-text-zhuyin #char_zhuyin,.xhz-h-text-zhuyin .zhuyin,.xhz-h-text-pos #char_pos,.xhz-h-text-hsk #char_hsk,.xhz-h-text-freq #char_freq,.xhz-h-text-simple #char_simple,.xhz-h-text-meaning #char_meaning,.xhz-h-text-radical #char_radical,.xhz-h-text-breakdown #char_breakdown,.xhz-h-text-examples #char_examples,.xhz-h-text-controls #char_controls,.trad-dupe #char_trad,.trad-dupe .meaning-container #char-trad-id,.trad-dupe .meaning-container .sep,.meaning-container.single .char,.meaning-container.single .pinyin,.meaning-container.single .zhuyin,.meaning-container.single .pinyin+.reading-say{display:none!important}.no-hanzi-color .char-tone1,.no-hanzi-color .char-tone2,.no-hanzi-color .char-tone3,.no-hanzi-color .char-tone4,.no-hanzi-color .char-tone5,.no-pinyin-color .pinyin,.no-pinyin-color .pinyin span,.no-pinyin-color #char_pinyin,.no-pinyin-color #char_pinyin span,.no-pinyin-color .dict-pinyin span,.no-pinyin-color .xr-py,.no-ex-hanzi-color .example-sim [class*=ex-tone],.no-ex-hanzi-color .example-trad [class*=ex-tone],.no-ex-pinyin-color .example-pinyin [class*=ex-tone]{color:inherit!important}
`;export{e as default};