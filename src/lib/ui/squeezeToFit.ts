/**
 * One row of labels has to hold nineteen languages, and "Sign in" is "Se
 * connecter" in one of them. This tightens a row step by step until its
 * children fit: it sets `data-squeeze="1"`, then "2" … on the element, and the
 * row's classes say what each step gives up (`group-data-[squeeze=2]/bar:hidden`).
 * A row that fits carries no attribute, so it looks as it was designed.
 *
 * Use as `{@attach squeezeToFit(2, texts.language)}`. Everything after the
 * number of steps only makes it measure again: pass what the labels depend on.
 */
export function squeezeToFit(steps: number, ..._when: unknown[]) {
	return (row: HTMLElement) => {
		const fit = () => {
			delete row.dataset.squeeze;
			for (let step = 1; step <= steps && overflows(row); step++) row.dataset.squeeze = String(step);
		};
		fit();
		if (typeof ResizeObserver === 'undefined') return;
		// The row for a turned phone, its children for a font that arrives late.
		const watch = new ResizeObserver(fit);
		watch.observe(row);
		for (const child of row.children) watch.observe(child);
		return () => watch.disconnect();
	};
}

/** Does the last child run past the row's inner edge, on the side its text runs to? */
function overflows(row: HTMLElement): boolean {
	const last = row.lastElementChild;
	if (!last) return false;
	const style = getComputedStyle(row);
	const box = row.getBoundingClientRect();
	const end = last.getBoundingClientRect();
	const past =
		style.direction === 'rtl'
			? box.left + (parseFloat(style.paddingLeft) || 0) - end.left
			: end.right - box.right + (parseFloat(style.paddingRight) || 0);
	return past > 0.5;
}
