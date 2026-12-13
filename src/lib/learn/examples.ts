/**
 * Example sentences on the Learn path: one small file per level
 * (`static/data/learn/sentences-<N>.json`, built by
 * `npm run build:learn-sentences`, `build:learn-pinyin`, `build:learn-audio`),
 * and the gap-fill split. Pure.
 */

/**
 * Off while the sentence recordings are still being made: no sentence on a
 * card and no Fill the gap tile. On again once every sentence has its mp3.
 */
export const SENTENCES_LIVE = false;

/** [hanzi, tone-marked pinyin, English, recording id] — the id names `audio/<id>.mp3`. */
export type Example = [string, string, string, string?];

/** The sentence's recording, or null when it has none yet. */
export function exampleAudioPath(e: Example, base: string): string | null {
	return e[3] ? `${base}/data/learn/audio/${e[3]}.mp3` : null;
}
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
