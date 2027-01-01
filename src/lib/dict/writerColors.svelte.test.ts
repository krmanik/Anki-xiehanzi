import { afterEach, describe, expect, it } from 'vitest';
import { CSS_COLOR_JS } from './contants';

const cssVar = new Function(`${CSS_COLOR_JS}\nreturn cssVar;`)() as (name: string, fallback: string) => string;

// What hanzi-writer accepts (`colorStringToVals`); it throws on anything else.
const READABLE = /^(#([0-9a-f]{3}){1,2}|rgba?\(\d+\s*,\s*\d+\s*,\s*\d+(\s*,\s*\d*\.?\d+)?\))$/i;

describe('a color typed into the styling, as the stroke engine gets it', () => {
	afterEach(() => document.body.removeAttribute('style'));
	const read = (value: string) => {
		document.body.style.setProperty('--tone-1', value);
		return cssVar('--tone-1', '#555');
	};

	it('hex goes through as typed', () => {
		expect(read('#F44336')).toBe('#F44336');
		expect(read(' #f43 ')).toBe('#f43');
	});

	it('names, hsl() and hex with opacity become rgb()', () => {
		expect(read('red')).toBe('rgb(255, 0, 0)');
		for (const value of ['red', 'rgb(1 2 3)', 'hsl(120, 100%, 25%)', '#f4433680']) expect(read(value), value).toMatch(READABLE);
	});

	it('a typing mistake falls back instead of stopping the writer', () => {
		for (const value of ['#12', 'f44336', 'notacolor', '']) expect(read(value), value).toBe('#555');
		expect(cssVar('--nothing', '#333')).toBe('#333');
		expect(document.body.querySelector('i')).toBeNull();
	});
});
