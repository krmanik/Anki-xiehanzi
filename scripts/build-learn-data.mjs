/**
 * Builds the Learn path data: `static/data/learn/topics.json`.
 *
 *   node scripts/build-learn-data.mjs        (npm run build:learn)
 *
 * Chapters are the New HSK (2025) levels 1–6. Each level is split into the
 * topics listed in `scripts/learn-topics/hsk<N>.txt` (one `Topic name|word word …`
 * line per topic, the same order as the HSK Vocabulary Workbooks). Each word
 * carries what a practice card needs and nothing else:
 *
 *   [simplified, tone-marked pinyin, numbered pinyin, short meaning]
 *
 * Pinyin comes from `static/data/hsk/new-<N>.json` (run `npm run build:hsk`
 * first). The short meaning is the HSK list's own (`hsk_words.json`, first two
 * senses), else the first plain CEDICT sense. A topic word missing from its
 * level's list fails the build, so a typo in a topic file cannot ship.
 *
 * Each topic's picture id comes from `scripts/learn-topics/icons.json`
 * (written by `scripts/learn-icons.py`, which also renders the pictures).
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEVELS = ['1', '2', '3', '4', '5', '6'];

const readJson = (...p) => JSON.parse(readFileSync(join(root, ...p), 'utf8'));

/** Drop CEDICT notation a learner does not need on a quiz button. */
function plain(sense) {
	const base = sense.replace(/\bCL:.*$/, '').replace(/\[[^\]]*\]/g, '');
	// Drop asides in brackets, unless the aside is the whole sense: 第 is only
	// "(prefix indicating ordinal number, e.g. first, number two etc)".
	const tidy = (s) => s.replace(/[()]/g, '').replace(/,? e\.g\..*$/, '').replace(/\s+/g, ' ').trim();
	return tidy(base.replace(/\([^)]*\)/g, '')) || tidy(base);
}

const SKIP = /^(used in|variant of|old variant|surname|abbr\.|see |also written|erhua variant|\(?bound form\)?$)/i;

export function shortMeaning(listMeaning, cedict) {
	const fromList = (listMeaning ?? '')
		.split(';')
		.map(plain)
		.filter(Boolean)
		.slice(0, 2)
		.join('; ');
	if (fromList) return fromList;
	const sense = (cedict ?? '').split(';').map(plain).find((s) => s && !SKIP.test(s));
	return sense ?? plain(cedict ?? '');
}

const listMeanings = new Map();
for (const level of Object.values(readJson('static', 'data', 'hsk_words.json'))) {
	for (const w of level) if (w?.word && w?.meaning && !listMeanings.has(w.word)) listMeanings.set(w.word, w.meaning);
}

const icons = readJson('scripts', 'learn-topics', 'icons.json');
const chapters = [];
const problems = [];
for (const level of LEVELS) {
	const entries = readJson('static', 'data', 'hsk', `new-${level}.json`);
	const bySimp = new Map(entries.map((e) => [e.s, e]));
	const lines = readFileSync(join(root, 'scripts', 'learn-topics', `hsk${level}.txt`), 'utf8')
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean);
	const topics = lines.map((line, i) => {
		const [name, list = ''] = line.split('|');
		const words = list
			.trim()
			.split(/\s+/)
			.filter(Boolean)
			.map((s) => {
				const e = bySimp.get(s);
				if (!e) {
					problems.push(`HSK ${level} topic ${i + 1} (${name}): ${s} is not in new-${level}.json`);
					return null;
				}
				return [s, e.y.normalize('NFC'), e.p, shortMeaning(listMeanings.get(s), e.m)];
			})
			.filter(Boolean);
		const icon = icons[`${level}-${i}`];
		if (!icon) problems.push(`HSK ${level} topic ${i + 1} (${name}): no picture in icons.json`);
		return { name: name.trim(), icon, words };
	});
	chapters.push({ level, words: entries.length, topics });
}

if (problems.length) {
	console.error(problems.join('\n'));
	process.exit(1);
}

const outDir = join(root, 'static', 'data', 'learn');
mkdirSync(outDir, { recursive: true });
writeFileSync(
	join(outDir, 'topics.json'),
	JSON.stringify({ generated: new Date().toISOString().slice(0, 10), chapters })
);
console.log(chapters.map((c) => `HSK ${c.level}: ${c.topics.length} topics`).join(' · '));
