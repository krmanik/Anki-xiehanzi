import { readData } from '$lib/server/data';
import type { Library } from '$lib/stories';

/** The library without its word lists (90 KB), which only say how much of a story a learner knows. */
export function load() {
	const library = readData<Library>('stories/index.json');
	return { library: { ...library, stories: library.stories.map((s) => ({ ...s, words: [] })) } as Library };
}
