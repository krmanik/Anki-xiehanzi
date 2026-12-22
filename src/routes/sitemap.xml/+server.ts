import { allBooks, parseCatalog } from '$lib/books';
import { absolute, PAGES } from '$lib/seo';
import { TOPIC_COUNTS } from '$lib/learn/types';
import { readData } from '$lib/server/data';
import type { HskIndex } from '$lib/hsk';
import type { Library } from '$lib/stories';

export const prerender = true;

/** Every page a search engine may show. */
export function GET() {
	const paths = [
		...Object.entries(PAGES).filter(([, s]) => !s.hidden && !s.canonical).map(([p]) => p),
		...readData<HskIndex>('hsk/index.json').lists.flatMap((l) => l.levels.map((v) => `/hsk/${l.id}/${v.level}`)),
		...Object.entries(TOPIC_COUNTS).flatMap(([level, n]) => [`/learn/${level}`, ...Array.from({ length: n }, (_, i) => `/learn/${level}/${i + 1}`)]),
		...allBooks(parseCatalog(readData('books.json'))).map((b) => `/books/${b.id}`),
		...readData<Library>('stories/index.json').stories.map((s) => `/stories/${s.id}`)
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${absolute(p)}</loc></url>`).join('\n')}\n</urlset>\n`;
	return new Response(xml, { headers: { 'content-type': 'application/xml' } });
}
