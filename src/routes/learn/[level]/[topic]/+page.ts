import { TOPIC_COUNTS } from '$lib/learn/types';

/** Every topic page, 1-based: `/learn/1/5` is HSK 1, fifth topic. */
export function entries() {
	return Object.entries(TOPIC_COUNTS).flatMap(([level, n]) =>
		Array.from({ length: n }, (_, i) => ({ level, topic: String(i + 1) }))
	);
}
