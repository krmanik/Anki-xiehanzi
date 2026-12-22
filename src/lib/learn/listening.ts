/** The listening room: its sentences and how a dictation is marked. Pure. */
import { shuffle, type Rng } from './quiz';
import type { Example, ExampleFile } from './examples';

/** A level's recorded sentences, each once; the ones already written right come last. */
export function playlist(file: ExampleFile, done: ReadonlySet<string>, rng: Rng = Math.random): Example[] {
	const seen = new Set<string>();
	const all = Object.values(file)
		.flat()
		.filter((e) => e[3] && !seen.has(e[3]) && seen.add(e[3]));
	const mixed = shuffle(all, rng);
	return [...mixed.filter((e) => !done.has(e[3]!)), ...mixed.filter((e) => done.has(e[3]!))];
}

const HAN = /\p{Script=Han}/u;
export const hanOf = (s: string): string[] => [...s.normalize('NFKC')].filter((c) => HAN.test(c));

export interface Mark {
	ch: string;
	/** Null: punctuation, not marked. */
	ok: boolean | null;
}
/** The sentence with each character marked heard or missed (longest common run of the two), and how many extra ones were written. */
export function markDictation(sentence: string, given: string): { marks: Mark[]; right: number; total: number; extra: number } {
	const a = hanOf(sentence);
	const b = hanOf(given);
	const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
	for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
	const hit = new Set<number>();
	for (let i = 0, j = 0; i < a.length && j < b.length; ) {
		if (a[i] === b[j]) (hit.add(i), i++, j++);
		else if (len[i + 1][j] >= len[i][j + 1]) i++;
		else j++;
	}
	let k = 0;
	const marks = [...sentence].map((ch): Mark => (HAN.test(ch) ? { ch, ok: hit.has(k++) } : { ch, ok: null }));
	return { marks, right: hit.size, total: a.length, extra: b.length - hit.size };
}

/** The sentence's characters mixed with a few that do not belong. */
export function charTiles(sentence: string, others: Example[], rng: Rng = Math.random, extra = 3): string[] {
	const own = hanOf(sentence);
	const spare = [...new Set(shuffle(others, rng).slice(0, 12).flatMap((e) => hanOf(e[0])))].filter((c) => !own.includes(c));
	return shuffle([...own, ...shuffle(spare, rng).slice(0, extra)], rng);
}
