/**
 * The New HSK (2025) words with their meanings, a text file per language and one
 * per language and level, for the HSK-3.0-words-list repo:
 *
 *   node scripts/build-meaning-lists.mjs        (npm run build:meaning-lists)
 *
 * Writes `HSK-3.0-words-list/New HSK (2025)/HSK Words (Meaning)/<language>.txt`
 * and the same lines level by level in `<language>/HSK_Level_<n>.txt`:
 * level, simplified, traditional, pinyin, meaning, with tabs between them and no
 * heading, like the repo's other text files, so Anki imports it as it is. From
 * what the site shows: static/data/hsk/new-*.json and static/data/meanings/. Run it after `build:hsk` or `build:meanings`, then
 * commit in the submodule. Texts are corrected in Ink Brush Chinese, not here
 * and not there: see scripts/build-meanings.mjs.
 *
 * A row is a word in one reading. A level that teaches two readings of a
 * character (空 kōng, kòng) has a row for each. A character taught in one use
 * only (白 "in vain") has what it means on its own first: a table has no course
 * around it to say why.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { root, staticDir } from './lib/node-env.mjs';

const { listMeaning } = await import('../src/lib/hsk.ts');
const { joinMeanings, LANGUAGES, meaningOf } = await import('../src/lib/meanings.ts');
const { markNumberedPinyin } = await import('../src/lib/syllables.ts');

const repo = join(root, 'HSK-3.0-words-list');
const outDir = join(repo, 'New HSK (2025)', 'HSK Words (Meaning)');
const LEVELS = ['1', '2', '3', '4', '5', '6', '7-9'];
/** The traditional form follows the reading; the lists have the one of the reading they lead with. */
const TRADITIONAL = { '卷 juan4': '卷', '系 ji4': '繫' };

function fail(msg) {
	console.error(`build-meaning-lists: ${msg}`);
	process.exit(1);
}
if (!existsSync(join(repo, 'README.md'))) fail('the submodule is missing: git submodule update --init');

const json = (...path) => JSON.parse(readFileSync(join(staticDir, 'data', ...path), 'utf8'));
const others = LANGUAGES.filter((l) => l.code !== 'en');
const tables = new Map(others.map((l) => [l.code, json('meanings', `${l.code}.json`)]));

/** The readings a level's texts are about; the list's own where they name none. */
function readingsAt(level, entry) {
	const rows = tables.get('fr')[entry.s];
	const named = Array.isArray(rows) ? rows.filter((r) => r[0].split(',').includes(level)).map((r) => r[1]) : [];
	const all = [...new Set(named.filter(Boolean))];
	return all.length > 1 ? [entry.p, ...all.filter((p) => p !== entry.p)] : [entry.p];
}

/** What a word means where the list has it. */
function textOf(code, word, where) {
	const table = tables.get(code);
	const taught = meaningOf(table, code, word, where);
	const narrow = Array.isArray(table[word]) && table[word].some((r) => r[3] && r[2] === taught);
	const alone = narrow ? meaningOf(table, code, word, { pinyin: where.pinyin }) : '';
	return alone ? joinMeanings([alone, taught], code) : taught;
}

/** "Chinese (Simplified)" → "Chinese_Simplified" */
const nameOf = (language) => language.en.replace(/[()]/g, '').replace(/ /g, '_');

const lines = new Map(LANGUAGES.map((l) => [l.code, []]));
for (const level of LEVELS) {
	for (const entry of json('hsk', `new-${level}.json`)) {
		const readings = readingsAt(level, entry);
		for (const pinyin of readings) {
			const own = readings.length > 1 && entry.r?.find((r) => r.p === pinyin)?.d;
			const word = [
				level,
				entry.s,
				TRADITIONAL[`${entry.s} ${pinyin}`] ?? entry.t,
				pinyin === entry.p ? entry.y : markNumberedPinyin(pinyin)
			];
			for (const { code } of LANGUAGES) {
				const meaning = code === 'en' ? listMeaning(own || entry.m) : textOf(code, entry.s, { level, pinyin });
				const row = [...word, meaning];
				if (row.some((c) => !c || /[\t\n\r]/.test(c))) fail(`${code}, HSK ${level}: ${entry.s} ${pinyin}: an empty cell or a tab: ${row.join(' | ')}`);
				lines.get(code).push(row.join('\t'));
			}
		}
	}
}

mkdirSync(outDir, { recursive: true });
const write = (path, rows) => writeFileSync(path, rows.join('\n') + '\n');
for (const language of LANGUAGES) {
	const name = nameOf(language);
	const all = lines.get(language.code);
	write(join(outDir, `${name}.txt`), all);
	mkdirSync(join(outDir, name), { recursive: true });
	for (const level of LEVELS) write(join(outDir, name, `HSK_Level_${level}.txt`), all.filter((l) => l.startsWith(`${level}\t`)));
}
console.log(`build-meaning-lists: ${lines.get('en').length} rows in each of ${LANGUAGES.length} languages, whole and in ${LEVELS.length} levels`);
