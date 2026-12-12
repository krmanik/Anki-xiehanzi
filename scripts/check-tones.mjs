#!/usr/bin/env node
/**
 * How well the tone trainer's judge (`src/lib/learn/pitch.ts`) hears native
 * speech: runs it on the New HSK recordings and prints the share judged right,
 * which tones it confuses, and the misses. Every recording is said correctly,
 * so every miss is the judge's fault.
 *
 *   npm run check:tones                    # 200 words from HSK 1–4
 *   npm run check:tones -- --n=400 --levels=1-6 --seed=3
 *
 * Needs ffmpeg and Node 23.6+ (runs the TypeScript module directly).
 * Recordings are cached in .cache/tone-check/ (gitignored).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { judge, pitchTrack, spokenUnits } = await import(join(root, 'src/lib/learn/pitch.ts'));

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const N = Number(arg('n', 200));
const [lo, hi] = arg('levels', '1-4').split('-').map(Number);
let seed = Number(arg('seed', 1));
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const CDN = 'https://cdn.jsdelivr.net/gh/krmanik/HSK-3.0/New%20HSK%20(2025)/Audio';
const RATE = 48_000;
const cache = join(root, '.cache/tone-check');
mkdirSync(cache, { recursive: true });

const topics = JSON.parse(readFileSync(join(root, 'static/data/learn/topics.json'), 'utf8'));
const words = topics.chapters
	.filter((c) => Number(c.level) >= lo && Number(c.level) <= (hi ?? lo))
	.flatMap((c) => c.topics.flatMap((t) => t.words));
for (let i = words.length - 1; i > 0; i--) {
	const j = Math.floor(random() * (i + 1));
	[words[i], words[j]] = [words[j], words[i]];
}

async function recording(word) {
	const file = join(cache, `${word}.mp3`);
	if (!existsSync(file)) {
		const res = await fetch(`${CDN}/cmn-${encodeURIComponent(word)}.mp3`);
		if (!res.ok) return null;
		writeFileSync(file, Buffer.from(await res.arrayBuffer()));
	}
	try {
		const pcm = execFileSync('ffmpeg', ['-loglevel', 'quiet', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], { maxBuffer: 64 << 20 });
		return new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
	} catch {
		return null;
	}
}

let right = 0;
let judged = 0;
let used = 0;
const confused = {};
const misses = [];
for (const [s, , p] of words) {
	if (used >= N) break;
	const samples = await recording(s);
	if (!samples) continue;
	used++;
	const verdicts = judge(pitchTrack(samples, RATE), spokenUnits(s, p));
	for (const v of verdicts) {
		if (v.ok === null) continue;
		judged++;
		if (v.ok) right++;
		else confused[`${v.unit.said}→${v.heard ?? '?'}`] = (confused[`${v.unit.said}→${v.heard ?? '?'}`] ?? 0) + 1;
	}
	if (verdicts.some((v) => v.ok === false))
		misses.push(`${s} ${p}  said ${verdicts.map((v) => v.unit.said).join('')}  heard ${verdicts.map((v) => v.heard ?? '?').join('')}`);
}

console.log(misses.join('\n'));
console.log(`\n${used} words, ${right}/${judged} syllables judged right (${((100 * right) / Math.max(1, judged)).toFixed(1)}%)`);
console.log('confused (said→heard):', Object.entries(confused).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ×${n}`).join(', '));
