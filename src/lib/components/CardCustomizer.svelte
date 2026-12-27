<script lang="ts">
	import { buttonClass } from '$lib/ui/styles';
	import {
		CARD_STYLE_LS_KEY,
		elementOrder,
		FIELD_TO_ELEMENT,
		type CardElementId,
		type CardElementStyles,
		type CardGroup,
		type ElementStyle,
		type TabContent,
		type TemplateOpts
	} from '$lib/deckTemplate';
	import { TONE_PRESETS, TONE_KEYS, resolvePalette } from '$lib/tonePresets';
	import { CARD_THEME_GROUPS } from '$lib/cardThemes';
	import CardPreview from './CardPreview.svelte';
	import UnitInput from './UnitInput.svelte';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import X from '@lucide/svelte/icons/x';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import AlignLeft from '@lucide/svelte/icons/align-left';
	import AlignCenter from '@lucide/svelte/icons/align-center';
	import AlignRight from '@lucide/svelte/icons/align-right';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { msg, tr } from '$lib/tr';

	let {
		template = $bindable<TemplateOpts>(),
		tabContent = $bindable<TabContent>({}),
		tabs = [],
		activeTab = $bindable<number>(0),
		order = $bindable<string[]>([]),
		fieldLabels = {},
		onclose
	}: {
		template: TemplateOpts;
		tabContent: TabContent;
		tabs?: string[];
		activeTab?: number;
		order?: string[];
		fieldLabels?: Record<string, string>;
		onclose?: () => void;
	} = $props();

	// Edits are applied live to `template` + `tabContent` (so the page stays in
	// sync and the per-card-type tab switcher works). A snapshot taken on open
	// lets Cancel revert everything.
	const snapshot = JSON.parse(JSON.stringify({ template, tabContent }));

	const current = $derived(tabs[activeTab] ?? '');
	const card = $derived(tabContent[current]);
	const front = $derived(card?.front ?? []);
	const back = $derived(card?.back ?? []);
	// Active card's element styles drive every property panel + the previews.
	const localES = $derived<CardElementStyles>(card?.elementStyles ?? {});
	// Backwards-compatible alias used throughout the tone/global section.
	const localT = $derived(template);

	const frontItems = $derived(order.filter((o) => front.includes(`front${o}`)));
	const backItems = $derived(order.filter((o) => back.includes(`back${o}`)));
	const previewPalette = $derived(resolvePalette(template.tonePreset, template.toneColors));

	let mobilePreview = $state(false);
	let selectedElement = $state<CardElementId | null>(null);
	let selectedGroup = $state<string | null>(null);
	let groupSel = $state<Set<CardElementId>>(new Set());
	let fieldsCollapsed = $state(false);

	// ── Element groups ────────────────────────────────────────────────────────
	const cardGroups = $derived<CardGroup[]>(card?.groups ?? []);

	function patchGroups(groups: CardGroup[]) {
		patchCard({ groups });
	}

	// Body fields present on this card (front or back), not already grouped.
	const groupableElements = $derived.by(() => {
		const present = new Set<CardElementId>();
		for (const f of [...front, ...back]) {
			const name = f.replace(/^front/, '').replace(/^back/, '');
			const el = FIELD_TO_ELEMENT[name];
			if (el) present.add(el);
		}
		const grouped = new Set(cardGroups.flatMap((g) => g.members));
		return ALL_ELEMENTS.filter((e) => present.has(e.id) && !grouped.has(e.id));
	});

	function toggleGroupSel(id: CardElementId) {
		const next = new Set(groupSel);
		next.has(id) ? next.delete(id) : next.add(id);
		groupSel = next;
	}

	function createGroup() {
		const members = [...groupSel];
		if (members.length < 2) return;
		const id = `g${Math.random().toString(36).slice(2, 7)}`;
		patchGroups([...cardGroups, { id, members, display: 'flex', direction: 'row', style: {} }]);
		groupSel = new Set();
		selectedGroup = id;
		selectedElement = null;
	}

	function ungroup(id: string) {
		patchGroups(cardGroups.filter((g) => g.id !== id));
		if (selectedGroup === id) selectedGroup = null;
	}

	const selGroupObj = $derived(cardGroups.find((g) => g.id === selectedGroup) ?? null);

	function setGroupProp(patch: Partial<CardGroup>) {
		if (!selectedGroup) return;
		patchGroups(cardGroups.map((g) => (g.id === selectedGroup ? { ...g, ...patch } : g)));
	}
	function setGroupStyle(patch: Partial<ElementStyle>) {
		if (!selectedGroup) return;
		patchGroups(
			cardGroups.map((g) => (g.id === selectedGroup ? { ...g, style: { ...g.style, ...patch } } : g))
		);
	}
	function clearGroupStyle(key: keyof ElementStyle) {
		if (!selectedGroup) return;
		patchGroups(
			cardGroups.map((g) => {
				if (g.id !== selectedGroup) return g;
				const style = { ...g.style };
				delete style[key];
				return { ...g, style };
			})
		);
	}

	// Mutate the active card's content immutably so bindings propagate.
	function patchCard(patch: Partial<TabContent[string]>) {
		if (!card) return;
		tabContent = { ...tabContent, [current]: { ...card, ...patch } };
	}

	// Reorder a layout item up/down (controls/separator/fields are all reorderable).
	function moveField(index: number, dir: -1 | 1) {
		const j = index + dir;
		if (j < 0 || j >= order.length) return;
		const next = [...order];
		[next[index], next[j]] = [next[j], next[index]];
		order = next;
	}

	// Toggle a field on the front/back directly from the designer.
	function toggleField(item: string, side: 'front' | 'back') {
		if (!card) return;
		const id = `${side}${item}`;
		const list = card[side];
		patchCard({ [side]: list.includes(id) ? list.filter((f) => f !== id) : [...list, id] } as any);
	}

	// ── Element metadata ─────────────────────────────────────────────────────

	const ALL_ELEMENTS: { id: CardElementId; label: string }[] = [
		{ id: 'card',           label: msg('Card background') },
		{ id: 'simplified',     label: msg('Simplified 大') },
		{ id: 'traditional',    label: msg('Traditional 〔〕') },
		{ id: 'pinyin',         label: msg('Pinyin') },
		{ id: 'zhuyin',         label: msg('Zhuyin') },
		{ id: 'partOfSpeech',   label: msg('Part of speech') },
		{ id: 'simpleMeaning',  label: msg('Simple meaning') },
		{ id: 'definitions',    label: msg('Definitions') },
		{ id: 'breakdown',      label: msg('Char breakdown') },
		{ id: 'radical',        label: msg('Radical') },
		{ id: 'hskLevel',       label: msg('HSK level') },
		{ id: 'frequency',      label: msg('Frequency') },
		{ id: 'examples',       label: msg('Examples (block)') },
		{ id: 'exampleSimplified',  label: '· Ex. simplified' },
		{ id: 'exampleTraditional', label: '· Ex. traditional' },
		{ id: 'examplePinyin',      label: '· Ex. pinyin' },
		{ id: 'exampleTranslation', label: '· Ex. translation' },
		{ id: 'hr',             label: msg('Separator line') },
		{ id: 'controlButtons', label: msg('Control buttons') }
	];

	const HANZI_SIZE_PRESETS = [
		{ label: 'XS', value: '1.5em' },
		{ label: 'S',  value: '2em'   },
		{ label: 'M',  value: '2.5em' },
		{ label: 'L',  value: '3.5em' },
		{ label: 'XL', value: '5em'   }
	];

	const TEXT_SIZE_PRESETS = [
		{ label: 'XS', value: '0.75em' },
		{ label: 'S',  value: '0.875em'},
		{ label: 'M',  value: '1em'    },
		{ label: 'L',  value: '1.25em' },
		{ label: 'XL', value: '1.5em'  }
	];

	const FONT_OPTIONS = [
		{ value: 'default', label: msg('Default') },
		{ value: 'kaiti',   label: '楷体 Kaiti' },
		{ value: 'songti',  label: '宋体 Songti' }
	];

	const BG_PRESETS = ['#ffffff', '#fdf6e3', '#1e1e2e', '#f0f4f8', '#fff8f0'];

	// Field name (as used in items) → CardElementId, for position neighbours.
	const FIELD_TO_EL: Record<string, CardElementId> = {
		Simplified: 'simplified',
		Traditional: 'traditional',
		Pinyin: 'pinyin',
		Zhuyin: 'zhuyin',
		PartOfSpeech: 'partOfSpeech',
		SimpleMeaning: 'simpleMeaning',
		Definitions: 'definitions',
		Breakdown: 'breakdown',
		Radical: 'radical',
		HskLevel: 'hskLevel',
		Frequency: 'frequency',
		Examples: 'examples',
		Audio: 'audio'
	};

	// ── Per-element helpers ───────────────────────────────────────────────────

	function getStyle(): ElementStyle {
		if (!selectedElement) return {};
		return localES[selectedElement] ?? {};
	}

	function setStyle(patch: Partial<ElementStyle>) {
		if (!selectedElement) return;
		setStyleFor(selectedElement, patch);
	}

	function clearStyle(key: keyof ElementStyle) {
		if (!selectedElement) return;
		const next = { ...(localES[selectedElement] ?? {}) };
		delete next[key];
		patchCard({ elementStyles: { ...localES, [selectedElement]: next } });
	}

	function isHidden(id: CardElementId): boolean {
		return localES[id]?.visible === false;
	}

	function toggleVisible(id: CardElementId) {
		const current = localES[id]?.visible;
		setStyleFor(id, { visible: current === false ? true : false });
	}

	function setStyleFor(id: CardElementId, patch: Partial<ElementStyle>) {
		patchCard({ elementStyles: { ...localES, [id]: { ...(localES[id] ?? {}), ...patch } } });
	}

	// Move the selected chrome element (hr / controls) up or down past a neighbour
	// by swapping their flex `order`. Neighbours come from the answer side, where
	// the controls + separator live.
	function moveElement(id: CardElementId, dir: -1 | 1) {
		const blocks: CardElementId[] = [
			'controlButtons',
			'hr',
			...backItems.map((f) => FIELD_TO_EL[f]).filter(Boolean)
		];
		const uniq = [...new Set(blocks)];
		const sorted = uniq.sort((a, b) => elementOrder(localES, a) - elementOrder(localES, b));
		const i = sorted.indexOf(id);
		const j = i + dir;
		if (i < 0 || j < 0 || j >= sorted.length) return;
		const other = sorted[j];
		const oi = elementOrder(localES, id);
		const oj = elementOrder(localES, other);
		patchCard({
			elementStyles: {
				...localES,
				[id]: { ...(localES[id] ?? {}), order: oj },
				[other]: { ...(localES[other] ?? {}), order: oi }
			}
		});
	}

	// Determine which property group to show for the selected element.
	type ElKind = 'card' | 'hanzi' | 'text' | 'chips' | 'hr' | 'button';
	const EL_KIND: Record<CardElementId, ElKind> = {
		card:           'card',
		simplified:     'hanzi',
		traditional:    'hanzi',
		pinyin:         'text',
		zhuyin:         'text',
		partOfSpeech:   'chips',
		simpleMeaning:  'text',
		definitions:    'text',
		breakdown:      'text',
		radical:        'chips',
		hskLevel:       'text',
		frequency:      'text',
		examples:       'text',
		exampleSimplified:  'text',
		exampleTraditional: 'text',
		examplePinyin:      'text',
		exampleTranslation: 'text',
		audio:          'button',
		hr:             'hr',
		controlButtons: 'button'
	};

	const selKind = $derived(selectedElement ? EL_KIND[selectedElement] : null);
	const selStyle = $derived(getStyle());
	const colorize = $derived(!localT.mono && localT.colorHanzi);
	const canMove = $derived(selectedElement === 'hr' || selectedElement === 'controlButtons');

	// ── Segmented button helper ───────────────────────────────────────────────

	function segClass(active: boolean) {
		return (
			'flex-1 py-1 text-xs transition ' +
			(active ? 'bg-fill text-on-fill' : 'text-muted hover:bg-sunk')
		);
	}

	// ── Save / Cancel / Reset ─────────────────────────────────────────────────

	function save() {
		try {
			localStorage.setItem(CARD_STYLE_LS_KEY, JSON.stringify(template));
		} catch (_) {/* ignore storage errors */}
		onclose?.();
	}

	// Revert every live edit (template + all card types) to the open-time snapshot.
	function cancel() {
		template = JSON.parse(JSON.stringify(snapshot.template));
		tabContent = JSON.parse(JSON.stringify(snapshot.tabContent));
		onclose?.();
	}

	// Reset only the active card type's element styles + groups.
	function reset() {
		patchCard({ elementStyles: {}, groups: [] });
		selectedElement = null;
		selectedGroup = null;
	}

	// Mutate the deck-wide template immutably (tone palette / font / colours).
	function patchTemplate(patch: Partial<TemplateOpts>) {
		template = { ...template, ...patch };
	}
	function setToneColor(k: (typeof TONE_KEYS)[number], value: string) {
		template = { ...template, toneColors: { ...template.toneColors, [k]: value } };
	}
	function handleOverlay(e: MouseEvent) { if (e.target === e.currentTarget) cancel(); }
</script>

<div
	class="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px]"
	role="presentation"
	onclick={handleOverlay}
	onkeydown={(e) => e.key === 'Escape' && cancel()}
>
	<div
		class="absolute inset-3 flex flex-col overflow-hidden rounded-panel bg-surface shadow-raised md:inset-6"
		role="dialog"
		aria-label={tr('Card Customiser')}
	>
		<!-- Header -->
		<div class="flex shrink-0 items-center justify-between border-b border-line px-5 py-3">
			<div>
				<h2 class="text-base font-semibold text-ink">{tr('Advanced card designer')}{current ? ` — ${current}` : ''}</h2>
				<p class="text-xs text-muted">{tr('Per card type. Click any element in the preview to customise it. Mirrors exactly in the Anki export.')}</p>
			</div>
			<div class="flex items-center gap-2">
				<div class="inline-flex overflow-hidden rounded-lg border border-line">
					<button
						class="flex items-center justify-center p-2 transition {!mobilePreview ? 'bg-fill text-on-fill' : 'text-muted hover:bg-sunk'}"
						onclick={() => (mobilePreview = false)} title={tr('Desktop')}
					><Monitor size={16} /></button>
					<button
						class="flex items-center justify-center p-2 transition {mobilePreview ? 'bg-fill text-on-fill' : 'text-muted hover:bg-sunk'}"
						onclick={() => (mobilePreview = true)} title={tr('Mobile')}
					><Smartphone size={16} /></button>
				</div>
				<button onclick={cancel} class="rounded-lg p-2 text-muted hover:bg-sunk" aria-label={tr('Close')}><X size={18} /></button>
			</div>
		</div>

		<!-- Card-type switcher (only when there is more than one) -->
		{#if tabs.length > 1}
			<div class="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-sunk px-4 py-2">
				<span class="me-1 text-[13px] text-muted font-semibold">{tr('Card type')}</span>
				{#each tabs as t, i (t)}
					<button
						class="rounded-md px-3 py-1 text-xs transition {activeTab === i
							? 'bg-fill text-on-fill'
							: 'text-muted hover:bg-sunk'}"
						onclick={() => { activeTab = i; selectedElement = null; }}
					>{t}</button>
				{/each}
			</div>
		{/if}

		<!-- Body -->
		<div class="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">

			<!-- ── Left: element list + properties ─────────────── -->
			<div class="flex max-h-[45vh] w-full min-h-0 shrink-0 flex-col overflow-y-auto border-b border-line md:max-h-none md:w-64 md:overflow-y-auto md:border-b-0 md:border-e xl:w-72">

				<!-- Card theme -->
				<div class="border-b border-line p-3">
					<p class="mb-2 text-[13px] text-muted font-semibold">{tr('Card theme')}</p>
					<div class="flex flex-wrap gap-1.5">
						<button
							class="rounded-full border px-2.5 py-0.5 text-[13px] transition {!localT.cardTheme ? 'border-transparent bg-fill text-on-fill' : 'border-line text-muted hover:border-accent'}"
							onclick={() => patchTemplate({ cardTheme: '' })}
						>{tr('None')}</button>
						{#each CARD_THEME_GROUPS as g (g.id)}
							<button
								class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[13px] transition {localT.cardTheme === g.id ? 'border-transparent bg-fill text-on-fill' : 'border-line text-muted hover:border-accent'}"
								onclick={() => patchTemplate({ cardTheme: g.id })}
							>
								<span class="relative flex h-3 w-3 shrink-0 overflow-hidden rounded-full">
									<span class="absolute inset-0 w-1/2" style="background:{g.swatch[0]}"></span>
									<span class="absolute inset-0 left-1/2" style="background:{g.swatch[1]}"></span>
								</span>
								{tr(g.label)}
							</button>
						{/each}
					</div>
					{#if localT.cardTheme}
						<div class="mt-2 inline-flex overflow-hidden rounded border border-line">
							{#each (['auto', 'light', 'dark'] as const) as m}
								<button
									class="px-2.5 py-0.5 text-[13px] capitalize transition {localT.cardThemeMode === m ? 'bg-fill text-on-fill' : 'text-muted hover:text-ink'}"
									onclick={() => patchTemplate({ cardThemeMode: m })}
								>{m}</button>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Global tone settings -->
				<div class="border-b border-line p-3">
					<p class="mb-2 text-[13px] text-muted font-semibold">{tr('Global (whole deck)')}</p>
					<div class="mb-2 inline-flex w-full overflow-hidden rounded-lg border border-line">
						<button class={segClass(!localT.mono)} onclick={() => patchTemplate({ mono: false })}>{tr('Tone colors')}</button>
						<button class={segClass(localT.mono)} onclick={() => patchTemplate({ mono: true })}>{tr('Black & white')}</button>
					</div>
					<label class="mb-1 flex items-center gap-2 text-xs {localT.mono ? 'opacity-40' : ''}">
						<input type="checkbox" class="h-3.5 w-3.5 accent-accent" checked={localT.colorHanzi} onchange={(e) => patchTemplate({ colorHanzi: (e.target as HTMLInputElement).checked })} disabled={localT.mono} /> {tr('Color hanzi')}
					</label>
					<label class="mb-2 flex items-center gap-2 text-xs {localT.mono ? 'opacity-40' : ''}">
						<input type="checkbox" class="h-3.5 w-3.5 accent-accent" checked={localT.colorPinyin} onchange={(e) => patchTemplate({ colorPinyin: (e.target as HTMLInputElement).checked })} disabled={localT.mono} /> {tr('Color pinyin')}
					</label>
					<label class="mb-2 flex items-center gap-2 text-xs">
						<input type="checkbox" class="h-3.5 w-3.5 accent-accent" checked={localT.commonPinyinOnly} onchange={(e) => patchTemplate({ commonPinyinOnly: (e.target as HTMLInputElement).checked })} /> {tr('Most common pinyin only')}
					</label>

					<!-- Tone palette -->
					<div class="{localT.mono ? 'opacity-40' : ''}">
						<p class="mb-1 text-[13px] font-medium text-muted">{tr('Tone palette')}</p>
						<select
							value={localT.tonePreset}
							disabled={localT.mono}
							onchange={(e) => patchTemplate({ tonePreset: (e.target as HTMLSelectElement).value })}
							class="mb-1.5 w-full rounded-lg border border-line px-2 py-1.5 text-xs"
						>
							{#each TONE_PRESETS as p (p.id)}<option value={p.id}>{tr(p.label)}</option>{/each}
							<option value="custom">{tr('Custom…')}</option>
						</select>
						<div class="flex items-center gap-1">
							{#each TONE_KEYS as k (k)}
								{#if localT.tonePreset === 'custom'}
									<input type="color" value={localT.toneColors[k]} disabled={localT.mono}
										oninput={(e) => setToneColor(k, (e.target as HTMLInputElement).value)}
										class="h-6 w-6 cursor-pointer rounded border border-line p-0.5" title={tr('Tone {k}', { k })} />
								{:else}
									<span class="inline-flex h-5 w-5 items-center justify-center rounded text-[13px] font-semibold text-white" style="background-color:{previewPalette[k]}" title={tr('Tone {k}', { k })}>{k}</span>
								{/if}
							{/each}
						</div>
					</div>
				</div>

				<!-- Element list -->
				<div class="border-b border-line p-3">
					<p class="mb-2 text-[13px] text-muted font-semibold">{tr('Elements — click to select')}</p>
					<div class="flex flex-wrap gap-1">
						{#each ALL_ELEMENTS as el (el.id)}
							<button
								class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[13px] transition
									{selectedElement === el.id
										? 'border-transparent bg-fill text-on-fill'
										: isHidden(el.id)
											? 'border-line bg-sunk text-muted'
											: 'border-line text-muted hover:border-accent'}"
								onclick={() => { selectedElement = selectedElement === el.id ? null : el.id; selectedGroup = null; }}
							>
								{tr(el.label)}
								{#if isHidden(el.id)}<EyeOff size={9} />{/if}
							</button>
						{/each}
					</div>
				</div>

				<!-- Element groups -->
				<div class="border-b border-line p-3">
					<p class="mb-2 text-[13px] text-muted font-semibold">{tr('Groups — row / column containers')}</p>
					{#if cardGroups.length}
						<div class="mb-2 flex flex-wrap gap-1">
							{#each cardGroups as g (g.id)}
								<button
									class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[13px] transition
										{selectedGroup === g.id ? 'border-transparent bg-fill text-on-fill' : 'border-line text-muted hover:border-accent'}"
									onclick={() => { selectedGroup = selectedGroup === g.id ? null : g.id; selectedElement = null; }}
								>{g.display === 'flex' ? (g.direction === 'row' ? tr('Row') : tr('Column')) : tr('Block')} · {g.members.length}</button>
							{/each}
						</div>
					{/if}
					{#if groupableElements.length >= 2}
						<p class="mb-1 text-[13px] text-muted">{tr('Pick 2+ elements, then group them:')}</p>
						<div class="flex flex-wrap gap-1">
							{#each groupableElements as el (el.id)}
								<button
									class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[13px] transition
										{groupSel.has(el.id) ? 'border-accent bg-sunk text-ink' : 'border-line text-muted hover:border-accent'}"
									onclick={() => toggleGroupSel(el.id)}
								>{tr(el.label)}</button>
							{/each}
						</div>
						<button
							class="mt-2 min-h-9 w-full cursor-pointer rounded-full border-0 bg-fill text-xs font-semibold text-on-fill transition active:scale-[0.98] disabled:opacity-40"
							disabled={groupSel.size < 2}
							onclick={createGroup}
						>{groupSel.size ? tr('Group {n} selected', { n: groupSel.size }) : tr('Group selected')}</button>
					{:else if !cardGroups.length}
						<p class="text-[13px] text-muted">{tr('Add 2+ fields to a side to group them.')}</p>
					{/if}

					<!-- Selected group properties (layout + container style) -->
					{#if selGroupObj}
						{@const g = selGroupObj}
						<div class="mt-3 space-y-3 rounded-card bg-sunk p-2.5">
							<div class="flex items-center justify-between">
								<p class="text-[13px] font-semibold text-ink">{tr('Group ({n} items)', { n: g.members.length })}</p>
								<button class="rounded-full px-2 py-0.5 text-[13px] font-semibold text-err-ink transition hover:bg-err-soft" onclick={() => ungroup(g.id)}>{tr('Ungroup')}</button>
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Layout')}</p>
								<div class="inline-flex w-full overflow-hidden rounded-lg border border-line bg-surface">
									<button class={segClass(g.display === 'flex' && g.direction === 'row')} onclick={() => setGroupProp({ display: 'flex', direction: 'row' })}>{tr('Row')}</button>
									<button class={segClass(g.display === 'flex' && g.direction === 'column')} onclick={() => setGroupProp({ display: 'flex', direction: 'column' })}>{tr('Column')}</button>
									<button class={segClass(g.display === 'block')} onclick={() => setGroupProp({ display: 'block' })}>{tr('Block')}</button>
								</div>
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Background')}</p>
								<div class="flex items-center gap-2">
									<input type="color" value={g.style.backgroundColor ?? '#ffffff'}
										oninput={(e) => setGroupStyle({ backgroundColor: (e.target as HTMLInputElement).value })}
										class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
									<button onclick={() => clearGroupStyle('backgroundColor')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
								</div>
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Border')}</p>
								<div class="inline-flex w-full overflow-hidden rounded-lg border border-line bg-surface">
									{#each [{ l: tr('None'), v: 'none' }, { l: tr('Solid^line'), v: 'solid' }, { l: tr('Dashed'), v: 'dashed' }, { l: tr('Dotted'), v: 'dotted' }] as b (b.v)}
										<button class={segClass((g.style.borderStyle ?? 'none') === b.v)}
											onclick={() => (b.v === 'none' ? clearGroupStyle('borderStyle') : setGroupStyle({ borderStyle: b.v }))}>{b.l}</button>
									{/each}
								</div>
								{#if g.style.borderStyle && g.style.borderStyle !== 'none'}
									<div class="mt-1 grid grid-cols-2 gap-2">
										<input type="color" value={g.style.borderColor ?? '#d4d4d4'}
											oninput={(e) => setGroupStyle({ borderColor: (e.target as HTMLInputElement).value })}
											class="h-8 w-full cursor-pointer rounded border border-line p-0.5" />
										<UnitInput value={g.style.borderWidth ?? ''} placeholder="1"
											onchange={(v) => (v ? setGroupStyle({ borderWidth: v }) : clearGroupStyle('borderWidth'))} />
									</div>
								{/if}
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Corner radius')}</p>
								<UnitInput value={g.style.borderRadius ?? ''} placeholder="8"
									onchange={(v) => (v ? setGroupStyle({ borderRadius: v }) : clearGroupStyle('borderRadius'))} />
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Padding')}</p>
								<UnitInput value={g.style.padding ?? ''} placeholder="8"
									onchange={(v) => (v ? setGroupStyle({ padding: v }) : clearGroupStyle('padding'))} />
							</div>
							<div>
								<p class="mb-1 text-xs font-medium">{tr('Spacing above / below')}</p>
								<div class="grid grid-cols-2 gap-2">
									<UnitInput value={g.style.marginTop ?? ''} placeholder={tr('top')}
										onchange={(v) => (v ? setGroupStyle({ marginTop: v }) : clearGroupStyle('marginTop'))} />
									<UnitInput value={g.style.marginBottom ?? ''} placeholder={tr('bottom')}
										onchange={(v) => (v ? setGroupStyle({ marginBottom: v }) : clearGroupStyle('marginBottom'))} />
								</div>
							</div>
						</div>
					{/if}
				</div>

				<!-- Fields on front / back (so the user needn't close the dialog) -->
				{#if order.length}
					<div class="border-b border-line p-3">
						<button
							class="mb-2 flex w-full items-center gap-1.5 text-start"
							onclick={() => (fieldsCollapsed = !fieldsCollapsed)}
							aria-expanded={!fieldsCollapsed}
						>
							<ChevronDown size={12} class="text-muted transition {fieldsCollapsed ? '-rotate-90' : ''}" />
							<span class="text-[13px] text-muted font-semibold">{tr('Fields — front / back')}</span>
						</button>
						{#if !fieldsCollapsed}
							<div class="rounded-lg border border-line">
								<div class="grid grid-cols-[1fr_2rem_2rem] items-center gap-1 border-b border-line px-2 py-1.5">
									<span class="text-[13px] text-muted">{tr('Field')}</span>
									<span class="text-center text-[13px] text-muted">F</span>
									<span class="text-center text-[13px] text-muted">B</span>
								</div>
								{#each order as item, i (item)}
									<div class="grid grid-cols-[1fr_2rem_2rem] items-center gap-1 px-2 py-1.5 text-xs {i > 0 ? 'border-t border-line' : ''}">
											<span class="flex items-center gap-1">
												<span class="truncate text-muted">{tr(fieldLabels[item] ?? item)}</span>
												<span class="ms-auto flex flex-col">
													<button class="text-muted hover:text-ink disabled:opacity-20" disabled={i === 0} onclick={() => moveField(i, -1)} aria-label={tr('move up')}><ChevronUp size={11} /></button>
													<button class="text-muted hover:text-ink disabled:opacity-20" disabled={i === order.length - 1} onclick={() => moveField(i, 1)} aria-label={tr('move down')}><ChevronDown size={11} /></button>
												</span>
											</span>
											<input
												type="checkbox"
												class="mx-auto h-3.5 w-3.5 accent-accent"
												checked={front.includes(`front${item}`)}
												onchange={() => toggleField(item, 'front')}
												aria-label="{tr(fieldLabels[item] ?? item)}: {tr('Front')}"
											/>
											<input
												type="checkbox"
												class="mx-auto h-3.5 w-3.5 accent-accent"
												checked={back.includes(`back${item}`)}
												onchange={() => toggleField(item, 'back')}
												aria-label="{tr(fieldLabels[item] ?? item)}: {tr('Back^side')}"
											/>
										</div>
								{/each}
							</div>
						{/if}
					</div>
				{/if}

				<!-- Properties panel for selected element -->
				<div class="p-3">
					{#if !selectedElement}
						<p class="mt-4 text-center text-xs text-muted">{tr('Click an element chip above or click directly in the card preview to select it.')}</p>
					{:else}
						<div class="space-y-4">
							<div class="flex items-center justify-between">
								<p class="text-[13px] text-muted font-semibold">
									{tr(ALL_ELEMENTS.find((e) => e.id === selectedElement)?.label ?? '')}
								</p>
								<!-- Visibility toggle (skip for 'card') -->
								{#if selectedElement !== 'card'}
									<button
										class="flex items-center gap-1 rounded px-2 py-0.5 text-[13px] transition
											{isHidden(selectedElement) ? 'bg-line text-muted' : 'bg-fill text-on-fill'}"
										onclick={() => toggleVisible(selectedElement!)}
									>
										{#if isHidden(selectedElement)}<EyeOff size={10} /> {tr('Hidden')}{:else}<Eye size={10} /> {tr('Visible')}{/if}
									</button>
								{/if}
							</div>

							<!-- Position (hr / control buttons) -->
							{#if canMove}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Position')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										<button class="flex flex-1 items-center justify-center gap-1 py-1.5 text-xs text-muted transition hover:bg-sunk"
											onclick={() => moveElement(selectedElement!, -1)}><ChevronUp size={14} /> {tr('Up')}</button>
										<button class="flex flex-1 items-center justify-center gap-1 py-1.5 text-xs text-muted transition hover:bg-sunk border-s border-line"
											onclick={() => moveElement(selectedElement!, 1)}><ChevronDown size={14} /> {tr('Down')}</button>
									</div>
									<p class="mt-1 text-[13px] text-muted">{tr('Moves the element up or down on the answer side.')}</p>
								</div>
							{/if}

							<!-- ── Card properties ── -->
							{#if selKind === 'card'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Background')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.backgroundColor ?? '#ffffff'}
											oninput={(e) => setStyle({ backgroundColor: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<div class="flex gap-1">
											{#each BG_PRESETS as p (p)}
												<button onclick={() => setStyle({ backgroundColor: p })}
													class="h-6 w-6 rounded border-2 transition {selStyle.backgroundColor === p ? 'border-accent' : 'border-line'}"
													style:background={p} title={p} aria-label={p}></button>
											{/each}
										</div>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Text color (whole card)')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.color ?? '#000000'}
											oninput={(e) => setStyle({ color: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<button onclick={() => clearStyle('color')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Padding')}</p>
									<UnitInput value={selStyle.padding ?? ''} placeholder="16"
										onchange={(v) => (v ? setStyle({ padding: v }) : clearStyle('padding'))} />
								</div>

							<!-- ── Hanzi properties ── -->
							{:else if selKind === 'hanzi'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Size')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each HANZI_SIZE_PRESETS as p (p.value)}
											<button class={segClass(selStyle.fontSize === p.value)}
												onclick={() => setStyle({ fontSize: p.value })}>{tr(p.label)}</button>
										{/each}
									</div>
									<div class="mt-1">
										<UnitInput value={selStyle.fontSize ?? ''} placeholder={tr('custom')}
											onchange={(v) => (v ? setStyle({ fontSize: v }) : clearStyle('fontSize'))} />
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Font')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each FONT_OPTIONS as f (f.value)}
											<button class={segClass(selStyle.fontFamily === f.value || (!selStyle.fontFamily && f.value === 'default'))}
												onclick={() => setStyle({ fontFamily: f.value })}>{tr(f.label)}</button>
										{/each}
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Color')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.color ?? '#000000'}
											oninput={(e) => setStyle({ color: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<button onclick={() => clearStyle('color')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Weight')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each [{ l:tr('Regular'), v:'400' }, { l:tr('Semibold'), v:'600' }, { l:tr('Bold'), v:'700' }] as w (w.v)}
											<button class={segClass(selStyle.fontWeight === w.v)}
												onclick={() => setStyle({ fontWeight: w.v })}>{w.l}</button>
										{/each}
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Letter spacing')}</p>
									<input type="text" placeholder={tr('e.g. 0.05em')} value={selStyle.letterSpacing ?? ''}
										oninput={(e) => { const v = (e.target as HTMLInputElement).value; v ? setStyle({ letterSpacing: v }) : clearStyle('letterSpacing'); }}
										class="w-full rounded-lg border border-line px-2 py-1.5 text-xs" />
								</div>

							<!-- ── Text properties ── -->
							{:else if selKind === 'text'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Size')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each TEXT_SIZE_PRESETS as p (p.value)}
											<button class={segClass(selStyle.fontSize === p.value)}
												onclick={() => setStyle({ fontSize: p.value })}>{tr(p.label)}</button>
										{/each}
									</div>
									<div class="mt-1">
										<UnitInput value={selStyle.fontSize ?? ''} placeholder={tr('custom')}
											onchange={(v) => (v ? setStyle({ fontSize: v }) : clearStyle('fontSize'))} />
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Color')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.color ?? '#000000'}
											oninput={(e) => setStyle({ color: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<button onclick={() => clearStyle('color')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Weight')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each [{ l:tr('Regular'), v:'400' }, { l:tr('Semibold'), v:'600' }, { l:tr('Bold'), v:'700' }] as w (w.v)}
											<button class={segClass(selStyle.fontWeight === w.v)}
												onclick={() => setStyle({ fontWeight: w.v })}>{w.l}</button>
										{/each}
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Line height')}</p>
									<input type="text" placeholder="e.g. 1.5" value={selStyle.lineHeight ?? ''}
										oninput={(e) => { const v = (e.target as HTMLInputElement).value; v ? setStyle({ lineHeight: v }) : clearStyle('lineHeight'); }}
										class="w-full rounded-lg border border-line px-2 py-1.5 text-xs" />
								</div>
								{#if selectedElement === 'definitions'}
									<label class="flex items-center gap-2 text-xs">
										<input type="checkbox" class="h-3.5 w-3.5 accent-accent" bind:checked={localT.collapseDict} /> {tr('Collapse dictionary')}
									</label>
								{/if}

							<!-- ── Chips (Part of Speech) ── -->
							{:else if selKind === 'chips'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Chip color')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.color ?? '#666666'}
											oninput={(e) => setStyle({ color: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Size')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each TEXT_SIZE_PRESETS as p (p.value)}
											<button class={segClass(selStyle.fontSize === p.value)}
												onclick={() => setStyle({ fontSize: p.value })}>{tr(p.label)}</button>
										{/each}
									</div>
								</div>

							<!-- ── HR separator ── -->
							{:else if selKind === 'hr'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Color')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.borderColor ?? '#e5e7eb'}
											oninput={(e) => setStyle({ borderColor: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<button onclick={() => clearStyle('borderColor')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Thickness')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each [{ l:tr('Thin'), v:'1px' }, { l:tr('Medium'), v:'2px' }, { l:tr('Thick'), v:'4px' }] as t (t.v)}
											<button class={segClass(selStyle.borderWidth === t.v)}
												onclick={() => setStyle({ borderWidth: t.v })}>{t.l}</button>
										{/each}
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Spacing (margin)')}</p>
									<UnitInput value={selStyle.marginTop ?? ''} placeholder="8"
										onchange={(v) => (v ? setStyle({ marginTop: v, marginBottom: v }) : (clearStyle('marginTop'), clearStyle('marginBottom')))} />
								</div>

							<!-- ── Button ── -->
							{:else if selKind === 'button'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Background')}</p>
									<div class="flex items-center gap-2">
										<input type="color" value={selStyle.backgroundColor ?? '#5b6a9e'}
											oninput={(e) => setStyle({ backgroundColor: (e.target as HTMLInputElement).value })}
											class="h-8 w-9 cursor-pointer rounded border border-line p-0.5" />
										<button onclick={() => clearStyle('backgroundColor')} class="text-[13px] text-muted hover:text-ink">{tr('Reset')}</button>
									</div>
								</div>
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Size')}</p>
									<UnitInput value={selStyle.fontSize ?? ''} placeholder={tr('size')}
										onchange={(v) => (v ? setStyle({ fontSize: v }) : clearStyle('fontSize'))} />
								</div>
							{/if}

							<!-- Alignment — every non-card element; positions it within the card window -->
							{#if selectedElement !== 'card'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Alignment (in card)')}</p>
									<div class="inline-flex w-full overflow-hidden rounded-lg border border-line">
										{#each [{ v: 'left', l: tr('Align left'), I: AlignLeft }, { v: 'center', l: tr('Align center'), I: AlignCenter }, { v: 'right', l: tr('Align right'), I: AlignRight }] as o (o.v)}
											<button class="flex flex-1 items-center justify-center py-1.5 transition {selStyle.textAlign === o.v ? 'bg-fill text-on-fill' : 'text-muted hover:bg-sunk'}"
												onclick={() => setStyle({ textAlign: o.v as 'left'|'center'|'right' })} aria-label={o.l}><o.I size={14} /></button>
										{/each}
									</div>
								</div>
							{/if}

							<!-- Spacing — available for all non-card elements -->
							{#if selectedElement !== 'card'}
								<div>
									<p class="mb-1 text-xs font-medium">{tr('Spacing above / below')}</p>
									<div class="grid grid-cols-2 gap-2">
										<div>
											<p class="mb-0.5 text-[13px] text-muted">{tr('Above')}</p>
											<UnitInput value={selStyle.marginTop ?? ''} placeholder={tr('top')}
												onchange={(v) => (v ? setStyle({ marginTop: v }) : clearStyle('marginTop'))} />
										</div>
										<div>
											<p class="mb-0.5 text-[13px] text-muted">{tr('Below')}</p>
											<UnitInput value={selStyle.marginBottom ?? ''} placeholder={tr('bottom')}
												onchange={(v) => (v ? setStyle({ marginBottom: v }) : clearStyle('marginBottom'))} />
										</div>
									</div>
								</div>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<!-- ── Right: live interactive preview ─────────────── -->
			<div class="flex flex-1 flex-col items-center overflow-y-auto bg-sunk p-6">
				<div class="mb-3 inline-flex items-center gap-1.5 rounded-full bg-line px-3 py-1 text-[13px] text-muted">
					{#if mobilePreview}<Smartphone size={11} /> {tr('Mobile — 375 px')}{:else}<Monitor size={11} /> {tr('Desktop')}{/if}
				</div>

				<div class="space-y-3 transition-all duration-300 {mobilePreview ? 'w-[375px]' : 'w-full max-w-lg'}">
					<CardPreview
						label={tr('Front')}
						side="front"
						items={frontItems}
						colorize={colorize}
						font={localT.font}
						collapseDict={localT.collapseDict}
						commonPinyinOnly={localT.commonPinyinOnly}
						elementStyles={localES}
						groups={cardGroups}
						{order}
						toneColors={previewPalette}
						cardTheme={localT.cardTheme}
						cardThemeMode={localT.cardThemeMode}
						interactive={true}
						bind:selectedElement
						bind:selectedGroup
					/>
					<CardPreview
						label={tr('Back^side')}
						side="back"
						items={backItems}
						colorize={colorize}
						font={localT.font}
						collapseDict={localT.collapseDict}
						commonPinyinOnly={localT.commonPinyinOnly}
						elementStyles={localES}
						groups={cardGroups}
						{order}
						toneColors={previewPalette}
						cardTheme={localT.cardTheme}
						cardThemeMode={localT.cardThemeMode}
						interactive={true}
						bind:selectedElement
						bind:selectedGroup
					/>
				</div>

				<p class="mt-4 max-w-sm text-center text-[13px] text-muted">
					{tr('Click any element in the preview or use the element chips to select and style it. Changes mirror exactly in your Anki export.')}
				</p>
			</div>
		</div>

		<!-- Footer -->
		<div class="flex shrink-0 items-center justify-between border-t border-line px-5 py-3">
			<button onclick={reset} class="flex items-center gap-1.5 text-xs text-muted hover:text-ink">
				<RotateCcw size={13} /> {tr('Reset this card to defaults')}
			</button>
			<div class="flex items-center gap-2">
				<button onclick={cancel} class="rounded-lg border border-line px-4 py-2 text-sm text-muted hover:bg-sunk">{tr('Cancel')}</button>
				<button onclick={save} class={buttonClass('primary', 'sm')}>{tr('Save customisation')}</button>
			</div>
		</div>
	</div>
</div>
