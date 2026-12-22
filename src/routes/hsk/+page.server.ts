import { readData } from '$lib/server/data';
import type { HskIndex } from '$lib/hsk';
import type { HskDeckManifest } from '$lib/hskDecks';

export const load = () => ({ index: readData<HskIndex>('hsk/index.json'), decks: readData<HskDeckManifest>('hsk/decks.json') });
