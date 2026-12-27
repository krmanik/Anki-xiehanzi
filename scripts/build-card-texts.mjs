/**
 * What the HSK decks say in eighteen languages: the words on the card and in its
 * menu, out of `static/data/text/`, one small file a language.
 *
 *   node scripts/build-card-texts.mjs     (at the end of build:text and build:meanings)
 *
 * Writes `static/data/cards/<code>.json` and `src/lib/dict/cardFiles.ts`: the
 * stamp each language's two files carry in their names inside a deck. Anki keeps
 * the first `_` file it gets under a name, so a changed text needs a new name.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// @ts-ignore Node needs the extension; the type check, which a test pulls this file into, does not want it.
import { LANGUAGES } from '../src/lib/meanings.ts';
import { textKeys } from './text-keys.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = join(root, 'static', 'data');
/** Where the card's own words are written. */
const SOURCES = ['dict/cardMenu.ts', 'dict/cardLanguages.ts', 'deckTemplate.ts', 'noteFields.ts', 'dict/meta.ts', 'dict/cedict.ts'].map((f) => `src/lib/${f}`);

/** Every text a card asks for. */
export function cardKeys() {
	const keys = [...textKeys(root)].filter(([key, files]) => key.endsWith('^radical') || SOURCES.some((f) => files.has(f))).map(([key]) => key);
	return keys.sort();
}

/** The files as they should be: `static/data/cards/` and the stamps. */
export function cardTexts() {
	const keys = cardKeys();
	const files = {};
	const stamps = {};
	for (const { code } of LANGUAGES) {
		if (code === 'en') continue;
		const texts = JSON.parse(readFileSync(join(data, 'text', `${code}.json`), 'utf8'));
		files[code] = JSON.stringify(Object.fromEntries(keys.filter((k) => texts[k]).map((k) => [k, texts[k]])));
		stamps[code] = createHash('sha256')
			.update(readFileSync(join(data, 'meanings', `${code}.json`)))
			.update(files[code])
			.digest('hex')
			.slice(0, 8);
	}
	const module =
		'/** The stamp of each language\'s files in the HSK decks. Made by scripts/build-card-texts.mjs. */\n' +
		`export const CARD_FILES: Record<string, string> = {\n${Object.entries(stamps).map(([c, s]) => `\t'${c}': '${s}'`).join(',\n')}\n};\n`;
	return { files, module };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const { files, module } = cardTexts();
	mkdirSync(join(data, 'cards'), { recursive: true });
	for (const [code, json] of Object.entries(files)) writeFileSync(join(data, 'cards', `${code}.json`), json);
	writeFileSync(join(root, 'src', 'lib', 'dict', 'cardFiles.ts'), module);
	console.log(`build-card-texts: ${cardKeys().length} texts a language, ${Math.round(Object.values(files).join('').length / 18 / 1024)} KB each`);
}
