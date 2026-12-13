import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { LearnWord } from '$lib/learn/types';

const answer = vi.fn((word: string) => ({ word, card: undefined, day: '2026-12-13', started: undefined, hist: undefined }));
const undo = vi.fn();
vi.mock('$lib/hskAudio', () => ({ playHskWord: vi.fn() }));
vi.mock('$lib/dict/audio', () => ({ speak: vi.fn() }));
vi.mock('$lib/learn/examples.svelte', () => ({ examples: { ensure: async () => {}, of: () => [] } }));
vi.mock('$lib/learn/session.svelte', () => ({ endSession: vi.fn() }));
vi.mock('$lib/learn/store.svelte', () => ({ progress: { answer: (...a: unknown[]) => answer(...(a as [string])), undo: (...a: unknown[]) => undo(...a), recordCheck: vi.fn(), data: { cards: {}, prefs: { tones: true } } } }));

const { default: Session } = await import('./Session.svelte');

// Stored pinyin is decomposed, as it shipped: the bug was a right pick judged wrong.
const ta: LearnWord = { s: '她', y: 'tā', p: 'ta1', m: 'she; her', level: '1' };
const hao: LearnWord = { s: '好', y: 'hǎo', p: 'hao3', m: 'good', level: '1' };
const spec = (mode: 'tones' | 'meaning' | 'listen' | 'learn', words = [ta, hao]) => ({
	mode,
	words,
	pool: [ta, hao, { s: '他', y: 'tā', p: 'ta1', m: 'he; him', level: '1' }, { s: '人', y: 'rén', p: 'ren2', m: 'person', level: '1' }],
	label: 'Test'
});
const option = (text: string) => screen.getAllByRole('button').find((b) => b.textContent?.includes(text) && !b.textContent.includes('Continue'))!;

describe('Session choice questions', () => {
	beforeEach(() => answer.mockClear());

	it('tones: the right reading counts as right and waits for Continue', async () => {
		const user = userEvent.setup();
		render(Session, { props: { spec: spec('tones') } });
		await user.click(option('tā'));
		expect(answer).toHaveBeenLastCalledWith('她', 'good');
		expect(screen.getByText('Right')).toBeTruthy();
		expect(screen.getByText('1/2')).toBeTruthy();
		await user.click(screen.getByRole('button', { name: /Continue/ }));
		expect(screen.getByText('2/2')).toBeTruthy();
	});

	it('tones: a wrong reading counts as missed and shows the right one', async () => {
		const user = userEvent.setup();
		render(Session, { props: { spec: spec('tones') } });
		await user.click(option('tà'));
		expect(answer).toHaveBeenLastCalledWith('她', 'again');
		expect(screen.getByText('Not quite')).toBeTruthy();
		expect(option('tā').className).toContain('ring-ok');
		expect(option('tà').className).toContain('bg-err-soft');
	});

	it('keys: a number picks once, Enter continues, the last Continue shows the score', async () => {
		const user = userEvent.setup();
		render(Session, { props: { spec: spec('meaning') } });
		const right = screen.getAllByRole('button').findIndex((b) => b.textContent?.includes('she; her'));
		const first = screen.getAllByRole('button').findIndex((b) => b.querySelector('kbd')?.textContent === '1');
		await user.keyboard(String(right - first + 1));
		await user.keyboard('2');
		expect(answer).toHaveBeenCalledTimes(1);
		expect(answer).toHaveBeenLastCalledWith('她', 'good');
		await user.keyboard('{Enter}');
		expect(screen.getByText('2/2')).toBeTruthy();
		await user.click(option('person'));
		await user.click(screen.getByRole('button', { name: /See results/ }));
		expect(screen.getByText('Session done')).toBeTruthy();
	});

	it('listening never offers a word that sounds the same', () => {
		render(Session, { props: { spec: spec('listen') } });
		expect(screen.queryByText('他')).toBeNull();
	});
});

describe('Session flashcards', () => {
	it('undo takes back the last rating and shows the card again, revealed', async () => {
		const user = userEvent.setup();
		render(Session, { props: { spec: spec('learn') } });
		// a new word opens with its answer showing: no Show answer step
		expect(screen.queryByRole('button', { name: /Show answer/ })).toBeNull();
		await user.click(screen.getByRole('button', { name: /Good/ }));
		expect(screen.getByText('2/2')).toBeTruthy();
		await user.click(screen.getByRole('button', { name: /Undo/ }));
		expect(undo).toHaveBeenCalledWith(expect.objectContaining({ word: '她' }));
		expect(screen.getByText('1/2')).toBeTruthy();
		expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull();
		expect(await screen.findByRole('button', { name: /Good/ })).toBeTruthy();
	});
});
