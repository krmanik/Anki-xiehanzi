/**
 * Whole-card designs: note types written by hand (the `templates/` folder)
 * instead of assembled from fields by `buildNoteTemplates`.
 *
 * Pure — the HTML and CSS are registered here by whoever loaded them
 * (`templateLibrary.ts` in the app, a file read in a test), so the template
 * builder stays synchronous and free of Vite.
 *
 * A note type has one stylesheet for all its cards, and a design's CSS styles
 * the same ids as the built-in cards. So a deck is either all designs or none.
 */
import CONSTANTS from './dict/contants';
import type { BuildTemplatesResult, TabContent, TemplateOpts } from './deckTemplate';
import { TONE_KEYS, withTonePalette } from './tonePresets';

const F = CONSTANTS.FIELDS;

export interface DesignSource {
	front: string;
	back: string;
	css: string;
}

const registry = new Map<string, DesignSource>();

export const registerDesign = (id: string, source: DesignSource) => void registry.set(id, source);
export const hasDesign = (id: string) => registry.has(id);

/** The design ids a deck's cards use, one per card type that has one. */
export function designIds(tabContent: TabContent): string[] {
	return Object.values(tabContent).flatMap((c) => (c.design ? [c.design] : []));
}

/**
 * A card type holding a design. The field lists are what the export reads to
 * decide which data to fetch (example sentences, audio); the design itself
 * decides what shows where.
 */
export function designCard(id: string): TabContent[string] {
	return {
		front: [],
		back: Object.values(F).map((f) => `back${f}`),
		additional: [],
		elementStyles: {},
		design: id
	};
}

/** Stroke data: the file name designs use → the one our decks ship. */
const STROKES = '_xhz-strokes.json';
const DECK_STROKES = '_hanzi-writer-data.json';

/**
 * Parts of a design that need files only the premium decks carry (the offline
 * dictionary, the full sentence corpus), and its "Premium" label.
 */
const HIDE_UNSHIPPED = '.ex-more,.dict-link,.xhz-tier-chip{display:none!important}';

const each = (prefix: string) => TONE_KEYS.map((k) => `.${prefix}${k}`).join(',');

/** The deck's tone switches, on top of the design. Its palette is `withTonePalette`. */
function toneCss(t: TemplateOpts): string {
	let css = '';
	if (t.mono || !t.colorHanzi) css += `${each('char-tone')}{color:inherit!important}`;
	if (t.mono || !t.colorPinyin) css += `#char_pinyin,.pinyin,${each('tone')}{color:inherit!important}`;
	if (t.mono) css += `${each('ex-tone')}{color:inherit!important}`;
	return css;
}

export function buildDesignTemplates(opts: {
	tabContent: TabContent;
	includeAudio: boolean;
	template: TemplateOpts;
}): BuildTemplatesResult {
	const names = Object.keys(opts.tabContent);
	// A design's own colours stand until the reader picks others. Those replace them
	// where the design sets them, so the palette people edit in Anki is the one in force.
	const palette = (css: string) =>
		opts.template.tonePreset === 'standard' ? css : withTonePalette(css, opts.template);
	const sources = names.map((name) => {
		const id = opts.tabContent[name].design;
		if (!id) throw new Error(`"${name}" cannot share a deck with a card template.`);
		const source = registry.get(id);
		if (!source) throw new Error(`Card template "${id}" is not loaded.`);
		return source;
	});
	// Without audio the note still has the field; printing it would leave a
	// speaker for a clip the deck does not carry.
	const side = (html: string) => {
		const out = html.replaceAll(STROKES, DECK_STROKES);
		return opts.includeAudio ? out : out.replaceAll(`{{${F.AUDIO}}}`, '');
	};
	return {
		flds: Object.values(F).map((name) => ({ name })),
		req: names.map((_, i) => [i, 'any', [0]]),
		tmpls: names.map((name, i) => ({ name, qfmt: side(sources[i].front), afmt: side(sources[i].back) })),
		css: [...new Set(sources.map((s) => palette(s.css))), HIDE_UNSHIPPED, toneCss(opts.template)].filter(Boolean).join('\n'),
		usesWriter: sources.some((s) => s.front.includes(STROKES) || s.back.includes(STROKES)),
		ownCss: true
	};
}
