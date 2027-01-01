/**
 * What the guide (`/docs/studying#change-the-tone-colors`) promises: change the five
 * values near the top of the styling in Anki, and every tone on the card follows.
 * Made here on every stylesheet the site ships, because the decks once carried a
 * second palette further down that quietly undid the edit.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { designCard } from './cardDesigns';
import { CARD_THEMES } from './cardThemes';
import { DEFAULT_TEMPLATE, deckModelProps, type TabContent, type TemplateOpts } from './deckTemplate';
import { radicalCss } from './radicalDeck';
import { CARD_TEMPLATES, CREATE_TEMPLATES, ensureDesigns } from './templateLibrary';
import { resolvePalette, TONE_KEYS, TONE_PRESETS, type TonePalette } from './tonePresets';

const CUSTOM: TonePalette = { '1': '#a10000', '2': '#a20000', '3': '#a30000', '4': '#a40000', '5': '#a50000' };
const PALETTES = [...TONE_PRESETS.map((p) => p.id), 'custom'];
const MINE: TonePalette = { '1': '#010101', '2': '#020202', '3': '#030303', '4': '#040404', '5': '#050505' };

const plain: TabContent = {
	Card: { front: ['frontSimplified'], back: ['backPinyin', 'backExamples'], additional: [], elementStyles: {} }
};
const fields = ['Simplified', 'Pinyin', 'Examples'];
const css = (tabContent: TabContent, template: Partial<TemplateOpts>) =>
	deckModelProps({ fields, tabContent, includeAudio: true, template: { ...DEFAULT_TEMPLATE, ...template } }).model.css;

const noComments = (sheet: string) => sheet.replace(/\/\*[\s\S]*?\*\//g, '');

/** Type new values over the first palette, as the guide says. */
function edit(sheet: string): string {
	return TONE_KEYS.reduce(
		(s, k) => s.replace(new RegExp(`(--tone-${k}:\\s*)[^;}]+`), (_, name: string) => name + MINE[k]),
		sheet
	);
}

function expectEditable(sheet: string, palette: TonePalette) {
	for (const [s, want] of [[sheet, palette], [edit(sheet), MINE]] as const) {
		const body = noComments(s);
		for (const k of TONE_KEYS) {
			const values = [...body.matchAll(new RegExp(`--tone-${k}\\s*:\\s*([^;}]+)`, 'g'))].map((m) => m[1].trim());
			expect(values, `--tone-${k}`).toEqual([want[k]]);
		}
	}
	// Every rule that colours a tone reads the palette, or takes the colour away.
	const rules = [...noComments(sheet).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.filter(([, selector]) => /\.(?:(?:ex-|char-)?tone|t)[1-5](?![\w-])/.test(selector))
		.flatMap(([, selector, body]) => [...body.matchAll(/(?:^|[;\s])color\s*:\s*([^;]+)/g)].map((m) => ({ selector, color: m[1].trim() })));
	expect(rules.length).toBeGreaterThanOrEqual(5);
	for (const r of rules) expect(r.color, r.selector).toMatch(/^var\(--tone-[1-5]\)$|^inherit\s*(!important)?$/);
}

describe('changing the tone colors in the styling', () => {
	beforeAll(async () => {
		for (const t of CREATE_TEMPLATES)
			await ensureDesigns(Object.fromEntries(t.cards.map((c) => [c.name, designCard(`${t.id}/${c.id}`)])));
	});

	for (const tonePreset of PALETTES) {
		const palette = resolvePalette(tonePreset, CUSTOM);
		it(`a deck built from fields, ${tonePreset}`, () => {
			expectEditable(css(plain, { tonePreset, toneColors: CUSTOM }), palette);
		});
		it(`a deck made with a template, ${tonePreset}`, () => {
			for (const t of CREATE_TEMPLATES) {
				const tabs = Object.fromEntries(t.cards.map((c) => [c.name, designCard(`${t.id}/${c.id}`)]));
				expectEditable(css(tabs, { tonePreset, toneColors: CUSTOM }), palette);
			}
		});
	}

	it('every card theme, light, dark and auto', () => {
		for (const theme of CARD_THEMES)
			for (const cardThemeMode of ['light', 'dark', 'auto'] as const)
				expectEditable(css(plain, { cardTheme: theme.id, cardThemeMode }), resolvePalette('standard', CUSTOM));
	});

	it('the radical decks', () => {
		for (const edition of ['free', 'premium'] as const)
			expectEditable(radicalCss(edition), resolvePalette('standard', CUSTOM));
	});

	it('the files in templates/', () => {
		for (const t of CARD_TEMPLATES)
			expectEditable(fs.readFileSync(`templates/${t.id}/styling.css`, 'utf8'), resolvePalette('standard', CUSTOM));
	});
});
