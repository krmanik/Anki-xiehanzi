import type { GrammarPoint } from '$lib/learn/grammar';
import type { Outline } from '$lib/learn/outline';
import { parseTopics, type Topic, type TopicsFile } from '$lib/learn/types';
import { clip, PAGES, type PageSeo } from '$lib/seo';
import { readData } from '$lib/server/data';

const TITLES: Record<string, string> = {
	'/learn/practice': 'Word drills',
	'/learn/sounds': 'Pinyin & tones',
	'/learn/listening': 'Listening',
	'/learn/tests': 'HSK tests',
	'/learn/tests/level': 'Level test',
	'/learn/studied': 'Studied words',
	'/learn/stats': 'Stats'
};
const some = (t: Topic, n: number) => t.words.slice(0, n).map((w) => w.s).join(' ');

export function load({ route, params }): { outline: Outline; seo?: PageSeo } {
	const id = route.id;
	const lead = PAGES[id]?.description;
	if (TITLES[id]) return { outline: { title: TITLES[id], lead } };
	if (id === '/learn/grammar') {
		const points = readData<GrammarPoint[]>('learn/grammar.json');
		return { outline: { title: 'Grammar', lead, words: points.map((p) => [p.pattern, `HSK ${p.level}`, p.name]) } };
	}

	const chapters = parseTopics(readData<TopicsFile>('learn/topics.json'));
	if (id === '/learn')
		return {
			outline: {
				title: 'Learn Chinese',
				lead,
				links: chapters.map((c) => ({ href: `/learn/${c.level}`, label: `HSK ${c.level}`, note: `${c.topics.length} topics, ${c.words.toLocaleString('en')} words` }))
			}
		};

	const { level, topic } = params as { level: string; topic?: string };
	const { topics } = chapters.find((c) => c.level === level)!;
	if (!topic) {
		const count = topics.reduce((n, t) => n + t.words.length, 0).toLocaleString('en');
		return {
			outline: { title: `HSK ${level}`, lead: `${topics.length} topics, ${count} words`, links: topics.map((t) => ({ href: `/learn/${level}/${t.index + 1}`, label: t.name, note: some(t, 4) })) },
			seo: {
				title: `Learn HSK ${level} vocabulary: ${count} words in ${topics.length} topics`,
				description: clip(`Learn the ${count} words of HSK ${level} (3.0) in ${topics.length} short topics with audio, flashcards and quizzes: ${topics.map((t) => t.name).join(', ')}.`),
				crumbs: [['Learn Chinese', '/learn']]
			}
		};
	}
	const t = topics[Number(topic) - 1];
	return {
		outline: { title: t.name, lead: `HSK ${level}, ${t.words.length} words`, words: t.words.map((w) => [w.s, w.y, w.m]) },
		seo: {
			title: `${t.name} in Chinese: HSK ${level} words`,
			description: clip(`${t.words.length} Chinese words for “${t.name}” (HSK ${level}) with pinyin, audio and writing practice: ${t.words.map((w) => `${w.s} ${w.y}`).join(', ')}.`),
			crumbs: [['Learn Chinese', '/learn'], [`HSK ${level}`, `/learn/${level}`]]
		}
	};
}
