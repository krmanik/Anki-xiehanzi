import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { designCard, designIds } from './cardDesigns';
import { matchPreset } from './cardPresets';
import { DECK_NOTE_FIELDS, DEFAULT_TEMPLATE, deckModelProps, type TabContent } from './deckTemplate';
import { CARD_TEMPLATES, CREATE_TEMPLATES, designsExist, ensureDesigns, templateOf } from './templateLibrary';

const DIR = path.resolve('templates');
const FILES = ['front.html', 'back.html'];
const fieldsOf = (html: string) =>
	[...html.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1].replace(/^[#^/]/, '').split(':').pop()!.trim());

// Every folder in templates/, so a pull request that adds or edits one is
// checked without anyone writing a test for it.
describe('templates/ folder', () => {
	const folders = fs.readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory());

	it('every folder has a manifest the app can read', () => {
		expect(CARD_TEMPLATES.map((t) => t.id).sort()).toEqual(folders.map((d) => d.name).sort());
	});

	for (const t of CARD_TEMPLATES) {
		it(`${t.id}: manifest and card files are complete`, () => {
			for (const key of ['name', 'about', 'version'] as const) expect(t[key], key).toBeTruthy();
			expect(t.version).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
			expect(['create', 'radicals', 'cloze']).toContain(t.for);
			const cardFolders = fs.readdirSync(path.join(DIR, t.id), { withFileTypes: true }).filter((d) => d.isDirectory());
			expect(t.cards.map((c) => c.id).sort()).toEqual(cardFolders.map((d) => d.name).sort());
			// Anki has one stylesheet per note type, so a template has one for all its cards.
			expect(fs.readFileSync(path.join(DIR, t.id, 'styling.css'), 'utf8')).toBeTruthy();
			for (const c of t.cards)
				expect(fs.readdirSync(path.join(DIR, t.id, c.id)).filter((f) => !f.startsWith('.')).sort()).toEqual([...FILES].sort());
		});
	}

	for (const t of CREATE_TEMPLATES)
		it(`${t.id}: uses only fields a Create deck has`, () => {
			for (const c of t.cards)
				for (const f of FILES) {
					const html = fs.readFileSync(path.join(DIR, t.id, c.id, f), 'utf8');
					for (const field of fieldsOf(html)) expect(DECK_NOTE_FIELDS, `${c.id}/${f}`).toContain(field);
				}
		});
});

describe('a deck made with a template', () => {
	const tabContent: TabContent = {
		Recognition: designCard('vocabulary/recognition'),
		Writing: designCard('vocabulary/writing')
	};
	const build = (over: { tabContent?: TabContent; includeAudio?: boolean; template?: object } = {}) =>
		deckModelProps({
			fields: [],
			tabContent: over.tabContent ?? tabContent,
			includeAudio: over.includeAudio ?? true,
			template: { ...DEFAULT_TEMPLATE, ...over.template },
			deckName: 'T'
		});
	beforeAll(() => ensureDesigns(tabContent));

	it('has one card type per design and every note field', () => {
		const { model } = build();
		expect(model.tmpls.map((t) => t.name)).toEqual(['Recognition', 'Writing']);
		expect(model.req.map((r) => r[0])).toEqual([0, 1]);
		expect(model.flds.map((f) => f.name)).toEqual([...DECK_NOTE_FIELDS]);
	});

	it('carries the stylesheet of its cards once', () => {
		const css = fs.readFileSync(path.join(DIR, 'vocabulary/styling.css'), 'utf8');
		expect(build().model.css.split(css)).toHaveLength(2);
		expect(build({ tabContent: { Recognition: tabContent.Recognition } }).model.css).toContain(css);
	});

	it('reads the stroke file our decks ship, and only the writing card needs it', () => {
		const { model, usesWriter } = build();
		expect(usesWriter).toBe(true);
		expect(model.tmpls[1].qfmt).toContain('"_hanzi-writer-data.json"');
		expect(JSON.stringify(model.tmpls)).not.toContain('_xhz-strokes.json');
		expect(build({ tabContent: { Recognition: tabContent.Recognition } }).usesWriter).toBe(false);
	});

	it('prints no audio field without audio', () => {
		expect(build().model.tmpls[0].qfmt).toContain('{{Audio}}');
		expect(JSON.stringify(build({ includeAudio: false }).model.tmpls)).not.toContain('{{Audio}}');
	});

	it('follows the tone switches', () => {
		expect(build().model.css).not.toContain('color:inherit!important}\n.card{');
		expect(build({ template: { tonePreset: 'pleco' } }).model.css).toContain('--tone-1: #e10000;');
		const off = '.char-tone1,.char-tone2,.char-tone3,.char-tone4,.char-tone5{color:inherit!important}';
		expect(build().model.css).not.toContain(off);
		expect(build({ template: { mono: true } }).model.css).toContain(off);
	});

	it('is not mistaken for a preset, and refuses to mix with built cards', () => {
		expect(matchPreset([tabContent.Recognition])).toBeNull();
		expect(designIds(tabContent)).toHaveLength(2);
		expect(templateOf(tabContent)?.id).toBe('vocabulary');
		const plain = { front: ['frontSimplified'], back: [], additional: [], elementStyles: {} };
		expect(() => build({ tabContent: { ...tabContent, Plain: plain } })).toThrow(/cannot share/);
	});

	it('knows when a template has left the folder', () => {
		expect(designsExist(tabContent)).toBe(true);
		expect(designsExist({ Old: designCard('gone/card') })).toBe(false);
	});
});
