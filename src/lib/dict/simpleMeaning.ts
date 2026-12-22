/**
 * The one short meaning a card prints. Pure, so it is unit-tested.
 */

/**
 * cedict.db's `eng_Tran` as one readable line. The column comes from a CSV
 * import: some rows are still wrapped in quotes, and `#` is a placeholder for
 * "no gloss", never a meaning.
 */
export function cleanGloss(raw: string | null | undefined): string {
	const text = (raw ?? '')
		.replace(/\//g, '; ')
		.trim()
		.replace(/^"(.*)"$/s, '$1')
		.replace(/""/g, '"')
		.replace(/;\s*$/, '')
		.trim();
	return /^[#\-\s]*$/.test(text) ? '' : text;
}

const CROSS_REFERENCE = /^(?:see(?: also)? |used in |(?:[a-z]+ )?variant of )/i;

/** The senses of one reading that say what the word means, at most `limit`. */
export function leadSenses(definition: string | null | undefined, limit = 4): string {
	return (definition ?? '')
		.split(';')
		.map((sense) => sense.trim())
		.filter((sense) => sense && !/^CL:/.test(sense) && !CROSS_REFERENCE.test(sense))
		.slice(0, limit)
		.join('; ');
}

/**
 * The curated gloss when there is one. Otherwise a word with several readings
 * takes the senses of the reading the card leads with, because `common` runs
 * the senses of every reading together (数 shù came out as "frequently").
 */
export function pickSimpleMeaning(opts: {
	/** The word list's own gloss, already '' when it describes another reading. */
	curated: string;
	/** `cleanGloss` of the dictionary's gloss for the whole headword. */
	common: string;
	/** Definition of the reading the card leads with. */
	leadDefinition: string;
	readingCount: number;
}): string {
	const { curated, common, leadDefinition, readingCount } = opts;
	if (curated) return curated;
	const lead = leadSenses(leadDefinition);
	return readingCount > 1 ? lead || common : common || lead;
}
