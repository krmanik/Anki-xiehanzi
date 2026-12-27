/** What the free and the premium HSK deck hold, for the table in the download dialog and the shop. */
import { tr } from './tr';

export interface CompareRow {
	label: string;
	/** Premium has every row; this says whether the free deck has it too. */
	free: boolean;
}

/** `languages`: whether the free deck out now is the one of 19 languages. */
export function hskDeckRows(words: string, languages: boolean): CompareRow[] {
	return [
		{ label: words, free: true },
		{ label: tr('Meanings and menu in 19 languages, several at once'), free: languages },
		{ label: tr('Native pronunciation audio'), free: true },
		{ label: tr('Example sentences, each with its own audio'), free: true },
		{ label: tr('Full definitions, character breakdown, radical, HSK band, frequency'), free: true },
		{ label: tr('Stroke-order practice grid'), free: true },
		{ label: tr('Sidebar to show or hide any field, front and back'), free: true },
		{ label: tr('A picture for 4,800 words of HSK 1 to 6'), free: false },
		{ label: tr('Separate Recognition and Writing cards, reviewed independently'), free: false },
		{ label: tr('Words you could mix up, side by side, with what tells them apart'), free: false },
		{ label: tr('Built-in dictionary: look up any word without leaving the card'), free: false },
		{ label: tr('Study by topic, and first write the words the exam asks for'), free: false },
		{ label: tr('The whole example-sentence corpus, "Load more" as you review'), free: false },
		{ label: tr('Redesigned card layout'), free: false }
	];
}
