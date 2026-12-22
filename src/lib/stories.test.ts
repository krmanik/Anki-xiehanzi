import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { knownShare, minutes, nextStory, parseProgress, type Library, type Story, type StoryCard } from './stories';

const read = <T>(f: string): T => JSON.parse(readFileSync(`static/data/stories/${f}`, 'utf8'));
const { hero, stories } = read<Library>('index.json');

describe('the library', () => {
	it('holds both shelves, easiest first', () => {
		expect(stories.filter((s) => s.kind === 'picture')).toHaveLength(29);
		expect(stories.filter((s) => s.kind === 'classic')).toHaveLength(10);
		expect(stories.map((s) => s.level)).toEqual(stories.map((s) => s.level).sort());
		expect(hero.licence).toBe('CC0');
	});
	it.each(stories.map((s) => [s.title, s] as const))('%s: credited, licensed for this site, complete', (_, s) => {
		const { credit, pages, lines } = read<Story>(`${s.id}.json`);
		expect(credit.author).toBeTruthy();
		expect(credit.source.url).toMatch(/^https:/);
		if (s.kind === 'picture') {
			expect(credit.licence.url).toMatch(/creativecommons\.org\/licenses\/by\/\d/);
			expect([credit.illustrator, credit.translator, credit.reader].every(Boolean)).toBe(true);
			for (const p of pages!) {
				expect(p.t && p.en).toBeTruthy();
				for (const ext of ['webp', 'mp3']) expect(existsSync(`static/data/stories/${s.id}/${p.n}.${ext}`)).toBe(true);
			}
		} else {
			expect(credit.licence.name).toBe('Public domain');
			expect(credit.cover!.licence).toBe('CC0');
			expect(existsSync(`static/data/stories/${s.id}.webp`)).toBe(true);
			// The site's own notes must not be in the text.
			expect(lines!.join('')).not.toMatch(/Unicode|公有领域|维基|姊妹计划|\d{4}年\d+月/);
		}
	});
});

const card = (id: string, kind: StoryCard['kind'] = 'picture'): StoryCard => ({ id, kind, title: id, en: id, author: '', level: 1, words: [] });

it('counts known words by how often they come', () => {
	expect(knownShare([['我', 3, 1], ['鳄鱼', 1, 7]], (_, l) => l <= 1)).toBe(75);
	expect(knownShare([], () => true)).toBe(0);
});
it('gives at least a minute', () => {
	expect(minutes({ seconds: 20 })).toBe(1);
	expect(minutes({ chars: 1200 })).toBe(10);
});
it('offers the one begun last, then the first unread, never the one just read', () => {
	const all = [card('x', 'classic'), card('a'), card('b'), card('c')];
	expect(nextStory(all, {})!.id).toBe('a');
	expect(nextStory(all, { a: { page: 2, at: 1 }, c: { page: 1, at: 5 } })!.id).toBe('c');
	expect(nextStory(all, { a: { page: 2, at: 1, done: true } }, 'a')!.id).toBe('b');
	expect(nextStory(all, {}, 'b')!.id).toBe('c');
});
it('drops marks it cannot read', () => {
	expect(parseProgress({ a: { page: 3, at: 9, done: true }, b: { page: -1 }, c: null })).toEqual({ a: { page: 3, at: 9, done: true } });
	expect(parseProgress('x')).toEqual({});
});
