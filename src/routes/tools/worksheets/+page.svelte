<script lang="ts">
	import { PageHeader } from '$lib/ui';
	/** One worksheet generator, one Template dropdown picking which layout it
	 * builds — a single word list, a single options panel, a single Generate
	 * button and preview, whichever template is selected. */
	import { buildWorksheetPdf } from '$lib/pdf/worksheetPdf';
	import { buildPracticeSheetPdf, type PracticeSheetOptions } from '$lib/pdf/practiceSheetPdf';
	import { btnPrimary, btnSecondary } from '$lib/buttonStyles';
	import ToolWordInput from '$lib/components/ToolWordInput.svelte';
	import Download from '@lucide/svelte/icons/download';
	import Check from '@lucide/svelte/icons/check';
	import PaperArt from '$lib/components/scene/PaperArt.svelte';
	import Eye from '@lucide/svelte/icons/eye';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { renderPdfPreview } from '$lib/pdf/preview';
	import { msg, tr, trn } from '$lib/tr';

	type Template = 'practice' | 'study';
	let template = $state<Template>('practice');

	let wordsText = $state('');
	const words = $derived(wordsText.split(/\s+/).filter(Boolean));
	const charCount = $derived(new Set([...words.join('')].filter((ch) => !/\s/.test(ch))).size);

	const fieldLabel = 'text-sm text-muted';
	const fieldInput = 'mt-1 w-full min-h-10 rounded-card border-0 bg-sunk px-3 text-sm text-ink transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent';
	const fieldSelect = fieldInput + ' pe-9';
	const colorInput = 'mt-1 h-9 w-full rounded-md border border-line';

	const GRID_STYLE_OPTIONS: { id: NonNullable<PracticeSheetOptions['gridStyle']>; label: string }[] = [
		{ id: 'blank', label: msg('Blank') },
		{ id: 'tian', label: msg('Crosshair') },
		{ id: 'dotted', label: msg('Dotted cross') },
		{ id: 'mi', label: msg('Diagonal grid') },
		{ id: 'hui', label: msg('Nested box') }
	];

	// ── Shared grid look — the practice grid AND the study page's practice
	// section both draw through this, so picking a box style once applies
	// everywhere a grid appears. ─────────────────────────────────────────
	let gridStyle = $state<PracticeSheetOptions['gridStyle']>('mi');
	let gridColor = $state('#d9d9d9');

	// ── Study page options ────────────────────────────────────────────────
	let boxesPerRow = $state(10);
	let studyTraceCount = $state(5);
	let showStrokeOrder = $state(true);
	let showPinyin = $state(true);
	let showDefinition = $state(true);
	let showVocabulary = $state(true);
	let vocabCount = $state(5);
	let showExamples = $state(true);
	let exampleCount = $state(4);
	let textScale = $state(1);

	function studyOptions() {
		return {
			boxesPerRow,
			traceCount: studyTraceCount,
			gridStyle,
			gridColor,
			showStrokeOrder,
			showPinyin,
			showDefinition,
			showVocabulary,
			vocabCount,
			showExamples,
			exampleCount,
			textScale
		};
	}

	// ── Practice sheet options ───────────────────────────────────────────
	let layout = $state<PracticeSheetOptions['layout']>('grid');
	let unit = $state<PracticeSheetOptions['unit']>('char');
	let gridSize = $state<PracticeSheetOptions['gridSize']>('medium');
	let orientation = $state<PracticeSheetOptions['orientation']>('portrait');
	let phonetics = $state<PracticeSheetOptions['phonetics']>('above');
	let toneColors = $state(true);
	let pinyinRuled = $state(true);
	let showMeaning = $state(false);
	let hintCount = $state(1);
	let hintStrength = $state<PracticeSheetOptions['hintStrength']>('solid');
	let useHintColor = $state(false);
	let hintColor = $state('#212121');
	let strokeOrderMode = $state<PracticeSheetOptions['strokeOrder']>('off');
	let traceCount = $state(4);
	let traceStrength = $state<PracticeSheetOptions['traceStrength']>('faded');
	let traceColor = $state('#9e9e9e');
	let blankCount = $state(0);
	let rowsPerItem = $state(1);
	let fillPage = $state(true);
	let repeatCount = $state(3);

	function practiceOptions(): PracticeSheetOptions {
		return {
			layout,
			unit,
			gridSize,
			orientation,
			gridStyle,
			gridColor,
			phonetics,
			toneColors,
			pinyinRuled,
			showMeaning,
			hintCount,
			hintStrength,
			hintColor: useHintColor ? hintColor : undefined,
			strokeOrder: strokeOrderMode,
			traceCount,
			traceStrength,
			traceColor,
			blankCount,
			rowsPerItem,
			fillPage,
			repeatCount
		};
	}

	// ── Templates — a gallery of starting points, not a fork in the tool.
	// Picking one just fills in the same options above; every field stays
	// editable afterwards. ────────────────────────────────────────────────
	interface TemplateDef {
		id: string;
		name: string;
		description: string;
		apply: () => void;
	}
	const TEMPLATES: TemplateDef[] = [
		{
			id: 'char-grid',
			name: msg('Character Grid'),
			description: msg('One row per character, a plain guide-box grid.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'medium';
				gridStyle = 'mi';
				phonetics = 'above';
				toneColors = true;
				showMeaning = false;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'off';
				traceCount = 4;
				traceStrength = 'faded';
				blankCount = 3;
			}
		},
		{
			id: 'stroke-order',
			name: msg('Stroke Order Practice'),
			description: msg('A cumulative stroke-order preview above every row.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'medium';
				gridStyle = 'tian';
				phonetics = 'above';
				toneColors = true;
				showMeaning = false;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'row';
				traceCount = 3;
				traceStrength = 'faded';
				blankCount = 2;
			}
		},
		{
			id: 'big-bold',
			name: msg('Big & Bold'),
			description: msg('Large boxes, one stroke revealed per box — good for young beginners.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'large';
				gridStyle = 'hui';
				phonetics = 'above';
				toneColors = true;
				showMeaning = false;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'per-box';
				traceCount = 4;
				traceStrength = 'color';
				blankCount = 2;
			}
		},
		{
			id: 'char-meaning',
			name: msg('Character + Meaning'),
			description: msg('Each row adds the character’s English meaning under its pinyin.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'medium';
				gridStyle = 'mi';
				phonetics = 'above';
				toneColors = true;
				showMeaning = true;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'off';
				traceCount = 4;
				traceStrength = 'faded';
				blankCount = 2;
			}
		},
		{
			id: 'blank-drill',
			name: msg('Blank Drill'),
			description: msg('No hints at all — just blank boxes, for testing recall.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 2;
				fillPage = false;
				gridSize = 'small';
				gridStyle = 'dotted';
				phonetics = 'none';
				showMeaning = false;
				hintCount = 0;
				strokeOrderMode = 'off';
				traceCount = 0;
				blankCount = 0;
			}
		},
		{
			id: 'sentence-copybook',
			name: msg('Sentence Copybook'),
			description: msg('The whole line, copied out box by box, repeated down the page.'),
			apply: () => {
				template = 'practice';
				layout = 'sentence';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'medium';
				gridStyle = 'mi';
				orientation = 'landscape';
				phonetics = 'above';
				toneColors = true;
				repeatCount = 3;
			}
		},
		{
			id: 'word-practice',
			name: msg('Word Practice'),
			description: msg('One row per word — a 2-3 character word gets a box for every character in it.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'word';
				rowsPerItem = 1;
				fillPage = false;
				gridSize = 'medium';
				gridStyle = 'mi';
				phonetics = 'above';
				toneColors = true;
				showMeaning = true;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'off';
				traceCount = 3;
				traceStrength = 'faded';
				blankCount = 1;
			}
		},
		{
			id: 'full-page',
			name: msg('Full Page Practice'),
			description: msg('One character (or word) fills the rest of the page with boxes.'),
			apply: () => {
				template = 'practice';
				layout = 'grid';
				unit = 'char';
				rowsPerItem = 1;
				fillPage = true;
				gridSize = 'medium';
				gridStyle = 'mi';
				phonetics = 'above';
				toneColors = true;
				showMeaning = false;
				hintCount = 1;
				hintStrength = 'solid';
				strokeOrderMode = 'off';
				traceCount = 4;
				traceStrength = 'faded';
				blankCount = 0;
			}
		},
		{
			id: 'study-page',
			name: msg('Vocabulary Study Page'),
			description: msg('One rich page per character: card, vocabulary, examples, stroke order, practice grid.'),
			apply: () => {
				template = 'study';
				gridStyle = 'mi';
				boxesPerRow = 10;
				studyTraceCount = 5;
				showStrokeOrder = true;
				showPinyin = true;
				showDefinition = true;
				showVocabulary = true;
				vocabCount = 5;
				showExamples = true;
				exampleCount = 4;
				textScale = 1;
			}
		}
	];
	let activeTemplate = $state('full-page');
	function pickTemplate(t: TemplateDef) {
		activeTemplate = t.id;
		t.apply();
	}

	// ── Build / download / preview — one flow, branching on `template` ─────
	let building = $state(false);
	let error = $state('');
	let unsupported = $state<string[]>([]);

	function save(bytes: Uint8Array, name: string) {
		const url = URL.createObjectURL(new Blob([bytes.slice()], { type: 'application/pdf' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.rel = 'noopener';
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 10_000);
	}

	async function build(list: string[]) {
		return template === 'study'
			? { ...(await buildWorksheetPdf(list, studyOptions())), name: 'worksheet.pdf' }
			: { ...(await buildPracticeSheetPdf(list, practiceOptions())), name: 'practice-sheet.pdf' };
	}

	async function generate() {
		if (!words.length || building) return;
		building = true;
		error = '';
		unsupported = [];
		try {
			const result = await build(words);
			unsupported = result.unsupported;
			save(result.bytes, result.name);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			building = false;
		}
	}

	let openingFull = $state(false);
	async function openFullPreview() {
		if (!words.length || openingFull) return;
		openingFull = true;
		error = '';
		try {
			const result = await build(words);
			const url = URL.createObjectURL(new Blob([result.bytes.slice()], { type: 'application/pdf' }));
			window.open(url, '_blank');
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			openingFull = false;
		}
	}

	// The live preview is the real PDF for the first character only, one
	// page, rendered onto a canvas with pdf.js — pixel-accurate, and unlike a
	// blob-URL iframe/embed it doesn't depend on the browser having its own
	// PDF viewer plugin enabled.
	let previewCanvas = $state<HTMLCanvasElement | undefined>();
	let previewReady = $state(false);
	let previewLoading = $state(false);
	let previewError = $state('');

	let previewToken = 0;
	$effect(() => {
		const list = words;
		const t = template;
		const opts = t === 'study' ? studyOptions() : practiceOptions();
		const token = ++previewToken;
		if (!list.length) {
			previewReady = false;
			previewError = '';
			return;
		}
		const timer = setTimeout(async () => {
			previewLoading = true;
			previewError = '';
			try {
				// Page 1 of the real document — every character that fits on
				// it, not one row — and nothing past it (`maxPages`): building
				// the whole of a 5,000-word list to show one page froze the tab
				// for seconds on every option change.
				const result =
					t === 'study'
						? await buildWorksheetPdf(list, { ...(opts as ReturnType<typeof studyOptions>), maxPages: 1 })
						: await buildPracticeSheetPdf(list, { ...(opts as PracticeSheetOptions), maxPages: 1 });
				if (token !== previewToken || !previewCanvas) return;
				await renderPdfPreview(result.bytes, previewCanvas);
				if (token !== previewToken) return;
				previewReady = true;
			} catch (e) {
				if (token === previewToken) {
					previewReady = false;
					previewError = e instanceof Error ? e.message : String(e);
				}
			} finally {
				if (token === previewToken) previewLoading = false;
			}
		}, 400);
		return () => clearTimeout(timer);
	});
</script>

<div class="mx-auto max-w-[1180px] px-4 pb-8 sm:px-7">
	<PageHeader title={tr('Worksheets')} subtitle={tr('Stroke practice and study pages, as a PDF.')} />

	<ToolWordInput bind:value={wordsText} />
	{#if charCount}
		<p class="mt-2 text-xs text-muted">{trn(charCount, '{n} different character', '{n} different characters')}</p>
	{/if}

	<div class="mt-6">
		<h2 class="mt-0 mb-3 text-[20px] font-bold tracking-[-0.02em] text-ink">{tr('Templates')}</h2>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
			{#each TEMPLATES as t, i (t.id)}
				{@const on = activeTemplate === t.id}
				<button
					type="button"
					aria-pressed={on}
					onclick={() => pickTemplate(t)}
					class="relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border-0 bg-surface p-0 text-start transition-[transform,box-shadow] duration-300 ease-spring hover:-translate-y-0.5 hover:shadow-raised focus-visible:outline-3 focus-visible:outline-accent {on
						? 'shadow-raised ring-3 ring-accent'
						: 'shadow-object'}"
				>
					<span class="block h-[96px] w-full sm:h-[112px]"><PaperArt id={t.id} n={i} /></span>
					{#if on}<span class="absolute top-2 end-2 grid size-7 place-items-center rounded-full bg-fill text-on-fill shadow-raised"><Check class="size-4" strokeWidth={3} /></span>{/if}
					<span class="block px-3.5 pt-2.5 pb-3">
						<span class="block text-[15px] font-bold text-ink">{tr(t.name)}</span>
						<span class="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-muted">{tr(t.description)}</span>
					</span>
				</button>
			{/each}
		</div>
	</div>

	{#snippet boxStylePicker()}
		<p class="mt-4 mb-2 {fieldLabel}">{tr('Box style')}</p>
		<div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
			{#each GRID_STYLE_OPTIONS as opt (opt.id)}
				<button
					type="button"
					onclick={() => (gridStyle = opt.id)}
					class="flex flex-col items-center gap-1 cursor-pointer rounded-xl border bg-surface p-2 transition {gridStyle === opt.id
						? 'border-accent bg-sunk! ring-1 ring-accent'
						: 'border-line hover:border-muted'}"
				>
					<svg viewBox="0 0 40 40" width="36" height="36" class="text-muted">
						<rect x="2" y="2" width="36" height="36" rx="3" fill="none" stroke="currentColor" stroke-width="1.75" />
						{#if opt.id === 'tian' || opt.id === 'mi'}
							<line x1="20" y1="2" x2="20" y2="38" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2.5" />
							<line x1="2" y1="20" x2="38" y2="20" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2.5" />
						{/if}
						{#if opt.id === 'mi'}
							<line x1="2" y1="2" x2="38" y2="38" stroke="currentColor" stroke-width="1" />
							<line x1="2" y1="38" x2="38" y2="2" stroke="currentColor" stroke-width="1" />
						{/if}
						{#if opt.id === 'dotted'}
							<line x1="20" y1="2" x2="20" y2="38" stroke="currentColor" stroke-width="1.5" stroke-dasharray="1 2.5" stroke-linecap="round" />
							<line x1="2" y1="20" x2="38" y2="20" stroke="currentColor" stroke-width="1.5" stroke-dasharray="1 2.5" stroke-linecap="round" />
						{/if}
						{#if opt.id === 'hui'}
							<rect x="9" y="9" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.25" />
						{/if}
					</svg>
					<span class="text-xs leading-tight text-muted">{tr(opt.label)}</span>
				</button>
			{/each}
		</div>
	{/snippet}

	<div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
		<div class="min-w-0 space-y-5">
			{#if template === 'study'}
				<section class="rounded-panel bg-surface p-5 shadow-object">
					<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Character card content')}</h2>
					<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<label class="flex items-center gap-2 text-sm text-muted">
							<input type="checkbox" class="xhz-check" bind:checked={showPinyin} />
							{tr('Pinyin')}
						</label>
						<label class="flex items-center gap-2 text-sm text-muted">
							<input type="checkbox" class="xhz-check" bind:checked={showDefinition} />
							{tr('Definition')}
						</label>
						<label class="flex items-center gap-2 text-sm text-muted">
							<input type="checkbox" class="xhz-check" bind:checked={showVocabulary} />
							{tr('Vocabulary')}
						</label>
						<label class="flex items-center gap-2 text-sm text-muted">
							<input type="checkbox" class="xhz-check" bind:checked={showExamples} />
							{tr('Example sentences')}
						</label>
					</div>
					<div class="mt-3 grid grid-cols-2 gap-4 sm:w-1/2">
						{#if showVocabulary}
							<label class={fieldLabel}>
								{tr('Vocabulary words')}
								<input type="number" min="0" max="10" bind:value={vocabCount} class={fieldInput} />
							</label>
						{/if}
						{#if showExamples}
							<label class={fieldLabel}>
								{tr('Example sentences')}
								<input type="number" min="0" max="8" bind:value={exampleCount} class={fieldInput} />
							</label>
						{/if}
					</div>
					<label class="mt-3 block max-w-xs {fieldLabel}">
						{tr('Text size')} <span class="font-normal text-muted">{tr('— pinyin, definitions, vocabulary, examples')}</span>
						<select bind:value={textScale} class={fieldSelect}>
							<option value={0.85}>{tr('Small')}</option>
							<option value={1}>{tr('Medium')}</option>
							<option value={1.25}>{tr('Large')}</option>
							<option value={1.5}>{tr('Extra large')}</option>
						</select>
					</label>
				</section>

				<section class="rounded-panel bg-surface p-5 shadow-object">
					<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Practice section')}</h2>
					<label class="mb-3 flex items-center gap-2 text-sm text-muted">
						<input type="checkbox" class="xhz-check" bind:checked={showStrokeOrder} />
						{tr('Show stroke order row')}
					</label>
					<div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
						<label class={fieldLabel}>
							{tr('Boxes per row')}
							<input type="number" min="4" max="16" bind:value={boxesPerRow} class={fieldInput} />
						</label>
						<label class={fieldLabel}>
							{tr('Traced boxes')}
							<input type="number" min="0" max="20" bind:value={studyTraceCount} class={fieldInput} />
						</label>
						<label class={fieldLabel}>
							{tr('Guide color')}
							<input type="color" bind:value={gridColor} class={colorInput} />
						</label>
					</div>
					{@render boxStylePicker()}
				</section>
			{:else}
				<section class="rounded-panel bg-surface p-5 shadow-object">
					<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Page & grid')}</h2>
					<div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
						<label class={fieldLabel}>
							{tr('Layout')}
							<select bind:value={layout} class={fieldSelect}>
								<option value="grid">{tr('Character grid')}</option>
								<option value="sentence">{tr('Sentence copybook')}</option>
							</select>
						</label>
						<label class={fieldLabel}>
							{tr('Grid size')}
							<select bind:value={gridSize} class={fieldSelect}>
								<option value="small">{tr('Small')}</option>
								<option value="medium">{tr('Medium')}</option>
								<option value="large">{tr('Large')}</option>
							</select>
						</label>
						<label class={fieldLabel}>
							{tr('Orientation')}
							<select bind:value={orientation} class={fieldSelect}>
								<option value="portrait">{tr('A4 portrait')}</option>
								<option value="landscape">{tr('A4 landscape')}</option>
							</select>
						</label>
						<label class={fieldLabel}>
							{tr('Guide color')}
							<input type="color" bind:value={gridColor} class={colorInput} />
						</label>
					</div>
					{@render boxStylePicker()}
				</section>

				<section class="rounded-panel bg-surface p-5 shadow-object">
					<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Pinyin')}</h2>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<label class={fieldLabel}>
							{tr('Display')}
							<select bind:value={phonetics} class={fieldSelect}>
								<option value="above">{tr('Above each row')}</option>
								<option value="below">{tr('Below each row')}</option>
								<option value="none">{tr('Hidden')}</option>
							</select>
						</label>
						<label class="flex items-center gap-2 text-sm text-muted sm:mt-6">
							<input type="checkbox" class="xhz-check" bind:checked={toneColors} />
							{tr('Use tone colors')}
						</label>
						{#if layout === 'grid'}
							<label class="flex items-center gap-2 text-sm text-muted sm:mt-6">
								<input type="checkbox" class="xhz-check" bind:checked={pinyinRuled} />
								{tr('Ruled line under pinyin')}
							</label>
						{/if}
					</div>
				</section>

				{#if layout === 'sentence'}
					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
							{tr('Repeat')} <span class="font-normal normal-case text-muted">{tr('— how many times the line copies down the page')}</span>
						</h2>
						<label class="{fieldLabel} block max-w-[10rem]">
							{tr('Lines')}
							<input type="number" min="1" max="10" bind:value={repeatCount} class={fieldInput} />
						</label>
					</section>
				{:else}
					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Row content')}</h2>
						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class={fieldLabel}>
								{tr('Group by')}
								<select bind:value={unit} class={fieldSelect}>
									<option value="char">{tr('Character — one row per character')}</option>
									<option value="word">{tr('Word — one row per word, a box per character in it')}</option>
								</select>
							</label>
							<label class="flex items-center gap-2 text-sm text-muted sm:mt-6">
								<input type="checkbox" class="xhz-check" bind:checked={showMeaning} />
								{tr('Show English meaning under the pinyin')}
							</label>
						</div>
					</section>

					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Stroke order')}</h2>
						<label class={fieldLabel}>
							{tr('Mode')}
							<select bind:value={strokeOrderMode} class="{fieldSelect} max-w-xs">
								<option value="row">{tr('Preview row above the grid')}</option>
								<option value="per-box">{tr('One stroke per box')}</option>
								<option value="off">{tr('Off')}</option>
							</select>
						</label>
					</section>

					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
							{tr('Hint boxes')} <span class="font-normal normal-case text-muted">{tr('— full guide glyph')}</span>
						</h2>
						<div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
							<label class={fieldLabel}>
								{tr('Repeat')}
								<input type="number" min="0" max="10" bind:value={hintCount} class={fieldInput} />
							</label>
							<label class={fieldLabel}>
								{tr('Strength')}
								<select bind:value={hintStrength} class={fieldSelect}>
									<option value="solid">{tr('Solid')}</option>
									<option value="light">{tr('Light')}</option>
									<option value="ghost">{tr('Ghost')}</option>
								</select>
							</label>
							<label class="flex items-center gap-2 text-sm text-muted sm:mt-6">
								<input type="checkbox" class="xhz-check" bind:checked={useHintColor} />
								{tr('Custom color')}
							</label>
							{#if useHintColor}
								<input type="color" bind:value={hintColor} class="{colorInput} sm:mt-6" />
							{/if}
						</div>
					</section>

					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
							{tr('Trace boxes')} <span class="font-normal normal-case text-muted">{tr('— faded, trace-over glyph')}</span>
						</h2>
						<div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
							<label class={fieldLabel}>
								{tr('Repeat')}
								<input type="number" min="0" max="20" bind:value={traceCount} class={fieldInput} />
							</label>
							<label class={fieldLabel}>
								{tr('Style')}
								<select bind:value={traceStrength} class={fieldSelect}>
									<option value="faded">{tr('Faded gray')}</option>
									<option value="ghost">{tr('Ghost (very faint)')}</option>
									<option value="color">{tr('Tinted color')}</option>
								</select>
							</label>
							{#if traceStrength === 'color'}
								<label class={fieldLabel}>
									{tr('Color')}
									<input type="color" bind:value={traceColor} class={colorInput} />
								</label>
							{/if}
						</div>
					</section>

					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
							{tr('Blank boxes')} <span class="font-normal normal-case text-muted">{tr('— no guide at all, added after the hints/traces above')}</span>
						</h2>
						<label class="{fieldLabel} block max-w-[10rem]">
							{tr('Minimum')}
							<input type="number" min="0" max="20" bind:value={blankCount} class={fieldInput} />
						</label>
					</section>

					<section class="rounded-panel bg-surface p-5 shadow-object">
						<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
							{tr('How far to fill')} <span class="font-normal normal-case text-muted">{tr("— every row of boxes always reaches the page's right edge")}</span>
						</h2>
						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class={fieldLabel}>
								{unit === 'word' ? tr('Rows per word') : tr('Rows per character')}
								<input
									type="number"
									min="1"
									max="20"
									bind:value={rowsPerItem}
									disabled={fillPage}
									class="{fieldInput} disabled:opacity-40"
								/>
							</label>
							<label class="flex items-center gap-2 text-sm text-muted sm:mt-6">
								<input type="checkbox" class="xhz-check" bind:checked={fillPage} />
								{tr('Fill the whole page instead — one item per page')}
							</label>
						</div>
					</section>
				{/if}
			{/if}

			<div class="flex flex-wrap gap-3">
				<button
					type="button"
					onclick={generate}
					disabled={building || !words.length}
					class="{btnPrimary} inline-flex items-center gap-2"
				>
					<Download size={15} />
					{building ? tr('Generating…') : tr('Generate PDF')}
				</button>
				<button
					type="button"
					onclick={openFullPreview}
					disabled={openingFull || !words.length}
					class="{btnSecondary} inline-flex items-center gap-2"
				>
					<ExternalLink size={15} />
					{openingFull ? tr('Opening…') : tr('Open full PDF in a new tab')}
				</button>
			</div>

			{#if error}<p class="text-sm text-err-ink">{error}</p>{/if}
			{#if unsupported.length}
				<p class="text-sm text-warn-ink">
					{tr('No stroke data, left out:')} <span lang="zh-Hans">{unsupported.join(' ')}</span>
				</p>
			{/if}
		</div>

		<aside class="lg:sticky lg:top-20 lg:self-start">
			<div class="mb-2 flex items-center gap-1.5 text-[13px] text-muted font-semibold">
				<Eye size={13} /> {tr('Preview')}
			</div>
			<div
				class="relative overflow-hidden rounded-card bg-surface shadow-object bg-sunk"
				style="aspect-ratio: {template === 'practice' && orientation === 'landscape' ? '297/210' : '210/297'};"
			>
				<canvas
					bind:this={previewCanvas}
					class="h-full w-full object-contain"
					class:invisible={!previewReady}
					class:opacity-50={previewLoading}
				></canvas>
				{#if !previewReady}
					<div class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm">
						{#if previewLoading}
							<span class="text-muted">{tr('Rendering…')}</span>
						{:else if previewError}
							<span class="text-err-ink">{previewError}</span>
						{:else}
							<span class="text-muted">{tr('Type a word or character to see a preview.')}</span>
						{/if}
					</div>
				{/if}
			</div>
			<p class="mt-2 text-xs text-muted">{tr('Live preview of the real file — page 1, at full size.')}</p>
		</aside>
	</div>
</div>
