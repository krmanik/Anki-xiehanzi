/**
 * Trains the tone trainer's listener: `npm run build:tone-model` →
 * `src/lib/learn/toneModel.json` (4 KB). Hand-run; needs ffmpeg and a python3
 * with torch (`PYTHON=…`).
 *
 * The voices: the HSK recordings in the word-list submodule and the site's own
 * syllable clips. The features are the ones the browser computes
 * (`toneModel.ts`), so what is trained is what runs. A change to them means a
 * new model.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { promisify } from 'node:util';

process.chdir(new URL('..', import.meta.url).pathname);
// The app's own TypeScript, whose imports carry no extension.
registerHooks({
	resolve(spec, ctx, next) {
		if (spec.startsWith('./') && ctx.parentURL?.includes('/src/lib/') && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx);
		return next(spec, ctx);
	},
	load: (url, ctx, next) => next(url, url.endsWith('.json') ? { ...ctx, importAttributes: { type: 'json' } } : ctx)
});
const { pitchTrack, spokenUnits } = await import('../src/lib/learn/pitch.ts');
const { toneFeatures } = await import('../src/lib/learn/toneModel.ts');

const AUDIO = 'HSK-3.0-words-list/New HSK (2025)/Audio';
const TWO = 3600;
const RATE = 16_000;
const run = promisify(execFile);

const jobs = [];
const seen = new Set();
let two = 0;
for (const l of ['1', '2', '3', '4', '5', '6', '7-9'])
	for (const w of JSON.parse(readFileSync(`static/data/hsk/new-${l}.json`, 'utf8'))) {
		const n = w.p.split(' ').length;
		const file = `${AUDIO}/cmn-${w.s}.mp3`;
		// A character with two readings may be recorded in the other one.
		if (seen.has(w.s) || n > 2 || [...w.s].length !== n || (n === 1 && (w.r?.length ?? 0) > 1) || !existsSync(file)) continue;
		if (n === 2 && two++ >= TWO) continue;
		seen.add(w.s);
		jobs.push({ voice: 'words', s: w.s, p: w.p, file });
	}
const clips = JSON.parse(readFileSync('static/data/audio/syllables.json', 'utf8'));
const doubtful = new Set(clips.unverified);
for (const k of Object.keys(clips.syllables))
	if (/[1-4]$/.test(k) && !doubtful.has(k)) jobs.push({ voice: 'clips', s: clips.spokenThrough[k] ?? k, p: k, file: `static/data/audio/syllables/${k}.mp3` });

const rows = [];
let at = 0;
await Promise.all(
	Array.from({ length: 6 }, async () => {
		while (at < jobs.length) {
			const j = jobs[at++];
			const { stdout } = await run('ffmpeg', ['-loglevel', 'error', '-i', j.file, '-ac', '1', '-ar', `${RATE}`, '-f', 'f32le', '-'], { encoding: 'buffer', maxBuffer: 1 << 26 });
			const units = spokenUnits(j.s, j.p);
			const f = toneFeatures(pitchTrack(new Float32Array(new Uint8Array(stdout).buffer), RATE), units.length);
			f.forEach((x, i) => x && units[i].said !== 5 && rows.push({ voice: j.voice, word: j.s + j.p, n: units.length, i, tone: units[i].said, x }));
		}
	})
);
rows.sort((a, b) => (a.voice + a.word + a.i < b.voice + b.word + b.i ? -1 : 1));
mkdirSync('.cache/tone-model', { recursive: true });
writeFileSync('.cache/tone-model/features.json', JSON.stringify(rows));
console.log(`${jobs.length} recordings, ${rows.length} syllables`);
execFileSync(process.env.PYTHON ?? 'python3', ['scripts/train_tone_model.py'], { stdio: 'inherit' });
