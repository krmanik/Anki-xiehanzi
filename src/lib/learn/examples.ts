/**
 * Example sentences on the Learn path: one small file per level
 * (`static/data/learn/sentences-<N>.json`, built by
 * `npm run build:learn-sentences`), and the gap-fill split. Pure.
 */

/** [hanzi, tone-marked pinyin, English] */
export type Example = [string, string, string];
export type ExampleFile = Record<string, Example[]>;

export interface Cloze {
	before: string;
	after: string;
}

/** The sentence cut around the first use of `word`, or null if it is not there. */
export function cloze(sentence: string, word: string): Cloze | null {
	const at = sentence.indexOf(word);
	if (at < 0 || !word) return null;
	return { before: sentence.slice(0, at), after: sentence.slice(at + word.length) };
}
