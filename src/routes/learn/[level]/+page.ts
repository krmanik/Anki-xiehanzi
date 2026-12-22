import { LEVELS } from '$lib/learn/types';

/** Every chapter page. */
export function entries() {
	return LEVELS.map((level) => ({ level }));
}
