import { allBooks, amazonHref, bookTags, parseCatalog } from '$lib/books';
import { parseTopics, type TopicsFile } from '$lib/learn/types';
import { absolute, clip, type PageSeo } from '$lib/seo';
import { readData } from '$lib/server/data';

const catalog = () => parseCatalog(readData('books.json'))!;

export const entries = () => allBooks(catalog()).map(({ id }) => ({ id }));

export function load({ params }) {
	const series = catalog().series.find((s) => s.books.some((b) => b.id === params.id))!;
	const book = series.books.find((b) => b.id === params.id)!;
	const amazon = amazonHref(book);
	const chapter = parseTopics(readData<TopicsFile>('learn/topics.json')).find((c) => c.level === book.level);
	const image = `/img/books/${book.inside ?? book.cover}`;
	const range = book.title.includes('HSK') ? '' : bookTags(book).find((t) => t.startsWith('HSK'));
	const seo: PageSeo = {
		title: `${book.title}${range ? ` (${range})` : book.level ? ': stroke order and writing' : ''}`,
		description: clip(book.about),
		image,
		crumbs: [['Books', '/books']],
		ld: {
			'@type': 'Book',
			name: book.title,
			alternativeHeadline: book.subtitle,
			description: book.about,
			image: absolute(image),
			inLanguage: ['en', 'zh-Hans'],
			bookFormat: 'https://schema.org/Paperback',
			publisher: { '@type': 'Organization', name: 'Anki-xiehanzi' },
			...(book.pages && { numberOfPages: book.pages }),
			...(amazon && { sameAs: amazon }),
			...(amazon && book.price && { offers: { '@type': 'Offer', url: amazon, price: book.price.toFixed(2), priceCurrency: 'USD' } })
		}
	};
	return {
		book,
		others: series.books.filter((b) => b !== book),
		series: series.name,
		topics: chapter?.topics.map((t) => ({ name: t.name, words: t.words.length, first: t.words.slice(0, 4).map((w) => w.s).join(' ') })) ?? [],
		seo
	};
}
