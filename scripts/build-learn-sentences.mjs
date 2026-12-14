/**
 * Example sentences for the Learn path: `static/data/learn/sentences-<N>.json`.
 *
 *   node scripts/build-learn-sentences.mjs        (npm run build:learn-sentences)
 *
 * For every word in `static/data/learn/topics.json`, one sentence from
 * `static/data/hsk_sentences.db.zip` (the dictionary's corpus) that use the
 * word as a whole token and nothing above the word's HSK level. One file per
 * level, so a learner downloads only the level they study.
 *
 * The corpus is crowd-written, so a sentence must pass `clean()` first:
 * Chinese punctuation only, a full stop at the end, no Latin letters, digits,
 * quotes or Cantonese, pinyin with one syllable per character. Then the
 * score: the old one ranked by "easy, then short", and length outweighed a
 * whole HSK level, so the shortest sentence always won — 我是你。 for 你,
 * 我想吃 for 我. Now a sentence is judged by how far it sits from a natural
 * card length (TARGET), so 你的电脑怎么了？ beats 我好了。 for 了.
 *
 * `scripts/data/learn-sentences-curated.json` overrides the corpus:
 *   `replace` — word → [hanzi, English] written by hand, used instead of
 *               anything the corpus offers (pinyin: the audio step);
 *   `block`   — corpus sentences never to use (wrong, odd, or unkind).
 *
 * File shape: `{ "<word>": [[sentence, pinyin, english]] }`. Then run
 * `npm run build:learn-audio` (scripts/build_learn_audio.py): it rewrites the
 * pinyin with g2pW and adds each sentence's audio id.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PER_WORD = 1;
/** Card length the score aims for, in characters. */
const TARGET = 9;
/** Longest sentence wanted: one line on a phone card. */
const MAX_CHARS = 14;
/** Longest accepted when nothing shorter exists: two lines. */
const MAX_CHARS_FALLBACK = 20;

const curated = JSON.parse(readFileSync(join(root, 'scripts/data/learn-sentences-curated.json'), 'utf8'));
const blocked = new Set(curated.block);

const zip = await JSZip.loadAsync(readFileSync(join(root, 'static/data/hsk_sentences.db.zip')));
const dbFile = Object.values(zip.files).find((f) => f.name.endsWith('.db'));
const SQL = await initSqlJs();
const db = new SQL.Database(await dbFile.async('uint8array'));

const HAN = /\p{Script=Han}/gu;
/** Characters only Cantonese writing uses, and two Cantonese-only phrasings seen in the corpus. */
const CANTONESE = /[嘅唔咗係冇佢喺啲嘢咁乜睇嚟哋]|呢里|好正/;

/** Why a corpus row cannot be a card sentence, or null when it can. */
function reject(sentence, pinyin, en) {
	if (blocked.has(sentence)) return 'blocked';
	if (!/^[\p{Script=Han}，、。？！：；]+$/u.test(sentence)) return 'not plain Chinese';
	if (!/[。？！]$/.test(sentence)) return 'no full stop';
	if (CANTONESE.test(sentence)) return 'Cantonese';
	const syllables = pinyin.match(/[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüê]+/g) ?? [];
	if (syllables.length !== (sentence.match(HAN) ?? []).length) return 'pinyin does not line up';
	if (!/^[A-Z"'].*[.?!"']$/.test(en) || /[¨\[\]]/.test(en)) return 'English untidy';
	return null;
}

const rows = db.exec('SELECT sentence, pinyin, translation, tokens, n_chars, max_hsk, difficulty FROM sentences')[0].values;
/** token → rows that use it */
const byToken = new Map();
const reasons = {};
for (const r of rows) {
	// The corpus English carries stray zero-width spaces ("My dog \u200b\u200bis white").
	r[2] = r[2]?.replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
	const [sentence, pinyin, en, tokens, nChars] = r;
	if (!pinyin || !en || nChars > MAX_CHARS_FALLBACK) continue;
	const why = reject(sentence, pinyin, en);
	if (why) {
		reasons[why] = (reasons[why] ?? 0) + 1;
		continue;
	}
	for (const t of new Set(tokens.split(' '))) {
		if (!byToken.has(t)) byToken.set(t, []);
		byToken.get(t).push(r);
	}
}

const WIDE = { '，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';', '、': ',' };
const tidyPinyin = (p) =>
	p
		.replace(/[，。？！：；、]/g, (c) => WIDE[c])
		.replace(/\s+([,.?!:;])/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
const hanCount = (s) => (s.match(HAN) ?? []).length;
// Difficulty runs ~0.1 per HSK level; 0.02 a character off TARGET makes five
// characters of length worth one level.
/** A sentence already used in the level costs about two levels of difficulty. */
const REUSED = 0.2;
const score = (r) => r[6] + Math.abs(hanCount(r[0]) - TARGET) * 0.02;

const topics = JSON.parse(readFileSync(join(root, 'static/data/learn/topics.json'), 'utf8'));
let covered = 0;
let total = 0;
let hand = 0;
for (const chapter of topics.chapters) {
	const level = Number(chapter.level);
	const out = {};
	/** Sentences already on a card in this level: 那个大的也是我的。 once served 那个, 大, 的, 是 and 也. */
	const used = new Set();
	for (const t of chapter.topics) {
		for (const [word] of t.words) {
			if (out[word]) continue;
			total++;
			// `word@level` picks the sense a level teaches: 喂 is "hello" in HSK 1, "to feed" in HSK 5.
			const own = curated.replace[`${word}@${level}`] ?? curated.replace[word];
			if (own) {
				const [h, en] = own;
				out[word] = [[h, '', en]];
				used.add(h);
				covered++;
				hand++;
				continue;
			}
			// A sentence is more than the word plus a pronoun: 我是学生。 not 学生。
			const minChars = Math.max([...word].length + 3, 5);
			// Within the word's level first; then one level up; then any level,
			// two lines long, rather than no sentence at all.
			const pick = (maxHsk, maxChars) =>
				(byToken.get(word) ?? [])
					.filter((r) => r[5] <= maxHsk && hanCount(r[0]) >= minChars && r[4] <= maxChars)
					.sort((a, b) => score(a) + (used.has(a[0]) ? REUSED : 0) - score(b) - (used.has(b[0]) ? REUSED : 0));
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
				used.add(r[0]);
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
console.log('Corpus rows turned away:', reasons);
console.log(`${covered} of ${total} path words have a sentence (${Math.round((covered / total) * 100)}%), ${hand} written by hand.`);
