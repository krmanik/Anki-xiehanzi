import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import LanguageButton from './LanguageButton.svelte';
import Meaning from '$lib/components/Meaning.svelte';
import { LANGUAGE_KEY, LANGUAGES } from '$lib/meanings';
import { languages } from '$lib/language.svelte';
import { path } from '$lib/learn/store.svelte';

const files: Record<string, unknown> = {
	'/data/text/de.json': { Language: 'Sprache' },
	'/data/meanings/de.json': { 朋友: 'Freund', 长: [['2', 'chang2', 'lang'], ['3', 'zhang3', 'wachsen']] },
	'/data/learn/topics.json': { generated: '', chapters: [{ level: '1', words: 1, topics: [{ name: 'People', icon: 'x', words: [['朋友', 'péng you', 'peng2 you5', 'friend']] }] }] }
};
const asked: string[] = [];
beforeEach(() => {
	asked.length = 0;
	vi.stubGlobal('fetch', async (url: string) => {
		asked.push(url);
		return { ok: url in files, status: url in files ? 200 : 404, json: async () => files[url] };
	});
});
afterEach(async () => {
	await languages.pick(LANGUAGES[0]);
	localStorage.clear();
	vi.unstubAllGlobals();
});
const pick = async (name: string) => {
	await fireEvent.click(screen.getByRole('button', { name: /^(Language|Sprache|Langue): / }));
	await fireEvent.click(screen.getByRole('button', { name }));
};

describe('the language button', () => {
	it('lists every language by its own name and closes on Escape', async () => {
		render(LanguageButton, { props: { buttonClass: '' } });
		const button = screen.getByRole('button', { name: 'Language: English' });
		await fireEvent.click(button);
		for (const l of LANGUAGES) expect(screen.getByText(l.own)).toHaveAttribute('lang', l.code);
		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(screen.queryByText('Deutsch')).toBeNull();
		expect(button).toHaveFocus();
	});

	it('changes the words on the page, remembers the choice, and goes back to English', async () => {
		render(LanguageButton, { props: { buttonClass: '' } });
		render(Meaning, { props: { word: '长', level: '3', pinyin: 'zhang3', english: 'to grow' } });
		render(Meaning, { props: { word: '拔苗助长', english: 'to spoil by haste' } });
		expect(asked).toEqual([]);
		await pick('Deutsch');
		expect(await screen.findByText('wachsen')).toHaveAttribute('lang', 'de');
		expect(screen.getByText('to spoil by haste')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Sprache: Deutsch' })).toBeInTheDocument();
		expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
		await pick('English');
		expect(await screen.findByText('to grow')).toBeInTheDocument();
	});

	it('keeps the words it has when a language does not load, and says so', async () => {
		render(LanguageButton, { props: { buttonClass: '' } });
		render(Meaning, { props: { word: '朋友', english: 'friend' } });
		await pick('Français');
		await waitFor(() => expect(languages.failed).toBe(true));
		expect(screen.getByText('friend')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: /^(Language|Sprache|Langue): / }));
		expect(screen.getByRole('status')).toHaveTextContent('Français did not load');
	});

	it('gives the Learn path in the language too, with the English kept beside it', async () => {
		await path.ensure();
		expect(path.word('朋友')).toMatchObject({ m: 'friend' });
		await languages.pick(LANGUAGES.find((l) => l.code === 'de')!);
		expect(path.word('朋友')).toMatchObject({ m: 'Freund', en: 'friend' });
		expect(path.chapters![0].topics[0].words[0].m).toBe('Freund');
	});
});
