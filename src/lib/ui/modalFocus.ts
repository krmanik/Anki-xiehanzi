/**
 * A Svelte action for a modal: moves focus into it on open, keeps Tab inside
 * it, and gives focus back to whatever had it when the modal closes.
 */

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function modalFocus(node: HTMLElement) {
	const before = document.activeElement as HTMLElement | null;
	if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
	// The modal itself takes focus: keys work at once and a screen reader lands in it.
	queueMicrotask(() => node.focus({ preventScroll: true }));

	function onkey(e: KeyboardEvent) {
		if (e.key !== 'Tab') return;
		const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
		if (!items.length) return;
		const first = items[0];
		const last = items[items.length - 1];
		if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}
	node.addEventListener('keydown', onkey);
	return {
		destroy() {
			node.removeEventListener('keydown', onkey);
			before?.focus?.({ preventScroll: true });
		}
	};
}
