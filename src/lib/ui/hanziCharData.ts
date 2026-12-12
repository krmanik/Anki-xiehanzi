/**
 * Stroke data for Hanzi Writer, fetched once per character per page load.
 *
 * Hanzi Writer's own loader fetches a character's JSON again on every
 * `HanziWriter.create`, so a component that re-creates its writer (a loop
 * moving to the next character, a theme switch) fetches the same file over
 * and over. Pass `charDataLoader` in the create options to share one fetch per
 * character instead. Same source as Hanzi Writer's default loader.
 */
import type { CharacterJson } from 'hanzi-writer';

/** Where Hanzi Writer 3.x loads stroke data from by default. */
export function charDataUrl(char: string): string {
	return `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${char}.json`;
}

const cache = new Map<string, Promise<CharacterJson>>();

/** One character's stroke data. A failed fetch is forgotten, so the next call tries again. */
export function loadCharData(char: string): Promise<CharacterJson> {
	const hit = cache.get(char);
	if (hit) return hit;
	const p = fetch(charDataUrl(char)).then((res) => {
		if (!res.ok) throw new Error(`No stroke data for ${char} (HTTP ${res.status})`);
		return res.json() as Promise<CharacterJson>;
	});
	cache.set(char, p);
	p.catch(() => {
		if (cache.get(char) === p) cache.delete(char);
	});
	return p;
}

/** Drop-in `charDataLoader` option for `HanziWriter.create`. */
export function charDataLoader(
	char: string,
	onLoad: (data: CharacterJson) => void,
	onError: (err?: unknown) => void
): void {
	loadCharData(char).then(onLoad, onError);
}

/** Forget every cached character (for tests). */
export function clearCharDataCache(): void {
	cache.clear();
}
