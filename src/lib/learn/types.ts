/** The Learn path's data, as `static/data/learn/topics.json` holds it. */

export interface LearnWord {
	/** Simplified hanzi. */
	s: string;
	/** Tone-marked pinyin. */
	y: string;
	/** Numbered pinyin. */
	p: string;
	/** Short meaning, in the language the learner picked. */
	m: string;
	/** The same in English, when `m` is not. */
	en?: string;
	level: string;
}

export interface Topic {
	level: string;
	/** 0-based position in its chapter. */
	index: number;
	name: string;
	/** Its picture's id: `static/img/learn/topics/<icon>.webp`. */
	icon: string;
	words: LearnWord[];
}

export interface Chapter {
	level: string;
	/** Words in the whole HSK level list. */
	words: number;
	topics: Topic[];
}

/** A topic's key in saved progress: `"1-4"` is HSK 1, fifth topic. */
export const topicKey = (t: Pick<Topic, 'level' | 'index'>): string => `${t.level}-${t.index}`;

/** The raw file: words are `[s, y, p, m]` tuples to keep it small. */
export interface TopicsFile {
	generated: string;
	chapters: { level: string; words: number; topics: { name: string; icon: string; words: [string, string, string, string][] }[] }[];
}

export function parseTopics(file: TopicsFile): Chapter[] {
	return file.chapters.map((c) => ({
		level: c.level,
		words: c.words,
		topics: c.topics.map((t, index) => ({
			level: c.level,
			index,
			name: t.name,
			icon: t.icon,
			words: t.words.map(([s, y, p, m]) => ({ s, y, p, m, level: c.level }))
		}))
	}));
}

/**
 * Topics per level. The prerendered routes and the sitemap are listed from
 * this; a test keeps it equal to `topics.json`.
 */
export const TOPIC_COUNTS: Record<string, number> = { '1': 25, '2': 21, '3': 43, '4': 66, '5': 81, '6': 74 };
export const LEVELS = Object.keys(TOPIC_COUNTS);
