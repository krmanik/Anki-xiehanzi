// /create's hand-off next steps (`then`), its draft and its saved decks.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

vi.mock('$lib/deck', async () => {
	const t = await import('$lib/deckTemplate');
	return {
		CARD_STYLE_LS_KEY: t.CARD_STYLE_LS_KEY,
		CARD_TABS_LS_KEY: t.CARD_TABS_LS_KEY,
		DEFAULT_TEMPLATE: t.DEFAULT_TEMPLATE,
		elementOrder: t.elementOrder,
		DEFAULT_BODY_ORDER: t.DEFAULT_BODY_ORDER,
		generateDeck: vi.fn(async () => {}),
		generateDeckBlob: vi.fn(async () => new Blob(['apkg'])),
		initJieba: vi.fn(async () => {}),
		loadDict: vi.fn(() => {}),
		loadHskWordsDict: vi.fn(async () => new Set<string>()),
		lookupWord: vi.fn(async (w: string) => ({
			Simplified: w, Traditional: w, Pinyin: 'pin', Zhuyin: 'zhu',
			Definitions: 'def', Syllable: 'syl', SimpleMeaning: 'mean',
			commonMeaning: 'mean', pos: ['n'], dominantPos: 'n', classifiers: [],
			level: null, rank: null, readings: [], breakdown: []
		})),
		playWordAudio: vi.fn(async () => true),
		setupSql: vi.fn(async () => ({})),
		cutParagraph: vi.fn(() => []),
		wordsByLevel: vi.fn(async () => []),
		getSmartSentences: vi.fn(async () => []),
		renderCardHtml: vi.fn(() => '<!DOCTYPE html><html><body class="card"></body></html>')
	};
});

vi.mock('hanzi-writer', () => ({
	default: { create: () => ({ loopCharacterAnimation() {}, hideCharacter() {} }) }
}));

const { sendPackage, ankiCall } = vi.hoisted(() => ({
	sendPackage: vi.fn(async (..._args: unknown[]) => ({ added: 2 })),
	ankiCall: vi.fn(async (action: string) => {
		// A first send: Anki has no note type for this deck yet.
		if (action === 'findModelsById') throw new Error('model was not found: 1');
		if (action === 'findNotes') return [];
		return ['Default', 'Boya', 'Boya::Book 1'] as unknown;
	})
}));
vi.mock('$lib/anki/sendDeck', () => ({
	sendPackage,
	SEND_STAGE_TEXT: {},
	holdingDeckName: () => '_xhz-incoming-1',
	sendableDecks: async (client: { call: (a: string) => Promise<string[]> }) => ({ decks: await client.call('deckNames'), filtered: [] })
}));
vi.mock('$lib/anki/ankiStatus.svelte', () => ({
	anki: { status: 'idle' },
	ankiClient: () => ({ call: ankiCall }),
	checkAnki: vi.fn(async () => 'ready'),
	probeAnki: vi.fn(),
	ANKI_STATUS_TEXT: { checking: 'Looking for Anki…', unreachable: 'Anki not found.' }
}));

import Page from '../routes/create/+page.svelte';
import * as deck from '$lib/deck';
import { PENDING_WORDS_KEY } from '$lib/hskHandoff';
import { DRAFT_KEY, LISTS_KEY, type DeckSettings } from '$lib/myWords';
import { DEFAULT_TEMPLATE } from '$lib/deckTemplate';

const handOff = (extra: Record<string, unknown> = {}) =>
	sessionStorage.setItem(
		PENDING_WORDS_KEY,
		JSON.stringify({ label: 'New HSK (2025) · HSK 3', words: ['会', '发展'], options: { audio: false, examples: false }, ...extra })
	);
const savedDecks = () => JSON.parse(localStorage.getItem(LISTS_KEY) ?? '[]');
const settings: DeckSettings = {
	includeAudio: false,
	tabs: ['Reading'],
	tabContent: { Reading: { front: ['frontSimplified'], back: ['backPinyin'], additional: [], elementStyles: {} } },
	order: ['Simplified', 'Pinyin'],
	template: { ...DEFAULT_TEMPLATE }
};

beforeEach(() => {
	localStorage.clear();
	sessionStorage.clear();
	vi.mocked(deck.generateDeck).mockClear();
	sendPackage.mockClear();
});

describe('Create page — hand-off next steps', () => {
	it('without a next step it stays on the words', async () => {
		handOff();
		render(Page);
		expect(await screen.findByRole('heading', { name: '2 words' })).toBeInTheDocument();
		expect(screen.getByRole('region', { name: 'Words' })).not.toHaveClass('hidden');
	});

	it('“export” lands on Export once the words are in', async () => {
		handOff({ then: 'export' });
		render(Page);
		expect(await screen.findByRole('region', { name: 'Export' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Download .apkg/ })).toBeInTheDocument();
		expect((screen.getByLabelText('Deck name') as HTMLInputElement).value).toMatch(/^HSK 3 — /);
		expect(sendPackage).not.toHaveBeenCalled();
	});

	it('“send” asks where the deck goes, then sends and keeps it in My words', async () => {
		handOff({ then: 'send' });
		const user = userEvent.setup();
		render(Page);
		const dialog = await screen.findByRole('dialog', { name: 'Send to Anki' });
		// The page's name is offered as a new deck; Anki's own decks are one tap away.
		expect(((await within(dialog).findByLabelText('New deck name')) as HTMLInputElement).value).toMatch(/^HSK 3 — /);
		await user.click(within(dialog).getByRole('button', { name: 'Existing deck' }));
		expect(within(dialog).getByRole('radio', { name: 'Boya' })).toBeInTheDocument();
		await user.click(within(dialog).getByRole('radio', { name: /Book 1/ }));
		expect(within(dialog).getByText(/New words go into “Boya › Book 1”/)).toBeInTheDocument();
		expect(within(dialog).getByRole('note')).toHaveTextContent(/May overwrite/);
		expect(sendPackage).not.toHaveBeenCalled();
		await user.click(within(dialog).getByRole('button', { name: 'Confirm and send' }));

		await waitFor(() => expect(sendPackage).toHaveBeenCalled());
		const name = (screen.getByLabelText('Deck name') as HTMLInputElement).value;
		expect(name).toBe('Boya::Book 1');
		// Built into a holding deck, moved into the chosen one, on that deck's own note type.
		expect(sendPackage.mock.calls[0][2]).toMatchObject({ showDeck: name, moveTo: { from: '_xhz-incoming-1', to: name } });
		const { deckNoteTypeId } = await import('$lib/deckTemplate');
		expect(sendPackage.mock.calls[0][2]).toMatchObject({ noteType: deckNoteTypeId(name) });
		expect(await screen.findByText(/2 words added to “Boya › Book 1”/)).toBeInTheDocument();
		await waitFor(() => expect(savedDecks()).toHaveLength(1));
		expect(savedDecks()[0]).toMatchObject({ name, words: ['会', '发展'], source: 'New HSK (2025) · HSK 3' });
	});

	it('an old “Ask every time: off” setting still opens the check; nothing is sent before the confirm', async () => {
		localStorage.setItem('xhz.anki.send', JSON.stringify({ ask: false, openAfter: false }));
		handOff({ then: 'send', deckName: 'Mine' });
		const user = userEvent.setup();
		render(Page);
		const dialog = await screen.findByRole('dialog', { name: 'Send to Anki' });
		await within(dialog).findByLabelText('New deck name');
		expect(sendPackage).not.toHaveBeenCalled();
		await user.click(within(dialog).getByRole('button', { name: 'Create and send' }));
		await waitFor(() => expect(sendPackage).toHaveBeenCalled());
		expect(sendPackage.mock.calls[0][2]).toMatchObject({ showDeck: undefined });
		await waitFor(() => expect(savedDecks()[0]?.name).toBe('Mine'));
	});

	it('a reopened deck keeps its name and its card', async () => {
		handOff({ then: 'export', deckName: 'Old deck', settings });
		render(Page);
		await screen.findByRole('region', { name: 'Export' });
		expect((screen.getByLabelText('Deck name') as HTMLInputElement).value).toBe('Old deck');
		const exp = within(screen.getByRole('region', { name: 'Export' }));
		expect(exp.getByText('2 words')).toBeInTheDocument();
		expect(exp.getByText('1 card type')).toBeInTheDocument();
	});
});

describe('Create page — language of the meanings', () => {
	const files: Record<string, object> = {
		'/data/meanings/fr.json': { 会: 'savoir (faire)' },
		'/data/text/fr.json': { Noun: 'Nom' }
	};
	const serve = (ok: boolean) =>
		vi.stubGlobal('fetch', async (url: string) => (ok && files[url] ? { ok, json: async () => files[url] } : { ok: false, status: 404 }));
	const built = () => vi.mocked(deck.generateDeck).mock.calls[0][0].words;
	const french = (show: string) => ({ ...settings, meaning: { language: 'fr', show } });
	const download = async () => {
		const user = userEvent.setup();
		await screen.findByRole('region', { name: 'Export' });
		await user.click(screen.getByRole('button', { name: /Download .apkg/ }));
	};
	afterEach(() => vi.unstubAllGlobals());

	it('says so and builds nothing when the language does not load', async () => {
		serve(false);
		handOff({ then: 'export', deckName: 'Mine', settings: french('own') });
		render(Page);
		await download();
		expect(await screen.findByRole('alert')).toHaveTextContent('Français did not load');
		expect(deck.generateDeck).not.toHaveBeenCalled();
		expect(savedDecks()).toHaveLength(0);
	});

	it('builds English until another language is chosen', async () => {
		handOff({ then: 'export' });
		render(Page);
		await download();
		await waitFor(() => expect(savedDecks()).toHaveLength(1));
		expect(built().every((w) => !w.own)).toBe(true);
	});

	it('puts the chosen language on the words and keeps it with the deck', async () => {
		serve(true);
		const user = userEvent.setup();
		handOff();
		render(Page);
		await screen.findByRole('heading', { name: '2 words' });
		await user.click(screen.getByRole('button', { name: /Card style$/ }));
		await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'fr');
		expect(screen.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
		await user.click(screen.getByRole('button', { name: 'Français' }));
		expect(await screen.findByText(/1 word has no translation and stays in English/)).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: /Export$/ }));
		expect(screen.getByText('Français')).toBeInTheDocument();
		await download();
		await waitFor(() => expect(savedDecks()).toHaveLength(1));
		expect(built().map((w) => w.own?.simple)).toEqual(['savoir (faire)', undefined]);
		expect(savedDecks()[0].settings.meaning).toEqual({ language: 'fr', show: 'own' });
	});

	it('a deck from before there was a choice is reopened in English', async () => {
		handOff({ then: 'export', deckName: 'Old deck', settings });
		render(Page);
		await download();
		await waitFor(() => expect(savedDecks()).toHaveLength(1));
		expect(savedDecks()[0].settings.meaning).toEqual({ language: 'en', show: 'en' });
	});
});

describe('Create page — My words', () => {
	it('a download saves the deck and clears the draft', async () => {
		const user = userEvent.setup();
		render(Page);
		await user.type(screen.getByPlaceholderText('Type words, e.g. 你好 谢谢 学习'), '中国');
		await user.click(screen.getByRole('button', { name: 'Add' }));
		await waitFor(() => expect(JSON.parse(localStorage.getItem(DRAFT_KEY)!).words).toEqual(['中国']));

		await user.click(screen.getByRole('button', { name: /Export$/ }));
		await user.click(screen.getByRole('button', { name: /Download .apkg/ }));
		await waitFor(() => expect(savedDecks()).toHaveLength(1));
		expect(savedDecks()[0].words).toEqual(['中国']);
		expect(savedDecks()[0].settings.tabs).toEqual(['Card 1']);
		expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
		expect(screen.getByRole('link', { name: 'Saved in My words' })).toHaveAttribute('href', '/words');
	});

	it('picks up the unfinished list, and Start over drops it', async () => {
		localStorage.setItem(DRAFT_KEY, JSON.stringify({ words: ['爱', '八'], deckName: 'Half done', savedAt: 1 }));
		const user = userEvent.setup();
		render(Page);
		expect(await screen.findByText('八')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Start over' }));
		// Asks first; Cancel keeps the list.
		await user.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(screen.getByText('八')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Start over' }));
		await user.click(screen.getByRole('button', { name: 'Clear all' }));
		expect(screen.getByText('No words yet.')).toBeInTheDocument();
		expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
		// The add panel starts fresh too: no "From your unfinished list", no 100% bar.
		expect(screen.queryByText('your unfinished list')).toBeNull();
		expect(screen.queryByText(/Added \d+ words/)).toBeNull();
	});

	it('Start over is there for words added on this visit too', async () => {
		const user = userEvent.setup();
		render(Page);
		await user.type(screen.getByRole('textbox'), '爱 八');
		await user.click(screen.getByRole('button', { name: /^Add/ }));
		expect(await screen.findByText('八')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Start over' }));
		await user.click(screen.getByRole('button', { name: 'Clear all' }));
		expect(screen.getByText('No words yet.')).toBeInTheDocument();
	});

	it('an unfinished list about to be replaced by a hand-off is kept as a deck', async () => {
		localStorage.setItem(DRAFT_KEY, JSON.stringify({ words: ['爱'], deckName: 'Half done', savedAt: 1 }));
		handOff();
		render(Page);
		expect(await screen.findByRole('heading', { name: '2 words' })).toBeInTheDocument();
		expect(savedDecks()).toEqual([expect.objectContaining({ name: 'Half done', words: ['爱'] })]);
		expect(screen.queryByText('爱')).toBeNull();
	});
});
