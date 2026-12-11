import { LEVELS } from '$lib/learn/types';

/** The static adapter cannot crawl a client-rendered app, so the chapters are listed. */
export function entries() {
	return LEVELS.map((level) => ({ level }));
}
