import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { TestPaper } from '$lib/learn/hskTest';

const addWord = vi.fn();
vi.mock('$lib/learn/sfx.svelte', () => ({ sfx: { play: vi.fn() } }));
vi.mock('$lib/learn/store.svelte', () => ({
	path: { word: (s: string) => (s === '爸爸' ? { s, y: 'bàba', p: 'ba4 ba5', m: 'dad', level: '1' } : undefined) },
	progress: { addWord: (s: string) => addWord(s), data: { cards: {} } }
}));

const { default: TestRunner } = await import('./TestRunner.svelte');
const { hskTests } = await import('$lib/learn/hskTestStore.svelte');
const paper: TestPaper = JSON.parse(readFileSync('static/data/tests/hsk1-sample/paper.json', 'utf8'));
const key = Object.fromEntries(paper.parts.flatMap((p) => p.questions).map((q) => [q.n, q.answer]));

/** A recording that only moves when the test says so. */
class FakeAudio {
	static last: FakeAudio;
	currentTime = 0;
	playbackRate = 1;
	paused = true;
	ontimeupdate: (() => void) | null = null;
	onpause: (() => void) | null = null;
	onplaying: (() => void) | null = null;
	constructor() {
		FakeAudio.last = this;
	}
	play() {
		this.paused = false;
		this.onplaying?.();
		return Promise.resolve();
	}
	pause() {
		if (this.paused) return;
		this.paused = true;
		this.onpause?.();
	}
	removeAttribute() {}
	at(t: number) {
		this.currentTime = t;
		this.ontimeupdate?.();
	}
}
vi.stubGlobal('Audio', FakeAudio);
Element.prototype.scrollTo = (() => {}) as never;

const show = (mode: 'exam' | 'test', only?: number[]) => {
	const onclose = vi.fn();
	const onretry = vi.fn();
	const r = render(TestRunner, { props: { paper, mode, only, onclose, onretry } });
	return { ...r, onclose, onretry };
};
const btn = (name: RegExp | string) => screen.getByRole('button', { name });
const question = (n: number) => within(screen.getByRole('region', { name: `Question ${n}` }));

beforeEach(() => {
	hskTests.data = { results: {}, open: {} };
	addWord.mockClear();
});

describe('exam mode', () => {
	it('plays once, turns the page with the recording and gives no answers away', async () => {
		const user = userEvent.setup();
		show('exam');
		await user.click(btn('Start'));
		expect(FakeAudio.last.currentTime).toBe(28);
		await user.click(question(1).getByRole('button', { name: /^A/ }));
		expect(question(1).getByRole('button', { name: /^A/ }).className).not.toContain('ring-err');
		expect(btn('Reading')).toHaveProperty('disabled', true);
		FakeAudio.last.at(paper.parts[1].questions[0].at![0] + 0.5);
		expect(await screen.findByText('Listening · 6–10')).toBeTruthy();
	});

	it('gives the checking time after the recording, then closes listening for good', async () => {
		const user = userEvent.setup();
		show('exam');
		await user.click(btn('Start'));
		FakeAudio.last.at(774.5);
		expect((await screen.findByRole('timer')).textContent).toContain('3:00');
		expect(FakeAudio.last.paused).toBe(true);
		await user.click(btn('Reading'));
		expect(screen.getByText('20 questions are not answered yet.')).toBeTruthy();
		await user.click(btn('Go to: Reading'));
		expect(screen.getByRole('timer').textContent).toMatch(/20:00|19:59/);
		expect(screen.queryByRole('region', { name: 'Question 1' })).toBeNull();
		await user.click(btn('Hand in'));
		await user.click(btn('Hand in'));
		expect(screen.getByText('of 40')).toBeTruthy();
		expect(hskTests.result(paper.id, 'exam')?.last.right).toBe(0);
	});

	it('waits when something pauses the recording, and comes back where it was left', async () => {
		const user = userEvent.setup();
		const first = show('exam');
		await user.click(btn('Start'));
		await user.click(question(1).getByRole('button', { name: /^C/ }));
		FakeAudio.last.at(60);
		FakeAudio.last.pause();
		expect(await screen.findByText('The recording stopped.')).toBeTruthy();
		first.unmount();
		show('exam');
		await user.click(btn('Continue'));
		expect(FakeAudio.last.currentTime).toBe(60);
		expect(question(1).getByRole('button', { name: /^C/ }).getAttribute('aria-pressed')).toBe('true');
	});
});

describe('test mode', () => {
	it('checks at once, replays one question and scores a full run', async () => {
		const user = userEvent.setup();
		show('test');
		await user.click(btn('Start'));
		const [from, to] = paper.parts[0].questions[0].at!;
		expect(FakeAudio.last.currentTime).toBe(from);
		FakeAudio.last.at(to + 0.1);
		expect(FakeAudio.last.paused).toBe(true);
		await user.keyboard('a');
		expect(screen.getByText('The answer is C')).toBeTruthy();
		for (let n = 2; n <= 40; n++) {
			await user.keyboard('{Enter}');
			await user.keyboard(key[n].toLowerCase());
			expect(screen.getByText('Right'), `question ${n}`).toBeTruthy();
		}
		await user.keyboard('{Enter}');
		expect(screen.getByText('39')).toBeTruthy();
		expect(hskTests.result(paper.id, 'test')?.best).toMatchObject({ right: 39, total: 40 });
		expect(hskTests.attempt(paper.id, 'test')).toBeUndefined();
	}, 30000);

	it('a retry of missed questions asks only those and leaves the best score alone', async () => {
		const user = userEvent.setup();
		const { onretry } = show('test', [21, 36]);
		await user.click(btn('Start'));
		expect(screen.getByText('1/2')).toBeTruthy();
		await user.click(btn('Skip'));
		await user.click(btn('Results'));
		expect(hskTests.result(paper.id, 'test')).toBeUndefined();
		await user.click(btn('Retry 2 missed'));
		expect(onretry).toHaveBeenCalledWith([21, 36]);
	});
});
