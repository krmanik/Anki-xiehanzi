import { readData } from '$lib/server/data';
import { clip, type PageSeo } from '$lib/seo';
import { levelName, type Library, type Story } from '$lib/stories';

export function entries() {
	return readData<Library>('stories/index.json').stories.map(({ id }) => ({ id }));
}

export function load({ params }) {
	const story = readData<Story>(`stories/${params.id}.json`);
	const { credit } = story;
	const picture = story.kind === 'picture';
	const text = story.pages?.slice(1).map((p) => p.t).join('') ?? story.lines!.join('');
	const seo: PageSeo = {
		title: `${story.title} (${story.en}): Chinese story${picture ? ' with audio' : ''}`,
		description: clip(`${picture ? 'Read and hear' : `Read ${credit.author}'s`} “${story.en}” in Chinese, HSK ${levelName(story.level)}${picture ? ', with English and a human voice' : ', with a tap-a-word dictionary'}. ${text}`),
		image: picture ? `/data/stories/${story.id}/01.webp` : `/data/stories/${story.id}.webp`,
		crumbs: [['Chinese stories', '/stories']],
		ld: {
			'@type': picture ? 'Book' : 'CreativeWork',
			name: story.title,
			alternateName: story.en,
			inLanguage: 'zh-Hans',
			author: credit.author,
			...(credit.illustrator && { illustrator: credit.illustrator }),
			...(credit.licence.url && { license: credit.licence.url }),
			...(credit.source.url && { isBasedOn: credit.source.url }),
			isAccessibleForFree: true
		}
	};
	return { story, seo };
}
