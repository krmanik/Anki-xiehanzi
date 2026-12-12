/**
 * Example sentences for the Learn path: `static/data/learn/sentences-<N>.json`.
 *
 *   node scripts/build-learn-sentences.mjs        (npm run build:learn-sentences)
 *
 * For every word in `static/data/learn/topics.json`, up to two sentences from
 * `static/data/hsk_sentences.db.zip` (the dictionary's corpus) that use the
 * word as a whole token, use nothing above the word's HSK level, and are short
 * enough to read on a flashcard. Easiest first, the same score as the
 * dictionary (`src/lib/dict/sentences.ts`). One file per level, so a learner
 * downloads only the level they study (~30–90 KB gzipped each).
 *
 * File shape: `{ "<word>": [[sentence, pinyin, english], …] }`.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PER_WORD = 2;
/** Longest sentence wanted, in characters: one line on a phone card. */
const MAX_CHARS = 14;
/** Longest accepted when no short one exists: two lines. */
const MAX_CHARS_FALLBACK = 20;

const zip = await JSZip.loadAsync(readFileSync(join(root, 'static/data/hsk_sentences.db.zip')));
const dbFile = Object.values(zip.files).find((f) => f.name.endsWith('.db'));
const SQL = await initSqlJs();
const db = new SQL.Database(await dbFile.async('uint8array'));

const rows = db.exec('SELECT sentence, pinyin, translation, tokens, n_chars, max_hsk, difficulty FROM sentences')[0].values;
/** token → rows that use it */
const byToken = new Map();
for (const r of rows) {
	const [sentence, pinyin, en, tokens, nChars] = r;
	if (!pinyin || !en || nChars > MAX_CHARS_FALLBACK) continue;
	for (const t of new Set(tokens.split(' '))) {
		if (!byToken.has(t)) byToken.set(t, []);
		byToken.get(t).push(r);
	}
}

const WIDE = { '，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';' };
const tidyPinyin = (p) =>
	p
		.replace(/[，。？！：；]/g, (c) => WIDE[c])
		.replace(/\s+([,.?!:;])/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
const score = (r) => r[6] + [...r[0]].length / 8;

const topics = JSON.parse(readFileSync(join(root, 'static/data/learn/topics.json'), 'utf8'));
let covered = 0;
let total = 0;
for (const chapter of topics.chapters) {
	const level = Number(chapter.level);
	const out = {};
	for (const t of chapter.topics) {
		for (const [word] of t.words) {
			if (out[word]) continue;
			total++;
			const minChars = [...word].length + 2;
			// Short and within the word's level first; then one level up; then any
			// level, two lines long, rather than no sentence at all.
			const pick = (maxHsk, maxChars) =>
				(byToken.get(word) ?? [])
					.filter((r) => r[5] <= maxHsk && r[4] >= minChars && r[4] <= maxChars && r[0] !== word)
					.sort((a, b) => score(a) - score(b));
			let found = pick(level, MAX_CHARS);
			if (!found.length) found = pick(level + 1, MAX_CHARS);
			if (!found.length) found = pick(9, MAX_CHARS_FALLBACK);
			const seen = new Set();
			const keep = [];
			for (const r of found) {
				const key = r[2].toLowerCase();
				if (seen.has(key)) continue;
				seen.add(key);
				keep.push([r[0], tidyPinyin(r[1]), r[2]]);
				if (keep.length === PER_WORD) break;
			}
			if (keep.length) {
				out[word] = keep;
				covered++;
			}
		}
	}
	const file = join(root, `static/data/learn/sentences-${chapter.level}.json`);
	writeFileSync(file, JSON.stringify(out));
	console.log(`HSK ${chapter.level}: ${Object.keys(out).length} words with sentences → ${file.slice(root.length + 1)}`);
}
console.log(`${covered} of ${total} path words have a sentence (${Math.round((covered / total) * 100)}%).`);
