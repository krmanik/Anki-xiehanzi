import type { Radical, RadicalIndex } from '$lib/radicals';
import { readData } from '$lib/server/data';

/** What the grid shows of each radical; its examples and old forms (500 KB) load after. */
export const load = () => ({
	radicals: readData<RadicalIndex>('radicals/index.json').radicals.map((r): Radical => ({ ...r, examples: [], evolution: [], compare: [], word: null, colloquial: null, romaji: '', hangul: '', romaja: '', kana: '', hanviet: '', kangxiForm: '', unicode: '' }))
});
