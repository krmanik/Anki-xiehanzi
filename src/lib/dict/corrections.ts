/**
 * Corrections laid over cedict.db and hsk_words.json, which stay as released.
 *
 * `corrections.json` is written by `scripts/build-corrections.mjs` (it runs at
 * the end of `npm run build:hsk`). Bundled rather than fetched, so a lookup can
 * never run before it is there.
 */
import data from './corrections.json' with { type: 'json' };

const traditional = data.traditional as unknown as Record<string, [string, string]>;
const readings = data.readings as Record<string, string>;
const notInList = data.notInList as Record<string, string[]>;
const staleGlosses = new Set<string>(data.staleGlosses);

const own = <T>(map: Record<string, T>, key: string): T | undefined =>
	Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;

/** The standard traditional form of a headword; cedict.db says 箇 for 个. */
export function correctTraditional(simplified: string, fromDb: string): string {
	return own(traditional, simplified)?.[1] ?? fromDb;
}

/**
 * The form cedict.db carries. Note GUIDs have always been seeded with it, and a
 * GUID must not move: Anki would add the word a second time.
 */
export function guidTraditional(simplified: string, shown: string): string {
	const fix = own(traditional, simplified);
	return fix && fix[1] === shown ? fix[0] : shown;
}

/** Headwords whose corrected traditional form is, or contains, the query. */
export function wordsByCorrectedTraditional(query: string): string[] {
	return Object.keys(traditional).filter((w) => traditional[w][1].includes(query));
}

/** The reading the HSK 2025 list teaches, numbered, for words with several. */
export function hsk2025Reading(word: string): string | undefined {
	return own(readings, word);
}

/** True when hsk_words.json glosses another reading than the 2025 list teaches. */
export function hasStaleGloss(word: string): boolean {
	return staleGlosses.has(word);
}

/** cedict.db still files a few words under a level the 2025 list dropped them from. */
export function droppedFromLevel(levelToken: string, word: string): boolean {
	return own(notInList, levelToken)?.includes(word) ?? false;
}
