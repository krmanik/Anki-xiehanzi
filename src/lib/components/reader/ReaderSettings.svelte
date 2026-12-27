<!-- How the page looks: its colour, letters and pinyin, pages or a scroll, and what counts as known. -->
<script lang="ts">
	import Switch from '$lib/ui/Switch.svelte';
	import { currentTheme } from '$lib/theme.svelte';
	import { prefs, type PinyinMode, type ReaderFont, type ReaderTheme, type TextSize } from '$lib/reader/prefs.svelte';
	import { chipClass, SEG } from '$lib/ui/styles';
	import { scale } from 'svelte/transition';
	import LevelSelect from './LevelSelect.svelte';
	import { msg, tr } from '$lib/tr';

	interface Props {
		/** A PDF's own pages are open: their letters are what they are. */
		page: boolean;
		/** The text can be shown as pages. */
		pages: boolean;
		onclose: () => void;
	}
	let { page, pages, onclose }: Props = $props();
	const THEMES: [ReaderTheme, string, string][] = [
		['light', msg('White'), 'bg-white text-[#2f2f2f]'],
		['paper', msg('Paper'), 'bg-[#faf4e6] text-[#33291d]'],
		['dark', msg('Dark'), 'bg-[#1f1f1f] text-[#e8e8e8]']
	];
	const theme = $derived(prefs.data.theme ?? currentTheme());
	const FONTS: [ReaderFont, string, string][] = [
		['sans', '黑体', 'font-zh'],
		['song', '宋体', "font-['Songti_SC','STSong','Noto_Serif_CJK_SC','SimSun',serif]"],
		['kai', '楷体', "font-['Kaiti_SC','STKaiti','KaiTi','BiauKai',serif]"]
	];
	const LAYOUTS = [
		['pages', msg('Pages')],
		['scroll', msg('Scroll')]
	] as const;
	const PINYIN: [PinyinMode, string][] = [
		['off', msg('Off')],
		['new', msg('New')],
		['all', msg('All')]
	];
	const SIZES: [TextSize, string, string][] = [
		['sm', msg('Small'), 'text-[13px]'],
		['md', msg('Medium'), 'text-[16px]'],
		['lg', msg('Large'), 'text-[19px]'],
		['xl', msg('Extra large'), 'text-[23px]']
	];
	let el = $state<HTMLElement>();
	const row = 'flex min-h-14 items-center justify-between gap-4';
</script>

<svelte:window
	onclick={(e) => {
		const t = e.target as Element;
		if (el && !el.contains(t) && !t.closest?.('[data-settings]')) onclose();
	}}
/>
<div bind:this={el} role="dialog" aria-label={tr('Reading settings')} class="absolute top-full end-2 z-10 mt-1 w-[min(360px,calc(100vw-16px))] origin-top-right rtl:origin-top-left overflow-y-auto overscroll-contain rounded-panel bg-surface px-5 py-2 shadow-raised max-h-[calc(100dvh-72px)] sm:end-4" transition:scale={{ start: 0.96, duration: 140 }}>
	<div class="grid grid-cols-3 gap-2 py-3" role="group" aria-label={tr('Page colour')}>
		{#each THEMES as [id, name, look] (id)}
			<button type="button" aria-pressed={theme === id} onclick={() => prefs.set({ theme: id })} class="flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-0 leading-none ring-1 transition-shadow focus-visible:outline-3 focus-visible:outline-accent {look} {theme === id ? 'ring-3 ring-ok' : 'ring-line hover:ring-edge'}">
				<span class="font-zh text-[19px] font-semibold" lang="zh-Hans" aria-hidden="true">文</span><span class="text-[12px] font-medium opacity-80">{tr(name)}</span>
			</button>
		{/each}
	</div>
	{#if !page}
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">{tr('Pinyin')}</span>
			<div class={SEG} role="group" aria-label={tr('Pinyin')}>{#each PINYIN as [id, name] (id)}<button type="button" aria-pressed={prefs.data.pinyin === id} onclick={() => prefs.set({ pinyin: id })}>{tr(name)}{#if id === 'new'}<span class="-ms-0.5 max-[359px]:hidden">{tr('words^after New')}</span>{/if}</button>{/each}</div>
		</div>
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">{tr('Size')}</span>
			<div class={SEG} role="group" aria-label={tr('Text size')}>{#each SIZES as [id, name, cls] (id)}<button type="button" class="font-zh leading-none {cls}" aria-label={tr(name)} aria-pressed={prefs.data.size === id} onclick={() => prefs.set({ size: id })}>字</button>{/each}</div>
		</div>
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">{tr('Font')}</span>
			<div class={SEG} role="group" aria-label={tr('Font')} lang="zh-Hans">{#each FONTS as [id, name, cls] (id)}<button type="button" class="{cls} !text-[15px]" aria-pressed={prefs.data.font === id} onclick={() => prefs.set({ font: id })}>{name}</button>{/each}</div>
		</div>
		{#if pages}
			<div class={row}>
				<span class="text-[15px] font-semibold text-ink">{tr('Turn')}</span>
				<div class={SEG} role="group" aria-label={tr('Pages or scroll')}>{#each LAYOUTS as [id, name] (id)}<button type="button" aria-pressed={prefs.data.layout === id} onclick={() => prefs.set({ layout: id })}>{tr(name)}</button>{/each}</div>
			</div>
		{/if}
	{/if}
	<Switch label={tr('Tone colours')} bind:checked={() => prefs.data.colorize, (v) => prefs.set({ colorize: v })} />
	<div class={row}>
		<span class="text-[15px] font-semibold text-ink">{tr('I know')}</span>
		<LevelSelect />
	</div>
</div>
