/** The languages of an HSK card, on its real template and with notes made by the deck's own code. */
import { MAIL_URL, NEW_ISSUE_URL } from '$lib/contact';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hskDeckModel } from '$lib/hskDeckLayout';
import { DEFAULT_TEMPLATE } from '$lib/deckTemplate';
import { buildNoteFields, type Word } from '$lib/noteFields';
import { LANGUAGES } from '$lib/meanings';
import { installPersistence, mount, mountQuestion } from './cardPage';

const { model } = hskDeckModel();
const [{ qfmt, afmt }] = model.tmpls;
const page = window as never as Record<string, (...a: unknown[]) => void> & { xhzTexts: Record<string, unknown> };
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const text = (selector: string) => document.querySelector(selector)?.textContent?.trim();
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((e) => !e.closest('[style*="none"]')).map((e) => e.textContent!.trim());

const word = (w: Partial<Word> & { Simplified: string }): Word =>
	({ Traditional: w.Simplified, pos: ['v'], dominantPos: 'v', breakdown: [], level: 'new-1', rank: 90, SimpleMeaning: '', ...w }) as never;
/** Two readings, the second one said first in the dictionary. */
const HAO = buildNoteFields(
	word({
		Simplified: '好', Pinyin: 'hǎo, hào', Zhuyin: 'ㄏㄠˇ, ㄏㄠˋ', Syllable: 'hao3, hao4', SimpleMeaning: 'good',
		commonMeaning: '', Definitions: 'good; well; CL:個|个[ge4] │ to be fond of',
		readings: [{ syllable: 'hao3', pinyin: 'hǎo', zhuyin: 'ㄏㄠˇ', definition: 'good; well; CL:個|个[ge4]' }, { syllable: 'hao4', pinyin: 'hào', zhuyin: 'ㄏㄠˋ', definition: 'to be fond of' }] as never,
		breakdown: [{ character: '好', pinyin: 'hǎo', zhuyin: 'ㄏㄠˇ', definition: 'good', radical: '女', radicalPinyin: 'nǚ', radicalMeaning: 'woman' }] as never
	}),
	DEFAULT_TEMPLATE, [], {}
);
const FAZHAN = buildNoteFields(
	word({
		Simplified: '发展', Traditional: '發展', Pinyin: 'fā zhǎn', Zhuyin: 'ㄈㄚ ㄓㄢˇ', Syllable: 'fa1 zhan3', SimpleMeaning: 'develop',
		commonMeaning: '', Definitions: 'development; growth',
		readings: [{ syllable: 'fa1 zhan3', pinyin: 'fā zhǎn', zhuyin: 'ㄈㄚ ㄓㄢˇ', definition: 'development; growth' }] as never,
		breakdown: [
			{ character: '发', pinyin: 'fā', definition: 'to send out', radical: '又', radicalPinyin: 'yòu', radicalMeaning: 'again' },
			{ character: '展', pinyin: 'zhǎn', definition: 'to spread out', radical: '尸', radicalPinyin: 'shī', radicalMeaning: 'corpse' }
		] as never
	}),
	DEFAULT_TEMPLATE, [], {}
);

let store: Record<string, string>;
let missing: (file: string) => boolean;
let asked: string[];
const realFetch = globalThis.fetch;
const settle = () => new Promise((r) => setTimeout(r, 5));

beforeEach(() => {
	store = installPersistence();
	missing = () => false;
	asked = [];
	delete (window as never as Record<string, unknown>).xhzStores;
	page.fetch = ((file: string) => {
		asked.push(file);
		const m = /^_xhz-(words|card)-(.+)-[0-9a-f]{8}\.json$/.exec(file);
		if (!m) return new Promise(() => {});
		if (missing(file)) return Promise.resolve({ ok: false });
		const body = readFileSync(`static/data/${m[1] === 'words' ? 'meanings' : 'cards'}/${m[2]}.json`, 'utf8');
		return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(body)) });
	}) as never;
	Object.defineProperty(navigator, 'languages', { value: ['en-US'], configurable: true });
});
afterEach(() => {
	globalThis.fetch = realFetch;
	document.documentElement.classList.remove('xhz-wait');
});

const show = async (side: string, note: Record<string, string>) => {
	mount(side, 'card', note);
	await settle();
};
const pick = async (code: string) => {
	page.pickLanguage(code);
	await settle();
};
const tick = async (code: string, on: boolean) => {
	el(`meaning-${code}`).checked = on;
	page.pickMeaning(code, el(`meaning-${code}`));
	await settle();
};
const firstReading = '.meaning-container:first-child .meaning';

describe('a card in English', () => {
	it('reads no file and says what the note says', async () => {
		await show(afmt, HAO);
		expect(asked.filter((f) => f.startsWith('_xhz'))).toEqual([]);
		expect(text('#char_simple .xhz-line')).toBe('good');
		expect(document.querySelectorAll('.meaning-container .xhz-line')).toHaveLength(0);
		expect(all('.info-card-title')).toEqual(['Common Meaning', 'Radical']);
		expect(all('.cl-chip')).toEqual(['个個gè']);
	});
});

describe('a card in another language', () => {
	it('follows the phone, says everything in its language and keeps English under the meanings', async () => {
		Object.defineProperty(navigator, 'languages', { value: ['de-DE'], configurable: true });
		await show(afmt, HAO);
		expect(asked.filter((f) => f.startsWith('_xhz'))).toHaveLength(2);
		expect(all('.info-card-title')).toEqual(['Hauptbedeutung', 'Radikal']);
		expect(all('.pos-chip')).toEqual(['Verb']);
		expect(all('#char_simple .xhz-line')).toEqual(['gut', 'good']);
		expect(all(firstReading)[0]).toBe('gut');
		// The measure word is Chinese: its row stands under both.
		expect(all('.cl-chip')).toEqual(['个個gè']);
		expect(text('.radical-mean')).toBe('Frau · woman');
		expect(el('sidebar').lang).toBe('de');
		expect(document.documentElement.classList.contains('xhz-wait')).toBe(false);
	});

	it.each(LANGUAGES.slice(1).map((l) => l.code))('is wholly in %s: no text of the menu stays English', async (code) => {
		await show(afmt, FAZHAN);
		await pick(code);
		const card = JSON.parse(readFileSync(`static/data/cards/${code}.json`, 'utf8'));
		const said = [...document.querySelectorAll('[data-say]')];
		expect(said.length).toBeGreaterThan(35);
		for (const e of said) expect(e.textContent, e.getAttribute('data-say')!).toBe(card[e.getAttribute('data-say')!]);
		for (const e of document.querySelectorAll('[data-say-label]')) expect(e.getAttribute('aria-label')).toBe(card[e.getAttribute('data-say-label')!]);
		expect(all('.bd-def')).toHaveLength(4);
		expect(el('sidebar').dir).toBe(code === 'ar' ? 'rtl' : 'ltr');
	});

	it('keeps the choice on the other side and on the next word', async () => {
		await show(qfmt, HAO);
		await pick('fr');
		await show(afmt, HAO);
		expect(text(firstReading)).toBe('bon, bien');
		await show(qfmt, FAZHAN);
		expect(el('card-language').value).toBe('fr');
		// Read once, however many cards.
		expect(asked.filter((f) => f.includes('-fr-'))).toHaveLength(2);
	});

	it('gives a reading only its own meaning', async () => {
		await show(afmt, HAO);
		await pick('fr');
		await tick('en', false);
		const meanings = [...document.querySelectorAll('.meaning-container')].map((c) => [...c.querySelectorAll('.xhz-line')].map((m) => m.textContent));
		expect(meanings[0]).toEqual(['bon, bien']);
		expect(meanings[1]).toHaveLength(1);
		expect(meanings[1]).not.toEqual(meanings[0]);
	});
});

describe('several meanings at once', () => {
	it('shows them in the order they were picked, English last', async () => {
		await show(afmt, HAO);
		await pick('ja');
		await tick('vi', true);
		await tick('ru', true);
		const langs = () => [...document.querySelectorAll<HTMLElement>('#char_simple .xhz-line')].map((e) => e.lang);
		expect(langs()).toEqual(['ja', 'vi', 'ru', 'en']);
		// Which is which, once there are more than two.
		expect(document.querySelector('#char_simple [data-lang="RU"]')).not.toBeNull();
		await tick('en', false);
		expect(langs()).toEqual(['ja', 'vi', 'ru']);
		expect(all('.meaning-container:first-child .meaning')).toHaveLength(3);
		// The card's own language leaves with its first line, the others stay.
		await pick('ko');
		expect(langs()).toEqual(['ko', 'vi', 'ru']);
	});

	it('does not let the last one go', async () => {
		await show(afmt, HAO);
		await tick('en', false);
		expect(el('meaning-en').checked).toBe(true);
		expect(text('#char_simple .xhz-line')).toBe('good');
	});
});

describe('a front that asks with the meaning', () => {
	it('is never empty, whatever is picked', async () => {
		await show(qfmt, HAO);
		await pick('es');
		page.askWith('Meaning');
		expect(all('#char_simple .xhz-line')).toEqual(['bueno, bien', 'good']);
		expect(el('char_sim').style.display).toBe('none');
		await tick('en', false);
		expect(all('#char_simple .xhz-line')).toEqual(['bueno, bien']);
	});

	it('shows no answer in the menu\'s wake: the reading stays hidden', async () => {
		await show(qfmt, HAO);
		await pick('es');
		page.askWith('Meaning');
		expect([el('char_pinyin').style.display, el('char_meaning').style.display]).toEqual(['none', 'none']);
	});

	it('keeps its switches in desktop Anki, which writes the classes anew', async () => {
		mountQuestion(qfmt, 'card', HAO);
		await settle();
		expect(document.body.classList.contains('no-writing')).toBe(true);
	});
});

describe('files that are not there', () => {
	it('stays in English and says so in the menu', async () => {
		missing = (f) => f.includes('-th-');
		await show(afmt, HAO);
		await pick('th');
		expect(text('#char_simple .xhz-line')).toBe('good');
		expect(el('menu-late').hidden).toBe(false);
		expect(el('menu-late').textContent).toBe('ไทย: Its file is not here yet. Sync your media.');
		await tick('fr', true);
		expect(all('#char_simple .xhz-line')).toEqual(['bon, bien', 'good']);
		// Synced: the next card has it.
		missing = () => false;
		await show(afmt, FAZHAN);
		expect(el('menu-late').hidden).toBe(true);
		expect(el('sidebar').lang).toBe('th');
	});

	it('does not put a late answer on the next card', async () => {
		await show(afmt, HAO);
		page.pickLanguage('it');
		await show(afmt, FAZHAN);
		expect(text('#char_simple .xhz-line')).not.toMatch(/buono/);
		expect(el('card-language').value).toBe('it');
	});
});

describe('a corrected meaning', () => {
	const with_ = (field: string, value: string) => ({ ...HAO, [field]: value });

	it('takes the place of ours for that language only, on the card and in the definitions', async () => {
		await show(afmt, with_('SimpleMeaning', `${HAO.SimpleMeaning}<div>fr: super bien</div>`));
		await pick('fr');
		expect(all('#char_simple .xhz-line')).toEqual(['super bien', 'good']);
		expect(all(firstReading)[0]).toBe('super bien');
		await pick('es');
		expect(text('#char_simple .xhz-line')).toBe('bueno, bien');
		expect(el('char_simple').textContent).not.toContain('super');
	});

	it.each(['fr: super bien', 'FR： super bien', 'fr: super bien<br>de: prima', 'de: prima<br>fr: super bien', '<div>de: prima</div><div>fr: super bien</div>'])('is read from %s', async (line) => {
		await show(afmt, with_('SimpleMeaning', line));
		await pick('fr');
		expect(text('#char_simple .xhz-line')).toBe('super bien');
		expect(el('char_simple').textContent).not.toContain('prima');
	});

	it('works for the English, and for a field written over with plain text', async () => {
		await show(afmt, with_('SimpleMeaning', `${HAO.SimpleMeaning}<br>en: fine`));
		expect(text('#char_simple .xhz-line')).toBe('fine');
		await show(afmt, with_('SimpleMeaning', 'my own words'));
		expect(text('#char_simple .xhz-line')).toBe('my own words');
		await pick('fr');
		expect(text('#char_simple .xhz-line')).toBe('my own words');
	});

	it('of one reading, in the definitions field, stays with that reading', async () => {
		const parts = HAO.Definitions.split('</div>\n</div>');
		await show(afmt, with_('Definitions', `${parts[0]}</div><div>fr: aimer beaucoup</div></div>${parts.slice(1).join('</div>\n</div>')}`));
		await pick('fr');
		expect(document.querySelector('.meaning-container .xhz-line')!.textContent).toBe('aimer beaucoup');
	});

	it('is started from the pencil: the text of now, ready to change, copied, and the editor opened', async () => {
		const sent: string[] = [];
		Object.assign(window, { ankiPlatform: 'desktop', pycmd: (c: string) => sent.push(c) });
		document.execCommand = (() => true) as never;
		await show(afmt, HAO);
		await pick('de');
		document.querySelector<HTMLElement>('.fix-button')!.click();
		expect([el('fix-box').hidden, el('fix-text').value]).toEqual([false, 'de: gut']);
		expect(el('sidebar').classList.contains('open')).toBe(true);
		page.copyFix(document.querySelector('#fix-box .menu-button'));
		expect(sent).toEqual(['edit']);
		// To us as well: both drafts have the corrected text on top, and the card under it.
		const [mail, issue] = [...document.querySelectorAll<HTMLAnchorElement>('#fix-box a')];
		for (const link of [mail, issue]) page.report(link);
		const card = `\r\n\r\n—\r\n好 hǎo · back · de\r\n${navigator.userAgent}`;
		expect(decodeURIComponent(mail.href)).toBe(`${MAIL_URL}?subject=Anki-xiehanzi · 好&body=de: gut${card}`);
		expect(decodeURIComponent(issue.href)).toBe(`${NEW_ISSUE_URL}?title=好&body=de: gut${card}`);
		for (const k of ['ankiPlatform', 'pycmd']) delete (window as never as Record<string, unknown>)[k];
	});
});

describe('a deck without languages after one with them', () => {
	it('is in English again', async () => {
		await show(afmt, HAO);
		await pick('fr');
		const { deckModelProps } = await import('$lib/deckTemplate');
		const plain = deckModelProps({
			fields: model.flds.map((f) => f.name), includeAudio: true, template: DEFAULT_TEMPLATE,
			tabContent: { 'Card 1': { front: ['frontSimplified', 'frontControlButtons'], back: ['backSimplified', 'backSimpleMeaning', 'backControlButtons'], additional: [], elementStyles: {} } }
		}).model.tmpls[0];
		await show(plain.afmt, HAO);
		expect(document.getElementById('card-language')).toBeNull();
		expect(text('.sidebar-section-title')).toBe('On the card');
		expect(text('#char_simple .simple-content')).toBe('good');
	});
});
