/**
 * The site's own words in eighteen languages, for `/data/text/`.
 *
 *   node scripts/build-text.mjs            (npm run build:text)
 *
 * Reads the sheets in `data/languages/`, a row a text:
 *
 *   English|es|fr|de|pt|ru|vi|th|id|ko|ja|it|nl|uk|tr|ar|hi|zh-Hans|zh-Hant
 *
 * The English is the one in the code, letter for letter. A text that counts is
 * its two English forms with ~ between them, and in each language as many forms
 * as that counts with (`FORMS` in `src/lib/tr.ts`). {holes} stay as they are.
 *
 * `app.txt` is not written here: its rows are Ink Brush Chinese's, for the
 * texts both have, and are corrected there. With that checkout beside this one
 * (INK_BRUSH=<path> for another place) it is made anew.
 *
 * Stops at a row that is wrong. A text without a row is shown in English on
 * the site, so it is listed here and fails `src/lib/texts.test.ts`.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LANGUAGES } from '../src/lib/meanings.ts';
import { formsOf } from '../src/lib/tr.ts';
import { textKeys } from './text-keys.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sheets = join(root, 'data', 'languages');
const ink = join(process.env.INK_BRUSH ?? join(root, '..', 'ink_brush_chinese'), 'data', 'source', 'languages');
const outDir = join(root, 'static', 'data', 'text');
const COLUMNS = ['es', 'fr', 'de', 'pt', 'ru', 'vi', 'th', 'id', 'ko', 'ja', 'it', 'nl', 'uk', 'tr', 'ar', 'hi', 'zh-Hans', 'zh-Hant'];
const HEAD = `# English|${COLUMNS.join('|')}\n`;

const offered = LANGUAGES.map((l) => l.code).filter((c) => c !== 'en');
if ([...offered].sort().join() !== [...COLUMNS].sort().join()) throw new Error('src/lib/meanings.ts and the sheets list different languages');

const rowsOf = (path) =>
	readFileSync(path, 'utf8')
		.split(/\r?\n/)
		.filter((l) => l.trim() && !l.startsWith('#'))
		.map((l) => l.split('|').map((c) => c.trim()));

const asked = textKeys(root);
const wrong = [];
const rows = new Map();
const appSheet = join(sheets, 'app.txt');

for (const file of readdirSync(sheets).filter((f) => f.endsWith('.txt') && f !== 'app.txt').sort())
	for (const [english, ...cells] of rowsOf(join(sheets, file))) {
		if (rows.has(english)) wrong.push(`${file}: “${english}” has a row twice`);
		rows.set(english, { file, cells });
	}

if (existsSync(ink)) {
	const shared = new Map();
	for (const [file, use] of [['app.txt', ''], ['names.txt', ''], ['parts.txt', '^radical']])
		for (const [english, ...cells] of rowsOf(join(ink, file))) if (asked.has(english + use) && !rows.has(english + use)) shared.set(english + use, cells);
	writeFileSync(
		appSheet,
		`# Made by scripts/build-text.mjs from Ink Brush Chinese's sheets: correct them there.\n${HEAD}` +
			[...shared].sort(([a], [b]) => (a < b ? -1 : 1)).map(([english, cells]) => `${[english, ...cells].join('|')}\n`).join('')
	);
}
if (existsSync(appSheet)) for (const [english, ...cells] of rowsOf(appSheet)) if (!rows.has(english)) rows.set(english, { file: 'app.txt', cells });

const holes = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(' ');
for (const [english, { file, cells }] of rows) {
	const where = `${file}: “${english}”`;
	if (cells.length !== COLUMNS.length) wrong.push(`${where} has ${cells.length} languages, not ${COLUMNS.length}`);
	const counts = english.includes('~');
	// "One word" may leave its number out; every other hole has to be there.
	const need = holes(english);
	COLUMNS.forEach((code, i) => {
		const cell = cells[i] ?? '';
		if (!cell) return wrong.push(`${where} is empty in ${code}`);
		const forms = cell.split('~');
		if (forms.length !== (counts ? formsOf(code).length : 1)) wrong.push(`${where} has ${forms.length} forms in ${code}`);
		if (holes(forms.at(-1)) !== need) wrong.push(`${where} has other holes in ${code}: ${forms.at(-1)}`);
		for (const f of forms) if (holes(f).split(' ').some((h) => h && !need.includes(h))) wrong.push(`${where} has a hole of its own in ${code}: ${f}`);
	});
	if (!asked.has(english) && file !== 'app.txt') wrong.push(`${where} is not a text of the site (any more)`);
}
if (wrong.length) {
	console.error(wrong.slice(0, 60).join('\n'));
	console.error(`build-text: ${wrong.length} to put right`);
	process.exit(1);
}

// French sets its ? ! : ; and « » off by a space that must not end a line.
const typeset = (code, text) => (code === 'fr' ? text.replace(/ (?=[?!:;»])|(?<=«) /g, '\u00a0') : text);

mkdirSync(outDir, { recursive: true });
let bytes = 0;
COLUMNS.forEach((code, i) => {
	const texts = {};
	for (const english of [...asked.keys()].sort()) if (rows.has(english)) texts[english] = typeset(code, rows.get(english).cells[i]);
	const json = JSON.stringify(texts);
	bytes += Buffer.byteLength(json);
	writeFileSync(join(outDir, `${code}.json`), json);
});
const missing = [...asked.keys()].filter((k) => !rows.has(k));
console.log(`build-text: ${rows.size} texts in ${COLUMNS.length} languages, ${Math.round(bytes / COLUMNS.length / 1024)} KB each`);
if (missing.length) {
	console.log(`${missing.length} texts have no row yet and are read in English:`);
	for (const k of missing) console.log(`  ${k}   (${[...asked.get(k)][0]})`);
}
