<!-- The reader's shelf: open a file, paste a text, or go on with a book; stories to read when there is none. -->
<script lang="ts">
	import CardArt from '$lib/components/scene/CardArt.svelte';
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import Captions from '@lucide/svelte/icons/captions';
	import ClipboardPaste from '@lucide/svelte/icons/clipboard-paste';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Loader from '@lucide/svelte/icons/loader-circle';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { base } from '$app/paths';
	import StoryRow from '$lib/components/stories/StoryRow.svelte';
	import { storyFile } from '$lib/stories';
	import { BookError } from '$lib/reader/book';
	import { addFile, addText, FILE_TYPES, listBooks, removeBook, type BookMeta } from '$lib/reader/library';
	import { buttonClass, FOCUS, SECTION_H2 } from '$lib/ui/styles';
	import { msg, tr } from '$lib/tr';

	let { onopen }: { onopen: (id: string) => void } = $props();

	const SAMPLE = '我每天都在学习中文，因为我喜欢中国的文化和历史。今天老师教了我们十个新的汉字，虽然有点难，但是很有意思！';
	let books = $state.raw<BookMeta[] | null>(null);
	let covers = $state<Record<string, string>>({});
	let busy = $state('');
	let error = $state('');
	let over = $state(false);
	let pasting = $state(false);
	let text = $state('');
	/** The book whose bin was pressed once; the second press removes it. */
	let binning = $state('');
	/** A phone's file picker greys out endings it does not know (.srt, .ass), so it gets no filter; `addFile` checks. */
	const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
	let input = $state<HTMLInputElement>();
	let area = $state<HTMLTextAreaElement>();

	onMount(() => {
		void refresh();
		return () => Object.values(covers).forEach((u) => URL.revokeObjectURL(u));
	});
	async function refresh() {
		try {
			books = await listBooks();
			for (const b of books) if (b.cover && !covers[b.id]) covers[b.id] = URL.createObjectURL(b.cover);
		} catch (e) {
			books = [];
			error = e instanceof BookError ? e.message : tr('This browser does not let the site keep files (private window?). A book opens again only where storage is on.');
		}
	}
	async function add(work: () => Promise<string>, name: string) {
		if (busy) return;
		busy = name;
		error = '';
		try {
			onopen(await work());
		} catch (e) {
			error = e instanceof BookError ? e.message : tr('This file could not be opened.');
		} finally {
			busy = '';
		}
	}
	const file = (f: File | undefined) => f && void add(() => addFile(f), f.name);
	async function paste() {
		pasting = true;
		await tick();
		area?.focus();
	}
	async function remove(id: string) {
		if (binning !== id) return void (binning = id);
		binning = '';
		await removeBook(id).catch(() => {});
		await refresh();
	}

	const HUES = ['bg-level-1', 'bg-level-2', 'bg-level-3', 'bg-level-4', 'bg-level-5', 'bg-level-6', 'bg-level-7'];
	const hue = (id: string) => HUES[parseInt(id.slice(0, 6), 16) % HUES.length];
	const KIND = { epub: 'EPUB', pdf: 'PDF', text: msg('Text'), subtitle: msg('Subtitles') } as const;
</script>

<svelte:window
	ondragover={(e) => {
		if (!e.dataTransfer?.types.includes('Files')) return;
		e.preventDefault();
		over = true;
	}}
	ondragleave={(e) => !e.relatedTarget && (over = false)}
	ondrop={(e) => {
		if (!e.dataTransfer?.files.length) return;
		e.preventDefault();
		over = false;
		file(e.dataTransfer.files[0]);
	}}
	onclick={(e) => binning && !(e.target as Element).closest?.('[data-bin]') && (binning = '')}
/>

<section class="relative isolate rounded-2xl pt-2 pb-8 transition-shadow duration-200 sm:pb-12 lg:py-10 {over ? 'ring-4 ring-accent ring-offset-8 ring-offset-ground' : ''}" aria-label={tr('Open something to read')}>
	{#if !pasting}<div class="xhz-glow absolute end-0 bottom-0 -z-10 w-[560px] max-lg:hidden" aria-hidden="true"><CardArt id="read" bare /></div>{/if}
	<h1 class="m-0 max-w-[12ch] text-[42px] leading-[0.98] font-bold tracking-[-0.045em] sm:text-[60px]">{tr('Read any Chinese book')}</h1>
	{#if pasting}
		<form
			class="mt-7 max-w-[640px] rounded-panel bg-surface p-4 text-ink shadow-raised sm:p-5"
			onsubmit={(e) => {
				e.preventDefault();
				void add(() => addText(text), 'text');
			}}
		>
			<textarea bind:this={area} bind:value={text} rows="7" placeholder="粘贴中文…" aria-label={tr('Chinese text')} lang="zh-Hans" class="w-full resize-y rounded-card border-0 bg-sunk p-4 font-zh text-lg text-ink placeholder:text-muted/70 transition-[background-color,box-shadow] focus:bg-surface focus:ring-2 focus:ring-accent"></textarea>
			<div class="mt-3 flex flex-wrap items-center gap-2">
				<button class={buttonClass('primary')} disabled={!text.trim() || !!busy}>{busy ? tr('Opening…') : tr('Read')}</button>
				<button type="button" class={buttonClass('ghost')} onclick={() => ((pasting = false), (text = ''))}>{tr('Cancel')}</button>
				{#if !text}<button type="button" class="{buttonClass('text')} ms-auto" onclick={() => add(() => addText(SAMPLE), 'text')}>{tr('Try a sample')}</button>{/if}
			</div>
		</form>
	{:else}
		<p class="mt-5 mb-8 max-w-[36ch] text-[17px] text-muted sm:text-[19px]">{over ? tr('Drop it here') : tr('EPUB, PDF, text or subtitles. Tap any word. Files stay on this device.')}</p>
		<div class="flex flex-wrap items-center gap-3">
			<button type="button" class="{buttonClass('primary', 'lg')} max-sm:w-full" disabled={!!busy} onclick={() => input?.click()}>
				{#if busy}<Loader class="size-5 animate-spin" />{tr('Opening…')}{:else}<FolderOpen class="size-5" />{tr('Open a file')}{/if}
			</button>
			<button type="button" class="{buttonClass('secondary', 'lg')} max-sm:w-full" disabled={!!busy} onclick={paste}><ClipboardPaste class="size-5" />{tr('Paste text')}</button>
		</div>
		<input bind:this={input} type="file" class="hidden" accept={touch ? undefined : FILE_TYPES.map((t) => `.${t}`).join(',')} aria-label={tr('Open a file')} onchange={(e) => ((file(e.currentTarget.files?.[0])), (e.currentTarget.value = ''))} />
	{/if}
	{#if error}<p class="mt-4 mb-0 rounded-card bg-err-soft px-4 py-3 text-err-ink" role="alert">{error}</p>{/if}
</section>

{#if books?.length}
	<h2 class="{SECTION_H2} mt-12">{tr('Your books')}</h2>
	<ul class="m-0 mt-7 grid list-none grid-cols-2 gap-x-5 gap-y-8 p-0 sm:grid-cols-3 sm:gap-x-8 md:grid-cols-4 lg:grid-cols-5" in:fade={{ duration: 150 }}>
		{#each books as b (b.id)}
			<li class="group relative">
				<button type="button" class="{FOCUS} block w-full cursor-pointer rounded-lg border-0 bg-transparent p-0 text-start" onclick={() => onopen(b.id)}>
					<!-- Books of any shape stand on one line, like on a shelf. -->
					<span class="flex aspect-[5/7] w-full items-end">
						<span class="relative block max-h-full overflow-hidden rounded-[3px_8px_8px_3px] shadow-raised transition-transform duration-300 ease-spring group-hover:-translate-y-1.5 {covers[b.id] ? 'max-w-full' : 'size-full'}">
							{#if covers[b.id]}
								<img src={covers[b.id]} alt="" class="block max-h-[inherit] w-full object-contain" />
							{:else}
								<span class="flex size-full justify-end p-[9%] {hue(b.id)}">
									<span class="flex h-full w-[30%] items-start justify-center overflow-hidden rounded-[3px] bg-[#fdf9ee] py-3 text-[#2f2a22] shadow-sm">
										<span class="max-h-full overflow-hidden font-zh text-[clamp(15px,1.7vw,19px)] leading-snug font-bold tracking-[0.08em] [text-orientation:mixed] [writing-mode:vertical-rl]" lang="zh-Hans">{[...b.title].slice(0, 22).join('')}</span>
									</span>
								</span>
								{#if b.kind === 'subtitle'}<Captions class="absolute bottom-3 start-4 size-6 text-white" />{/if}
							{/if}
							<span aria-hidden="true" class="absolute inset-y-0 start-0 w-[7%] bg-linear-to-r rtl:bg-linear-to-l from-black/25 via-black/5 to-transparent"></span>
						</span>
					</span>
					<span class="mt-3 block pe-9">
						<span class="line-clamp-2 text-[15px] leading-snug font-semibold text-ink" lang="zh-Hans">{b.title}</span>
						{#if b.author}<span class="line-clamp-1 text-[13px] text-muted" lang="zh-Hans">{b.author}</span>{/if}
						<span class="mt-1.5 flex items-center gap-2 text-[12.5px] font-medium text-muted tabular-nums">
							{#if b.read >= 0.995}{tr('Finished')}{:else}<span class="h-1 w-14 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-ok" style="width:{b.read * 100}%"></span></span>{Math.round(b.read * 100)}%{/if}
							<span class="opacity-70">{KIND[b.kind]}</span>
						</span>
					</span>
				</button>
				<button type="button" data-bin aria-label={binning === b.id ? tr('Remove {title} from this device', { title: b.title }) : tr('Remove {title}', { title: b.title })} onclick={() => remove(b.id)} class="absolute end-0 bottom-0 inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 px-2.5 text-[13px] font-semibold transition-[opacity,background-color] duration-150 focus-visible:opacity-100 focus-visible:outline-3 focus-visible:outline-accent {binning === b.id ? 'bg-err-soft text-err-ink' : 'bg-transparent text-muted opacity-0 group-hover:opacity-100 hover:text-ink pointer-coarse:opacity-100'}">
					<Trash2 class="size-4" />{#if binning === b.id}{tr('Remove?')}{/if}
				</button>
			</li>
		{/each}
	</ul>
{/if}

<StoryRow class="mt-14" />
