/**
 * Grammar points for /learn/grammar: `static/data/learn/grammar.json`.
 *
 *   npm run build:learn-grammar
 *
 * `scripts/data/grammar-points.txt` holds the points (pattern, name, note and
 * what to match). The sentences are real ones from the sentence DB, never
 * written here: plain simplified Chinese, a natural length, nothing above the
 * point's level where possible. `BLOCK` drops the ones a reader rejected.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PER_POINT = 6;
const FEWEST = 3;
const read = (p) => readFileSync(join(root, p));
const lines = (p) => read(p).toString().split('\n').filter((l) => l.trim() && !l.startsWith('#'));

const block = new Set([...lines('scripts/data/grammar-block.txt'), ...JSON.parse(read('scripts/data/learn-sentences-curated.json')).block]);
const zip = await JSZip.loadAsync(read('static/data/hsk_sentences.db.zip'));
const SQL = await initSqlJs();
const db = new SQL.Database(await Object.values(zip.files).find((f) => f.name.endsWith('.db')).async('uint8array'));

const han = (s) => (s.match(/\p{Script=Han}/gu) ?? []).length;
/** Cantonese-only characters, and traditional ones the corpus mixes in. */
const ODD = /[嘅唔咗係冇佢喺啲嘢咁乜睇嚟哋著妳祂麼裡裏沒]|她她|甚么|死了一|自杀|强奸|妓|性交|枪|屎|尿/;
const rows = db
	.exec('SELECT sentence, pinyin, translation, tokens, max_hsk, difficulty FROM sentences')[0]
	.values.map(([s, y, en, tokens, max, hard]) => ({ s, y: y ?? '', en: (en ?? '').replace(/[​-‏﻿]/g, '').replace(/\s+/g, ' ').trim(), tokens: tokens.split(' '), max, hard }))
	.filter(
		(r) =>
			!block.has(r.s) &&
			/^[\p{Script=Han}，、。？！：；]+[。？！]$/u.test(r.s) &&
			!ODD.test(r.s) &&
			han(r.s) >= 4 &&
			han(r.s) <= 24 &&
			(r.y.match(/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+/gi) ?? []).length === han(r.s) &&
			/^[A-Z"'].*[.?!"']$/.test(r.en)
	);

/** `=a|b` finds whole words, anything else is a regex; `&&` joins, ` | ` offers another way. */
function matcher(text) {
	const alternatives = text.split(' | ').map((alt) =>
		alt.split(' && ').map((m) => {
			if (m.startsWith('=')) {
				const words = m.slice(1).split('|');
				return (r) => {
					const w = words.find((x) => r.tokens.includes(x));
					if (!w || r.s.split(w).length !== 2) return null;
					return [w];
				};
			}
			const re = new RegExp(m, 'u');
			return (r) => {
				const g = re.exec(r.s);
				return g && g.slice(1).filter(Boolean);
			};
		})
	);
	return (r) => {
		for (const all of alternatives) {
			const got = all.map((f) => f(r));
			if (got.every(Boolean)) return got.find((g) => g.length) ?? [];
		}
		return null;
	};
}

/** The sentence as tiles for the word-order drill: words with the punctuation that follows them. */
function tiles(r) {
	const out = [];
	let at = 0;
	for (const t of r.tokens) {
		const i = r.s.indexOf(t, at);
		if (i < 0) return null;
		if (i > at && out.length) out[out.length - 1] += r.s.slice(at, i);
		out.push(t);
		at = i + t.length;
	}
	if (!out.length) return null;
	out[out.length - 1] += r.s.slice(at);
	return out.join('') === r.s ? out : null;
}
const WIDE = { '，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';', '、': ',' };
const tidy = (p) => p.replace(/[，。？！：；、]/g, (c) => WIDE[c]).replace(/\s+([,.?!:;])/g, '$1').replace(/\s+/g, ' ').trim();

const used = new Set();
const points = [];
const short = [];
for (const line of lines('scripts/data/grammar-points.txt')) {
	const [level, pattern, name, note, match] = line.split(' ;; ');
	const test = matcher(match);
	const found = rows
		.map((r) => ({ r, gap: used.has(r.s) ? null : test(r), t: tiles(r) }))
		.filter((x) => x.gap && x.t)
		.sort((a, b) => cost(a.r) - cost(b.r));
	function cost(r) {
		return Math.max(0, r.max - Number(level)) * 1.5 + Math.abs(han(r.s) - (level < 3 ? 8 : 11)) * 0.25 + r.hard;
	}
	/** Different words in the gap and different openings, so six sentences are six sentences. */
	const pick = [];
	/** 我姐姐比我哥哥大 / 他姐姐比我哥哥大: one of them is enough. */
	const alike = (a, b) => {
		const [x, y] = [new Set(a), new Set(b)];
		return [...x].filter((c) => y.has(c)).length / Math.min(x.size, y.size) > 0.72;
	};
	for (const strict of [true, false])
		for (const x of found) {
			if (pick.length >= PER_POINT) break;
			if (pick.includes(x) || pick.some((p) => alike(p.r.s, x.r.s))) continue;
			const same = (f) => pick.filter((p) => f(p) === f(x)).length;
			if (strict && (same((p) => p.r.s.slice(0, 2)) > 0 || same((p) => p.gap.join()) >= 3 || same((p) => p.r.s.slice(-4)) > 0)) continue;
			pick.push(x);
		}
	if (pick.length < FEWEST) short.push(`${level} ${pattern}: ${pick.length}`);
	for (const x of pick) used.add(x.r.s);
	points.push({ level, pattern, name, note, examples: pick.map(({ r, gap, t }) => ({ t, y: tidy(r.y), en: r.en, gap })) });
}
writeFileSync(join(root, 'static/data/learn/grammar.json'), JSON.stringify(points.filter((p) => p.examples.length >= FEWEST)));
console.log(`${points.length - short.length} points, ${points.reduce((n, p) => n + p.examples.length, 0)} sentences`);
if (short.length) console.log('Too few sentences, left out:\n  ' + short.join('\n  '));
