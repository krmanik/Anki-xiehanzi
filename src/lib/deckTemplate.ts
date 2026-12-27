/**
 * Anki-xiehanzi — pure deck-template + CSS generation.
 *
 * Extracted from deck.ts so it can be unit-tested without pulling in genanki-js,
 * sql.js, jieba-wasm, edge-tts or SvelteKit's $app/paths. Everything here is a
 * pure function of its inputs (no network, no DOM), which is exactly what the
 * exporter's correctness depends on.
 */

import CONSTANTS from './dict/contants';
import { cardLanguageMedia, LANGUAGE_CSS, languageJs } from './dict/cardLanguages';
import { LANGUAGE_SLOT } from './dict/cardMenu';
import { markNumberedPinyin } from './syllables';
import { resolvePalette, STANDARD_TONES, TONE_KEYS, type TonePalette } from './tonePresets';
import { buildDesignTemplates, designIds } from './cardDesigns';
import { msg } from './tr';
import { CARD_THEME_MAP, CARD_THEME_GROUP_MAP, mergeElementStyles, resolveTheme } from './cardThemes';

const FIELDS = CONSTANTS.FIELDS;

// ---------------------------------------------------------------------------
// Types + shared constants (re-exported from deck.ts for back-compat)
// ---------------------------------------------------------------------------

export const CARD_STYLE_LS_KEY = 'xiehanzi-card-style';
export const CARD_TABS_LS_KEY = 'xiehanzi-card-tabs';

export interface TabContent {
	[card: string]: {
		front: string[];
		back: string[];
		additional: string[];
		// Fields the front also carries but starts without; its sidebar can show them.
		frontOptional?: string[];
		// Whether each side's pinyin starts with its tone marks; undefined keeps them.
		frontToneMarks?: boolean;
		backToneMarks?: boolean;
		// Per-card-type visual overrides. Each card type styles its elements
		// independently; the export scopes them via a `.ctN` wrapper class.
		elementStyles: CardElementStyles;
		// Optional element groups — styleable row/column containers. Members render
		// inside the container; the export scopes each via a `.gN` class under `.ctN`.
		groups?: CardGroup[];
		// A hand-written card (`templates/`) in place of the built one: its id.
		design?: string;
	};
}

// A styleable container grouping several body elements into one row/column.
export interface CardGroup {
	id: string; // unique within the card, e.g. 'g0' → CSS class .g0
	members: CardElementId[]; // body elements placed inside, in order
	display: 'flex' | 'block'; // flex = members share a line/column; block = stacked
	direction: 'row' | 'column'; // flex-direction when display is 'flex'
	style: ElementStyle; // border / background / padding / margin / radius / shadow
}

// Per-element style overrides. All fields optional — unset means "use default".
export interface ElementStyle {
	visible?: boolean;
	fontSize?: string; // e.g. '2.5em', '18px'
	fontFamily?: string; // 'default' | 'kaiti' | 'songti'
	fontWeight?: string; // 'normal' | '600' | 'bold'
	color?: string; // hex color
	textAlign?: 'left' | 'center' | 'right';
	marginTop?: string; // e.g. '0', '8px'
	marginBottom?: string;
	backgroundColor?: string;
	padding?: string;
	borderRadius?: string;
	letterSpacing?: string;
	lineHeight?: string;
	borderColor?: string; // border / hr color
	borderWidth?: string; // border / hr thickness e.g. '1px', '2px'
	borderStyle?: string; // 'solid' | 'dashed' | 'dotted' — box border (group containers)
	boxShadow?: string; // e.g. '0 2px 6px rgba(0,0,0,0.18)'
	backgroundImage?: string; // CSS gradient e.g. 'linear-gradient(…)'
	order?: number; // flex order — vertical position within the card body
}

// Identifies each customizable region of the card.
export type CardElementId =
	| 'card' // whole card container (background, alignment)
	| 'simplified' // main hanzi 大
	| 'traditional' // 〔traditional〕
	| 'pinyin' // Pīnyīn romanization
	| 'zhuyin' // ㄅㄆㄇㄈ phonetics
	| 'partOfSpeech' // noun/verb chips
	| 'simpleMeaning' // short English gloss
	| 'definitions' // full dictionary entry block
	| 'breakdown' // per-character breakdown (中→middle, 国→country)
	| 'radical' // radical chips (国→囗)
	| 'hskLevel' // HSK level badge
	| 'frequency' // frequency-band badge (Top 500)
	| 'examples' // smart example sentences (whole block)
	| 'exampleSimplified' // sentence simplified line
	| 'exampleTraditional' // sentence traditional line
	| 'examplePinyin' // sentence pinyin line
	| 'exampleTranslation' // sentence translation line
	| 'audio' // audio play button
	| 'hr' // horizontal rule separators
	| 'controlButtons'; // sidebar-toggle footer buttons

export type CardElementStyles = Partial<Record<CardElementId, ElementStyle>>;

// Deck-wide example-sentence options (length filter, count, which parts show,
// and whether to tone-color them). Drives both the export and the exporter UI.
export interface ExampleOptions {
	count: number;
	minChars: number;
	maxChars: number;
	showSimplified: boolean;
	showTraditional: boolean;
	showPinyin: boolean;
	showTranslation: boolean;
	colorizeHanzi: boolean;
	colorizePinyin: boolean;
}

export const DEFAULT_EXAMPLE_OPTIONS: ExampleOptions = {
	count: 3,
	minChars: 5,
	maxChars: 20,
	showSimplified: true,
	showTraditional: false,
	showPinyin: true,
	showTranslation: true,
	colorizeHanzi: true,
	colorizePinyin: true
};

export interface TemplateOpts {
	mono: boolean;
	colorHanzi: boolean;
	colorPinyin: boolean;
	font: string; // global hanzi font: 'default' | 'kaiti' | 'songti'
	collapseDict: boolean;
	commonPinyinOnly: boolean; // show only the most common reading (longest definition)
	tonePreset: string; // 'standard' | 'pleco' | 'blueprint' | 'mdbg' | 'custom'
	toneColors: TonePalette; // used when tonePreset === 'custom'
	exampleOptions: ExampleOptions;
	elementStyles: CardElementStyles; // default per-element overrides for new cards
	cardTheme: string;      // '' = none, else a CARD_THEME_GROUPS id
	cardThemeMode: 'auto' | 'light' | 'dark';
}

export const DEFAULT_TEMPLATE: TemplateOpts = {
	mono: false,
	colorHanzi: true,
	colorPinyin: true,
	font: 'default',
	collapseDict: false,
	commonPinyinOnly: true,
	tonePreset: 'standard',
	toneColors: { ...STANDARD_TONES },
	exampleOptions: { ...DEFAULT_EXAMPLE_OPTIONS },
	elementStyles: {},
	cardTheme: '',
	cardThemeMode: 'auto'
};

// ---------------------------------------------------------------------------
// Element ordering + per-element CSS
// ---------------------------------------------------------------------------

// CSS selectors RELATIVE to the per-card `.ctN` wrapper. '' = the wrapper itself.
const SCOPED_SELECTORS: Record<CardElementId, string> = {
	card: '',
	simplified: '#char_sim',
	traditional: '#char_trad',
	pinyin: '#char_pinyin',
	zhuyin: '#char_zhuyin',
	partOfSpeech: '#char_pos',
	simpleMeaning: '#char_simple',
	definitions: '#char_meaning',
	breakdown: '#char_breakdown',
	radical: '#char_radical',
	hskLevel: '#char_hsk',
	frequency: '#char_freq',
	examples: '#char_examples',
	exampleSimplified: '.example-sim',
	exampleTraditional: '.example-trad',
	examplePinyin: '.example-pinyin',
	exampleTranslation: '.example-translation',
	audio: '#btnPlayAudio',
	hr: 'hr',
	controlButtons: '.modal-footer1'
};

// Canonical top-to-bottom order of the card body blocks. The customiser's
// move up/down stores an explicit `order` override; otherwise the index here
// (×10) is the default flex order. 'card' is excluded (it is the container).
export const DEFAULT_BODY_ORDER: CardElementId[] = [
	'controlButtons',
	'hr',
	'simplified',
	'traditional',
	'pinyin',
	'zhuyin',
	'partOfSpeech',
	'simpleMeaning',
	'definitions',
	'breakdown',
	'radical',
	'hskLevel',
	'frequency',
	'examples',
	'audio'
];

/** True when any card type shows `field` on its front or back. */
export function fieldUsedByAnyCard(tabContent: TabContent, field: string): boolean {
	return Object.values(tabContent).some(
		(c) => c.front.includes(`front${field}`) || c.back.includes(`back${field}`)
	);
}

/**
 * True when some card side prints the common meaning without the definitions
 * beside it — Writing asks with nothing else on the front — so a word whose
 * common meaning repeats its definitions must still carry it. A hand-written
 * design always counts: its own script decides what each side hides.
 */
export function commonMeaningStandsAlone(tabContent: TabContent): boolean {
	return Object.values(tabContent).some(
		(c) =>
			!!c.design ||
			!!c.frontOptional?.includes('SimpleMeaning') ||
			(c.front.includes('frontSimpleMeaning') && !c.front.includes('frontDefinitions')) ||
			(c.back.includes('backSimpleMeaning') && !c.back.includes('backDefinitions'))
	);
}

/**
 * Effective flex `order` for a body block: explicit override, else the position
 * in `bodyOrder` (the user's field sequence) × 10. Falls back to the canonical
 * order when no sequence is supplied.
 */
export function elementOrder(
	es: CardElementStyles,
	id: CardElementId,
	bodyOrder: CardElementId[] = DEFAULT_BODY_ORDER
): number {
	const ov = es[id]?.order;
	if (ov != null) return ov;
	const idx = bodyOrder.indexOf(id);
	return (idx < 0 ? bodyOrder.length : idx) * 10;
}

export const FONT_STACKS: Record<string, string> = {
	default: '',
	kaiti: '"Kaiti SC", "STKaiti", "KaiTi", "楷体", serif',
	songti: '"Songti SC", "STSong", "SimSun", "宋体", serif'
};

/** Per-element style → CSS declarations (no `order`; that is emitted separately). */
export function elementStyleToCSS(style: ElementStyle, fontStacks: Record<string, string>): string {
	const r: string[] = [];
	if (style.visible === false) r.push('display:none !important');
	if (style.fontSize) r.push(`font-size:${style.fontSize} !important`);
	if (style.fontFamily && style.fontFamily !== 'default') {
		const stack = fontStacks[style.fontFamily] ?? style.fontFamily;
		r.push(`font-family:${stack} !important`);
	}
	if (style.fontWeight) r.push(`font-weight:${style.fontWeight} !important`);
	if (style.color) r.push(`color:${style.color} !important`);
	if (style.textAlign) {
		// Position the block within the card window (card body is a flex column),
		// and align its inner text the same way.
		const as =
			style.textAlign === 'left' ? 'flex-start' : style.textAlign === 'right' ? 'flex-end' : 'center';
		r.push(`text-align:${style.textAlign} !important`);
		r.push(`align-self:${as} !important`);
	}
	if (style.marginTop) r.push(`margin-top:${style.marginTop} !important`);
	if (style.marginBottom) r.push(`margin-bottom:${style.marginBottom} !important`);
	if (style.backgroundColor) r.push(`background-color:${style.backgroundColor} !important`);
	if (style.backgroundImage) r.push(`background-image:${style.backgroundImage} !important`);
	if (style.padding) r.push(`padding:${style.padding} !important`);
	if (style.borderRadius) r.push(`border-radius:${style.borderRadius} !important`);
	if (style.letterSpacing) r.push(`letter-spacing:${style.letterSpacing} !important`);
	if (style.lineHeight) r.push(`line-height:${style.lineHeight} !important`);
	if (style.borderColor) r.push(`border-color:${style.borderColor} !important`);
	if (style.borderWidth) r.push(`border-width:${style.borderWidth} !important`);
	if (style.borderStyle) r.push(`border-style:${style.borderStyle} !important`);
	if (style.boxShadow) r.push(`box-shadow:${style.boxShadow} !important`);
	return r.join(';');
}

/**
 * Hanzi-writer guide-line color for a theme. The surface ramp (`--surface4`) is
 * tuned for borders on `--surface2`; on the practice cell (`--surface3`, often
 * translucent) those steps vanish, which is why the grid only showed with no
 * theme. Derive a low-alpha tint from the theme's text color instead — always
 * contrasts with the card, and is resolved here (not with runtime `color-mix`)
 * so old Anki webviews render it too.
 */
export function themeGridLine(cssVars: Record<string, string>): string | undefined {
	const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((cssVars['--text1'] ?? '').trim());
	if (!m) return undefined;
	const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
	const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
	return `rgba(${r},${g},${b},0.3)`;
}

/** Theme CSS vars as a declaration string, plus the derived `--grid-line`. */
function themeVarsCss(cssVars: Record<string, string>): string {
	const vars = Object.entries(cssVars).map(([k, v]) => `${k}:${v}`).join(';');
	const grid = cssVars['--grid-line'] ? undefined : themeGridLine(cssVars);
	return grid ? `${vars};--grid-line:${grid}` : vars;
}

/** Deck-wide CSS: base cards + global hanzi font + the flex card-body container. */
export function buildGlobalCss(t: TemplateOpts): string {
	let css =
		'\n/* template customization */\n' +
		':root{--card-w:90%;}\n' +
		'.card-body{display:flex;flex-direction:column;align-items:center;width:100%;box-sizing:border-box;}\n' +
		'.simple-content{padding:10px;font-weight:600;}\n' +
		// Panels (definitions / examples / titled info cards) are themable: flat themes
		// drop the box (border:none + a hairline divider), boxed themes keep it.
		'.meaning-card{margin:6px auto;width:var(--card-w);max-width:var(--card-w);box-sizing:border-box;border:var(--panel-border,1.5px solid var(--surface4));border-top:var(--panel-divider,var(--panel-border,1.5px solid var(--surface4)));background:var(--panel-bg,transparent);border-radius:var(--container-radius,16px);padding:0;overflow:hidden;text-align:left;}\n' +
		'.meaning-bar{display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:8px 12px;font-size:var(--section-title-size,0.8em);font-weight:var(--section-title-weight,700);text-transform:var(--section-title-transform,none);letter-spacing:var(--section-title-spacing,normal);color:var(--section-title-color,var(--accent));background:var(--panel-title-bg,var(--surface3));border-bottom:var(--section-title-border,none);-webkit-user-select:none;user-select:none;}\n' +
		'.meaning-arrow{transition:transform 0.2s ease;display:inline-block;}\n' +
		'.meaning-bar.collapsed .meaning-arrow{transform:rotate(-90deg);}\n' +
		'.meaning-content{padding:12px;}\n' +
		// Divider between successive readings (each is one .meaning-container).
		'.meaning-content .meaning-container + .meaning-container{margin-top:10px;padding-top:10px;border-top:1px solid var(--surface4);}\n' +
		// Meta chip row: part-of-speech + HSK + frequency share one wrapping row.
		// `.meta-row` (the synthetic cluster) is laid out by per-card group CSS; the
		// margin lives here so the cluster keeps its vertical breathing room.
		'.meta-row{margin:8px auto;align-items:center;}\n' +
		'.pos-row{display:inline-flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:0;}\n' +
		'.pos-row:empty{display:none;}\n' +
		// POS: soft outline pill; the dominant sense gets a solid accent fill. Chips
		// are inline-flex with line-height:1 so they vertically center against the
		// HSK / frequency badges on the same row.
		'.pos-chip{display:inline-flex;align-items:center;line-height:1;font-size:0.66em;font-weight:600;letter-spacing:0.02em;text-transform:var(--pos-chip-transform,none);padding:var(--pos-chip-pad,5px 11px);margin-left:2px;border-radius:var(--chip-radius,999px);background:var(--pos-chip-bg,var(--surface3));color:var(--pos-chip-fg,var(--text2));border:var(--pos-chip-border,1px solid var(--surface4));}\n' +
		'.pos-chip.pos-dominant{background:var(--chip-bg,var(--text1));color:var(--chip-fg,var(--surface2));border:var(--chip-border,1px solid transparent);border-bottom:var(--pos-dominant-underline,0 solid transparent);}\n' +
		// Metadata badges (HSK level / frequency band) — distinct tinted pills that
		// sit on the same row as the POS chips (matching box model for alignment).
		'.meta-badge{display:inline-flex;align-items:center;line-height:1;font-size:0.66em;font-weight:600;letter-spacing:0.02em;padding:5px 11px;margin:0;border-radius:var(--chip-radius,999px);border:1px solid transparent;}\n' +
		'.meta-badge:empty{display:none;border:0;padding:0;margin:0;}\n' +
		'.meta-hsk{background:var(--hsk-bg,rgba(33,150,243,0.14));color:var(--hsk-fg,#1976d2);border-color:var(--hsk-border,rgba(33,150,243,0.35));}\n' +
		'.meta-freq{background:var(--freq-bg,rgba(255,152,0,0.16));color:var(--freq-fg,#e07b00);border-color:var(--freq-border,rgba(255,152,0,0.38));}\n' +
		'.night_mode .meta-hsk{color:var(--hsk-fg,#7ec1ff);}\n' +
		'.night_mode .meta-freq{color:var(--freq-fg,#ffc266);}\n' +
		// Titled info cards (breakdown / radical): a card-in-card with a header bar.
		// The id wrapper hides itself when its field value is empty.
		'.info-card{margin:8px auto;width:var(--card-w);max-width:var(--card-w);box-sizing:border-box;border:var(--panel-border,1.5px solid var(--surface4));border-top:var(--panel-divider,var(--panel-border,1.5px solid var(--surface4)));background:var(--panel-bg,transparent);border-radius:var(--container-radius,16px);overflow:hidden;}\n' +
		'.info-card:empty{display:none;border:0;}\n' +
		'.info-card-title{padding:8px 12px;font-size:var(--section-title-size,0.8em);font-weight:var(--section-title-weight,700);text-transform:var(--section-title-transform,none);letter-spacing:var(--section-title-spacing,normal);color:var(--section-title-color,var(--accent));background:var(--panel-title-bg,var(--surface3));border-bottom:var(--section-title-border,none);text-align:left;}\n' +
		// Character breakdown: one compact tile per component char (char · pinyin · gloss).
		'.breakdown-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:12px;}\n' +
		'.bd-item{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 12px;min-width:56px;background:var(--tile-bg,var(--surface3));border:var(--tile-border,1px solid var(--surface4));border-radius:var(--container-radius,10px);}\n' +
		'.bd-char{font-size:1.5em;line-height:1;font-weight:600;}\n' +
		'.bd-py{font-size:0.7em;color:var(--text2);}\n' +
		'.bd-def{font-size:0.66em;color:var(--text2);text-align:center;line-height:1.2;}\n' +
		// Radical chips (国 │ 囗) — component char, a thin divider, then its radical.
		'.radical-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:12px;}\n' +
		// The radical carries its reading and meaning (辶 chuò · walk) so the chip
		// says something a learner can use, not just a glyph.
		'.radical-chip{display:inline-flex;align-items:center;gap:8px;font-size:0.85em;padding:6px 12px;border-radius:var(--radical-chip-radius,999px);background:var(--radical-chip-bg,var(--surface3));border:var(--radical-chip-border,1px solid var(--surface4));color:var(--text2);}\n' +
		'.radical-chip .radical-char{font-weight:700;font-size:1.1em;color:var(--text1);}\n' +
		'.radical-chip .radical-rad{padding-left:8px;border-left:1px solid var(--surface4);font-size:1.35em;line-height:1;color:var(--radical-rad-color,inherit);}\n' +
		'.radical-chip .radical-name{display:inline-flex;flex-direction:column;line-height:1.15;text-align:left;}\n' +
		'.radical-chip .radical-py{font-size:0.85em;font-weight:600;}\n' +
		'.radical-chip .radical-mean{font-size:0.75em;opacity:0.85;}\n' +
		// Per-reading speaker in the definitions box (noteFields readingAudioButton).
		'.reading-line{display:flex;align-items:center;gap:6px;}\n' +
		'.reading-say{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;padding:0;border:none;border-radius:50%;background:var(--surface3);color:var(--text2);cursor:pointer;}\n' +
		// The pinyin switch hides .pinyin inline; its speaker goes with it.
		'.reading-line .pinyin[style*="none"] + .reading-say{display:none;}\n' +
		'.reading-say i{font-size:15px;}\n' +
		'.reading-say:active{background:var(--surface4);}\n' +
		// Example sentences — each sentence is a mini card (matches reference design)
		'.examples-row{margin:6px auto;width:var(--card-w);max-width:var(--card-w);box-sizing:border-box;text-align:left;display:flex;flex-direction:column;gap:12px;}\n' +
		'.examples-row:empty{display:none;}\n' +
		'.example-item{position:relative;font-size:0.85em;line-height:1.5;padding:var(--example-item-pad,10px 14px);padding-right:40px;background:var(--example-item-bg,transparent);border:var(--example-item-border,none);border-left:var(--example-item-left,var(--example-item-border,none));border-radius:var(--container-radius,16px);}\n' +
		// Per-sentence TTS button (anki-tts) — top-right of its example, out of the
		// text flow so it never shifts the sentence lines when it appears/disappears.
		'.example-tts-btn{position:absolute;top:8px;right:8px;width:26px;height:26px;padding:0;display:flex;align-items:center;justify-content:center;border:none;border-radius:50%;background:var(--surface3);color:var(--text2);cursor:pointer;}\n' +
		'.example-tts-btn i{font-size:16px;}\n' +
		'.example-tts-btn:active{background:var(--surface4);}\n' +
		'.example-trad,.example-sim{font-size:1em;}\n' +
		'.example-pinyin{font-size:0.85em;color:var(--text2);margin-top:2px;}\n' +
		// A front that asks with a sentence: the reading and the English are the answer.
		'body:not(.show-ex-pinyin) .examples-ask .example-pinyin,.hide-ex-pinyin .example-pinyin,' +
		'body:not(.show-ex-translation) .examples-ask .example-translation,.hide-ex-translation .example-translation{display:none;}\n' +
		'.example-translation{font-size:0.85em;color:var(--text2);margin-top:1px;}\n' +
		// Example hanzi/pinyin are tone-colored with their OWN `ex-tone*` classes so
		// the "Example sentences" sidebar section can turn them on/off independently
		// of the main card. `no-ex-hanzi-color` / `no-ex-pinyin-color` neutralise them.
		'.no-ex-hanzi-color .example-sim .ex-tone1,.no-ex-hanzi-color .example-sim .ex-tone2,.no-ex-hanzi-color .example-sim .ex-tone3,.no-ex-hanzi-color .example-sim .ex-tone4,.no-ex-hanzi-color .example-sim .ex-tone5,.no-ex-hanzi-color .example-trad .ex-tone1,.no-ex-hanzi-color .example-trad .ex-tone2,.no-ex-hanzi-color .example-trad .ex-tone3,.no-ex-hanzi-color .example-trad .ex-tone4,.no-ex-hanzi-color .example-trad .ex-tone5{color:inherit !important;}\n' +
		'.no-ex-pinyin-color .example-pinyin .ex-tone1,.no-ex-pinyin-color .example-pinyin .ex-tone2,.no-ex-pinyin-color .example-pinyin .ex-tone3,.no-ex-pinyin-color .example-pinyin .ex-tone4,.no-ex-pinyin-color .example-pinyin .ex-tone5{color:inherit !important;}\n';

	const globalStack = FONT_STACKS[t.font];
	if (globalStack) {
		css += `.char-card,.char,#char-sim-id,#char-trad-id{font-family:${globalStack} !important;}\n`;
	}

	// Tone palette override. Re-points the --tone-N vars (drive .char-toneN /
	// writer strokes) and the flat .toneN pinyin classes. Lower specificity than
	// the no-hanzi-color / no-pinyin-color "inherit" rules, so the colour toggles
	// still win.
	const palette = resolvePalette(t.tonePreset, t.toneColors ?? STANDARD_TONES);
	const rootVars = TONE_KEYS.map((k) => `--tone-${k}:${palette[k]};`).join('');
	css += `:root{${rootVars}}\n`;
	css += TONE_KEYS.map((k) => `.tone${k}{color:${palette[k]};}`).join('') + '\n';
	// Example-sentence tone palette (independent of the main card colors).
	css += TONE_KEYS.map((k) => `.ex-tone${k}{color:${palette[k]};}`).join('') + '\n';

	// Without a theme, panel titles are small quiet labels, not black text on a band,
	// and the sidebar's close button is plain. Themes set their own.
	if (!t.cardTheme)
		css +=
			'.card{--section-title-size:0.7em;--section-title-weight:600;--section-title-color:var(--text2);' +
			'--panel-title-bg:transparent;--close-bg:transparent;--close-fg:var(--text2);}\n' +
			'.info-card-title{padding:10px 14px 0;}.meaning-bar{padding:10px 14px;}' +
			'.meaning-bar:not(.collapsed)+.meaning-content{padding-top:0;}\n';

	// Card theme: emit CSS vars scoped to `.card`; auto mode also emits `.card.night_mode`.
	if (t.cardTheme) {
		const group = CARD_THEME_GROUP_MAP.get(t.cardTheme);
		if (group) {
			const mode = t.cardThemeMode ?? 'auto';
			const lightTheme = group.lightId ? CARD_THEME_MAP.get(group.lightId) : undefined;
			const darkTheme  = group.darkId  ? CARD_THEME_MAP.get(group.darkId)  : undefined;
			const baseTheme  = mode === 'dark' ? (darkTheme ?? lightTheme) : (lightTheme ?? darkTheme);
			if (baseTheme) {
				const vars = themeVarsCss(baseTheme.cssVars);
				// Define vars on body too so body{background-color:var(...)} can resolve them.
				css += `body,.card{${vars};}\n`;
				css += `body{background-color:var(--body-bg,var(--surface2));background-image:var(--body-bg-image,none);background-attachment:fixed;}\n`;
				// Light-only mode: lock body bg even when Anki flips to night_mode.
				if (mode === 'light') {
					css += `body.night_mode{background-color:var(--body-bg,var(--surface2)) !important;background-image:var(--body-bg-image,none) !important;}\n`;
				}
			}
			// Auto + both variants: dark vars activate under Anki night mode.
			if (mode === 'auto' && lightTheme && darkTheme) {
				const dv = themeVarsCss(darkTheme.cssVars);
				css += `body.night_mode,.card.night_mode{${dv};}\n`;
				css += `body.night_mode{background-color:var(--body-bg,var(--surface2)) !important;background-image:var(--body-bg-image,none) !important;}\n`;
			}
		}
	}

	return css;
}

/** Per-card-type CSS: element style overrides + flex order, scoped to `.ctN`. */
export function buildCardCss(
	es: CardElementStyles,
	ctClass: string,
	groups: CardGroup[] = [],
	bodyOrder: CardElementId[] = DEFAULT_BODY_ORDER
): string {
	let css = '';
	const pre = `.${ctClass}`;

	// Visual style overrides. Strip card box-model and fill from exported CSS — card merges with body
	// (body bg = card bg via CSS vars; no border/radius/shadow avoids a visible floating box).
	for (const [id, style] of Object.entries(es ?? {})) {
		const sel = SCOPED_SELECTORS[id as CardElementId];
		if (sel === undefined || !style) continue;
		const effectiveStyle = id === 'card' ? {
			...style,
			backgroundColor: undefined,
			borderColor: undefined,
			borderWidth: undefined,
			borderStyle: undefined,
			borderRadius: undefined,
			boxShadow: undefined
		} : style;
		const rules = elementStyleToCSS(effectiveStyle, FONT_STACKS);
		if (!rules) continue;
		css += id === 'card' ? `${pre}{${rules};}\n` : `${pre} ${sel}{${rules};}\n`;
	}

	// Flex order for every body block (driven by the user's field sequence).
	for (const id of DEFAULT_BODY_ORDER) {
		const sel = SCOPED_SELECTORS[id];
		css += `${pre} ${sel}{order:${elementOrder(es, id, bodyOrder)};}\n`;
	}

	// The front's optional writing cell sits right above the control bar.
	css += `${pre} .writing-cell{order:${elementOrder(es, 'controlButtons', bodyOrder)};width:100%;}\n`;

	// Group containers: layout (flex row/column or block) + box style + flex order.
	for (const g of groups) {
		const decls: string[] = [];
		if (g.display === 'flex') {
			decls.push('display:flex', `flex-direction:${g.direction}`);
			decls.push('gap:8px', 'flex-wrap:wrap');
			decls.push(g.direction === 'row' ? 'align-items:center;justify-content:center' : 'align-items:center');
		} else {
			decls.push('display:block');
		}
		decls.push('box-sizing:border-box');
		decls.push(`order:${groupOrder(es, g, bodyOrder)}`);
		const styleRules = elementStyleToCSS(g.style ?? {}, FONT_STACKS);
		const extra = styleRules ? ';' + styleRules : '';
		css += `${pre} .${g.id}{${decls.join(';')}${extra};}\n`;
	}


	return css;
}

// ---------------------------------------------------------------------------
// Definition formatting (pure)
// ---------------------------------------------------------------------------

// Formats a raw CEDICT definition string for card display:
//   - Extracts CL: classifier lists → rendered as measure-word chips
//   - Splits semicolon-separated senses → numbered when multiple
//   - Rewrites CEDICT's cross references in the reader's spelling: the
//     simplified form only ("書經|书经" → "书经") and tone-marked pinyin
//     ("[Shu1 jing1]" → "[Shū jīng]")
export function formatDefinition(raw: string): string {
	const classifiers: Array<{ chars: string; pin: string }> = [];

	const cleaned = crossReferences(raw)
		.replace(/\bCL:([^;)]+)/g, (_match, list) => {
			for (const item of list.split(',')) {
				const t = item.trim();
				if (!t) continue;
				const pinMatch = t.match(/\[([^\]]+)\]/);
				classifiers.push({
					chars: t.replace(/\[[^\]]+\]/, '').trim(),
					pin: pinMatch ? pinMatch[1] : ''
				});
			}
			return '';
		})
		.replace(/\(\s*\)/g, '')
		.replace(/;\s*;/g, ';')
		.replace(/^[;\s,]+|[;\s,]+$/g, '')
		.trim();

	const defs = cleaned.split(/\s*;\s*/).filter(Boolean);
	let html =
		defs.length <= 1
			? (defs[0] ?? '')
			: defs.map((d, i) => `<span class="def-num">${i + 1}.</span> ${d}`).join('<br>');

	if (classifiers.length > 0) {
		const chips = classifiers.map(({ chars, pin }) => measureWordChip(chars, pin)).join('');
		html += `<div class="cl-row"><span class="cl-label">${msg('measure word')}</span>${chips}</div>`;
	}

	return html;
}

/**
 * One measure-word chip. CEDICT writes a classifier `traditional|simplified`
 * ("個|个[ge4]"), so read as written the chip led with the traditional form and
 * printed the pinyin numbered — "冊/册 ce4" beside a card that says cè. It leads
 * with the simplified form now, keeps the traditional one as an aside only when
 * the two differ, and marks the tone.
 */
export function measureWordChip(chars: string, pin: string): string {
	const [first, second] = chars.split('|');
	const simp = second || first;
	const trad = second && second !== first ? `<span class="cl-trad">${first}</span>` : '';
	return `<span class="cl-chip"><span class="cl-char">${simp}</span>${trad}<span class="cl-pin">${markNumberedPinyin(pin)}</span></span>`;
}

/**
 * CEDICT's cross references, in the spelling the rest of the card uses:
 * `trad|simp[pin1 yin1]` → `simp [pīn yīn]`, and a bare `[pin1 yin1]` (as in
 * "also pr. [di4]") → `[dì]`. Classifier lists are left alone — their own chips
 * do the same job. Anything in brackets that is not numbered pinyin stays as it is.
 */
function crossReferences(raw: string): string {
	const PINYIN = /^[A-Za-z:üÜ]+[0-5](?:\s+[A-Za-z:üÜ]+[0-5])*$/;
	return raw.replace(
		/(CL:[^;)]*)|(?:[^\s[\];,()|]+\|)?([^\s[\];,()|]*)\[([^\]]+)\]/g,
		(match, cl, word, inner) => {
			if (cl) return cl;
			if (!PINYIN.test(inner.trim())) return match;
			return `${word ? `${word} ` : ''}[${markNumberedPinyin(inner.trim())}]`;
		}
	);
}

// Display-field markup, shared by front and back so both honor the user's order.
export const FIELD_DIV: Record<string, string> = {
	Simplified: `<div id="char_sim" class="char-card">{{Simplified}}</div>`,
	Traditional: `<div id="char_trad" class="char-card">{{Traditional}}</div>`,
	Pinyin: `<div id="char_pinyin">{{Pinyin}}</div>`,
	Zhuyin: `<div id="char_zhuyin">{{Zhuyin}}</div>`,
	PartOfSpeech: `<div id="char_pos" class="pos-row">{{PartOfSpeech}}</div>`,
	// Simple meaning, breakdown and radical are titled cards-in-card. The field
	// value carries the header + body markup (or '' when empty), so the id wrapper
	// self-hides via `.info-card:empty`.
	SimpleMeaning: `<div id="char_simple" class="info-card">{{SimpleMeaning}}</div>`,
	Definitions: CONSTANTS.MEANING_CARD,
	Breakdown: `<div id="char_breakdown" class="info-card">{{Breakdown}}</div>`,
	Radical: `<div id="char_radical" class="info-card">{{Radical}}</div>`,
	HskLevel: `<div id="char_hsk" class="meta-badge meta-hsk">{{HskLevel}}</div>`,
	Frequency: `<div id="char_freq" class="meta-badge meta-freq">{{Frequency}}</div>`,
	// Examples is always a collapsible card (same chrome as Definitions).
	Examples: CONSTANTS.EXAMPLES_CARD
};

// Toggle id (sidebar checkbox) for each display field, used to seed default-off.
export const FIELD_TOGGLE: Record<string, string> = {
	Simplified: 'text-sim',
	Traditional: 'text-trad',
	Pinyin: 'text-pinyin',
	Zhuyin: 'text-zhuyin',
	PartOfSpeech: 'text-pos',
	SimpleMeaning: 'text-simple',
	Definitions: 'text-meaning',
	Breakdown: 'text-breakdown',
	Radical: 'text-radical',
	HskLevel: 'text-hsk',
	Frequency: 'text-freq',
	Examples: 'text-examples'
};

// Field name → sidebar row label (the deck's review sidebar, not the create page).
// `msg`: a deck with languages says them in the reader's (`dict/cardLanguages.ts`).
export const TOGGLE_LABEL: Record<string, string> = {
	Simplified: msg('Simplified'),
	Traditional: msg('Traditional'),
	Pinyin: msg('Pinyin'),
	Zhuyin: msg('Zhuyin'),
	PartOfSpeech: msg('Part of speech'),
	SimpleMeaning: msg('Common meaning'),
	Definitions: msg('Definitions'),
	Breakdown: msg('Breakdown'),
	Radical: msg('Radical'),
	HskLevel: msg('HSK level'),
	Frequency: msg('Frequency'),
	Examples: msg('Examples')
};

/** The gear in the control bar; the writing buttons go before it. */
const TTS_BTN = '    <a class="btn tts-settings"';

/** A row in a card's menu, as `buildSections` in `dict/cardMenu.ts` reads it. */
export type MenuRow =
	| ['owner', id: string, label: string]
	| ['toggle', id: string, label: string]
	| ['number', id: string, label: string, value: number, min: number, max: number, step: number]
	| ['select', id: string, label: string, options: string[]]
	| ['ask', names: string[]]
	| ['languages'];

/** Its icon is a name in the Material Icons font. */
export type MenuSection = [title: string, rows: MenuRow[], icon: string];

/** What the front can ask with. The card script knows them by these names (`ASK_MODES`). */
const ASK_WITH = [msg('Hanzi'), msg('Meaning'), msg('Pinyin'), msg('Audio'), msg('Sentence')];

/** The fields one side can show, in the deck's order. */
const shownOn = (side: 'front' | 'back', fields: string[], sel: string[], optional: string[]): string[] =>
	fields.filter((f) => FIELD_TOGGLE[f] && (sel.includes(`${side}${f}`) || optional.includes(f)));

/**
 * The menu of ONE side of a card: its language, what it asks with, the fields it
 * shows, how they look, and the writing cell and example sentences when they are
 * on it. Nothing about the other side: a front that listed the back's fields
 * offered a page of switches for things it never shows.
 */
export function menuSections(
	side: 'front' | 'back',
	fields: string[],
	sel: string[],
	has: { writer?: boolean; optional?: string[]; languages?: boolean } = {}
): MenuSection[] {
	const optional = has.optional ?? [];
	const shown = shownOn(side, fields, sel, optional);
	const sections: MenuSection[] = [];
	if (has.languages) sections.push([msg('Language'), [['languages']], 'language']);
	if (optional.length) sections.push([msg('Ask with'), [['ask', ASK_WITH]], 'help']);
	sections.push([
		msg('On the card'),
		shown.filter((f) => f !== 'Examples').map((f) => ['toggle', FIELD_TOGGLE[f], TOGGLE_LABEL[f]]),
		'view_agenda'
	]);

	const looks: MenuRow[] = [];
	if (shown.includes('Simplified') || shown.includes('Traditional'))
		looks.push(['toggle', 'text-color-hanzi', msg('Color hanzi')]);
	if (shown.includes('Pinyin'))
		looks.push(['toggle', 'text-color-pinyin', msg('Color pinyin')], ['toggle', 'text-tones', msg('Tone marks')]);
	looks.push(['number', 'text-size', msg('Text size'), 100, 80, 160, 5]);
	sections.push([msg('Appearance'), looks, 'palette']);

	if (has.writer)
		sections.push([
			msg('Writing'),
			[
				['owner', 'text-writing', msg('Show writing')],
				['select', 'practice-select', msg('Practice'), ['简', '繁']],
				['toggle', 'text-grid', msg('Grid')],
				['toggle', 'text-outline', msg('Outline')],
				['toggle', 'text-stroke-color', msg('Stroke tone color')],
				['number', 'draw-size', msg('Grid size'), 320, 160, 600, 20],
				['number', 'stroke-size', msg('Stroke width'), 64, 8, 120, 4],
				['number', 'hint-miss', msg('Hint after misses'), 3, 1, 10, 1]
			],
			'gesture'
		]);
	if (shown.includes('Examples'))
		sections.push([
			msg('Example sentences'),
			[
				['owner', 'text-examples', msg('Example sentences')],
				['toggle', 'text-ex-pinyin', msg('Pinyin')],
				['toggle', 'text-ex-translation', msg('Translation')],
				['toggle', 'text-ex-color-hanzi', msg('Color hanzi')],
				['toggle', 'text-ex-color-pinyin', msg('Color pinyin')]
			],
			'format_quote'
		]);
	return sections;
}

/** A row in the premium decks' sidebar, as `SIDEBAR_JS` in `dict/contants.ts` reads it. */
export type SidebarRow =
	| ['toggle', string, string]
	| ['number', string, string, number, number, number]
	| ['select', string, string, string[]];

/** `[section title ('' = untitled), rows]`. */
export type SidebarSection = [string, SidebarRow[]];

const WRITING_ROWS: SidebarRow[] = [
	['toggle', 'text-writing', 'Show writing'],
	['select', 'practice-select', 'Practice', ['简', '繁']],
	['toggle', 'text-grid', 'Grid'],
	['toggle', 'text-outline', 'Outline'],
	['toggle', 'text-stroke-color', 'Stroke tone color'],
	['number', 'draw-size', 'Grid size', 250, 100, 1000],
	['number', 'stroke-size', 'Stroke width', 6, 2, 50],
	['number', 'hint-miss', 'Hint after misses', 3, 1, 10]
];

/** The sidebar of one side of a premium card. The free decks' is `menuSections`. */
export function sidebarSections(
	fields: string[],
	sel: string[],
	prefix: 'front' | 'back',
	hasWriter: boolean
): SidebarSection[] {
	const shown = shownOn(prefix, fields, sel, []);
	const main: SidebarRow[] = shown
		.filter((f) => f !== 'Examples')
		.map((f) => ['toggle', FIELD_TOGGLE[f], TOGGLE_LABEL[f]]);
	if (shown.includes('Simplified') || shown.includes('Traditional'))
		main.push(['toggle', 'text-color-hanzi', 'Color hanzi']);
	if (shown.includes('Pinyin'))
		main.push(['toggle', 'text-color-pinyin', 'Color pinyin'], ['toggle', 'text-tones', 'Tone marks']);

	const sections: SidebarSection[] = [];
	if (main.length) sections.push(['Fields', main]);
	if (hasWriter) sections.push(['Writing', WRITING_ROWS]);
	if (shown.includes('Examples'))
		sections.push([
			'Example sentences',
			[
				['toggle', 'text-examples', 'Examples'],
				['toggle', 'text-ex-pinyin', 'Pinyin'],
				['toggle', 'text-ex-translation', 'Translation'],
				['toggle', 'text-ex-color-hanzi', 'Color hanzi'],
				['toggle', 'text-ex-color-pinyin', 'Color pinyin']
			]
		]);
	return sections;
}

// Field name → body element id, for resolving group membership during assembly.
export const FIELD_TO_ELEMENT: Record<string, CardElementId> = {
	Simplified: 'simplified',
	Traditional: 'traditional',
	Pinyin: 'pinyin',
	Zhuyin: 'zhuyin',
	PartOfSpeech: 'partOfSpeech',
	SimpleMeaning: 'simpleMeaning',
	Definitions: 'definitions',
	Breakdown: 'breakdown',
	Radical: 'radical',
	HskLevel: 'hskLevel',
	Frequency: 'frequency',
	Examples: 'examples'
};

// Layout tokens (used in the reorderable field list) → body element id. Includes
// the chrome (control buttons + separator) so they can be reordered like fields.
export const CONTROL_BUTTONS_TOKEN = 'ControlButtons';
export const SEPARATOR_TOKEN = 'Separator';
export const LAYOUT_TO_ELEMENT: Record<string, CardElementId> = {
	[CONTROL_BUTTONS_TOKEN]: 'controlButtons',
	[SEPARATOR_TOKEN]: 'hr',
	...FIELD_TO_ELEMENT
};

/** Body element order from a layout token list, ensuring chrome is always present. */
export function bodyOrderFromLayout(order: string[]): CardElementId[] {
	const out = order.map((o) => LAYOUT_TO_ELEMENT[o]).filter(Boolean) as CardElementId[];
	if (!out.includes('hr')) out.unshift('hr');
	if (!out.includes('controlButtons')) out.unshift('controlButtons');
	return out;
}

/** Effective flex order of a group: the smallest order among its members. */
export function groupOrder(
	es: CardElementStyles,
	group: CardGroup,
	bodyOrder: CardElementId[] = DEFAULT_BODY_ORDER
): number {
	const orders = group.members.map((m) => elementOrder(es, m, bodyOrder));
	return orders.length ? Math.min(...orders) : bodyOrder.length * 10;
}

/**
 * Wrap grouped members of an ordered field list into their container divs. Each
 * field's HTML is keyed by name; grouped fields are collected into a single
 * `<div class="gN">…</div>` emitted where the group's first present member sits.
 */
export function wrapGroups(
	orderedFields: string[],
	htmlByField: Record<string, string>,
	groups: CardGroup[]
): string {
	if (!groups || groups.length === 0) {
		return orderedFields
			.map((f) => htmlByField[f])
			.filter(Boolean)
			.join('\n');
	}
	const groupOf = new Map<CardElementId, string>();
	for (const g of groups) for (const m of g.members) groupOf.set(m, g.id);

	// Collect each group's present member HTML in field order.
	const children = new Map<string, string[]>();
	for (const f of orderedFields) {
		const html = htmlByField[f];
		if (!html) continue;
		const gid = groupOf.get(FIELD_TO_ELEMENT[f]);
		if (gid) {
			if (!children.has(gid)) children.set(gid, []);
			children.get(gid)!.push(html);
		}
	}

	const out: string[] = [];
	const emitted = new Set<string>();
	for (const f of orderedFields) {
		const html = htmlByField[f];
		if (!html) continue;
		const gid = groupOf.get(FIELD_TO_ELEMENT[f]);
		if (gid) {
			if (!emitted.has(gid)) {
				emitted.add(gid);
				out.push(`<div class="${gid}">\n${children.get(gid)!.join('\n')}\n</div>`);
			}
		} else {
			out.push(html);
		}
	}
	return out.join('\n');
}

// Part-of-speech, HSK level and frequency read as one compact meta line, so by
// default they share a single wrapping row. This is purely presentational: when
// the user has not placed these elements in a group of their own, synthesize a
// `meta-row` cluster that flows through the same group machinery (assembly +
// CSS + preview). The cluster renders at the earliest present member's slot.
export const META_CLUSTER_ID = 'meta-row';
const META_CLUSTER_MEMBERS: CardElementId[] = ['partOfSpeech', 'hskLevel', 'frequency'];
// Field name for each meta member (reverse of FIELD_TO_ELEMENT for this trio).
const ELEMENT_TO_FIELD: Partial<Record<CardElementId, string>> = {
	partOfSpeech: FIELDS.PART_OF_SPEECH,
	hskLevel: FIELDS.HSK_LEVEL,
	frequency: FIELDS.FREQUENCY
};

/**
 * User groups plus the synthetic meta cluster. The cluster holds the meta members
 * that are both ungrouped and present (`present` defaults to all three). Limiting
 * it to present members keeps the cluster's flex order anchored to a member that
 * actually renders, so a lone chip is never pulled up into the POS slot.
 */
export function withMetaCluster(
	groups: CardGroup[],
	present: CardElementId[] = META_CLUSTER_MEMBERS
): CardGroup[] {
	const grouped = new Set((groups ?? []).flatMap((g) => g.members));
	const presentSet = new Set(present);
	const members = META_CLUSTER_MEMBERS.filter((m) => !grouped.has(m) && presentSet.has(m));
	// A lone chip needs no row wrapper; only cluster when two or more travel together.
	if (members.length < 2) return groups ?? [];
	return [
		...(groups ?? []),
		{ id: META_CLUSTER_ID, members, display: 'flex', direction: 'row', style: {} }
	];
}

// ---------------------------------------------------------------------------
// Note-template (qfmt/afmt) + CSS builder — the heart of the exporter
// ---------------------------------------------------------------------------

export interface BuildTemplatesResult {
	flds: { name: string }[];
	req: any[];
	tmpls: { name: string; qfmt: string; afmt: string }[];
	css: string;
	usesWriter: boolean;
	/** The CSS is complete on its own: leave out the shared deck CSS. */
	ownCss?: boolean;
}

export function buildNoteTemplates(opts: {
	fields: string[];
	tabContent: TabContent;
	includeAudio: boolean;
	template: TemplateOpts;
	/** Full layout order (incl. ControlButtons/Separator tokens) for flex order. */
	order?: string[];
	/** The card speaks the reader's language (`dict/cardLanguages.ts`): the HSK decks. */
	languages?: boolean;
}): BuildTemplatesResult {
	const { tabContent, includeAudio, template, languages } = opts;
	if (designIds(tabContent).length) return buildDesignTemplates(opts);

	// The writing component's template hardcodes the sim/trad/pinyin/zhuyin divs and
	// the dictionary (Definitions) card, referencing those fields regardless of the
	// front/back selection. If a card uses the writer, those fields must stay in the
	// model or Anki rejects the template ("there is no field called 'Zhuyin'").
	const WRITER_BUILTIN_FIELDS: string[] = [
		FIELDS.SIMPLIFIED,
		FIELDS.TRADITIONAL,
		FIELDS.PINYIN,
		FIELDS.ZHUYIN,
		FIELDS.DEFINITIONS
	];
	const writerUsed = Object.values(tabContent).some(
		(c) => c.front.includes('frontwritingComponent') || c.back.includes('backwritingComponent')
	);

	// Only ship fields that some card actually uses (front or back). Audio is the
	// play button gated by includeAudio, never a front/back selection — keep it.
	// This keeps unselected fields (e.g. example sentences + their fetched data and
	// sidebar section) out of the deck entirely instead of shipping them hidden.
	const fields = opts.fields.filter(
		(f) =>
			f === FIELDS.AUDIO ||
			fieldUsedByAnyCard(tabContent, f) ||
			(writerUsed && WRITER_BUILTIN_FIELDS.includes(f))
	);

	// A writer-builtin field can be missing from opts.fields entirely (removed from
	// the layout, not just deselected). The hardcoded writer template still emits its
	// `{{Field}}`, so the field must exist in the model — append any that are absent.
	if (writerUsed) {
		for (const f of WRITER_BUILTIN_FIELDS) {
			if (!fields.includes(f)) fields.push(f);
		}
	}

	// Flex order follows the user's layout sequence (chrome + fields, reorderable).
	const bodyOrder: CardElementId[] = opts.order
		? bodyOrderFromLayout(opts.order)
		: ['controlButtons', 'hr', ...opts.fields.map((f) => FIELD_TO_ELEMENT[f]).filter(Boolean)];

	// Seed runtime defaults (body classes + collapse default) before each template.
	const noHanziColor = template.mono || !template.colorHanzi;
	const noPinyinColor = template.mono || !template.colorPinyin;
	const ex = template.exampleOptions ?? DEFAULT_EXAMPLE_OPTIONS;
	const noExHanziColor = template.mono || !ex.colorizeHanzi;
	const noExPinyinColor = template.mono || !ex.colorizePinyin;
	// It clears the last card's classes first: Anki keeps one page for the whole review.
	const colorDefaultScript =
		`<script>(function(){var b=document.body;b.className=b.className.replace(/(^| )(no|show|hide)-[a-z-]+/g,"");${noHanziColor ? 'b.classList.add("no-hanzi-color");' : ''}${
			noPinyinColor ? 'b.classList.add("no-pinyin-color");' : ''
		}${noExHanziColor ? 'b.classList.add("no-ex-hanzi-color");' : ''}${
			noExPinyinColor ? 'b.classList.add("no-ex-pinyin-color");' : ''
		}window.MEANING_COLLAPSE_DEFAULT=${template.collapseDict ? 'true' : 'false'};})();</script>\n`;

	// Desktop Anki sets the body's class again once a question's scripts have run,
	// which dropped every class above and every sidebar choice on the front. Its
	// update hooks run right after that, so the classes go back on there.
	const keepClassesScript = `<script>(function(){var b=document.body,own=b.className.match(/\\b(no|show|hide)-[a-z-]+/g);if(own&&window.onUpdateHook)onUpdateHook.push(function(){b.classList.add.apply(b.classList,own);});})();</script>\n`;

	const flds: { name: string }[] = [];
	const req: any[] = [];
	const tmpls: { name: string; qfmt: string; afmt: string }[] = [];

	const filteredFields = includeAudio ? fields : fields.filter((f) => f !== FIELDS.AUDIO);
	filteredFields.forEach((f) => flds.push({ name: f }));

	let usesWriter = false;
	let cardCss = '';


	let ri = 0;
	let ci = 0;
	for (const card in tabContent) {
		// Field 0 (Simplified) is never empty, so every card type makes a card for
		// every word. `[ri]` required field ri, so a fifth card type was dropped
		// for any word without a part of speech.
		req.push([ri, 'any', [0]]);
		ri++;
		const ct = `ct${ci}`;
		ci++;

		const frontSel = tabContent[card]['front'];
		const frontOptional = (tabContent[card].frontOptional ?? []).filter(
			(f) => !frontSel.includes(`front${f}`)
		);
		// Writing the reader can switch on for the front (its data loads only then).
		const askWriting = frontOptional.includes('writingComponent');

		let hideSimp = true;
		let hideTrad = true;
		let hidePin = true;
		let hideZhu = true;
		let hideDef = true;

		for (const front of frontSel) {
			if (front.includes('Simplified')) hideSimp = false;
			if (front.includes('Traditional')) hideTrad = false;
			if (front.includes('Pinyin')) hidePin = false;
			if (front.includes('Zhuyin')) hideZhu = false;
			if (front.includes('Definitions') && !front.includes('SimpleMeaning')) hideDef = false;
		}

		// Meta fields present on either side of this card type drive the cluster.
		const backSelEarly = tabContent[card]['back'];
		const metaPresent = META_CLUSTER_MEMBERS.filter((el) => {
			const f = ELEMENT_TO_FIELD[el];
			return frontSel.includes(`front${f}`) || backSelEarly.includes(`back${f}`);
		});
		const groups = withMetaCluster(tabContent[card].groups ?? [], metaPresent);

		// Build the front in the user's field order (Definitions included in place),
		// wrapping any grouped members into their container.
		const frontOrder: string[] = [];
		const frontHtml: Record<string, string> = {};
		for (const f of fields) {
			const picked = frontSel.includes(`front${f}`);
			if (!FIELD_DIV[f] || !(picked || frontOptional.includes(f))) continue;
			frontOrder.push(f);
			// Hidden in the markup, not only by the script: it may hold the answer.
			frontHtml[f] = picked ? FIELD_DIV[f] : FIELD_DIV[f].replace('<div ', '<div style="display:none" ').replace('examples-card', 'examples-card examples-ask');
		}
		const addToFront = wrapGroups(frontOrder, frontHtml, groups);

		// When Definitions is shown, hide the dictionary's internal sim/pinyin/etc
		// for fields the user did not also select on the front.
		const hides: string[] = [];
		if (!hideDef) {
			if (hideSimp) hides.push('char_sim');
			if (hideTrad) hides.push('char_trad');
			if (hidePin) hides.push('char_pinyin');
			if (hideZhu) hides.push('char_zhuyin');
		}

		let hideScript = `
<script>
var hideList = ['${hides.join("', '")}'];

function showHide(type, isShow, style = "inline") {
    if (isShow) {
        document.querySelectorAll(type).forEach(function (val) {
            val.style.display = style;
        });
    } else {
        document.querySelectorAll(type).forEach(function (val) {
            val.style.display = 'none';
        });
    }
}

for (var _hide of hideList) {
    var el = document.getElementById(_hide);
    if (el) {
        el.style.display = "none";
    }

    if (_hide == "char_pinyin") {
        showHide(".pinyin", false);
    }
    if (_hide == "char_zhuyin") {
        showHide(".zhuyin", false);
    }
    if (_hide == "char_sim") {
        showHide("#char-sim-id", false);
    }
    if (_hide == "char_trad") {
        showHide("#char-trad-id", false);
        showHide(".sep", false);
    }
}
</script>`;

		hideScript = hideDef ? '' : hideScript;

		// Front colored-hanzi source: colorChars() copies tone spans from
		// #char-sim-id, which lives inside the Definitions markup. If the user
		// shows Simplified/Traditional on the front but NOT Definitions, include
		// the Definitions value hidden so the big hanzi still gets tone-colored.
		const frontHasHanzi =
			frontSel.includes('frontSimplified') || frontSel.includes('frontTraditional');
		const frontHasDef = frontSel.includes('frontDefinitions') || frontOptional.includes('Definitions');
		const colorSource =
			frontHasHanzi && !frontHasDef && fields.includes('Definitions')
				? `<div class="char-color-src" style="display:none">{{Definitions}}</div>\n`
				: '';

		const backSel = tabContent[card]['back'];

		// The control bar (with its play button) + audio data div. Drop the play
		// button + audio data when audio is disabled.
		const playBtn = `    <a class="btn" id='btnPlayAudio'>
        <div class="icon">
            <i class="material-icons">play_arrow</i>
        </div>
    </a>`;
		// The control bar's play button is added/removed per side by the Audio field
		// selection (audio must be enabled deck-wide for the media to exist). The
		// hidden audio data div rides along with the play button so the bar can play it.
		const barFor = (withAudio: boolean) =>
			withAudio ? CONSTANTS.CONTROL_BAR : CONSTANTS.CONTROL_BAR.replace(playBtn, '');
		const audioFor = (withAudio: boolean) => (withAudio ? CONSTANTS.AUDIO_DIV + '\n' : '');

		// Control bar + separator are injected into the card body on whichever side
		// they're selected, positioned by flex order. The control bar is functional
		// on both sides (front gets the same sidebar + handlers as the back).
		const frontControls = frontSel.includes('frontControlButtons');
		const frontSep = frontSel.includes('frontSeparator');
		const frontAudio = includeAudio && frontSel.includes('frontAudio');
		const frontChrome =
			(askWriting ? `<div class="writing-cell">\n${CONSTANTS.WRITER_CELL}\n</div>\n` : '') +
			(frontControls
				? (askWriting
						? barFor(frontAudio).replace(TTS_BTN, CONSTANTS.WRITER_BUTTONS + TTS_BTN)
						: barFor(frontAudio)) +
					'\n' +
					audioFor(frontAudio)
				: '') +
			(frontSep ? '<hr>\n' : '');

		const frontBody = `<div class="${ct} card-body">\n${addToFront}\n${frontChrome}${colorSource}</div>`;
		let QFMT =
			frontBody + hideScript + (frontControls ? CONSTANTS.DECK_HTML_FRONT_CHROME : CONSTANTS.DECK_HTML_FRONT) +
			(askWriting ? CONSTANTS.FRONT_WRITER : '');
		if (askWriting) usesWriter = true;

		// Build the back's display fields in the user's field order; grouped members
		// are wrapped into their container. The control bar / separator are injected
		// only when selected on the back.
		const backOrder = fields.filter((f) => FIELD_DIV[f]);
		const backHtml: Record<string, string> = {};
		for (const f of backOrder) backHtml[f] = FIELD_DIV[f];
		const backFieldsHtml = wrapGroups(backOrder, backHtml, groups);
		const backControls = backSel.includes('backControlButtons');
		const backSep = backSel.includes('backSeparator');
		const backAudio = includeAudio && backSel.includes('backAudio');
		const backChrome =
			(backControls ? barFor(backAudio) + '\n' + audioFor(backAudio) : '') +
			(backSep ? '<hr>\n' : '');
		const backBody = `<div class="${ct} card-body">\n${backChrome}${backFieldsHtml}\n</div>`;
		let AFMT = CONSTANTS.DECK_HTML_BACK.replace('<!--FIELDS-->', backBody);

		// Each side's sidebar defaults: a display field not selected on that side
		// starts hidden. This also gates the dictionary card's embedded sim/trad/
		// pinyin/zhuyin (e.g. Zhuyin deselected → the reading's zhuyin row hides via
		// showHide('.zhuyin')). Applied after the writer block below so it reaches the
		// final QFMT/AFMT (front-with-chrome and the writer template carry their own
		// `var defaultOffFront/Back = []`, not just the back).
		const defaultOffFor = (sel: string[], prefix: 'front' | 'back') =>
			fields
				.filter((f) => FIELD_DIV[f] && !sel.includes(`${prefix}${f}`))
				.map((f) => FIELD_TOGGLE[f]);
		const frontDefaultOff = defaultOffFor(frontSel, 'front');
		const backDefaultOff = defaultOffFor(backSel, 'back');

		// Writing component: independent front and back placement.
		const writingFront = frontSel.includes('frontwritingComponent');
		const writingBack = backSel.includes('backwritingComponent');
		if (writingFront || writingBack) {
			usesWriter = true;
			// The writer page hardcodes sim/trad/pinyin/zhuyin + the dictionary card;
			// every other ticked display field must be injected here or the selection
			// is silently dropped from the export (and the export preview).
			const WRITER_BUILTIN = new Set([
				FIELDS.SIMPLIFIED,
				FIELDS.TRADITIONAL,
				FIELDS.PINYIN,
				FIELDS.ZHUYIN,
				FIELDS.DEFINITIONS,
				FIELDS.AUDIO
			]);
			const writerFor = (sel: string[], prefix: 'front' | 'back') => {
				let tpl = CONSTANTS.DECK_HTML_WITH_HANZI_WRITER(prefix);
				if (!includeAudio) {
					tpl = tpl.replace(`<div id='audio' style='display:none'>{{Audio}}</div>`, '');
					tpl = tpl.replace(
						`    <a class="btn" id='btnPlayAudio'>
        <div class="icon"><i class="material-icons">play_arrow</i></div>
    </a>`,
						''
					);
				}
				// Selected extras in field order. The POS/HSK/frequency trio clusters
				// into one meta row (like the non-writer layout); remaining extras stay
				// standalone. Each render unit is placed above or below the dictionary
				// card by its anchor's position relative to Definitions.
				const extras = fields.filter(
					(f) => !WRITER_BUILTIN.has(f) && FIELD_DIV[f] && sel.includes(`${prefix}${f}`)
				);
				const META_FIELDS = [FIELDS.PART_OF_SPEECH, FIELDS.HSK_LEVEL, FIELDS.FREQUENCY];
				const metaPresent = extras.filter((f) => META_FIELDS.includes(f));
				const cluster = metaPresent.length >= 2;
				const defIdx = fields.indexOf(FIELDS.DEFINITIONS);
				const metaAnchor = metaPresent.length ? fields.indexOf(metaPresent[0]) : -1;

				type Unit = { anchor: number; html: string };
				const units: Unit[] = [];
				let metaEmitted = false;
				for (const f of extras) {
					if (cluster && META_FIELDS.includes(f)) {
						if (metaEmitted) continue;
						metaEmitted = true;
						units.push({
							anchor: metaAnchor,
							html: `<div class="${META_CLUSTER_ID}">\n${metaPresent.map((m) => FIELD_DIV[m]).join('\n')}\n</div>`
						});
					} else {
						units.push({ anchor: fields.indexOf(f), html: FIELD_DIV[f] });
					}
				}
				const isAbove = (u: Unit) => (defIdx === -1 ? false : u.anchor < defIdx);
				const above = units.filter(isAbove);
				const below = units.filter((u) => !isAbove(u));
				if (above.length)
					tpl = tpl.replace(
						CONSTANTS.MEANING_CARD,
						above.map((u) => u.html).join('\n') + '\n' + CONSTANTS.MEANING_CARD
					);
				if (below.length)
					tpl = tpl.replace(
						CONSTANTS.MEANING_CARD,
						CONSTANTS.MEANING_CARD + '\n' + below.map((u) => u.html).join('\n')
					);
				// Wrap so per-card element styles still scope to this template.
				return `<div class="${ct}">\n${tpl}\n</div>`;
			};
			if (writingFront) QFMT = writerFor(frontSel, 'front');
			if (writingBack)
				// Writer on both sides: the back stays the "already practised" view
				// (`#back` puts the writer in finished-glyph mode) but is built from
				// the BACK selection — reusing {{FrontSide}} collapsed the two sides
				// into one and silently dropped the back's own fields.
				AFMT = writingFront
					? `<div id="back">\n${writerFor(backSel, 'back')}\n</div>`
					: writerFor(backSel, 'back');
		}

		const seedSide = (t: string, sections: MenuSection[], off: string[]) =>
			t
				.replace('var SIDEBAR_SECTIONS = [];', () => `var SIDEBAR_SECTIONS = ${JSON.stringify(sections)};`)
				.replace('var defaultOff = [];', () => `var defaultOff = ${JSON.stringify(off)};`)
				.replace(LANGUAGE_SLOT, () => (languages ? languageJs() : LANGUAGE_SLOT));
		// Tone marks off, on a side that prints pinyin. The flag outlives a Pinyin
		// field taken off the side, where no switch could turn the marks back on.
		const plainFront = tabContent[card].frontToneMarks === false && frontSel.includes('frontPinyin');
		const plainBack = tabContent[card].backToneMarks === false && backSel.includes('backPinyin');
		// Such a side saves its switches under its own prefix. Every card type shares
		// the prefix otherwise, and a side showing marks saves "text-tones" as on, so
		// one ordinary card would put the marks back here.
		const ownPrefs = (t: string, side: 'front' | 'back', plain: boolean) =>
			plain ? t.replace(`var frontBack = "${side}";`, `var frontBack = "${side}-plain-";`) : t;
		QFMT = seedSide(
			ownPrefs(QFMT, 'front', plainFront).replace(
				'var optionalFields = [];',
				`var optionalFields = ${JSON.stringify(frontOptional.map((f) => FIELD_TOGGLE[f]).filter(Boolean))};`
			),
			menuSections('front', fields, frontSel, { writer: writingFront || askWriting, optional: frontOptional, languages }),
			[
				...frontDefaultOff,
				...(plainFront ? ['text-tones'] : []),
				...(frontOptional.includes('Examples') ? ['text-ex-pinyin', 'text-ex-translation'] : []),
				// The outline is the answer to "write it".
				...(askWriting ? ['text-writing', 'text-outline'] : [])
			]
		);
		AFMT = seedSide(ownPrefs(AFMT, 'back', plainBack), menuSections('back', fields, backSel, { writer: writingBack, languages }), [
			...backDefaultOff,
			...(plainBack ? ['text-tones'] : [])
		]);

		// One hanzi where Simplified and Traditional are the same, on a front without
		// the control bar. Everywhere else the menu's script sees to it.
		const dedupeScript = `
<script>
(function () {
    function dedupe() {
        var s = document.getElementById('char_sim');
        var t = document.getElementById('char_trad');
        if (s && t) {
            var a = s.textContent.trim();
            var b = t.textContent.replace(/[〔〕\\s]/g, '');
            if (a && a === b && s.style.display !== 'none') { t.style.display = 'none'; }
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dedupe, false);
    else dedupe();
})();
</script>`;
		// A side without the control bar has no switch to start off, so its marks come
		// off here.
		const plainScript = `<script>ankiWhenReady(function(){if(!document.getElementById("text-tones"))setTones(false);});</script>\n`;
		// anki-tts, only on a side that actually shows Examples. The loader adds the
		// module once per page, so it's safe to emit on every card of that shape;
		// stopTts?.() re-runs each card, like the writing template's own guard, so a
		// sentence playing when the reader advances doesn't bleed into the next card.
		const ttsScript = `${CONSTANTS.ANKI_TTS_SCRIPT}\n<script>window.stopTts?.();</script>`;
		QFMT = colorDefaultScript + QFMT + (plainFront ? plainScript : '') + keepClassesScript + (frontControls || writingFront ? '' : dedupeScript) + (frontSel.includes('frontExamples') || frontOptional.includes('Examples') ? ttsScript : '');
		AFMT = colorDefaultScript + AFMT + (plainBack ? plainScript : '') + keepClassesScript + (backSel.includes('backExamples') ? ttsScript : '');

		tmpls.push({ name: card, qfmt: QFMT, afmt: AFMT });

		const themeES = template.cardTheme ? (resolveTheme(template.cardTheme, template.cardThemeMode ?? 'auto', false)?.elementStyles ?? {}) : {};
		const mergedES = mergeElementStyles(themeES, tabContent[card].elementStyles ?? {});
		cardCss += buildCardCss(mergedES, ct, groups, bodyOrder);
	}

	const css = (languages ? LANGUAGE_CSS : '') + buildGlobalCss(template) + cardCss;
	return { flds, req, tmpls, css, usesWriter };
}

// ---------------------------------------------------------------------------
// The note type as a whole — what `deck.ts` packages, and what "update
// card design" pushes into a collection that already holds it.
// ---------------------------------------------------------------------------

/**
 * The two note types every deck the app builds lands on, one per audio choice.
 * Their ids are what every existing deck was built with, so a rebuild — or a
 * design update — reaches the same note type.
 */
export const DECK_MODELS = {
	audio: { id: '1969669503', name: 'Basic - (Anki-xiehanzi)' },
	noAudio: { id: '1969669504', name: 'Basic - (Anki-xiehanzi) - No Audio' }
} as const;

/** Card chrome under `static/img/`: the icon font, the head of the menu and the dictionary logos. */
export const DECK_IMG_MEDIA = [
	'_MaterialIcons-Regular.woff2',
	'_xiehanzi-logo.png',
	'_xiehanzi-art-day.svg',
	'_xiehanzi-art-night.svg',
	'_characterpop.svg',
	'_hanzicraft.png',
	'_pleco.png',
	'_rtega.png',
	'_youdao.png',
	'_tatoeba.png',
	'_wiktionary.svg'
] as const;

/**
 * Scripts under `static/data/` the templates load. Persistence ships with
 * every deck; the writer engine only when a card uses the writing component
 * (its stroke data, `_hanzi-writer-data.json`, is built per deck in `deck.ts`);
 * a deck with languages has two more files for each. `path` is the site's.
 */
export function deckDataMedia(usesWriter: boolean, languages = false): { name: string; path: string }[] {
	const scripts = usesWriter ? ['_anki-persistence.js', '_hanzi-writer.min.js'] : ['_anki-persistence.js'];
	return [...scripts.map((name) => ({ name, path: name })), ...(languages ? cardLanguageMedia() : [])];
}

export interface DeckModelProps {
	name: string;
	id: string;
	flds: { name: string }[];
	css: string;
	req: any[];
	tmpls: { name: string; qfmt: string; afmt: string }[];
}

/**
 * The note fields a `/create` deck carries: its card-item order minus what is
 * layout only (the writing grid and the chrome tokens). The creator page and
 * "update card design" on My words both read it from here, so the note type
 * one rebuilds is the one the other exported.
 */
export function deckFieldsFromOrder(order: string[]): string[] {
	return order.filter((o) => o !== 'writingComponent' && o !== CONTROL_BUTTONS_TOKEN && o !== SEPARATOR_TOKEN);
}

/**
 * Every field a `/create` deck's note type carries, in this order, whatever its
 * cards show. Anki's importer matches a note type on its field names *in order*
 * plus its card names; a note type whose fields followed the card layout
 * changed schema whenever a field was shown, hidden or dragged, and the next
 * send then **skipped every word already in Anki** — measured, not assumed.
 * The card templates still print only what the reader picked.
 */
export const DECK_NOTE_FIELDS: readonly string[] = Object.values(FIELDS);

const fnv1a = (seed: string, h = 0x811c9dc5) => {
	for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
	return h >>> 0;
};

/** A deck name as Anki compares it: Anki's deck names are case-insensitive. */
const deckKey = (deckName: string) =>
	deckName.normalize('NFC').trim().replace(/\s*::\s*/g, '::').toLowerCase();

/**
 * The note type id of a `/create` deck, seeded on the deck's name. **Each deck
 * has a note type of its own** (user choice, 2026-11-06: "every deck
 * complete"): a word's GUID is seeded on the note type, so every word of a
 * send lands in the chosen deck, a second deck holding the same word gets a
 * note of its own, and one deck's design never restyles another's. Sending the
 * same deck again reaches the same note type and updates it in place.
 *
 * In [4·10⁹, 4·10⁹ + 2³²): clear of the shared `DECK_MODELS` and the radical
 * note types (~1.97·10⁹) and of Anki's own millisecond-timestamp ids (~1.7·10¹²).
 */
export function deckNoteTypeId(deckName: string): string {
	return String(4_000_000_000 + fnv1a(`xiehanzi-note-type:${deckKey(deckName)}`));
}

/** Anki addresses note types by name too, so each deck's gets its own. */
export function deckNoteTypeName(deckName: string): string {
	return `Anki-xiehanzi · ${deckName.trim()}`;
}

/**
 * The genanki `Model` props for a deck, plus whether its cards use the writer.
 * With `deckName` it is that `/create` deck's own note type (`deckNoteTypeId`,
 * `DECK_NOTE_FIELDS`); without, one of the two shared `DECK_MODELS` the
 * prebuilt HSK decks keep.
 */
export function deckModelProps(opts: Parameters<typeof buildNoteTemplates>[0] & { deckName?: string }): {
	model: DeckModelProps;
	usesWriter: boolean;
} {
	const built = buildNoteTemplates(opts);
	const m =
		opts.deckName !== undefined
			? { id: deckNoteTypeId(opts.deckName), name: deckNoteTypeName(opts.deckName) }
			: opts.includeAudio
				? DECK_MODELS.audio
				: DECK_MODELS.noAudio;
	return {
		model: {
			name: m.name,
			id: m.id,
			flds: opts.deckName !== undefined ? DECK_NOTE_FIELDS.map((name) => ({ name })) : built.flds,
			css: built.ownCss ? built.css : CONSTANTS.CARD_CSS + built.css,
			req: built.req,
			tmpls: built.tmpls
		},
		usesWriter: built.usesWriter
	};
}

/**
 * The note type a saved `/create` deck was exported with, rebuilt from the
 * settings My words keeps — what "update card design" pushes into Anki.
 */
export function savedDeckModel(s: {
	/** The deck's name: its note type is seeded on it (`deckNoteTypeId`). */
	deckName: string;
	includeAudio: boolean;
	order: string[];
	tabContent: TabContent;
	template: TemplateOpts;
}): ReturnType<typeof deckModelProps> {
	return deckModelProps({
		fields: deckFieldsFromOrder(s.order),
		order: s.order,
		tabContent: s.tabContent,
		includeAudio: s.includeAudio,
		template: s.template,
		deckName: s.deckName
	});
}
