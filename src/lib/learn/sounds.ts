/** Pinyin and tones: the syllable chart and the ear and voice drills' words. Pure. */
import { spokenUnits, type Unit } from './pitch';
import { shuffle, type Rng } from './quiz';
import type { LearnWord } from './types';

/** Initials in the order schools teach them; '' has none (a, ai, yi, wu…). */
export const INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', ''] as const;
/** In the audio index, but not standard syllables. */
const ODD = new Set(['m', 'xx', 'biang']);

const initialOf = (syl: string): string => INITIALS.find((i) => i.length === 2 && syl.startsWith(i)) ?? INITIALS.find((i) => i && syl.startsWith(i)) ?? '';

/** Initial → its syllables, each with the tones (1–4) that have a recording. */
export function chart(index: Record<string, unknown>): Map<string, { syl: string; tones: number[] }[]> {
	const found = new Map<string, number[]>();
	for (const k of Object.keys(index)) {
		const m = /^([a-z]+)([1-4])$/.exec(k);
		if (!m || ODD.has(m[1])) continue;
		found.set(m[1], [...(found.get(m[1]) ?? []), Number(m[2])].sort());
	}
	const out = new Map<string, { syl: string; tones: number[] }[]>(INITIALS.map((i) => [i, []]));
	for (const syl of [...found.keys()].sort()) out.get(initialOf(syl))!.push({ syl, tones: found.get(syl)! });
	return out;
}
/** `lv` → `lü`, as it is printed. */
export const printed = (syl: string): string => syl.replace('v', 'ü');

export interface ToneWord extends LearnWord {
	units: Unit[];
}
/** Words of `n` syllables whose tones are said as written: no 3–3, 不 or 一 changes, no 儿. */
export function toneWords(words: LearnWord[], n: 1 | 2): ToneWord[] {
	const seen = new Set<string>();
	const out: ToneWord[] = [];
	for (const w of words) {
		const syl = w.p.trim().split(/\s+/);
		if (syl.length !== n || [...w.s].length !== n || seen.has(w.s) || /[不一儿]/.test(w.s)) continue;
		const units = spokenUnits(w.s, w.p);
		if (units.length !== n || units[0].tone === 5 || units.some((u) => u.said !== u.tone)) continue;
		seen.add(w.s);
		out.push({ ...w, units });
	}
	return out;
}
export const pattern = (w: ToneWord): string => w.units.map((u) => u.tone).join('-');

/** Tone pattern → [right, asked]. */
export type ToneStats = Record<string, [number, number]>;

/** The next word: patterns take turns, missed ones come up to four times as often. */
export function nextWord(words: ToneWord[], stats: ToneStats, last: string | undefined, rng: Rng = Math.random): ToneWord {
	const by = Map.groupBy(words.filter((w) => w.s !== last), pattern);
	const weight = (p: string) => {
		const [right, asked] = stats[p] ?? [0, 0];
		return 1 + 3 * (1 - (right + 1) / (asked + 1));
	};
	const all = [...by.keys()];
	let x = rng() * all.reduce((s, p) => s + weight(p), 0);
	const pick = all.find((p) => (x -= weight(p)) < 0) ?? all[all.length - 1];
	return shuffle(by.get(pick)!, rng)[0];
}
