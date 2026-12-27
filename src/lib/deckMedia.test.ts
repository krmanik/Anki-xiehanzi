import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DECK_IMG_MEDIA } from './deckTemplate';

/**
 * Anki has one folder for the media of every deck, syncs it to every device, and never
 * replaces a file whose name starts with `_`. So our own art is `_xiehanzi-…`, which no
 * other deck claims, and a changed picture needs a new name or readers keep the old one.
 */
const OUR_ART: Record<string, string> = {
	'_xiehanzi-logo.png': '10db2cfcbcd7',
	'_xiehanzi-art-day.svg': 'c5a010eb3ee2',
	'_xiehanzi-art-night.svg': 'eb8bea338616'
};

describe('the pictures a deck packs', () => {
	it('start with an underscore, so that Anki keeps and syncs them', () => {
		expect(DECK_IMG_MEDIA.filter((name) => !name.startsWith('_'))).toEqual([]);
	});

	it('are pinned to their name: draw one again, and give it a new name', () => {
		expect(DECK_IMG_MEDIA.filter((name) => name.startsWith('_xiehanzi-')).sort()).toEqual(Object.keys(OUR_ART).sort());
		for (const [name, digest] of Object.entries(OUR_ART)) {
			expect(createHash('sha1').update(readFileSync(`static/img/${name}`)).digest('hex').slice(0, 12), name).toBe(digest);
		}
	});
});
