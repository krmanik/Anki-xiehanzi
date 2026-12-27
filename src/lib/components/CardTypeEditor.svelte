<script lang="ts">
	import CircleX from '@lucide/svelte/icons/circle-x';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import Plus from '@lucide/svelte/icons/plus';
	import PresetConfirmModal from '$lib/components/PresetConfirmModal.svelte';
	import PickerModal from '$lib/components/PickerModal.svelte';
	import { CONTROL_BUTTONS_TOKEN, SEPARATOR_TOKEN } from '$lib/deckTemplate';
	import { CARD_PRESETS, presetToCard, presetNeedsAudio, type CardPreset } from '$lib/cardPresets';
	import { newCard, fieldLabels, WRITING } from '$lib/cardEditorModel';
	import type { TabContent } from '$lib/deck';
	import { tr } from '$lib/tr';

	let {
		tabs = $bindable(),
		tabContent = $bindable(),
		activeTab = $bindable(),
		order = $bindable(),
		includeAudio = $bindable(),
		onshowcustomizer
	}: {
		tabs: string[];
		tabContent: TabContent;
		activeTab: number;
		order: string[];
		includeAudio: boolean;
		onshowcustomizer: () => void;
	} = $props();

	let pendingPreset = $state<CardPreset | null>(null);
	// Preset list lives in a picker modal so the front doesn't show all options.
	let showPresetPicker = $state(false);

	// ---- card-type tabs ----
	function findNextTabNumber() {
		let n = 1;
		while (tabs.includes(`Card ${n}`)) n++;
		return n;
	}

	function handleAddTab() {
		const name = `Card ${findNextTabNumber()}`;
		tabs = [...tabs, name];
		tabContent = { ...tabContent, [name]: newCard() };
		activeTab = tabs.length - 1;
	}

	// Unique tab name from a desired base (e.g. "Beginner", "Beginner 2").
	function uniqueTabName(base: string) {
		if (!tabs.includes(base)) return base;
		let n = 2;
		while (tabs.includes(`${base} ${n}`)) n++;
		return `${base} ${n}`;
	}

	function applyPresetReplace(preset: CardPreset) {
		const card = presetToCard(preset);
		const old = tabs[activeTab];
		const name = uniqueTabName(preset.name);
		const next = { ...tabContent };
		delete next[old];
		next[name] = card;
		tabs = tabs.map((t, i) => (i === activeTab ? name : t));
		tabContent = next;
		if (presetNeedsAudio(preset)) includeAudio = true;
	}

	function applyPresetAdd(preset: CardPreset) {
		const card = presetToCard(preset);
		const name = uniqueTabName(preset.name);
		tabs = [...tabs, name];
		tabContent = { ...tabContent, [name]: card };
		activeTab = tabs.length - 1;
		if (presetNeedsAudio(preset)) includeAudio = true;
	}

	function addPreset(preset: CardPreset) {
		const def = newCard();
		const sig = (c: { front: string[]; back: string[] }) => JSON.stringify([c.front, c.back]);
		const isPristine =
			tabs.length === 1 && !!tabContent[tabs[0]] && sig(tabContent[tabs[0]]) === sig(def);

		if (isPristine) {
			applyPresetReplace(preset);
		} else {
			pendingPreset = preset;
		}
	}

	function confirmPresetReplace() {
		if (pendingPreset) applyPresetReplace(pendingPreset);
		pendingPreset = null;
	}

	function confirmPresetAdd() {
		if (pendingPreset) applyPresetAdd(pendingPreset);
		pendingPreset = null;
	}

	function handleCloseTab(index: number) {
		const removed = tabs[index];
		tabs = tabs.filter((_, i) => i !== index);
		const next = { ...tabContent };
		delete next[removed];
		tabContent = next;
		activeTab = 0;
	}

	function handleCheckboxChange(fieldId: string, side: 'front' | 'back' | 'additional') {
		const current = tabs[activeTab];
		const content = { ...tabContent[current] };
		const isChecked = content[side].includes(fieldId);
		content[side] = isChecked
			? content[side].filter((id) => id !== fieldId)
			: [...content[side], fieldId];
		tabContent = { ...tabContent, [current]: content };
	}

	// ---- field ordering (pointer drag + up/down) ----
	// Pointer Events (not HTML5 DnD) so reorder works on touch screens too —
	// mobile browsers don't emit dragstart/drop from a touch.
	let dragIndex = $state<number | null>(null);
	let listEl = $state<HTMLUListElement | null>(null);

	function moveField(index: number, dir: -1 | 1) {
		const j = index + dir;
		if (j < 0 || j >= order.length) return;
		const next = [...order];
		[next[index], next[j]] = [next[j], next[index]];
		order = next;
	}

	// Index of the list item under the given client Y, or null.
	function indexAt(clientY: number): number | null {
		if (!listEl) return null;
		const items = listEl.querySelectorAll<HTMLElement>('[data-field-index]');
		for (const el of items) {
			const r = el.getBoundingClientRect();
			if (clientY >= r.top && clientY <= r.bottom) {
				return Number(el.dataset.fieldIndex);
			}
		}
		return null;
	}

	function startDrag(index: number, e: PointerEvent) {
		e.preventDefault();
		dragIndex = index;
		(e.target as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onDragMove(e: PointerEvent) {
		if (dragIndex === null) return;
		e.preventDefault();
		const target = indexAt(e.clientY);
		if (target === null || target === dragIndex) return;
		const next = [...order];
		const [moved] = next.splice(dragIndex, 1);
		next.splice(target, 0, moved);
		order = next;
		dragIndex = target;
	}

	function endDrag() {
		dragIndex = null;
	}
</script>

<div class="mt-6 flex items-center gap-3">
	<h3 class="m-0 text-lg font-semibold text-ink">{tr('Card types')}</h3>
	<button
		onclick={onshowcustomizer}
		class="ms-auto flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition hover:border-accent hover:text-ink"
	>
		<Settings2 size={14} />
		{tr('Advanced customisation')}
	</button>
</div>
<p class="mb-2 text-sm text-muted">{tr('Each card type is one card per word in Anki. Pick its fields under "On the card".')}</p>

<div class="mb-4 flex items-center gap-3 rounded-panel bg-sunk p-3">
	<button
		type="button"
		onclick={() => (showPresetPicker = true)}
		class="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink transition hover:border-accent hover:shadow-object"
	>
		<Plus size={15} />
		{tr('Add a ready-made card type')}
	</button>
	<span class="text-xs text-muted">{tr('Beginner, Writing, HSK Exam & more')}</span>
</div>

{#if showPresetPicker}
	<PickerModal
		title={tr('Add a card type')}
		subtitle={tr('Pick a ready-made layout — adjust the fields after.')}
		onclose={() => (showPresetPicker = false)}
	>
		<div class="grid gap-2 sm:grid-cols-2">
			{#each CARD_PRESETS as preset (preset.id)}
				<button
					type="button"
					onclick={() => {
						addPreset(preset);
						showPresetPicker = false;
					}}
					class="rounded-lg border border-line bg-surface px-3 py-2 text-start transition hover:border-accent hover:shadow-object"
				>
					<span class="block text-sm font-semibold text-ink">{tr(preset.name)}</span>
					<span class="block text-[13px] leading-snug text-muted">{tr(preset.description)}</span>
				</button>
			{/each}
		</div>
	</PickerModal>
{/if}

<div>
	<ul class="flex flex-wrap gap-2 border-b border-line">
		{#each tabs as tab, index (tab)}
			<li
				class="flex cursor-pointer items-center gap-1 rounded-t px-3 py-2 text-sm {activeTab ===
				index
					? 'border-b-2 border-accent font-semibold'
					: 'text-muted'}"
			>
				<span
					onclick={() => (activeTab = index)}
					onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (activeTab = index)}
					role="button"
					tabindex="0">{tab}</span
				>
				{#if tabs.length > 1}
					<button onclick={() => handleCloseTab(index)} aria-label={tr('close tab')}>
						<CircleX size={15} />
					</button>
				{/if}
			</li>
		{/each}
		<li class="text-lg text-muted">
			<button class="cursor-pointer px-3 py-2" onclick={handleAddTab} aria-label={tr('add card type')}>+</button>
		</li>
	</ul>

</div>

{#if pendingPreset}
	<PresetConfirmModal
		preset={pendingPreset}
		activeTabName={tabs[activeTab]}
		onreplace={confirmPresetReplace}
		onadd={confirmPresetAdd}
		oncancel={() => (pendingPreset = null)}
	/>
{/if}
