import { afterEach, describe, expect, it } from 'vitest';
import { squeezeToFit } from './squeezeToFit';

const rect = (left: number, right: number) => ({ left, right }) as DOMRect;

/** A 100 px row whose only child ends at `ends[step]` px. */
function row(ends: number[], rtl = false) {
	const el = document.createElement('div');
	const child = document.createElement('a');
	el.append(child);
	if (rtl) el.style.direction = 'rtl';
	el.style.paddingLeft = el.style.paddingRight = '10px';
	el.getBoundingClientRect = () => rect(0, 100);
	child.getBoundingClientRect = () => {
		const end = ends[Number(el.dataset.squeeze ?? 0)];
		return rtl ? rect(100 - end, 90) : rect(10, end);
	};
	document.body.append(el);
	return el;
}

afterEach(() => document.body.replaceChildren());

describe('squeezeToFit', () => {
	it('leaves a row that fits alone', () => {
		const el = row([90]);
		squeezeToFit(2)(el);
		expect(el.dataset.squeeze).toBeUndefined();
	});
	it('stops at the first step that fits', () => {
		const el = row([130, 88, 60]);
		squeezeToFit(2)(el);
		expect(el.dataset.squeeze).toBe('1');
	});
	it('counts the padding, and takes the last step when nothing fits', () => {
		const el = row([95, 93, 91]);
		squeezeToFit(2)(el);
		expect(el.dataset.squeeze).toBe('2');
	});
	it('looks at the left edge in a right-to-left language', () => {
		const el = row([130, 80], true);
		squeezeToFit(1)(el);
		expect(el.dataset.squeeze).toBe('1');
	});
	it('lets go again once the labels are short', () => {
		const ends = [130, 80];
		const el = row(ends);
		squeezeToFit(1)(el);
		ends[0] = 70;
		squeezeToFit(1)(el);
		expect(el.dataset.squeeze).toBeUndefined();
	});
});
