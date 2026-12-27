/**
 * Which language a deck's meanings are in, as a choice: English, another
 * language, or that one with English under it. Kept apart from what it does to
 * the words (`cardLanguage.ts`) because saved decks carry it, and the pages that
 * read those must not load the dictionary code.
 */
import { LANGUAGES, type Language } from './meanings';

export type MeaningIn = 'en' | 'own' | 'both';

/** A deck's choice. `language` is remembered beside "English", so one press brings it back. */
export interface CardMeaning {
	/** BCP 47, as in `LANGUAGES`. */
	language: string;
	show: MeaningIn;
}

export const ENGLISH_CARDS: CardMeaning = { language: 'en', show: 'en' };

export const cardLanguage = (choice: CardMeaning): Language | undefined =>
	LANGUAGES.find((l) => l.code === choice.language && l.code !== 'en');

/** Before anything is chosen: English, or the site's language with English under it. */
export const defaultCardMeaning = (site: Language): CardMeaning =>
	site.code === 'en' ? ENGLISH_CARDS : { language: site.code, show: 'both' };

/** A stored choice, or undefined when it is not one. */
export function parseCardMeaning(v: unknown): CardMeaning | undefined {
	if (!v || typeof v !== 'object') return undefined;
	const { language, show } = v as Partial<CardMeaning>;
	if (show !== 'en' && show !== 'own' && show !== 'both') return undefined;
	const known = LANGUAGES.find((l) => l.code === language);
	if (!known) return undefined;
	return known.code === 'en' ? ENGLISH_CARDS : { language: known.code, show };
}

/**
 * The last deck's choice, for a new deck: kept while it is about the language the
 * site is in now, and on an English site, which names no other. Undefined follows
 * the site.
 */
export function carriedMeaning(last: CardMeaning | undefined, site: Language): CardMeaning | undefined {
	if (!last || last.language === 'en') return undefined;
	return last.language === site.code || site.code === 'en' ? last : undefined;
}

/** How the choice reads in one label: "English", "Français", "Français + English". */
export function meaningLabel(choice: CardMeaning): string {
	const own = cardLanguage(choice);
	if (!own || choice.show === 'en') return 'English';
	return choice.show === 'own' ? own.own : `${own.own} + English`;
}
