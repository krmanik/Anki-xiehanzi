<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import AppearancePanel from '$lib/components/AppearancePanel.svelte';
	import CardTypeEditor from '$lib/components/CardTypeEditor.svelte';
	import LivePreview from '$lib/components/LivePreview.svelte';
	import CardSides from '$lib/components/create/CardSides.svelte';
	import WordSourceInput from '$lib/components/WordSourceInput.svelte';
	import WordReviewTable from '$lib/components/WordReviewTable.svelte';
	import CreateSteps from '$lib/components/create/CreateSteps.svelte';
	import StylePresets from '$lib/components/create/StylePresets.svelte';
	import StepBar from '$lib/components/create/StepBar.svelte';
	import TemplateTiles from '$lib/components/create/TemplateTiles.svelte';
	import MeaningChoice from '$lib/components/create/MeaningChoice.svelte';
	import { designCard, designIds } from '$lib/cardDesigns';
	import { designsExist, designsLoaded, ensureDesigns, templateOf, type CardTemplate } from '$lib/templateLibrary';
	import PresetConfirmModal from '$lib/components/PresetConfirmModal.svelte';
	import { Button, buttonClass, Badge, PAGE, PageHeader, Switch } from '$lib/ui';
	import Pager from '$lib/ui/Pager.svelte';
	import Download from '@lucide/svelte/icons/download';
	import Eye from '@lucide/svelte/icons/eye';
	import FileSpreadsheet from '@lucide/svelte/icons/file-spreadsheet';
	import Send from '@lucide/svelte/icons/send';
	import { anki, ankiClient, checkAnki, probeAnki, ANKI_STATUS_TEXT } from '$lib/anki/ankiStatus.svelte';
	import { holdingDeckName, sendableDecks, sendPackage, SEND_STAGE_TEXT, type SendStage } from '$lib/anki/sendDeck';
	import { alignNoteType } from '$lib/anki/noteTypeAlign';
	import { deckQuery, legacyNote, legacyQuery, sentNote } from '$lib/anki/sendTarget';
	import SendToAnkiModal from '$lib/components/SendToAnkiModal.svelte';
	import AnkiSetupLink from '$lib/components/AnkiSetupLink.svelte';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import Plus from '@lucide/svelte/icons/plus';
	import {
		defaultDeckName,
		matchPreset,
		presetNeedsAudio,
		presetToCard,
		type CardPreset
	} from '$lib/cardPresets';
	import { peekPendingWords, type PendingThen, type PendingWords } from '$lib/hskHandoff';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { lastSettings, loadDecks, loadDraft, saveDeck, saveDraft, type DeckSettings } from '$lib/myWords';
	import CardCustomizer from '$lib/components/CardCustomizer.svelte';
	import ExportPreview from '$lib/components/ExportPreview.svelte';
	import ExportSuccess from '$lib/components/ExportSuccess.svelte';
	import { popupHidden } from '$lib/share.svelte';
	import { cardLanguage, carriedMeaning, defaultCardMeaning, ENGLISH_CARDS, meaningLabel, type CardMeaning } from '$lib/cardMeaning';
	import { plainDefinitions, plainMeaning, withOwn, type CardTexts } from '$lib/cardLanguage';
	import { languageFile, languages } from '$lib/language.svelte';
	import {
		CARD_STYLE_LS_KEY,
		CARD_TABS_LS_KEY,
		DEFAULT_TEMPLATE,
		type CardElementStyles,
		type TemplateOpts
	} from '$lib/deck';
	import { deckFieldsFromOrder, deckModelProps } from '$lib/deckTemplate';
	import { FIELDS, WRITING, DEFAULT_ORDER, newCard, fieldLabels } from '$lib/cardEditorModel';
	import { resolvePalette } from '$lib/tonePresets';
	import { posDisplay } from '$lib/dict/cedict';
	import { frequencyBand, hskLevelLabel } from '$lib/dict/meta';
	import {
		generateDeck,
		generateDeckBlob,
		initJieba,
		loadDict,
		loadHskWordsDict,
		lookupWord,
		setupSql,
		getSmartSentences,
		type TabContent,
		type Word,
		type ExampleSentence
	} from '$lib/deck';
	import { msg, tr, trn } from '$lib/tr';

	let words = $state<Word[]>([]);
	let deckName = $state(defaultDeckName(new Date()));
	// Ordered list of card items: note fields + the writing component, all
	// reorderable. `fields` (the apkg note fields) is derived from it.
	let order = $state<string[]>([...DEFAULT_ORDER]);
	// Layout tokens are positioning-only; note fields exclude the writing component
	// and the chrome tokens (control buttons / separator).
	let fields = $derived(deckFieldsFromOrder(order));
	let includeAudio = $state(false);
	let template = $state<TemplateOpts>({ ...DEFAULT_TEMPLATE });
	// Words → Card style → Export. Words come first: the card is easier to
	// pick once you know what you are studying.
	const STEPS = [msg('Words'), msg('Card style'), msg('Export')];
	let step = $state(1);
	let wordPage = $state(1);
	let wordPageSize = $state(25);
	let showCustomizer = $state(false);
	let showPreview = $state(false);
	let showSettingsPreview = $state(false);
	let settingsPreviewWords = $state<Word[]>([]);
	let loadingSettingsPreview = $state(false);
	let appearanceOpen = $state(false);
	let hskWordsDict = $state<Set<string>>(new Set());

	// ---- the language of the meanings ----
	/** What was chosen for this deck; null follows the flag in the header. */
	let chosenMeaning = $state<CardMeaning | null>(null);
	const meaning = $derived(chosenMeaning ?? defaultCardMeaning(languages.picked));
	let cardTexts = $state.raw<CardTexts | null>(null);
	let textsFailed = $state(false);
	async function loadCardTexts(code: string): Promise<CardTexts> {
		if (cardTexts?.code === code) return cardTexts;
		const [meanings, site] = await Promise.all([
			languageFile<CardTexts['meanings']>('meanings', code),
			languageFile<CardTexts['site']>('text', code)
		]);
		return { code, meanings, site };
	}
	$effect(() => {
		const { language, show } = meaning;
		textsFailed = false;
		if (show === 'en') return;
		loadCardTexts(language).then(
			(texts) => {
				if (meaning.language === language) cardTexts = texts;
			},
			() => {
				if (meaning.language === language) textsFailed = true;
			}
		);
	});
	/** The words as the cards print them. */
	const cardWords = $derived(withOwn(words, cardTexts, meaning));
	const untranslated = $derived(cardWords === words ? 0 : cardWords.filter((w) => !w.own).length);
	/** The same for a build, which must not go out in English because a file was still on its way. */
	async function wordsToBuild(): Promise<Word[]> {
		const choice = meaning;
		if (choice.show === 'en') return words;
		try {
			return withOwn(words, await loadCardTexts(choice.language), choice);
		} catch {
			throw new Error(
				tr('{language} did not load. Check the connection and pick it again.', { language: cardLanguage(choice)?.own ?? '' })
			);
		}
	}

	let activeTab = $state(0);
	// The side the Front | Back columns are on; the preview shows the same one.
	let previewSide = $state<'front' | 'back'>('back');
	let tabs = $state<string[]>(['Card 1']);
	let tabContent = $state<TabContent>({
		'Card 1': newCard()
	});

	// active card preview: ordered ids (fields + writing) selected on each side
	const frontItems = $derived(
		order.filter((o) => tabContent[tabs[activeTab]]?.front.includes(`front${o}`))
	);
	const backItems = $derived(
		order.filter((o) => tabContent[tabs[activeTab]]?.back.includes(`back${o}`))
	);
	// Per-card-type element styles for the active tab (drives the live previews).
	const activeStyles = $derived(tabContent[tabs[activeTab]]?.elementStyles ?? {});
	const activeGroups = $derived(tabContent[tabs[activeTab]]?.groups ?? []);
	// Resolved tone palette (preset or custom) for the live previews.
	const palette = $derived(resolvePalette(template.tonePreset, template.toneColors));

	// Example-sentence options + UI show only when a card type uses the field.
	const examplesUsed = $derived(
		tabs.some((t) => {
			const c = tabContent[t];
			return !!c && (c.front.includes('frontExamples') || c.back.includes('backExamples'));
		})
	);


	// Sync Audio field with includeAudio checkbox (Audio sits before the writing component)
	$effect(() => {
		if (includeAudio && !order.includes(FIELDS.AUDIO)) {
			const wi = order.indexOf(WRITING);
			const next = [...order];
			next.splice(wi === -1 ? next.length : wi, 0, FIELDS.AUDIO);
			order = next;
		} else if (!includeAudio && order.includes(FIELDS.AUDIO)) {
			order = order.filter((o) => o !== FIELDS.AUDIO);
		}
	});

	// Turn the Examples field on for every card type. Membership in `back` only
	// decides visibility — where it renders comes from `order` — so appending is
	// enough. Used by the HSK hand-off; the card editor drives it manually.
	function showExamplesOnEveryCard() {
		if (!order.includes(FIELDS.EXAMPLES)) {
			const ai = order.indexOf(FIELDS.AUDIO);
			const next = [...order];
			next.splice(ai === -1 ? next.length : ai, 0, FIELDS.EXAMPLES);
			order = next;
		}
		const id = `back${FIELDS.EXAMPLES}`;
		const next: TabContent = { ...tabContent };
		for (const name of tabs) {
			const card = next[name];
			if (card && !card.back.includes(id)) next[name] = { ...card, back: [...card.back, id] };
		}
		tabContent = next;
	}

	// Persist the deck-wide template (tone palette + custom colors, font, etc.)
	// so choices — including a custom palette — survive a page refresh.
	let stylesRestored = $state(false);
	$effect(() => {
		JSON.stringify(template); // track deep changes
		if (!stylesRestored) return;
		try {
			localStorage.setItem(CARD_STYLE_LS_KEY, JSON.stringify(template));
		} catch (_) {/* ignore storage errors */}
	});

	// Persist per-card-type element styles whenever they change.
	$effect(() => {
		const map: Record<string, CardElementStyles> = {};
		for (const name of tabs) map[name] = tabContent[name]?.elementStyles ?? {};
		if (!stylesRestored) return; // don't overwrite storage before the restore pass
		try {
			localStorage.setItem(CARD_TABS_LS_KEY, JSON.stringify(map));
		} catch (_) {/* ignore storage errors */}
	});

	onMount(async () => {
		// Restore saved card style from localStorage.
		try {
			const saved = localStorage.getItem(CARD_STYLE_LS_KEY);
			if (saved) {
				const parsed = JSON.parse(saved) as Partial<typeof DEFAULT_TEMPLATE>;
				template = { ...DEFAULT_TEMPLATE, ...parsed };
			}
		} catch (_) {/* ignore parse/storage errors */}

		// Restore saved per-card-type element styles, merged onto existing tabs.
		try {
			const savedTabs = localStorage.getItem(CARD_TABS_LS_KEY);
			if (savedTabs) {
				const parsed = JSON.parse(savedTabs) as Record<string, CardElementStyles>;
				const next = { ...tabContent };
				for (const name of Object.keys(next)) {
					if (parsed[name]) next[name] = { ...next[name], elementStyles: parsed[name] };
				}
				tabContent = next;
			}
		} catch (_) {/* ignore parse/storage errors */}

		// Migrate legacy deck-wide element styles onto the first card type so older
		// customisations aren't lost now that styling is per card type.
		if (template.elementStyles && Object.keys(template.elementStyles).length) {
			const first = tabs[0];
			if (first && tabContent[first] && Object.keys(tabContent[first].elementStyles).length === 0) {
				tabContent = {
					...tabContent,
					[first]: { ...tabContent[first], elementStyles: { ...template.elementStyles } }
				};
			}
		}
		stylesRestored = true;
		// A fresh deck starts from the card built last time; a draft or a
		// reopened deck brings its own settings and overrides this.
		const last = !leftover && !pendingImport?.settings ? lastSettings(loadDecks()) : undefined;
		// The look (palette, font) is already restored above and newer.
		if (last) {
			applySettings({ ...last, template: $state.snapshot(template) });
			// Reads the picked language at once; only its files are still on their way.
			void languages.ready();
			chosenMeaning = carriedMeaning(last.meaning, languages.picked) ?? null;
		}

		if (pendingImport) applyImport(pendingImport);
		// Nothing handed over: pick up the words left here last time.
		else if (leftover && words.length === 0) {
			restoredDraft = true;
			void wordInput?.importPending({
				label: tr('your unfinished list'),
				words: leftover.words,
				options: { audio: false, examples: false },
				deckName: leftover.deckName || undefined,
				settings: leftover.settings
			});
		}

		loadDict();
		initJieba();
		hskWordsDict = await loadHskWordsDict();
	});

	// A list handed over from /hsk or the dictionary. WordSourceInput consumes
	// it in its own onMount, which runs before this page's — so the options are
	// parked and applied after the localStorage restores, which would otherwise
	// overwrite them.
	let pendingImport: PendingWords | null = null;
	/** Where to go once the handed-over words are in (`hskHandoff`). */
	let afterImport: PendingThen | null = null;
	let deckSource = '';
	function onimport(pending: PendingWords) {
		deckName = pending.deckName ?? defaultDeckName(new Date(), pending.label);
		afterImport = pending.then ?? null;
		if (!restoredDraft) deckSource = pending.label;
		if (stylesRestored) applyImport(pending);
		else pendingImport = pending;
	}
	function applyImport(pending: PendingWords) {
		pendingImport = null;
		if (pending.settings) {
			applySettings(pending.settings);
			return;
		}
		if (pending.options.audio) includeAudio = true;
		if (pending.options.examples) showExamplesOnEveryCard();
		if (pending.options.ownLanguage && meaning.show === 'en') chosenMeaning = null;
	}
	/** A saved deck or a draft: the card exactly as it was built. */
	function applySettings(saved: DeckSettings) {
		template = { ...DEFAULT_TEMPLATE, ...saved.template };
		if (designsExist(saved.tabContent)) {
			tabs = [...saved.tabs];
			tabContent = saved.tabContent;
		} else {
			// Made with a card template that is gone: back to the standard card.
			tabs = ['Card 1'];
			tabContent = { 'Card 1': newCard() };
		}
		order = [...saved.order];
		includeAudio = saved.includeAudio;
		// A deck in Anki keeps its language; an unfinished list that never chose one follows the flag.
		chosenMeaning = saved.meaning ?? (restoredDraft ? null : ENGLISH_CARDS);
		activeTab = 0;
	}
	function onAddDone() {
		addOpen = false;
		const then = afterImport;
		afterImport = null;
		if (!then || words.length === 0) return;
		step = 3;
		if (then === 'send') pressSend();
	}

	// ---- My words: the draft, and every built deck ----
	// Read before the children mount: WordSourceInput takes the hand-off in its
	// own onMount. An unfinished list about to be replaced by a hand-off is
	// kept as a saved deck rather than thrown away.
	const arriving = peekPendingWords();
	const leftover = loadDraft();
	if (leftover && arriving) {
		saveDeck({
			name: leftover.deckName || defaultDeckName(new Date(leftover.savedAt)),
			words: leftover.words,
			savedAt: leftover.savedAt,
			settings: leftover.settings
		});
		saveDraft(null);
	}
	let wordInput = $state<ReturnType<typeof WordSourceInput>>();
	let restoredDraft = $state(false);
	let savedToMyWords = $state(false);
	const currentSettings = (choice: CardMeaning | null = chosenMeaning): DeckSettings =>
		$state.snapshot({ includeAudio, tabs, tabContent, order, template, ...(choice && { meaning: choice }) }) as DeckSettings;

	// Keep the words on this page in the draft; clear it when they are all removed.
	let draftArmed = false;
	$effect(() => {
		const list = words.map((w) => w.Simplified);
		const name = deckName;
		const settings = currentSettings();
		if (!stylesRestored) return;
		if (list.length) {
			draftArmed = true;
			saveDraft({ words: list, deckName: name, savedAt: Date.now(), settings });
		} else if (draftArmed) saveDraft(null);
	});

	/** A deck was built: keep it under its name, the draft is no longer needed. */
	function rememberDeck() {
		saveDeck({
			name: deckName,
			words: words.map((w) => w.Simplified),
			savedAt: Date.now(),
			source: deckSource || undefined,
			settings: currentSettings(meaning)
		});
		// Built and kept: nothing unfinished any more, until the next edit.
		saveDraft(null);
		draftArmed = false;
		savedToMyWords = true;
	}

	/** Start over asks once: a hand-built list is gone with one click otherwise. */
	let confirmClear = $state(false);
	function startOver() {
		confirmClear = false;
		afterImport = null;
		words = [];
		wordInput?.reset();
		restoredDraft = false;
		deckSource = '';
		deckName = defaultDeckName(new Date());
		saveDraft(null);
		addOpen = true;
	}

	// ---- card style tiles ----
	const preset = $derived(matchPreset(tabs.map((t) => tabContent[t]).filter(Boolean)));
	let confirmPreset = $state<CardPreset | null>(null);

	// ---- ready-made designs (the repo's templates/ folder) ----
	const designs = $derived(designIds(tabContent));
	const design = $derived(templateOf(tabContent));
	let designsReady = $state(true);
	let designError = $state('');
	let confirmDesign = $state<{ template: CardTemplate; cardIds: string[] } | null>(null);
	// Card files load on demand; the previews wait for them.
	$effect(() => {
		const wanted = tabContent;
		designError = '';
		designsReady = designsLoaded(wanted);
		if (designsReady) return;
		ensureDesigns(wanted).then(
			() => {
				if (wanted === tabContent) designsReady = true;
			},
			() => (designError = tr('The card template could not be loaded. Check your connection and pick it again.'))
		);
	});
	function useDesign(template: CardTemplate, cardIds: string[]) {
		const cards = template.cards.filter((c) => cardIds.includes(c.id));
		tabs = cards.map((c) => c.name);
		tabContent = Object.fromEntries(cards.map((c) => [c.name, designCard(`${template.id}/${c.id}`)]));
		activeTab = 0;
		// A design prints every field, sentences included.
		order = DEFAULT_ORDER.filter((o) => o !== FIELDS.AUDIO || includeAudio);
	}
	function pickDesign(template: CardTemplate, cardIds: string[]) {
		if (preset || design) useDesign(template, cardIds);
		else confirmDesign = { template, cardIds };
	}

	function uniqueTabName(name: string) {
		if (!tabs.includes(name)) return name;
		let n = 2;
		while (tabs.includes(`${name} ${n}`)) n++;
		return `${name} ${n}`;
	}

	/**
	 * Make the deck this preset: one card type. A tile whose card plays audio
	 * turns the audio switch on — its description promises audio, and a card
	 * with a speaker but no clips reads as broken. A tile without it leaves the
	 * switch alone.
	 */
	function usePreset(p: CardPreset) {
		tabs = [p.name];
		tabContent = { [p.name]: presetToCard(p) };
		activeTab = 0;
		if (presetNeedsAudio(p)) includeAudio = true;
	}

	function addPresetCard(p: CardPreset) {
		const name = uniqueTabName(p.name);
		tabs = [...tabs, name];
		tabContent = { ...tabContent, [name]: presetToCard(p) };
		activeTab = tabs.length - 1;
		if (presetNeedsAudio(p) && !includeAudio) includeAudio = true;
	}

	// A tile replaces a preset without asking; a hand-edited card asks first.
	function pickPreset(p: CardPreset) {
		if (preset || design) usePreset(p);
		else confirmPreset = p;
	}

	async function openSettingsPreview() {
		loadingSettingsPreview = true;
		const defaults = ['写', '汉字', '的', '比如', '好'];
		settingsPreviewWords = await Promise.all(defaults.map(lookupWord));
		showSettingsPreview = true;
		loadingSettingsPreview = false;
	}

	// Plain-text value for a CSV column. Field display names (FIELDS.*) don't all
	// map 1:1 to Word props — derived fields (Breakdown, Radical, HskLevel,
	// Frequency, Examples, PartOfSpeech) are computed here so they aren't blank.
	function csvCell(w: Word, col: string, examples: ExampleSentence[]): string {
		switch (col) {
			case FIELDS.SIMPLIFIED:
				return w.Simplified;
			case FIELDS.TRADITIONAL:
				return w.Traditional;
			case FIELDS.PINYIN:
				return w.Pinyin;
			case FIELDS.ZHUYIN:
				return w.Zhuyin;
			case FIELDS.PART_OF_SPEECH:
				return (w.own && !w.own.both ? w.own.pos : w.pos.map((p) => posDisplay(p))).join('; ');
			case FIELDS.SIMPLE_MEANING:
				return plainMeaning(w);
			case FIELDS.DEFINITIONS:
				return plainDefinitions(w);
			case FIELDS.BREAKDOWN:
				return w.breakdown.length > 1
					? w.breakdown.map((c) => `${c.character}(${c.pinyin}: ${c.definition})`).join('; ')
					: '';
			case FIELDS.RADICAL: {
				const seen = new Set<string>();
				return w.breakdown
					.filter((c) => c.radical && !seen.has(c.character) && seen.add(c.character))
					.map((c) => `${c.character}→${c.radical}`)
					.join('; ');
			}
			case FIELDS.HSK_LEVEL:
				return hskLevelLabel(w.level) ?? '';
			case FIELDS.FREQUENCY:
				return frequencyBand(w.rank) ?? '';
			case FIELDS.EXAMPLES:
				return examples
					.map((s) => [s.simplified, s.pinyin, s.translation].filter(Boolean).join(' | '))
					.join('\n');
			default:
				return (w as any)[col] ?? '';
		}
	}

	async function exportCSV() {
		buildError = '';
		let list: Word[];
		try {
			list = await wordsToBuild();
		} catch (e) {
			buildError = (e as Error).message;
			return;
		}
		const cols = fields.filter((f) => f !== FIELDS.AUDIO);
		// Fetch example sentences (simplified + pinyin + translation) per word when
		// the Examples column is included, matching the deck's example options.
		const exMap = new Map<string, ExampleSentence[]>();
		if (cols.includes(FIELDS.EXAMPLES)) {
			const o = template.exampleOptions ?? DEFAULT_TEMPLATE.exampleOptions;
			const args = { limit: o.count, minChars: o.minChars, maxChars: o.maxChars };
			await Promise.all(
				words.map(async (w) => {
					try {
						exMap.set(w.Simplified, await getSmartSentences(w.Simplified, args));
					} catch (_) {
						exMap.set(w.Simplified, []);
					}
				})
			);
		}
		const escape = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
		const header = cols.map(escape).join(',');
		const rows = list.map((w) =>
			cols.map((c) => escape(csvCell(w, c, exMap.get(w.Simplified) ?? []))).join(',')
		);
		const csv = [header, ...rows].join('\n');
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${deckName}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}

	let isGenerating = $state(false);
	let showSuccess = $state(false);
	let exportedDeckName = $state('');
	let progressbarValue = $state(0);
	let buildError = $state('');
	async function doGenerateDeck() {
		if (isGenerating || words.length === 0) return;
		isGenerating = true;
		buildError = '';
		let list: Word[];
		try {
			list = await wordsToBuild();
		} catch (e) {
			buildError = (e as Error).message;
			isGenerating = false;
			showPreview = false;
			return;
		}
		try {
			await ensureDesigns(tabContent);
			// Fresh SQLite db per export — genanki runs CREATE TABLE without
			// IF NOT EXISTS, so reusing a db throws "table col already exists" on
			// the second click.
			const exportDb = await setupSql();
			await generateDeck({
				words: list,
				deckName,
				// The deck's own note type, as Send gives it, so a downloaded deck
				// and a sent one are the same deck in Anki.
				noteTypeDeck: deckName,
				includeAudio,
				fields,
				order,
				tabContent,
				hskWordsDict,
				db: exportDb,
				template,
				onProgress: (v) => (progressbarValue = v)
			});
			rememberDeck();
			exportedDeckName = deckName;
			if (!popupHidden()) showSuccess = true;
		} finally {
			isGenerating = false;
			showPreview = false;
		}
	}

	// Send to Anki: connect (may pop the browser's and Anki's prompts), build
	// the same package Download builds, hand it to AnkiConnect.
	let sendStage = $state<'idle' | 'connecting' | 'building' | SendStage | 'error'>('idle');
	let sendError = $state('');
	const sending = $derived(['connecting', 'building', 'storing', 'importing', 'cleaning'].includes(sendStage));
	// Anki already answered (this visit, or a quiet check because this browser
	// has connected before): Send is the quick path, so it gets the filled button.
	const sendFirst = $derived(anki.status === 'ready');
	$effect(() => {
		if (step === 3) probeAnki();
	});
	let showSend = $state(false);
	// Send never writes straight away: it always opens the deck check, which
	// says what may be overwritten and waits for a confirm.
	function pressSend() {
		showSend = true;
	}
	/** How many notes a deck already holds, for the check before confirming. */
	async function countAnkiNotes(deck: string): Promise<number> {
		return (await ankiClient().call<number[]>('findNotes', { query: deckQuery(deck) })).length;
	}
	/** A deck an older version filled gets its words a second time; say so first. */
	async function checkAnkiTarget(deck: string): Promise<string | null> {
		return legacyNote((await ankiClient().call<number[]>('findNotes', { query: legacyQuery(deck) })).length);
	}
	/** Connect (prompts on a first visit), then Anki's own deck list. */
	async function loadAnkiDecks(): Promise<{ decks: string[]; filtered: string[] }> {
		const status = anki.status === 'ready' ? 'ready' : await checkAnki();
		if (status !== 'ready') throw new Error(tr(ANKI_STATUS_TEXT[status]));
		return sendableDecks(ankiClient());
	}
	/** What the finished send did, shown in place of the progress line. */
	let sendDone = $state('');
	async function doSendToAnki(openAfter = true) {
		if (sending || isGenerating || words.length === 0) return;
		sendError = '';
		sendDone = '';
		sendStage = 'connecting';
		const status = anki.status === 'ready' ? 'ready' : await checkAnki();
		if (status !== 'ready') {
			sendStage = 'error';
			sendError = tr(ANKI_STATUS_TEXT[status]);
			return;
		}
		isGenerating = true;
		sendStage = 'building';
		// Fixed for the whole send, whatever the page does meanwhile.
		const target = deckName;
		const total = words.length;
		try {
			await ensureDesigns(tabContent);
			const list = await wordsToBuild();
			const client = ankiClient();
			// This deck's note type as Anki holds it, lined up with this design
			// first — otherwise a send after a card-type change is skipped by
			// Anki's importer word for word (see noteTypeAlign.ts).
			const { model } = deckModelProps({ fields, order, tabContent, includeAudio, template, deckName: target });
			const aligned = await alignNoteType(client, model);
			const holding = holdingDeckName();
			const blob = await generateDeckBlob({
				words: list,
				deckName: holding,
				noteTypeDeck: target,
				shapeModel: aligned?.shape,
				includeAudio,
				fields,
				order,
				tabContent,
				hskWordsDict,
				db: await setupSql(),
				template,
				onProgress: (v) => (progressbarValue = Math.min(v, 99))
			});
			const result = await sendPackage(client, { data: blob }, {
				onStage: (s) => (sendStage = s),
				showDeck: openAfter ? target : undefined,
				moveTo: { from: holding, to: target },
				noteType: model.id,
				cardTypes: aligned ? aligned.plan.templateOrder.length : model.tmpls.length,
				// Anki downloads the 32 MB stroke file itself (once per collection)
				// rather than receiving it in the package — see sendDeck.ts.
				fetchFromUrl: { '_hanzi-writer-data.json': new URL(`${base}/data/hanzi-writer-data.json`, location.href).href }
			});
			sendDone = sentNote(
				target,
				total,
				result.added,
				aligned?.plan.keepTemplates.map((t) => t.name),
				result.duplicates
			);
			sendStage = 'done';
			rememberDeck();
			progressbarValue = 0;
		} catch (e) {
			sendStage = 'error';
			const err = e as { unreachable?: boolean; message?: string };
			if (err.unreachable) anki.status = 'unreachable';
			sendError = err.unreachable ? tr(ANKI_STATUS_TEXT.unreachable) : tr('Anki said: {message}', { message: err.message ?? String(e) });
			progressbarValue = 0;
		} finally {
			isGenerating = false;
		}
	}

	// The "Add words" panel: open until words arrive, then folded behind a button.
	let addOpen = $state(true);
	let addBusy = $state(false);
	const showAdd = $derived(addOpen || addBusy || words.length === 0);

	const panel = 'rounded-[24px] bg-surface p-5 shadow-object sm:rounded-tile sm:p-7';
	const h2 = 'm-0 mb-5 text-[24px] leading-[1.05] font-bold tracking-[-0.03em] text-ink sm:text-[28px]';
</script>

<div class={PAGE}>
	<PageHeader title={tr('Create a deck')} subtitle={tr('Your words, the same card design as the HSK decks.')} />

	<CreateSteps bind:step steps={STEPS.map((s) => tr(s))} done={(n) => (n === 1 ? words.length > 0 : n === 2 ? step === 3 : false)} />

	<!-- 1 · Words. Kept mounted (hidden) so a running import or the
	     hand-off from /hsk is not cut off by switching steps. -->
	<section class={step === 1 ? '' : 'hidden'} aria-label={tr('Words')}>
		<!-- Folds away once a batch lands, so the words get the screen; it stays
		     mounted (hidden) so a running import keeps going. -->
		<div class="{panel} mb-4 {showAdd ? '' : 'hidden'}">
			<div class="mb-4 flex items-center justify-between gap-3">
				<h2 class="{h2} mb-0">{tr('Add words')}</h2>
				{#if words.length && !addBusy}
					<button type="button" class={buttonClass('text', 'sm')} onclick={() => (addOpen = false)}>{tr('Done')}</button>
				{/if}
			</div>
			<WordSourceInput bind:this={wordInput} bind:words bind:busy={addBusy} {onimport} ondone={onAddDone} />
		</div>
		<WordReviewTable bind:words bind:page={wordPage} bind:pageSize={wordPageSize} {template} {hskWordsDict}>
			{#snippet actions()}
				{#if confirmClear}
					<span class="self-center text-sm text-muted">{trn(words.length, 'Remove {n} word?', 'Remove all {n} words?')}</span>
					<button type="button" class={buttonClass('danger', 'sm')} onclick={startOver}>{tr('Clear all')}</button>
					<button type="button" class={buttonClass('text', 'sm')} onclick={() => (confirmClear = false)}>{tr('Cancel')}</button>
				{:else if !addBusy}
					<button type="button" class={buttonClass('danger', 'sm')} onclick={() => (confirmClear = true)}>
						<RotateCcw class="size-4" />{tr('Start over')}
					</button>
				{/if}
				{#if !showAdd && !confirmClear}
					<button type="button" class={buttonClass('primary', 'sm')} onclick={() => (addOpen = true)}>
						<Plus class="size-4" />{tr('Add words')}
					</button>
				{/if}
			{/snippet}
		</WordReviewTable>
		<StepBar next={{ label: tr('Next: card style'), short: tr('Card style'), onclick: () => (step = 2), disabled: words.length === 0 }}>
			{#if words.length > 10}
				<Pager bind:page={wordPage} bind:size={wordPageSize} total={words.length} />
			{/if}
		</StepBar>
	</section>

	{#if step === 2}
		<section class="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]" aria-label={tr('Card style')}>
			<div class="min-w-0">
				<div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-sunk p-4">
					<div class="min-w-0">
						<p class="m-0 font-semibold text-ink">
							{trn(words.length, '{n} word', '{n} words')}
						</p>
						{#if words.length}
							<p class="m-0 mt-1 truncate font-zh text-lg text-muted">
								{words
									.slice(0, 16)
									.map((w) => w.Simplified)
									.join(' ')}{words.length > 16 ? ' …' : ''}
							</p>
						{/if}
					</div>
					<button type="button" class={buttonClass('text', 'sm')} onclick={() => (step = 1)}
						>{words.length ? tr('Edit words') : tr('Add words')}</button
					>
				</div>

				<div class={panel}>
					<h2 class={h2}>{tr('How do you want to study them?')}</h2>
					<StylePresets selected={preset?.id ?? null} custom={!preset && !design} onpick={pickPreset} />
					<TemplateTiles selected={designs} onpick={pickDesign} />
					{#if designError}
						<p class="mt-3 mb-0 rounded-card bg-warn-soft px-4 py-3 text-[14px] text-warn-ink" role="alert">{designError}</p>
					{/if}

					{#if design}
						{#if tabs.length > 1}
							<div class="mt-5 flex flex-wrap items-center gap-2">
								<span class="text-sm font-semibold text-muted">{tr('Preview')}</span>
								{#each tabs as t, i (t)}
									<button
										type="button"
										class={buttonClass(i === activeTab ? 'primary' : 'secondary', 'sm')}
										aria-pressed={i === activeTab}
										onclick={() => (activeTab = i)}>{t}</button
									>
								{/each}
							</div>
						{/if}
					{:else}
						<h3 class="mt-6 mb-3 text-[17px] font-semibold text-ink">{tr('On the card')}</h3>
						<CardSides {tabs} bind:tabContent bind:activeTab bind:order bind:includeAudio bind:side={previewSide} />
					{/if}

					<div class="mt-5 divide-y divide-line border-t border-line">
						<MeaningChoice value={meaning} onpick={(next) => (chosenMeaning = next)} missing={untranslated} failed={textsFailed} />
						<Switch
							bind:checked={includeAudio}
							label={tr('Audio')}
							hint={tr('A recording for each word. Slower to build; best in Edge.')}
						/>
						<Switch
							bind:checked={() => !template.mono, (v) => (template.mono = !v)}
							label={tr('Tone colours')}
							hint={tr('Colour hanzi and pinyin by tone')}
						>
							{#snippet extra()}
								<span class="flex gap-1" aria-hidden="true">
									{#each ['1', '2', '3', '4'] as const as t (t)}
										<i class="size-4 rounded-full" style="background:{palette[t]}"></i>
									{/each}
								</span>
							{/snippet}
						</Switch>
					</div>

					{#if !design}
					<details class="group mt-1 border-t border-line pt-3">
						<summary class="cursor-pointer py-1 text-[15px] font-semibold text-ink">
							{tr('Advanced: card types, look')}
						</summary>
						<div class="mt-3">
							<AppearancePanel
								bind:template
								bind:open={appearanceOpen}
								{palette}
								{examplesUsed}
								loadingPreview={loadingSettingsPreview}
								onpreview={openSettingsPreview}
							/>
							<CardTypeEditor
								bind:tabs
								bind:tabContent
								bind:activeTab
								bind:order
								bind:includeAudio
								onshowcustomizer={() => (showCustomizer = true)}
							/>
						</div>
					</details>
					{/if}
				</div>
			</div>

			<!-- Live preview: right column from lg, under the panel on phones. The
			     frame inside caps its own height and scrolls, so the aside does
			     not (a scroller here clipped the frame's outline). -->
			<aside class="lg:sticky lg:top-20">
				{#if tabContent[tabs[activeTab]] && designsReady}
					<LivePreview
						words={cardWords}
						tabName={tabs[activeTab]}
						{tabContent}
						{fields}
						{includeAudio}
						{template}
						{palette}
						{order}
						{frontItems}
						{backItems}
						elementStyles={activeStyles}
						groups={activeGroups}
						bind:side={previewSide}
					/>
				{/if}
			</aside>
		</section>
		<StepBar back={{ label: tr('Words'), onclick: () => (step = 1) }} next={{ label: tr('Next: export'), short: tr('Export'), onclick: () => (step = 3) }} />
	{/if}

	{#if step === 3}
		<section class="max-w-2xl" aria-label={tr('Export')}>
			<div class={panel}>
				<label class="block">
					<span class="mb-1.5 block text-sm font-semibold text-ink">{tr('Deck name')}</span>
					<input
						class="block min-h-12 w-full rounded-card border-0 bg-sunk px-4 text-[15px] text-ink transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent"
						bind:value={deckName}
					/>
				</label>

				<div class="mt-4 flex flex-wrap gap-1.5">
					<Badge tint="sky">{trn(words.length, '{n} word', '{n} words')}</Badge>
					<Badge>{design ? `${tr(design.name)}: ${tabs.join(' + ')}` : preset ? tr(preset.name) : trn(tabs.length, '{n} card type', '{n} card types')}</Badge>
					<Badge tint={includeAudio ? 'mint' : 'neutral'}>{includeAudio ? tr('Audio') : tr('No audio')}</Badge>
					<Badge>{meaningLabel(meaning)}</Badge>
					{#if savedToMyWords}
						<a href="{base}/words" class="ms-auto self-center text-[13.5px] font-semibold text-accent no-underline hover:underline"
							>{tr('Saved in My words')}</a
						>
					{/if}
				</div>

				{#if words.length === 0}
					<p class="mt-5 mb-0 rounded-card bg-warn-soft px-4 py-3 text-warn-ink">
						{tr('No words yet.')}
						<button type="button" class="border-0 bg-transparent p-0 font-semibold underline" onclick={() => (step = 1)}
							>{tr('Add words')}</button
						>
					</p>
				{:else}
					<!-- Send is desktop-only: phones have no AnkiConnect, and Download stays the default. -->
					<div class="mt-5 grid gap-2 sm:grid-cols-2">
						<Button
							variant={sendFirst ? 'secondary' : 'primary'}
							class="w-full {sendFirst ? 'sm:order-2' : 'sm:order-1'}"
							onclick={doGenerateDeck}
							disabled={isGenerating}
						>
							<Download class="size-[18px]" />{isGenerating && !sending ? tr('Building…') : tr('Download .apkg')}
						</Button>
						<div class="hidden gap-2 sm:flex {sendFirst ? 'sm:order-1' : 'sm:order-2'}">
							<Button variant={sendFirst ? 'primary' : 'secondary'} class="flex-1" onclick={pressSend} disabled={isGenerating || sending}>
								<Send class="size-[18px]" />{sending ? tr('Sending…') : tr('Send to Anki')}
							</Button>
							<button
								type="button"
								class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-surface text-muted shadow-[0_0_0_1px_var(--xhz-line)] hover:bg-sunk hover:text-ink disabled:opacity-50"
								aria-label={tr('Send settings')}
								title={tr('Which deck, and send settings')}
								onclick={() => (showSend = true)}
								disabled={isGenerating || sending}
							>
								<Settings2 class="size-[18px]" />
							</button>
						</div>
					</div>
					{#if buildError}
						<p class="mt-3 mb-0 rounded-card bg-warn-soft px-4 py-3 text-[14px] text-warn-ink" role="alert">{buildError}</p>
					{/if}
					{#if sendStage !== 'idle' && sendStage !== 'building'}
						<p
							class="mt-3 mb-0 rounded-card px-4 py-3 text-[14px] {sendStage === 'error'
								? 'bg-warn-soft text-warn-ink'
								: sendStage === 'done'
									? 'bg-ok-soft text-ok-ink'
									: 'bg-sunk text-muted'}"
							role="status"
						>
							{sendStage === 'error'
								? sendError
								: sendStage === 'connecting'
									? tr(ANKI_STATUS_TEXT.checking)
									: sendStage === 'done'
										? sendDone || tr('In Anki now: “{deckName}”.', { deckName })
										: tr(SEND_STAGE_TEXT[sendStage])}
							{#if sendStage === 'error'}<AnkiSetupLink />{/if}
						</p>
					{/if}
					{#if isGenerating || progressbarValue > 0}
						<div class="mt-3" role="status">
							<div class="mb-1 flex justify-between text-[13px] text-muted">
								<span
									>{sending && sendStage !== 'building'
										? tr('Sending…')
										: isGenerating
											? includeAudio
												? tr('Building, with audio…')
												: tr('Building…')
											: tr('Done')}</span
								>
								<span>{progressbarValue.toFixed(0)}%</span>
							</div>
							<div class="h-2 overflow-hidden rounded-full bg-sunk">
								<div class="h-full rounded-full bg-accent transition-[width]" style="width:{progressbarValue}%"></div>
							</div>
						</div>
					{/if}
					<div class="mt-3 flex flex-wrap gap-2">
						<Button variant="secondary" size="sm" onclick={() => (showPreview = true)} disabled={isGenerating}>
							<Eye class="size-4" />{tr('Preview every card')}
						</Button>
						<Button variant="secondary" size="sm" onclick={exportCSV}>
							<FileSpreadsheet class="size-4" />CSV
						</Button>
					</div>
					<p class="mt-4 mb-0 text-[13.5px] text-muted">
						{tr('Open the file in Anki, or on a phone tap it to import.')}
						<span class="hidden sm:inline">{tr('Send to Anki needs Anki open with AnkiConnect.')}</span>
					</p>
				{/if}
			</div>
		</section>
		<StepBar back={{ label: tr('Card style'), onclick: () => (step = 2) }} />
	{/if}

	{#if showCustomizer && tabContent[tabs[activeTab]]}
		<CardCustomizer
			bind:template
			bind:tabContent
			{tabs}
			bind:activeTab
			bind:order
			{fieldLabels}
			onclose={() => (showCustomizer = false)}
		/>
	{/if}

	{#if confirmPreset}
		<PresetConfirmModal
			preset={confirmPreset}
			activeTabName={tabs[activeTab]}
			replaceLabel={tabs.length > 1 ? tr('Replace all card types') : tr('Replace "{n}"', { n: tabs[0] })}
			onreplace={() => {
				usePreset(confirmPreset!);
				confirmPreset = null;
			}}
			onadd={() => {
				addPresetCard(confirmPreset!);
				confirmPreset = null;
			}}
			oncancel={() => (confirmPreset = null)}
		/>
	{/if}

	{#if confirmDesign}
		<PresetConfirmModal
			preset={{ name: confirmDesign.template.name, description: confirmDesign.template.about }}
			activeTabName={tabs[activeTab]}
			replaceLabel={tr('Replace')}
			onreplace={() => {
				useDesign(confirmDesign!.template, confirmDesign!.cardIds);
				confirmDesign = null;
			}}
			oncancel={() => (confirmDesign = null)}
		/>
	{/if}

	{#if showPreview && designsReady}
		<ExportPreview
			words={cardWords}
			{tabs}
			{tabContent}
			{template}
			{fields}
			{order}
			{includeAudio}
			{palette}
			{isGenerating}
			onGenerate={doGenerateDeck}
			onclose={() => (showPreview = false)}
		/>
	{/if}

	{#if showSettingsPreview}
		<ExportPreview
			words={withOwn(settingsPreviewWords, cardTexts, meaning)}
			{tabs}
			{tabContent}
			{template}
			{fields}
			{order}
			{includeAudio}
			{palette}
			isGenerating={false}
			onclose={() => (showSettingsPreview = false)}
		/>
	{/if}

	{#if showSend}
		<SendToAnkiModal
			{deckName}
			subtitle={trn(words.length, '{n} word', '{n} words')}
			loadDecks={loadAnkiDecks}
			countNotes={countAnkiNotes}
			checkTarget={checkAnkiTarget}
			onsend={(name, prefs) => {
				showSend = false;
				deckName = name;
				void doSendToAnki(prefs.openAfter);
			}}
			onclose={() => (showSend = false)}
		/>
	{/if}

	{#if showSuccess}
		<ExportSuccess deckName={exportedDeckName} onClose={() => (showSuccess = false)} />
	{/if}
</div>
