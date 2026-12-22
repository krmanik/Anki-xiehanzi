import { describe, expect, it } from 'vitest';
import { parsePrefs } from './prefs.svelte';

describe('parsePrefs', () => {
	it('starts with pages, pinyin on new words, and the site theme', () =>
		expect(parsePrefs(null)).toMatchObject({ layout: 'pages', pinyin: 'new', theme: null, font: 'sans', pdf: null, zoom: 1, known: null }));
	it('reads an older save, where pinyin was on or off', () => {
		expect(parsePrefs({ pinyin: true, colorize: false }).pinyin).toBe('all');
		expect(parsePrefs({ pinyin: false }).pinyin).toBe('off');
		expect(parsePrefs({ colorize: false }).colorize).toBe(false);
	});
	it('drops values it does not know', () =>
		expect(parsePrefs({ theme: 'pink', zoom: 90, known: 12, words: 'x', layout: 1, dockWords: 'yes' })).toMatchObject({ theme: null, zoom: 1, known: null, words: [], layout: 'pages', dockWords: false }));
	it('keeps what was chosen', () => {
		const p = { theme: 'paper', font: 'kai', layout: 'scroll', zoom: 1.4, known: 3, words: ['好'], pdf: 'text', dockContents: true };
		expect(parsePrefs(p)).toMatchObject(p);
	});
});
