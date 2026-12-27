<script lang="ts">
	import { PageHeader } from '$lib/ui';
	/** Two-sided printable flashcard PDF — full control over what's on each
	 * side, a template gallery of starting points (every option stays
	 * editable after picking one, same convention as /tools/worksheets),
	 * a card-style picker, and a live preview of the real PDF. */
	import { buildFlashcardPdf, FLASHCARD_FIELDS, type FlashcardFieldId, type CardStyle } from '$lib/pdf/flashcardPdf';
	import { btnPrimary, btnSecondary } from '$lib/buttonStyles';
	import ToolWordInput from '$lib/components/ToolWordInput.svelte';
	import Download from '@lucide/svelte/icons/download';
	import Check from '@lucide/svelte/icons/check';
	import PaperArt from '$lib/components/scene/PaperArt.svelte';
	import Eye from '@lucide/svelte/icons/eye';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { renderPdfPreview } from '$lib/pdf/preview';
	import { msg, tr } from '$lib/tr';

	let wordsText = $state('');
	const words = $derived(wordsText.split(/\s+/).filter(Boolean));

	const fieldLabel = 'text-sm text-muted';
	const fieldInput = 'mt-1 w-full min-h-10 rounded-card border-0 bg-sunk px-3 text-sm text-ink transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent';

	let front = $state<FlashcardFieldId[]>(['hanzi-simplified']);
	let back = $state<FlashcardFieldId[]>(['pinyin', 'meaning']);
	let cardStyle = $state<CardStyle>('bordered');
	let cols = $state(4);
	let rows = $state(5);
	let strokeOrderSteps = $state(4);
	const needsStrokeSteps = $derived(front.includes('stroke-order') || back.includes('stroke-order'));

	function toggleField(side: 'front' | 'back', id: FlashcardFieldId, checked: boolean) {
		const list = side === 'front' ? front : back;
		const next = checked ? [...list, id] : list.filter((f) => f !== id);
		// Keep canonical order regardless of the order checkboxes were toggled in.
		const ordered = FLASHCARD_FIELDS.map((f) => f.id).filter((id) => next.includes(id));
		if (side === 'front') front = ordered;
		else back = ordered;
	}

	const CARD_STYLES: { id: CardStyle; label: string; description: string }[] = [
		{ id: 'bordered', label: msg('Bordered'), description: msg('A plain hairline border around each card.') },
		{ id: 'tone-tint', label: msg('Tone tint'), description: msg("A light wash of the word's tone color.") },
		{ id: 'minimal', label: msg('Minimal'), description: msg('No border or fill — just the content.') }
	];

	interface TemplateDef {
		id: string;
		name: string;
		description: string;
		apply: () => void;
	}
	const TEMPLATES: TemplateDef[] = [
		{
			id: 'classic',
			name: msg('Classic'),
			description: msg('Hanzi on the front, pinyin + meaning on the back.'),
			apply: () => {
				front = ['hanzi-simplified'];
				back = ['pinyin', 'meaning'];
				cardStyle = 'bordered';
			}
		},
		{
			id: 'reading',
			name: msg('Reading'),
			description: msg('Hanzi + pinyin on the front, meaning on the back.'),
			apply: () => {
				front = ['hanzi-simplified', 'pinyin'];
				back = ['meaning'];
				cardStyle = 'bordered';
			}
		},
		{
			id: 'recall',
			name: msg('Recall Drill'),
			description: msg('Meaning on the front — recall the character.'),
			apply: () => {
				front = ['meaning'];
				back = ['hanzi-simplified', 'pinyin'];
				cardStyle = 'bordered';
			}
		},
		{
			id: 'stroke-practice',
			name: msg('Stroke Practice'),
			description: msg('Hanzi + a stroke-order strip on the front, pinyin + meaning on the back.'),
			apply: () => {
				front = ['hanzi-simplified', 'stroke-order'];
				back = ['pinyin', 'meaning'];
				cardStyle = 'bordered';
				strokeOrderSteps = 4;
			}
		},
		{
			id: 'full-study',
			name: msg('Full Study'),
			description: msg('Traditional form, pinyin, meaning, level and measure word all on the back.'),
			apply: () => {
				front = ['hanzi-simplified'];
				back = ['hanzi-traditional', 'pinyin', 'meaning', 'level', 'classifier'];
				cardStyle = 'tone-tint';
			}
		},
		{
			id: 'exam',
			name: msg('HSK Exam'),
			description: msg('Hanzi on the front; pinyin, full definitions and level on the back.'),
			apply: () => {
				front = ['hanzi-simplified'];
				back = ['pinyin', 'definitions', 'level'];
				cardStyle = 'bordered';
			}
		}
	];
	let activeTemplate = $state('classic');
	function pickTemplate(t: TemplateDef) {
		activeTemplate = t.id;
		t.apply();
	}

	function options() {
		return { cols, rows, front, back, cardStyle, strokeOrderSteps };
	}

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

	async function generate() {
		if (!words.length || building) return;
		building = true;
		error = '';
		unsupported = [];
		try {
			const result = await buildFlashcardPdf(words, options());
			unsupported = result.unsupported;
			save(result.bytes, 'flashcards.pdf');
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
			const result = await buildFlashcardPdf(words, options());
			const url = URL.createObjectURL(new Blob([result.bytes.slice()], { type: 'application/pdf' }));
			window.open(url, '_blank');
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			openingFull = false;
		}
	}

	let previewSide = $state<'front' | 'back'>('front');
	let previewCanvas = $state<HTMLCanvasElement | undefined>();
	let previewReady = $state(false);
	let previewLoading = $state(false);
	let previewError = $state('');

	let previewToken = 0;
	$effect(() => {
		const list = words;
		const opts = options();
		const side = previewSide;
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
				// One sheet (front + back) is all the preview shows; building
				// every sheet of a long list for it froze the tab.
				const result = await buildFlashcardPdf(list, { ...opts, maxPages: 2 });
				if (token !== previewToken || !previewCanvas) return;
				await renderPdfPreview(result.bytes, previewCanvas, side === 'front' ? 1 : 2);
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
	<PageHeader title={tr('Printable flashcards')} subtitle={tr('Two-sided cards that line up on a duplex print.')} />

	<ToolWordInput bind:value={wordsText} />

	<div class="mt-6">
		<h2 class="mt-0 mb-3 text-[20px] font-bold tracking-[-0.02em] text-ink">{tr('Templates')}</h2>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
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

	<div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
		<div class="min-w-0 space-y-5">
			<section class="rounded-panel bg-surface p-5 shadow-object">
				<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Card content')}</h2>
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<p class="mb-2 text-sm font-medium text-ink">{tr('Front')}</p>
						<div class="space-y-1.5">
							{#each FLASHCARD_FIELDS as f (f.id)}
								<label class="flex items-center gap-2 text-sm text-muted">
									<input
										type="checkbox" class="xhz-check"
										checked={front.includes(f.id)}
										onchange={(e) => toggleField('front', f.id, e.currentTarget.checked)}
									/>
									{tr(f.label)}
								</label>
							{/each}
						</div>
					</div>
					<div>
						<p class="mb-2 text-sm font-medium text-ink">{tr('Back^side')}</p>
						<div class="space-y-1.5">
							{#each FLASHCARD_FIELDS as f (f.id)}
								<label class="flex items-center gap-2 text-sm text-muted">
									<input
										type="checkbox" class="xhz-check"
										checked={back.includes(f.id)}
										onchange={(e) => toggleField('back', f.id, e.currentTarget.checked)}
									/>
									{tr(f.label)}
								</label>
							{/each}
						</div>
					</div>
				</div>
				{#if needsStrokeSteps}
					<label class="mt-4 block max-w-[10rem] {fieldLabel}">
						{tr('Stroke-order steps')}
						<input type="number" min="2" max="8" bind:value={strokeOrderSteps} class={fieldInput} />
					</label>
				{/if}
			</section>

			<section class="rounded-panel bg-surface p-5 shadow-object">
				<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Card style')}</h2>
				<div class="grid grid-cols-3 gap-2">
					{#each CARD_STYLES as s (s.id)}
						<button
							type="button"
							onclick={() => (cardStyle = s.id)}
							class="min-w-0 cursor-pointer rounded-xl border bg-surface p-3 text-start transition max-sm:p-2 {cardStyle === s.id
								? 'border-accent bg-sunk! ring-1 ring-accent'
								: 'border-line hover:border-muted'}"
						>
							<span class="block text-sm font-medium wrap-anywhere text-ink hyphens-auto">{tr(s.label)}</span>
							<span class="mt-0.5 block text-xs text-muted">{tr(s.description)}</span>
						</button>
					{/each}
				</div>
			</section>

			<section class="rounded-panel bg-surface p-5 shadow-object">
				<h2 class="mt-0 mb-4 text-[17px] font-bold tracking-[-0.01em] text-ink">{tr('Sheet layout')}</h2>
				<div class="grid grid-cols-2 gap-4 sm:w-1/2">
					<label class={fieldLabel}>
						{tr('Columns')}
						<input type="number" min="1" max="8" bind:value={cols} class={fieldInput} />
					</label>
					<label class={fieldLabel}>
						{tr('Rows')}
						<input type="number" min="1" max="10" bind:value={rows} class={fieldInput} />
					</label>
				</div>
			</section>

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
					{tr('No stroke data, printed blank:')} <span lang="zh-Hans">{unsupported.join(' ')}</span>
				</p>
			{/if}
		</div>

		<aside class="lg:sticky lg:top-20 lg:self-start">
			<div class="mb-2 flex items-center justify-between gap-2">
				<div class="flex items-center gap-1.5 text-[13px] text-muted font-semibold">
					<Eye size={13} /> {tr('Preview')}
				</div>
				<div class="flex rounded-md border border-line text-xs">
					<button
						type="button"
						onclick={() => (previewSide = 'front')}
						class="px-2 py-1 {previewSide === 'front' ? 'bg-fill text-on-fill' : 'text-muted'}"
					>
						{tr('Front')}
					</button>
					<button
						type="button"
						onclick={() => (previewSide = 'back')}
						class="px-2 py-1 {previewSide === 'back' ? 'bg-fill text-on-fill' : 'text-muted'}"
					>
						{tr('Back^side')}
					</button>
				</div>
			</div>
			<div
				class="relative overflow-hidden rounded-card bg-surface shadow-object bg-sunk"
				style="aspect-ratio: 210/297;"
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
			<p class="mt-2 text-xs text-muted">{tr('Live preview of the real file — first sheet, at full size.')}</p>
		</aside>
	</div>
</div>
