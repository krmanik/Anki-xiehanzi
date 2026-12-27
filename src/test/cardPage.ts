/**
 * A card's page in jsdom: its template with the fields filled in, its scripts run
 * the way Anki runs them. The menu is plain text in a template, so nothing else
 * typechecks or exercises it.
 */

/** In-memory anki-persistence stand-in, shared by both sides like Anki's is. */
export function installPersistence(store: Record<string, string> = {}) {
	(window as never as Record<string, unknown>).Persistence = {
		isAvailable: () => true,
		getItem: (k: string) => (k in store ? store[k] : null),
		setItem: (k: string, v: unknown) => {
			store[k] = String(v);
		},
		removeItem: (k: string) => {
			delete store[k];
		}
	};
	return store;
}

/** The dictionary card ships the per-reading markup the scripts reach into. */
const PLAIN_NOTE = {
	Definitions:
		'<div class="reading"><span id="char-sim-id">在</span><span id="char-trad-id">在</span><span class="pinyin">zài</span><span class="zhuyin">ㄗㄞˋ</span></div>'
};

/**
 * Mount a template into jsdom and run its inline scripts. The hanzi-writer script
 * (external src) never loads here, so writer drawing is skipped — the sidebar half
 * of the template, which is what we assert on, runs fully.
 */
export function mount(html: string, bodyClass = 'card', note: Record<string, string> = PLAIN_NOTE) {
	const filled = html.replace(/\{\{([^}]+)\}\}/g, (_m, name: string) => note[name] ?? '在');
	// The real engine ships as bundled media; the sidebar only needs it to exist.
	(window as never as Record<string, unknown>).HanziWriter = {
		create: () => ({
			quiz() {},
			showOutline() {},
			hideOutline() {},
			showCharacter() {},
			hideCharacter() {},
			animateCharacter() {}
		})
	};
	document.body.className = bodyClass;
	document.body.innerHTML = filled;
	for (const s of Array.from(document.body.querySelectorAll('script'))) {
		if (s.src || !s.textContent) continue;
		try {
			// window.eval so the template's `var`/`function` land in the page scope,
			// exactly like Anki running the card.
			window.eval(s.textContent);
		} catch (e) {
			// The writer reads media jsdom does not load. Anything else is a broken card.
			if (!/HanziWriter|HANZI_DATA|_hanzi-writer/.test(s.textContent)) throw e;
		}
	}
}

/** A question as desktop Anki shows it: the body's class is set after the scripts, then the hooks run. */
export function mountQuestion(html: string, bodyClass?: string, note?: Record<string, string>) {
	const hooks: (() => void)[] = [];
	(window as never as Record<string, unknown>).onUpdateHook = hooks;
	mount(html, bodyClass, note);
	document.body.className = 'card card1';
	hooks.forEach((f) => f());
	delete (window as never as Record<string, unknown>).onUpdateHook;
}
