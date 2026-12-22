import { parseTopics, type TopicsFile } from '$lib/learn/types';
import { readData } from '$lib/server/data';

interface HskIndex {
	lists: { id: string; levels: { level: string; count: number }[] }[];
}

/** What each level holds, for the hero's level picker. HSK 7–9 has words but no lessons, so no topics. */
export function load() {
	const chapters = parseTopics(readData<TopicsFile>('learn/topics.json'));
	const top = readData<HskIndex>('hsk/index.json').lists.find((l) => l.id === 'new')!.levels.find((l) => l.level === '7-9')!;
	return {
		levels: [
			...chapters.map((c) => ({ level: c.level as string, topics: c.topics.length, words: c.topics.reduce((n, t) => n + t.words.length, 0) })),
			{ level: top.level, topics: 0, words: top.count }
		]
	};
}
