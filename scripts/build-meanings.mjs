/**
 * The HSK words' meanings in eighteen languages, for `/data/meanings/`.
 *
 *   node scripts/build-meanings.mjs        (npm run build:meanings)
 *
 * The texts are Ink Brush Chinese's and are corrected there, never here: this
 * reads `../ink_brush_chinese/data/source` (INK_BRUSH=<path> for another
 * checkout) and writes one file per language. Run it again when they change.
 *
 *   hsk1.txt … hsk6.txt  a row per meaning its course teaches, 花 and 花#2
 *   hsk7-9.txt           the listed words no course teaches, and some characters
 *   characters.txt       characters of HSK 1–6 that are no word on their own, or
 *                        that a course teaches in one use only
 *   parts.txt            radicals; three of them (鬼 瓦 鹿) are HSK 7–9 words
 *
 * What the site adds is where each text belongs. 长 is "long" when it is read
 * cháng, at level 2, and "to grow" when it is read zhǎng, at level 3, so a word
 * with more than one text or reading keeps them apart: [levels, pinyin, text].
 * Any other word is its text alone. `src/lib/meanings.ts` reads both.
 *
 * A character can be taught in one use only, which is not its meaning anywhere
 * else: 白 as "in vain", 场 as a measure word. characters.txt has a row for each
 * of those too, with what it means on its own. Its taught rows then end in a 1:
 * right at their level, and shown nowhere else.
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LANGUAGES } from '../src/lib/meanings.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ink = process.env.INK_BRUSH ?? join(root, '..', 'ink_brush_chinese');
const sheets = join(ink, 'data', 'source', 'languages');
const courses = join(ink, 'data', 'source', 'course');
const lexicon = join(ink, 'assets', 'db', 'lexicon.db');
const outDir = join(root, 'static', 'data', 'meanings');

/** The columns of every sheet, in the order `tool/language_text.py` gives them. */
const COLUMNS = ['es', 'fr', 'de', 'pt', 'ru', 'vi', 'th', 'id', 'ko', 'ja', 'it', 'nl', 'uk', 'tr', 'ar', 'hi', 'zh-Hans', 'zh-Hant'];
const COURSES = ['1', '2', '3', '4', '5', '6'];
const LEVELS = [...COURSES, '7-9'];

function fail(msg) {
	console.error(`build-meanings: ${msg}`);
	process.exit(1);
}
for (const p of [sheets, courses, lexicon]) if (!existsSync(p)) fail(`missing ${p}`);
const offered = LANGUAGES.map((l) => l.code).filter((c) => c !== 'en');
if ([...offered].sort().join() !== [...COLUMNS].sort().join()) fail('src/lib/meanings.ts and the sheets list different languages');

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** name → the cells of its row, one per language. */
function sheet(file) {
	const rows = new Map();
	for (const line of readFileSync(join(sheets, file), 'utf8').split(/\r?\n/)) {
		if (!line.trim() || line.startsWith('#')) continue;
		const [name, ...cells] = line.split('|').map((c) => c.trim());
		if (cells.length !== COLUMNS.length || cells.some((c) => !c)) fail(`${file}: ${name} has not ${COLUMNS.length} meanings`);
		if (rows.has(name)) fail(`${file}: ${name} is there twice`);
		rows.set(name, cells);
	}
	return rows;
}

// ─── readings ───────────────────────────────────────────────────────────

const cedict = new DatabaseSync(join(root, 'static', 'data', 'cedict.db'), { readOnly: true });
/** A reading as the dictionary pages spell it: "nu:3", "de5". Case stays: Hao3 is a surname. */
const numbered = (p) => p.replace(/v/g, 'u:').replace(/0/g, '5').trim();
/** word → the readings of its commonest dictionary row. Read in one go: the table has no index on the word. */
const readings = new Map();
for (const r of cedict.prepare('SELECT simplified, pinyin FROM cedict ORDER BY rank IS NULL, rank').all()) {
	if (!readings.has(r.simplified)) readings.set(r.simplified, [...new Set(JSON.parse(r.pinyin ?? '[]').map(numbered))]);
}
const readingsOf = (word) => readings.get(word) ?? [];

const MARKS = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
/** "zhǎng" → "zhang3", "nǚ" → "nu:3", "guo" → "guo5": one syllable. */
function unmark(syllable) {
	let tone = 5;
	const plain = [...syllable.normalize('NFD')].filter((c) => !(MARKS[c] && (tone = MARKS[c]))).join('');
	return plain.replace(/u\u0308/g, 'u:') + tone;
}

// ─── what the lists and the courses say ─────────────────────────────────

/** level → word → its reading in the list, as the site shows it. */
const listed = Object.fromEntries(
	LEVELS.map((l) => [l, new Map(json(join(root, 'static', 'data', 'hsk', `new-${l}.json`)).map((e) => [e.s, numbered(e.p)]))])
);

/** The meanings a course teaches for the first time, in the order its sheet numbers them. */
const seen = new Set();
function taught(level) {
	const dir = join(courses, `hsk${level}`);
	const senses = json(join(dir, 'syllabus.json')).words;
	const out = new Map();
	for (const file of readdirSync(dir).filter((f) => /^ch\d+\.json$/.test(f)).sort()) {
		for (const w of json(join(dir, file)).words) {
			const id = `${w.word}\n${w.en}`;
			if (seen.has(id)) continue;
			seen.add(id);
			const pinyin = w.pinyin ?? (w.sense && senses.find((s) => s.word === w.word && s.sense === w.sense)?.pinyin);
			if (!out.has(w.word)) out.set(w.word, []);
			out.get(w.word).push(pinyin && [...w.word].length === 1 ? unmark(pinyin) : (listed[level].get(w.word) ?? ''));
		}
	}
	return out;
}

/** word → [{ levels, pinyin, cells }], in the order a learner meets them. */
const words = new Map();
const add = (word, row) => (words.get(word) ?? words.set(word, []).get(word)).push(row);

for (const level of COURSES) {
	const rows = sheet(`hsk${level}.txt`);
	for (const [word, readings] of taught(level)) {
		readings.forEach((pinyin, i) => {
			const name = i ? `${word}#${i + 1}` : word;
			const cells = rows.get(name);
			if (!cells) fail(`hsk${level}.txt: ${name} is missing`);
			rows.delete(name);
			add(word, { levels: [level], pinyin, cells });
		});
	}
	if (rows.size) fail(`hsk${level}.txt: not taught: ${[...rows.keys()].join(' ')}`);
}

const app = new DatabaseSync(lexicon, { readOnly: true });
const character = new Map(app.prepare('SELECT hanzi, pinyin FROM hsk_hanzi').all().map((r) => [r.hanzi, r.pinyin ?? '']));
/** A character no list has as a word: the reading its meaning was written for. */
const characterReading = (c) => (/^\S+$/.test(character.get(c) ?? '') ? unmark(character.get(c)) : '');

const rest = sheet('hsk7-9.txt');
for (const [word, cells] of rest) {
	if (word.includes('#')) fail(`hsk7-9.txt: ${word}: a second meaning, which this script does not place`);
	// The levels that list the word and do not teach it themselves.
	const levels = LEVELS.filter((l) => listed[l].has(word) && !words.get(word)?.some((r) => r.levels.includes(l)));
	add(word, { levels, pinyin: levels.length ? listed[levels[0]].get(word) : characterReading(word), cells });
}
/** Characters with a meaning of their own beside the use a course teaches: that row, which also serves the levels that only list them. */
const own = new Map();
for (const [char, cells] of sheet('characters.txt')) {
	const taughtAs = words.get(char);
	if (!taughtAs) {
		add(char, { levels: [], pinyin: characterReading(char), cells });
		continue;
	}
	for (const r of taughtAs) r.narrow = true;
	// 子 is a suffix there, zi without a tone; on its own it is zǐ.
	const said = characterReading(char) || taughtAs[0].pinyin;
	const row = { levels: [], pinyin: (said.endsWith('5') && readingsOf(char).find((p) => !p.endsWith('5'))) || said, cells };
	own.set(char, row);
	add(char, row);
}

const parts = sheet('parts.txt');
const missing = [];
for (const level of LEVELS) {
	for (const [word, pinyin] of listed[level]) {
		const rows = words.get(word) ?? [];
		if (rows.some((r) => r.levels.includes(level))) continue;
		if (own.has(word)) own.get(word).levels.push(level);
		else if (rows.length) {
			// 家 is in level 1 and again in level 3, with the same meaning: one text for both.
			const same = rows.filter((r) => r.pinyin === pinyin);
			for (const r of same.length ? same : rows) r.levels.push(level);
		}
		if (rows.length) continue;
		const radical = app.prepare('SELECT meaning FROM radical WHERE char = ?').get(word)?.meaning;
		const cells = parts.get(`${radical}^part`) ?? parts.get(radical);
		if (cells) add(word, { levels: [level], pinyin, cells });
		else missing.push(`${word} (HSK ${level})`);
	}
}
if (missing.length) fail(`no meaning for ${missing.join(' ')}`);

// ─── one file per language ──────────────────────────────────────────────

mkdirSync(outDir, { recursive: true });
const order = [...words.keys()];
const split = new Map(order.map((w) => [w, words.get(w).length > 1 || readingsOf(w).length > 1]));
for (const code of offered) {
	const col = COLUMNS.indexOf(code);
	const table = {};
	for (const word of order) {
		const rows = words.get(word);
		table[word] = split.get(word) ? rows.map((r) => [r.levels.join(','), r.pinyin, r.cells[col], ...(r.narrow ? [1] : [])]) : rows[0].cells[col];
	}
	writeFileSync(join(outDir, `${code}.json`), JSON.stringify(table));
}

const unread = order.filter((w) => split.get(w) && words.get(w).some((r) => r.pinyin && !readingsOf(w).includes(r.pinyin)));
console.log(`build-meanings: ${order.length} words in ${offered.length} languages, ${[...split.values()].filter(Boolean).length} by reading`);
if (unread.length) console.log(`  a reading cedict.db does not have: ${unread.map((w) => `${w} ${words.get(w).map((r) => r.pinyin).join('/')}`).join(', ')}`);
