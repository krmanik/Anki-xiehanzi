import { levelLabel, listMeaning, type HskEntry, type HskIndex } from '$lib/hsk';
import type { PageSeo } from '$lib/seo';
import { readData } from '$lib/server/data';

/** Every level of every list. */
export function entries() {
	return readData<HskIndex>('hsk/index.json').lists.flatMap((l) => l.levels.map(({ level }) => ({ list: l.id, level })));
}

/** Words the page holds before the whole list has loaded: one screenful of the table (`DataTable`'s limit). */
const FIRST = 200;

export function load({ params }) {
	const { lists } = readData<HskIndex>('hsk/index.json');
	const list = lists.find((l) => l.id === params.list)!;
	const words = readData<HskEntry[]>(`hsk/${list.id}-${params.level}.json`);
	const label = levelLabel(params.level);
	const seo: PageSeo = {
		title: `${label} vocabulary list ${list.year}: ${words.length.toLocaleString('en')} words with pinyin`,
		description: `All ${words.length.toLocaleString('en')} words of ${label} in the ${list.id === 'new' ? 'new HSK 3.0 (2025)' : 'old HSK 2.0 (2012)'} list with pinyin, meaning and audio. Free download as PDF, Excel, CSV, Word or an Anki deck.`,
		crumbs: [['HSK word lists', '/hsk']]
	};
	const first: HskEntry[] = words.slice(0, FIRST).map(({ s, t, p, y, z, m, o }) => ({ s, t, p, y, z, m: listMeaning(m), o }));
	return { lists, first, count: words.length, seo };
}
