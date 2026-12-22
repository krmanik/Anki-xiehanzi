import { optionsOf, PAPERS, plain, type TestPaper } from '$lib/learn/hskTest';
import { parseTopics, type TopicsFile } from '$lib/learn/types';
import { readData } from '$lib/server/data';

/** The listening question each level shows: short, and complete without the ones around it. */
const SHOWN: Record<string, number> = { '1': 1, '2': 1, '3': 11, '4': 2, '5': 1, '6': 1, '7-9': 1 };

/** What a paper asks for, section by section, and one of its questions to try. */
function about(id: string) {
	const paper = readData<TestPaper>(`tests/${id}/paper.json`);
	const sections = paper.sections.map((s, i) => {
		const parts = paper.parts.filter((p) => p.section === i);
		return {
			title: s.title,
			questions: parts.reduce((n, p) => n + p.questions.length, 0)
		};
	});
	const part = paper.parts.find((p) => p.section === 0 && p.questions.some((q) => q.n === SHOWN[paper.level]));
	const q = part?.questions.find((x) => x.n === SHOWN[paper.level]);
	if (!part || !q?.at) return { sections };
	const script = (q.script ?? []).map(plain).join(' ');
	const clip = q.clip === undefined ? undefined : paper.clips![q.clip];
	return {
		sections,
		sample: {
			n: q.n,
			audio: `/data/tests/${id}/${paper.audio}`,
			at: [clip?.at[0] ?? q.at[0], q.at[1]],
			ask: q.ask ? plain(q.ask) : '',
			answer: q.answer,
			options: optionsOf(part, q).map((o) => ({ img: o.img ? `/data/tests/${id}/${o.img}.webp` : '', zh: o.zh ? plain(o.zh) : '' })),
			// The long ones would run off the screen it is shown on.
			script: clip || script.length > 45 ? '' : script
		}
	};
}

interface HskIndex {
	lists: { id: string; levels: { level: string; count: number }[] }[];
}

export function load() {
	const chapters = parseTopics(readData<TopicsFile>('learn/topics.json'));
	const grammar = readData<{ level: string }[]>('learn/grammar.json');
	const lists = readData<HskIndex>('hsk/index.json').lists.find((l) => l.id === 'new')!.levels;
	return {
		papers: Object.fromEntries(PAPERS.map(({ id }) => [id, about(id)])),
		/** What there is to prepare with; HSK 7–9 has no lessons. */
		prepare: Object.fromEntries(
			lists.map(({ level, count }) => {
				const topics = chapters.find((c) => c.level === level)?.topics;
				return [level, { words: topics ? topics.reduce((n, t) => n + t.words.length, 0) : count, topics: topics?.length ?? 0, grammar: grammar.filter((g) => g.level === level).length }];
			})
		)
	};
}
