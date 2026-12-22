import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { browserBars, paintBars } from './browserBars';

const meta = () => document.querySelector('meta[name="theme-color"]')!.getAttribute('content');
const strips = (node: HTMLElement) => [...node.children].map((e) => (e as HTMLElement).style.backgroundColor);

describe('browserBars', () => {
	beforeEach(() => {
		document.head.innerHTML = '<meta name="theme-color" content="#000">';
		document.documentElement.style.cssText = '--xhz-ground: #f5f5f5; --xhz-surface: #ffffff';
	});
	afterEach(() => {
		document.documentElement.style.cssText = document.body.style.cssText = '';
	});

	it('takes the room on top, and gives the bars back when it closes', () => {
		const room = document.createElement('div');
		const a = browserBars(room, { top: 'surface', bottom: 'surface' });
		expect(meta()).toBe('#ffffff');
		expect(document.body.style.backgroundColor).toBe('var(--xhz-surface)');
		const b = browserBars(document.createElement('div'), { top: 'ground', bottom: 'ground' });
		expect(meta()).toBe('#f5f5f5');
		b.destroy();
		expect(meta()).toBe('#ffffff');
		a.destroy();
		expect(meta()).toBe('#f5f5f5');
		expect(document.body.style.backgroundColor).toBe('');
	});

	it('follows the theme, with new strips each time: Safari does not look at old ones again', () => {
		const room = document.createElement('div');
		const { update, destroy } = browserBars(room, { top: 'surface', bottom: 'surface' });
		const before = [...room.children];
		document.documentElement.style.setProperty('--xhz-surface', '#1f1f1f');
		paintBars();
		expect(meta()).toBe('#1f1f1f');
		expect(room.children).toHaveLength(2);
		expect(before.some((e) => room.contains(e))).toBe(false);
		update({ top: 'surface', bottom: 'ground' });
		expect(strips(room)).toEqual(['var(--xhz-surface)', 'var(--xhz-ground)']);
		destroy();
	});
});
