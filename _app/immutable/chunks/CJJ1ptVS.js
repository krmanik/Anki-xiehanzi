var e=`/* ==================================================================
   rad-writing.v-optim | 13.07 Jakarta - 21 December 2026
   fixed by rizkym389, thanks to krmanik

   A. Custom (this section): color, font, radius, size, spacing
   B. Foundation (bottom): layout & behavior, minimize
   ================================================================== */

/* ===================== 1. Token (change here) ==================== */
.card {
  /* Font */
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
  --font-hanzi: "Kaiti SC", "KaiTi", "STKaiti", "Noto Serif CJK SC", "Songti SC", serif;
  --font-size: 17px;
  --font-size-glyph: 132px;          /* the radical on the recognition question */
  --font-size-ident: 46px;           /* the radical beside its pinyin on the answer */

  /* Size */
  --card-w: 620px;                   /* the widest the card gets */
  --panel-gap: 16px;                 /* space between panels */

  /* Corner */
  --radius-panel: 12px;              /* question, identity, blocks */
  --radius-grid: 14px;               /* writing grid */
  --radius-card: 12px;               /* stroke samples, footer strip */
  --radius-chip: 999px;              /* Kangxi line */
  --radius-button: 8px;              /* icon button, dropdown */
  --radius-menu: 14px;               /* menu groups in the drawer */

  /* Basic colors */
  --page: #f2f3f5;
  --panel: #ffffff;
  --line: rgba(17, 17, 26, 0.1);
  --text1: rgb(48, 48, 48);
  --text2: rgb(94, 94, 94);
  --faint: #666666;                  /* labels, small print */
  --accent: #2f6d9e;
  --on-accent: #ffffff;
  --soft: rgba(120, 120, 128, 0.08);
  --soft-line: rgb(212, 212, 212);   /* button hover */
  --note: var(--text2);              /* notes (...) and [...] */
  --chip-bg: #e7f0f8;                /* Kangxi line, chips */
  --chip-fg: var(--accent);

  /* Writing grid (the writer reads these: #hex, rgb() or a color name) */
  --hanzi-grid: var(--soft);         /* grid background */
  --grid-line: var(--line);          /* the cross */
  --stroke: var(--text1);            /* finished strokes */
  --outline: var(--line);            /* faint outline of the radical */
  --drawing: var(--accent);          /* your finger or mouse */
  --ok: #4caf50;                     /* hint after misses, "Done" */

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

  margin: 0;
  padding: 0;
  font-family: var(--font-ui);
  font-size: var(--font-size);
  line-height: 1.5;
  text-align: center;
  color: var(--text1);
  -webkit-font-smoothing: antialiased;
}

/* Night mode (each client marks it differently, some wrap the card) */
.nightMode.card,
.card.nightMode,
.card.night_mode,
.night_mode .card,
.nightMode .card {
  --page: #171717;
  --panel: #232323;
  --line: rgba(255, 255, 255, 0.12);
  --text1: rgb(240, 240, 240);
  --text2: rgb(184, 184, 184);
  --faint: #9a9a9a;
  --accent: #8ab4d8;
  --soft: rgba(255, 255, 255, 0.05);
  --soft-line: rgb(59, 59, 59);
  --note: #c2c2c2;
  --chip-bg: rgba(122, 178, 224, 0.18);
  --tone-2: #e0b93b;
  --tone-5: #9aa0a6;
  --sunk: rgba(255, 255, 255, 0.07);
  --track: rgba(255, 255, 255, 0.26);
  --sky-soft: rgba(94, 163, 255, 0.16);
  --sky-ink: #8cb9ff;
  --lav-soft: rgba(168, 140, 255, 0.16);
  --lav-ink: #c0b0fe;
}

.card,
body {
  background-color: var(--page);
}
.card-body { max-width: var(--card-w); margin: 0 auto; padding: 26px 18px 34px; }
@media (max-width: 460px) {
  .card-body { padding: 20px 15px 30px; }
}

/* Hanzi use the brush face */
.hanzi,
.glyph-main,
.ident-glyph,
.forms,
.ex-char { font-family: var(--font-hanzi); }

/* ===================== 2. Question side =========================== */
.glyph-main,
.prompt,
.ident,
.block {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
}
.glyph-main { padding: 18px 44px 26px; font-size: var(--font-size-glyph); line-height: 1.1; }
.prompt { padding: 20px 30px 22px; }
.prompt-meaning { font-size: 30px; font-weight: 600; }
.prompt-pinyin { margin-top: 2px; font-size: 21px; font-weight: 600; color: var(--accent); }
@media (max-width: 460px) {
  .card-body { --font-size-glyph: 104px; --font-size-ident: 40px; }
}

/* The one line of metadata on a question side */
.kangxi,
.ident-meta,
.chip {
  border-radius: var(--radius-chip);
  background: var(--chip-bg);
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--chip-fg);
}
.kangxi { margin-top: 16px; padding: 4px 12px; letter-spacing: 0.1em; }
.front--write .kangxi { margin-top: 12px; }

/* ===================== 3. Identity (the answer) =================== */
.back,
.front .extras { text-align: left; }
.ident { padding: 16px 18px 18px; }
.ident-head { gap: 12px; }
@media (max-width: 460px) {
  .ident-head { gap: 10px; }
}
.ident-glyph { font-size: var(--font-size-ident); line-height: 1; }
.ident-say { gap: 10px; }
.pinyin { font-size: 29px; font-weight: 700; letter-spacing: 0.01em; }
.zhuyin { font-size: 14px; color: var(--text2); }
.ident-meaning { margin-top: 10px; font-size: 20px; line-height: 1.35; }
.ident-meta { margin-top: 14px; padding: 4px 11px; letter-spacing: 0.09em; }
.ident-readings { margin-top: 16px; }
.forms { gap: 12px; margin-top: 10px; font-size: 24px; }
.forms-label { font-family: var(--font-ui); font-size: 11px; letter-spacing: 0.09em; text-transform: uppercase; color: var(--faint); }
.colloquial { margin-top: 10px; font-size: 15px; }
.coll-term { margin-right: 8px; font-size: 19px; }
.coll-pinyin { margin-right: 8px; color: var(--text2); }
.coll-en { font-style: italic; color: var(--faint); }

/* Readings */
.readings { font-size: 16px; }
.readings th { width: 88px; padding: 4px 12px 4px 0; font-weight: 400; color: var(--faint); }
.readings td { padding: 4px 0; }
.r-native { margin-right: 8px; }
.r-roman { font-style: italic; color: var(--text2); }

/* ===================== 4. Blocks ================================== */
.block { margin-top: var(--panel-gap); padding: 15px 18px 17px; }
.block h2,
.ident-readings h2 {
  margin: 0 0 11px;
  padding: 0;
  border: 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text2);
}
.ident-readings h2 { margin-bottom: 8px; }
.block h2 .h2-cn { font-weight: 400; letter-spacing: 0; text-transform: none; opacity: 0.85; }
.block--grid { padding: 15px 8px 12px; }
.block--grid h2 { text-align: center; }
.duo { gap: var(--panel-gap); }

/* As a word */
.as-word,
.block--word .block-body { gap: 10px; }
.word-pinyin { font-weight: 600; }

/* Evolution, regional forms */
.glyph-row { gap: 8px; }
.glyph-row figure {
  width: 68px;
  padding: 8px 4px;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
}
.glyph-row img { width: 44px; height: 44px; margin: 0 auto 5px; }
.glyph-row figcaption { font-size: 10px; line-height: 1.3; }
.glyph-en { color: var(--faint); }
.nightMode .glyph-row img,
.night_mode .glyph-row img { filter: invert(1) hue-rotate(180deg); }

/* Examples (glyph stays the text color: the pinyin beside it is tone-colored) */
.ex { gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); }
.ex-char { min-width: 38px; font-size: 28px; line-height: 1; }
.ex-pinyin { margin-right: 8px; font-weight: 600; }
.ex-zhuyin { margin-right: 8px; font-size: 13px; color: var(--faint); }
.ex-meaning { color: var(--text1); }

/* Meaning format: separator, slash, note */
.sm-sep { color: var(--text2); opacity: 0.6; }
.sm-slash { margin: 0 0.06em; color: var(--text2); }
.sm-note { font-size: 0.93em; font-style: italic; color: var(--note); }

/* Chip, footer strip */
.chip { padding: 2px 9px; letter-spacing: 0.06em; }
.foot {
  margin-top: var(--panel-gap);
  padding: 10px 18px;
  gap: 16px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--faint);
  background: var(--soft);
  border-radius: var(--radius-card);
}

/* ===================== 5. Writing grid ============================ */
.writer-wrap { margin: 0 auto; }
.front--write .writer-wrap { margin-top: 24px; }
.writer {
  border: 1px solid var(--line);
  border-radius: var(--radius-grid);
  background:
    linear-gradient(var(--grid-line), var(--grid-line)) center / 100% 1px no-repeat,
    linear-gradient(var(--grid-line), var(--grid-line)) center / 1px 100% no-repeat,
    var(--hanzi-grid);
}
.writer-hint { margin-top: 9px; font-size: 10px; letter-spacing: 0.11em; text-transform: uppercase; color: var(--faint); }
.writer--done + .writer-hint { color: var(--ok); }

/* ===================== 6. Control buttons ========================= */
.bar { gap: 8px; margin: 18px 0 2px; padding-top: 14px; border-top: 1px solid var(--line); }
.bar-actions { gap: 4px; }
.bar-btn {
  width: 2rem;
  height: 2rem;
  margin: 3px;
  color: var(--text2);
  background: transparent;
  border: none;
  border-radius: var(--radius-button);
  transition: all 0.3s ease;
}
.bar-btn:hover,
.bar-btn:focus { background: var(--soft-line); }
.ico { width: 18px; height: 18px; }

/* ===================== 7. Drawer Menu ============================= */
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
.more-info-sidebar { width: 230px; max-width: 80vw; }
@media (min-width: 900px) {
  .sidebar { width: 280px; }
  .more-info-sidebar { width: 250px; }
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
.xhz-side-note { margin: 8px 0 10px; padding: 10px 12px; background: var(--sky-soft); border-radius: var(--radius-panel); }
.xhz-side-note-title { font-size: 13px; font-weight: 650; color: var(--sky-ink); }
.xhz-side-note-sub { margin-top: 2px; font-size: 12px; line-height: 1.4; color: var(--text2); }
.sidebar fieldset { border: none; border-radius: var(--radius-menu); background: var(--sunk); }
.sidebar .fieldset-item { gap: 10px; padding: 10px 12px 10px 14px; transition: background 0.2s ease; }
.sidebar .fieldset-item + .fieldset-item { border-top: 1px solid var(--panel); }
.sidebar .fieldset-item label { font-size: 14px; font-weight: 500; line-height: 1.35; color: var(--text1); }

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

/* Right drawer (look it up) */
.sidebar-section-title { padding: 6px 16px 8px; font-size: 13px; font-weight: 600; color: var(--text2); }
.more-links { margin: 0 12px; border-radius: var(--radius-menu); background: var(--sunk); }
.more-link { padding: 10px 14px; text-decoration: none; color: var(--text1); transition: background 0.2s ease; }
.more-link + .more-link { border-top: 1px solid var(--panel); }
.more-link:hover { background: var(--line); }
.more-name { font-size: 14px; font-weight: 600; }
.more-note { font-size: 12px; color: var(--text2); }

/* ===================== 8. Tone Color ===============================
   It should stay below, so that it wins over the plain text color. */
.t1 { color: var(--tone-1); }
.t2 { color: var(--tone-2); }
.t3 { color: var(--tone-3); }
.t4 { color: var(--tone-4); }
.t5 { color: var(--tone-5); }

/* ====================== B. Foundation (don't change) ====================== */
.tappable{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.writer.tappable{touch-action:none}.card button{margin:0}.card{background:var(--page)!important}.card-body{box-sizing:border-box;box-shadow:0 0 0 100vmax var(--page)}img,html body .card img{pointer-events:none!important;-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important;-webkit-user-drag:none!important;-webkit-tap-highlight-color:transparent!important}.col-empty{display:none!important}.front{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:72vh}.front .bar,.front .extras{width:100%}.front .extras .block:first-child{margin-top:0}.front-glyph{margin: 12px;}.prompt{display:block}.prompt-meaning,.prompt-pinyin{display:block}.kangxi,.ident-meta,.chip{display:inline-block}.chip{white-space:nowrap}.chip--freq{margin-left:auto;flex:0 0 auto}.ident{min-width:0}.ident-head,.ident-say{display:flex;align-items:baseline;flex-wrap:wrap}.forms{display:flex;align-items:baseline}.audio-holder,.stroke-data{display:none}.duo{display:flex;flex-wrap:wrap;align-items:flex-start}.duo>.block--grid{flex:1 1 224px;min-width:0}.duo>.ident{flex:100 1 12em;min-width:min(100%,12em)}.duo>.block{margin-top:0;display:flex;flex-direction:column}.duo>.block .block-body{flex:1 1 auto;display:flex;align-items:center}.duo>.block .block-body--center{justify-content:center}.readings{width:100%;border-collapse:collapse}.readings th{text-align:left;vertical-align:top;white-space:nowrap}.as-word,.block--word .block-body{display:flex;align-items:baseline}.glyph-row{display:flex;flex-wrap:wrap}.glyph-row figure{margin:0;text-align:center}.glyph-row img{display:block;object-fit:contain}.glyph-cn,.glyph-en{display:block}.examples{list-style:none;margin:0;padding:0;width:100%}.ex{display:flex;align-items:baseline}.ex:last-child{border-bottom:0}.ex-body{display:block}.foot{display:flex;flex-wrap:wrap}.writer{display:inline-block;max-width:100%;box-sizing:border-box;line-height:0}.writer--missing{display:none}.writer-wrap{text-align:center}.bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;box-sizing:border-box}.bar-actions,.bar-side{display:flex}.bar-actions{justify-content:center}.bar-side--right{justify-content:flex-end}.bar-btn{-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.ico{display:block;fill:currentColor}.sidebar,.more-info-sidebar{position:fixed;top:0;bottom:0;z-index:20;display:none;flex-direction:column;box-sizing:border-box;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;-webkit-tap-highlight-color:transparent}.sidebar{left:0}.more-info-sidebar{right:0;left:auto}.sidebar.xd-flow,.more-info-sidebar.xd-flow{position:absolute;bottom:auto;min-height:100vh;overflow-y:visible;overflow-x:clip}@supports (min-height: 100dvh){.sidebar.xd-flow,.more-info-sidebar.xd-flow{min-height:100dvh}}.sidebar.xd-open,.more-info-sidebar.xd-open{display:flex}@media(prefers-reduced-motion:reduce){.sidebar.xd-open,.more-info-sidebar.xd-open{animation:none}}.sidebar>*,.more-info-sidebar>*{flex-shrink:0}.xhz-drawer-head{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;margin:0;white-space:nowrap}.xhz-brand-chip{display:inline-flex;align-items:center;min-width:0}.xhz-brand-mark{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}.xhz-drawer-close{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;margin:0;padding:0;cursor:pointer;text-decoration:none}.xd-ico{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}.xd-ico-github{fill:currentColor;stroke:none}.sidebar section{display:block;margin:0}.sidebar fieldset{display:block;margin:0;padding:0;overflow:hidden}.sidebar .fieldset-item{display:flex;align-items:center;justify-content:space-between;cursor:pointer}.sidebar .input-stack{display:block;min-width:0}.sidebar .fieldset-item label{display:block;margin:0;padding:0;cursor:pointer}.sidebar input[type=checkbox]{-webkit-appearance:none;appearance:none;position:relative;flex:0 0 auto;margin:0;cursor:pointer}.sidebar input[type=checkbox]::before{content:"";position:absolute}.xhz-drawer-foot{margin-top:auto}.xhz-foot-link{display:flex;align-items:center}.xhz-foot-link span{flex:1 1 auto}.xhz-foot-link svg{flex:0 0 auto}.xhz-foot-meta{display:flex;align-items:center;justify-content:space-between;white-space:nowrap}.xhz-tier-chip{display:inline-flex;align-items:center}.more-links{overflow:hidden}.more-link{display:block}.more-name,.more-note{display:block}.card-body.xhz-h-strokes [data-xhz=strokes],.card-body.xhz-h-glyph [data-xhz=glyph],.card-body.xhz-h-pinyin [data-xhz=pinyin],.card-body.xhz-h-pinyin .ex-pinyin,.card-body.xhz-h-pinyin .coll-pinyin,.card-body.xhz-h-pinyin .word-pinyin,.card-body.xhz-h-zhuyin [data-xhz=zhuyin],.card-body.xhz-h-zhuyin .ex-zhuyin,.card-body.xhz-h-meaning [data-xhz=meaning],.card-body.xhz-h-meaning .ex-meaning,.card-body.xhz-h-meaning .word-meaning,.card-body.xhz-h-meta [data-xhz=meta],.card-body.xhz-h-forms [data-xhz=forms],.card-body.xhz-h-name [data-xhz=name],.card-body.xhz-h-readings [data-xhz=readings],.card-body.xhz-h-word [data-xhz=word],.card-body.xhz-h-evolution [data-xhz=evolution],.card-body.xhz-h-regional [data-xhz=regional],.card-body.xhz-h-examples [data-xhz=examples],.card-body.xhz-h-buttons [data-xhz=buttons],.card-body.xhz-h-codes [data-xhz=codes]{display:none!important}.card-body.xhz-h-grid .writer{border-color:transparent;background:var(--panel)}.card-body.xhz-h-meaning.xhz-h-pinyin .prompt,.card-body.xhz-h-glyph.xhz-h-pinyin.xhz-h-zhuyin.xhz-h-meaning.xhz-h-meta.xhz-h-forms.xhz-h-name.xhz-h-readings .ident,.card-body.xhz-h-pinyin.xhz-h-zhuyin.xhz-h-meaning.xhz-h-forms.xhz-h-name.xhz-h-readings .ident,.card-body.xhz-h-glyph.xhz-h-zhuyin.xhz-h-forms.xhz-h-name.xhz-h-readings .ident{display:none}
`;export{e as default};