/**
 * Runs the generated card's sidebar scripts in jsdom.
 *
 * The sidebar is plain template-string JS, so nothing else typechecks or exercises
 * it. These tests boot a real card template (fields stubbed) and assert the parts
 * that used to differ per side: the row set, and what the Front/Back switch does.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { buildNoteTemplates, DEFAULT_TEMPLATE, type TabContent } from '$lib/deckTemplate';
import { hskDeckModel } from '$lib/hskDeckLayout';

const FIELDS = [
	'Simplified',
	'Traditional',
	'Pinyin',
	'Zhuyin',
	'PartOfSpeech',
	'SimpleMeaning',
	'Definitions',
	'Breakdown',
	'Radical',
	'HskLevel',
	'Frequency'
];

const card = (
	front: string[],
	back: string[],
	options: Partial<TabContent[string]> = {}
): TabContent => ({
	'Card 1': { front, back, groups: [], ...options } as never
});

function build(front: string[], back: string[], options: Partial<TabContent[string]> = {}) {
	const { tmpls } = buildNoteTemplates({
		fields: FIELDS,
		tabContent: card(front, back, options),
		includeAudio: false,
		template: { font: 'default' } as never
	});
	return tmpls[0];
}

/** In-memory anki-persistence stand-in, shared by both sides like Anki's is. */
function installPersistence(store: Record<string, string> = {}) {
	(window as never as Record<string, unknown>).Persistence = {
		isAvailable: () => true,
		getItem: (k: string) => (k in store ? store[k] : null),
		setItem: (k: string, v: unknown) => {
			store[k] = String(v);
		}
	};
	return store;
}

/**
 * Mount a template into jsdom and run its inline scripts. The hanzi-writer script
 * (external src) never loads here, so writer drawing is skipped — the sidebar half
 * of the template, which is what we assert on, runs fully.
 */
function mount(html: string, bodyClass = 'card') {
	const filled = html.replace(/\{\{([^}]+)\}\}/g, (_m, name: string) =>
		// The dictionary card ships the per-reading markup the scripts reach into.
		name === 'Definitions'
			? '<div class="reading"><span id="char-sim-id">在</span><span id="char-trad-id">在</span><span class="pinyin">zài</span><span class="zhuyin">ㄗㄞˋ</span></div>'
			: '在'
	);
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
		} catch {
			/* writer bits need HanziWriter / bundled media; the sidebar half still ran */
		}
	}
}

/** A question as desktop Anki shows it: the body's class is set after the scripts, then the hooks run. */
function mountQuestion(html: string, bodyClass?: string) {
	const hooks: (() => void)[] = [];
	(window as never as Record<string, unknown>).onUpdateHook = hooks;
	mount(html, bodyClass);
	document.body.className = 'card card1';
	hooks.forEach((f) => f());
	delete (window as never as Record<string, unknown>).onUpdateHook;
}

const rowLabels = () =>
	Array.from(document.querySelectorAll('#sidebar-toggles label')).map((l) => l.textContent?.trim());

const sectionTitles = () =>
	Array.from(document.querySelectorAll('#sidebar-toggles .sidebar-section-title')).map((t) =>
		t.textContent?.trim()
	);

describe('review sidebar — one side, one sidebar', () => {
	beforeEach(() => {
		installPersistence();
		document.body.innerHTML = '';
	});

	it('lists only what its own side shows', () => {
		const t = build(
			['frontSimplified', 'frontwritingComponent', 'frontControlButtons'],
			['backSimplified', 'backPinyin', 'backDefinitions', 'backRadical']
		);
		mount(t.qfmt);
		// Front is the hanzi + the writer: no rows for the back's dictionary card.
		expect(rowLabels()).toContain('Simplified');
		expect(rowLabels()).not.toContain('Radical');
		expect(rowLabels()).not.toContain('Definitions');

		document.body.innerHTML = '';
		mount(t.afmt);
		expect(rowLabels()).toContain('Radical');
		expect(rowLabels()).toContain('Definitions');
	});

	it('has no side picker on either side', () => {
		const t = build(
			['frontSimplified', 'frontwritingComponent', 'frontControlButtons'],
			['backSimplified', 'backDefinitions']
		);
		for (const side of [t.qfmt, t.afmt]) {
			document.body.innerHTML = '';
			mount(side);
			expect(document.getElementById('text-front')).toBeNull();
			expect(document.getElementById('text-back')).toBeNull();
		}
	});

	it('puts the writing controls only on the side holding the writer', () => {
		const t = build(
			['frontSimplified', 'frontwritingComponent', 'frontControlButtons'],
			['backSimplified', 'backDefinitions']
		);
		mount(t.qfmt);
		expect(document.getElementById('practice-select')).not.toBeNull();
		expect(rowLabels()).toContain('Grid');
		expect(rowLabels()).toContain('Grid size');
		expect(sectionTitles()).toContain('Writing');

		document.body.innerHTML = '';
		mount(t.afmt);
		expect(document.getElementById('practice-select')).toBeNull();
		expect(rowLabels()).not.toContain('Grid');
		expect(sectionTitles()).not.toContain('Writing');
	});

	it('non-writer card gets no writing section at all', () => {
		const t = build(
			['frontSimplified', 'frontControlButtons'],
			['backSimplified', 'backDefinitions']
		);
		mount(t.afmt);
		expect(document.getElementById('practice-select')).toBeNull();
		expect(rowLabels()).toEqual(['Simplified', 'Definitions', 'Color hanzi']);
	});
});

describe('review sidebar — per-side preferences', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	it('starts from this side create-page selection', () => {
		installPersistence();
		const t = build(
			['frontSimplified', 'frontPinyin', 'frontwritingComponent', 'frontControlButtons'],
			['backSimplified', 'backDefinitions']
		);
		mount(t.qfmt);
		expect((document.getElementById('text-pinyin') as HTMLInputElement).checked).toBe(true);
		expect(document.getElementById('text-meaning')).toBeNull(); // not a front field
	});

	it('writes preferences under its own side key', () => {
		const store = installPersistence();
		const t = build(
			['frontSimplified', 'frontPinyin', 'frontwritingComponent', 'frontControlButtons'],
			['backSimplified', 'backPinyin', 'backDefinitions']
		);
		mount(t.qfmt);
		const cb = document.getElementById('text-pinyin') as HTMLInputElement;
		cb.checked = false;
		(window as never as { setPrefs: (e: HTMLInputElement) => void }).setPrefs(cb);
		expect(store['fronttext-pinyin']).toBe('false');
		expect(store['backtext-pinyin']).not.toBe('false'); // the back keeps its own
	});

	it('hides a field the side deselected even though it has no row', () => {
		installPersistence();
		// Zhuyin ships (the writer page renders it) but is not selected on the back.
		const t = build(
			['frontSimplified', 'frontwritingComponent'],
			['backSimplified', 'backDefinitions', 'backwritingComponent']
		);
		mount(t.afmt);
		expect(document.getElementById('text-zhuyin')).toBeNull();
		expect((document.getElementById('char_zhuyin') as HTMLElement).style.display).toBe('none');
	});

	it('starts with toneless pinyin on the front and toned pinyin on the back', () => {
		installPersistence();
		const t = build(['frontPinyin'], ['backPinyin'], { frontToneMarks: false });
		mount(t.qfmt.replaceAll('{{Pinyin}}', 'xué xí'));
		expect(document.getElementById('char_pinyin')?.textContent).toBe('xue xi');
		expect(document.body.classList.contains('no-tones')).toBe(true);

		document.body.innerHTML = '';
		mount(t.afmt.replaceAll('{{Pinyin}}', 'xué xí'));
		expect(document.getElementById('char_pinyin')?.textContent).toBe('xué xí');
		expect(document.body.classList.contains('no-tones')).toBe(false);
	});

	const pinyin = (t: string) => {
		mount(t.replaceAll('{{Pinyin}}', 'xué xí'));
		return document.getElementById('char_pinyin')?.textContent;
	};
	const switchTonesOn = () => {
		const sw = document.getElementById('text-tones') as HTMLInputElement;
		sw.checked = true;
		// jsdom does not run the row's inline handler in the page's scope.
		sw.removeAttribute('onchange');
		(window as never as { setPrefs(e: Element): void }).setPrefs(sw);
		sw.dispatchEvent(new Event('change'));
	};

	it.each([
		['with a control bar', ['frontPinyin', 'frontControlButtons']],
		['without one', ['frontPinyin']],
		['with the writer', ['frontPinyin', 'frontwritingComponent']]
	])('stays toneless after a card type that shows the marks, on a front %s', (_name, front) => {
		installPersistence();
		const toned = build(['frontPinyin', 'frontControlButtons'], ['backPinyin']);
		const plain = build(front, ['backPinyin'], { frontToneMarks: false });
		expect(pinyin(toned.qfmt)).toBe('xué xí');
		expect(pinyin(plain.qfmt)).toBe('xue xi');
		expect(pinyin(toned.qfmt)).toBe('xué xí');
	});

	it('stays toneless on the back too, and remembers the switch once it is used', () => {
		installPersistence();
		const toned = build(['frontSimplified'], ['backPinyin']);
		const plain = build(['frontSimplified'], ['backPinyin'], { backToneMarks: false });
		expect(pinyin(toned.afmt)).toBe('xué xí');
		expect(pinyin(plain.afmt)).toBe('xue xi');
		switchTonesOn();
		expect(document.getElementById('char_pinyin')?.textContent).toBe('xué xí');
		expect(pinyin(plain.afmt)).toBe('xué xí');
	});

	it('keeps the hanzi uncoloured beside plain pinyin in desktop Anki', () => {
		installPersistence();
		const plain = build(['frontSimplified', 'frontPinyin', 'frontControlButtons'], ['backPinyin'], { frontToneMarks: false });
		mountQuestion(plain.qfmt);
		expect(document.body.className).toContain('card card1');
		expect(document.body.classList.contains('no-tones')).toBe(true);
		switchTonesOn();
		expect(document.body.classList.contains('no-tones')).toBe(false);
	});

	it('keeps the deck without tone colours on the front in desktop Anki, and off the next deck', () => {
		installPersistence();
		const make = (mono: boolean) =>
			buildNoteTemplates({
				fields: FIELDS,
				tabContent: card(['frontSimplified'], ['backSimplified']),
				includeAudio: false,
				template: { ...DEFAULT_TEMPLATE, mono }
			}).tmpls[0];
		mountQuestion(make(true).qfmt);
		expect(document.body.classList.contains('no-hanzi-color')).toBe(true);
		mountQuestion(make(false).qfmt, 'card card1 no-hanzi-color no-tones');
		expect(document.body.className).toBe('card card1');
	});

	it('leaves the marks alone on a side whose pinyin field was removed', () => {
		installPersistence();
		const t = build(['frontSimplified'], ['backSimplified', 'backDefinitions'], { frontToneMarks: false, backToneMarks: false });
		expect(t).toEqual(build(['frontSimplified'], ['backSimplified', 'backDefinitions']));
	});
});

describe('prebuilt HSK deck — every field can be switched on both sides', () => {
	const [{ qfmt, afmt }] = hskDeckModel().model.tmpls;
	const el = (id: string) => document.getElementById(id) as HTMLInputElement;
	const shown = (id: string) => el(id).style.display !== 'none';
	const flip = (id: string, on: boolean) => {
		el(id).checked = on;
		(window as never as { setPrefs(e: Element): void }).setPrefs(el(id));
	};
	const ask = (how: string) => {
		el('ask-with').value = how;
		(window as never as { setPrefs(e: Element): void }).setPrefs(el('ask-with'));
	};
	const FIELD_ROWS = [
		'Simplified', 'Traditional', 'Pinyin', 'Zhuyin', 'Part of speech', 'Common meaning',
		'Definitions', 'Breakdown', 'Radical', 'HSK level', 'Frequency'
	];
	let store: Record<string, string>;

	beforeEach(() => {
		store = installPersistence();
		document.body.innerHTML = '';
	});

	it('lists every field on the front and on the back', () => {
		for (const side of [qfmt, afmt]) {
			mount(side);
			expect(rowLabels()).toEqual(expect.arrayContaining(FIELD_ROWS));
			expect(el('text-examples')).not.toBeNull();
		}
	});

	it('opens with the hanzi alone, the rest hidden in the markup itself', () => {
		expect(qfmt).toMatch(/<div style="display:none"[^>]*id=.char_pinyin/);
		mount(qfmt);
		expect(shown('char_sim')).toBe(true);
		for (const f of ['trad', 'pinyin', 'zhuyin', 'simple', 'meaning', 'examples'])
			expect(shown(`char_${f}`), f).toBe(false);
	});

	it('asks with the meaning, and names a mix of its own "Custom"', () => {
		mount(qfmt);
		ask('Meaning');
		expect([shown('char_sim'), shown('char_simple')]).toEqual([false, true]);
		flip('text-pinyin', true);
		expect(el('ask-with').value).toBe('Custom');
		ask('Hanzi');
		expect([shown('char_sim'), shown('char_simple'), shown('char_pinyin')]).toEqual([true, false, false]);
	});

	it('remembers each side on its own', () => {
		mount(qfmt);
		ask('Pinyin');
		mount(afmt);
		expect(el('text-sim').checked).toBe(true);
		flip('text-radical', false);
		flip('text-writing', false);
		expect(document.body.classList.contains('no-writing')).toBe(true);
		mount(qfmt);
		expect(el('ask-with').value).toBe('Pinyin');
		expect(shown('char_sim')).toBe(false);
		flip('text-radical', true);
		mount(afmt);
		expect(shown('char_radical')).toBe(false);
		expect(document.body.classList.contains('no-writing')).toBe(true);
	});

	it('can put writing on the front, off at first and loading nothing until then', () => {
		const calls: string[] = [];
		const before = window.fetch;
		window.fetch = ((u: string) => (calls.push(u), new Promise(() => {}))) as never;
		mount(qfmt);
		expect(document.body.classList.contains('no-writing')).toBe(true);
		expect(rowLabels()).toContain('Show writing');
		expect(calls).toEqual([]);
		flip('text-writing', true);
		expect(document.body.classList.contains('no-writing')).toBe(false);
		expect(document.querySelectorAll('#character-target-div > div').length).toBe(1);
		expect(el('text-outline').checked).toBe(false);
		expect(calls).toEqual(['_hanzi-writer-data.json']);
		mount(afmt);
		flip('text-writing', false);
		calls.length = 0;
		mount(qfmt);
		expect(calls).toEqual(['_hanzi-writer-data.json']);
		window.fetch = before;
	});

	it('keeps a front switch on the next question in desktop Anki', () => {
		mountQuestion(qfmt);
		expect(document.body.classList.contains('no-writing')).toBe(true);
		flip('text-color-hanzi', false);
		mount(afmt, document.body.className);
		mountQuestion(qfmt, document.body.className);
		expect(el('text-color-hanzi').checked).toBe(false);
		expect(document.body.classList.contains('no-hanzi-color')).toBe(true);
	});

	it('ignores switches v2.4 saved for the back under "front"', () => {
		store['fronttext-sim'] = 'false';
		mount(qfmt);
		expect(shown('char_sim')).toBe(true);
	});

	it('shows or hides the pinyin and translation of the examples, each side apart', () => {
		const has = (c: string) => document.body.classList.contains(c);
		mount(qfmt);
		// On the front they are the answer, so they start hidden.
		expect([has('hide-ex-pinyin'), has('hide-ex-translation')]).toEqual([true, true]);
		flip('text-ex-pinyin', true);
		expect([has('show-ex-pinyin'), has('show-ex-translation')]).toEqual([true, false]);
		mount(afmt);
		expect([has('show-ex-pinyin'), has('show-ex-translation')]).toEqual([true, true]);
		flip('text-ex-translation', false);
		mount(qfmt);
		expect([has('show-ex-pinyin'), has('show-ex-translation')]).toEqual([true, false]);
	});

	it('takes the tone marks off the pinyin and puts them back', () => {
		mount(qfmt.replaceAll('{{Pinyin}}', 'xué xí'));
		ask('Pinyin');
		flip('text-tones', false);
		expect(el('char_pinyin').textContent).toContain('xue xi');
		flip('text-tones', true);
		expect(el('char_pinyin').textContent).toContain('xué xí');
	});
});
