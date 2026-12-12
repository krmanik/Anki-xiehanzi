/**
 * Tells a looping animation when it is worth running: the tab is showing and
 * the element is at least partly on screen. Calls `onChange` only when that
 * changes. Returns a function that stops watching.
 */
export function watchOnScreen(el: Element, onChange: (active: boolean) => void): () => void {
	let inView = true;
	let tabShown = !document.hidden;
	let active = inView && tabShown;

	const update = () => {
		const next = inView && tabShown;
		if (next === active) return;
		active = next;
		onChange(active);
	};

	const onVisibility = () => {
		tabShown = !document.hidden;
		update();
	};
	document.addEventListener('visibilitychange', onVisibility);

	let io: IntersectionObserver | undefined;
	if (typeof IntersectionObserver !== 'undefined') {
		io = new IntersectionObserver((entries) => {
			for (const e of entries) inView = e.isIntersecting;
			update();
		});
		io.observe(el);
	}
	if (!active) onChange(false);

	return () => {
		document.removeEventListener('visibilitychange', onVisibility);
		io?.disconnect();
	};
}
