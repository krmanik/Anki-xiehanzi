/**
 * Writes src/lib/dict/corrections.json: what `/create`, the dictionary and the
 * prebuilt decks lay over cedict.db and hsk_words.json (`$lib/dict/corrections`).
 *
 *   traditional   word -> [form in cedict.db, standard form]. HSK words take the
 *                 reviewed form in static/data/hsk/; the rest are listed by hand
 *                 in data/traditional-fixes.json.
 *   readings      word -> the reading the 2025 list teaches, for words cedict.db
 *                 gives several. hsk_words.json is mostly the 2012 list, and lacks
 *                 half of the new words (大学 led with Dà xué, the book).
 *   staleGlosses  words whose hsk_words.json gloss is for another reading.
 *   notInList     words cedict.db still files under a level the list dropped them from.
 *
 * Run by `npm run build:hsk`, after the level files are written.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { root, staticDir } from './lib/node-env.mjs';

const { default: pinzhu } = await import('../src/lib/dict/pinyinzhuyin.ts');
const { decodeHtmlEntities } = await import('../src/lib/noteFields.ts');

const NEW_LEVELS = ['1', '2', '3', '4', '5', '6', '7-9'];
const OLD_LEVELS = ['1', '2', '3', '4', '5', '6'];
const readJson = (...path) => JSON.parse(readFileSync(join(...path), 'utf8'));
const levelFiles = [
	...NEW_LEVELS.map((l) => `new-${l}.json`),
	...OLD_LEVELS.map((l) => `old-${l}.json`)
];

const db = new DatabaseSync(join(staticDir, 'data', 'cedict.db'), { readOnly: true });
const rows = new Map(
	db
		.prepare('SELECT word, traditional, pinyin FROM cedict')
		.all()
		.map((r) => [r.word, r])
);

const standard = new Map();
for (const file of levelFiles) {
	for (const { s, t } of readJson(staticDir, 'data', 'hsk', file)) {
		if (!standard.has(s)) standard.set(s, t);
	}
}
for (const [s, t] of Object.entries(readJson(root, 'data', 'traditional-fixes.json'))) {
	if (!standard.has(s)) standard.set(s, t);
}
const traditional = {};
for (const [word, form] of standard) {
	const inDb = rows.get(word)?.traditional;
	if (inDb && inDb !== form) traditional[word] = [inDb, form];
}

/** The first level's reading, straight from the reviewed list. */
const taught = new Map();
for (const level of NEW_LEVELS) {
	const path = join(root, 'HSK-3.0-words-list', 'New HSK (2025)', 'Anki xiehanzi', `HSK_Level_${level}.txt`);
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const [word, , pinyin] = line.split('\t');
		if (pinyin && !taught.has(word)) taught.set(word, pinyin.split('/')[0]);
	}
}

const exact = (s) => s.normalize('NFC').toLowerCase().replace(/[\s'’-]/g, '');
const toneless = (s) =>
	exact(s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, ''));
const marked = async (numbered) =>
	decodeHtmlEntities((await pinzhu.pinyinAndZhuyin(numbered.replace(/v/g, 'u:'), '', ''))[1]);

/** Index of the reading that is `want`; tone sandhi and neutral tones differ. */
function matchReading(options, want) {
	const general = options.filter((o) => o.numbered === o.numbered.toLowerCase());
	const pool = general.length ? general : options;
	const hit = pool.find((o) => exact(o.marked) === exact(want));
	if (hit) return hit;
	const close = pool.filter((o) => toneless(o.marked) === toneless(want));
	return close.length === 1 ? close[0] : undefined;
}

/** gu4 shi4 and gu4 shi5 are one word said two ways; shu3 and shu4 are not. */
function sameButNeutral(a, b) {
	const [x, y] = [a, b].map((s) => s.toLowerCase().split(' '));
	return (
		x.length === y.length &&
		x.every((syl, i) => syl === y[i] || ((syl.endsWith('5') || y[i].endsWith('5')) && syl.slice(0, -1) === y[i].slice(0, -1)))
	);
}

// Where the rule above has no answer, or CEDICT files the taught sense under
// another tone: 说法 "way of speaking" is shuo1 fa5 there, shuōfǎ in the list.
const READING_BY_HAND = { 起来: 'qi3 lai5', 说法: 'shuo1 fa5', 嗯: 'en4', 佛: 'Fo2', 好处: 'hao3 chu5', 恶心: 'e3 xin1' };

const oldGloss = new Map();
for (const level of Object.values(readJson(staticDir, 'data', 'hsk_words.json'))) {
	for (const { word, pinyin_tone, meaning } of level) {
		if (word && pinyin_tone && meaning && !oldGloss.has(word)) oldGloss.set(word, pinyin_tone);
	}
}

// Glosses of another reading that the 2012 list files under the one taught now.
const STALE_BY_HAND = ['过', '哦', '地道', '温和', '淋', '溜', '搁', '揣', '刨'];

const readings = {};
const staleGlosses = [...STALE_BY_HAND];
for (const [word, want] of taught) {
	const list = JSON.parse(rows.get(word)?.pinyin || '[]');
	if (list.length < 2) continue;
	const options = [];
	for (const numbered of list) options.push({ numbered, marked: await marked(numbered) });
	const lead = READING_BY_HAND[word] ?? matchReading(options, want)?.numbered;
	if (!lead) {
		console.warn(`build-corrections: no reading of ${word} matches ${want} (${list.join(', ')})`);
		continue;
	}
	readings[word] = lead;
	const glossed = oldGloss.get(word);
	const other = glossed && matchReading(options, glossed)?.numbered;
	if (other && !sameButNeutral(other, lead) && !staleGlosses.includes(word)) staleGlosses.push(word);
}

/** level token -> words cedict.db files there and the list no longer does. */
const notInList = {};
const byLevel = db.prepare(
	"SELECT word FROM word_levels WHERE ',' || level || ',' LIKE '%,' || ? || ',%'"
);
for (const level of NEW_LEVELS) {
	const token = `new-${level === '7-9' ? '7+' : level}`;
	const listed = new Set(readJson(staticDir, 'data', 'hsk', `new-${level}.json`).map((e) => e.s));
	const extra = byLevel.all(token).map((r) => r.word).filter((w) => !listed.has(w));
	if (extra.length) notInList[token] = extra;
}

const line = (map) =>
	Object.entries(map)
		.map(([k, v]) => `\t\t${JSON.stringify(k)}: ${JSON.stringify(v)}`)
		.join(',\n');
writeFileSync(
	join(root, 'src', 'lib', 'dict', 'corrections.json'),
	`{\n\t"traditional": {\n${line(traditional)}\n\t},\n\t"readings": {\n${line(readings)}\n\t},\n\t"staleGlosses": ${JSON.stringify(staleGlosses)},\n\t"notInList": ${JSON.stringify(notInList)},\n\t"noteSeeds": {\n${line(readJson(root, 'data', 'note-id-seeds.json'))}\n\t}\n}\n`
);
console.log(
	`build-corrections: ${Object.keys(traditional).length} traditional forms, ${Object.keys(readings).length} readings, ${staleGlosses.length} stale glosses`
);
