<!-- How the page looks: its colour, letters and pinyin, pages or a scroll, and what counts as known. -->
<script lang="ts">
	import Switch from '$lib/ui/Switch.svelte';
	import { currentTheme } from '$lib/theme.svelte';
	import { prefs, type PinyinMode, type ReaderFont, type ReaderTheme, type TextSize } from '$lib/reader/prefs.svelte';
	import { chipClass, SEG } from '$lib/ui/styles';
	import { scale } from 'svelte/transition';
	import LevelSelect from './LevelSelect.svelte';

	interface Props {
		/** A PDF's own pages are open: their letters are what they are. */
		page: boolean;
		/** The text can be shown as pages. */
		pages: boolean;
		onclose: () => void;
	}
	let { page, pages, onclose }: Props = $props();
	const THEMES: [ReaderTheme, string, string][] = [
		['light', 'White', 'bg-white text-[#2f2f2f]'],
		['paper', 'Paper', 'bg-[#faf4e6] text-[#33291d]'],
		['dark', 'Dark', 'bg-[#1f1f1f] text-[#e8e8e8]']
	];
	const theme = $derived(prefs.data.theme ?? currentTheme());
	const FONTS: [ReaderFont, string, string][] = [
		['sans', '黑体', 'font-zh'],
		['song', '宋体', "font-['Songti_SC','STSong','Noto_Serif_CJK_SC','SimSun',serif]"],
		['kai', '楷体', "font-['Kaiti_SC','STKaiti','KaiTi','BiauKai',serif]"]
	];
	const LAYOUTS = [
		['pages', 'Pages'],
		['scroll', 'Scroll']
	] as const;
	const PINYIN: [PinyinMode, string][] = [
		['off', 'Off'],
		['new', 'New'],
		['all', 'All']
	];
	const SIZES: [TextSize, string, string][] = [
		['sm', 'Small', 'text-[13px]'],
		['md', 'Medium', 'text-[16px]'],
		['lg', 'Large', 'text-[19px]'],
		['xl', 'Extra large', 'text-[23px]']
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
<div bind:this={el} role="dialog" aria-label="Reading settings" class="absolute top-full right-2 z-10 mt-1 w-[min(360px,calc(100vw-16px))] origin-top-right overflow-y-auto overscroll-contain rounded-panel bg-surface px-5 py-2 shadow-raised max-h-[calc(100dvh-72px)] sm:right-4" transition:scale={{ start: 0.96, duration: 140 }}>
	<div class="grid grid-cols-3 gap-2 py-3" role="group" aria-label="Page colour">
		{#each THEMES as [id, name, look] (id)}
			<button type="button" aria-pressed={theme === id} onclick={() => prefs.set({ theme: id })} class="flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-0 leading-none ring-1 transition-shadow focus-visible:outline-3 focus-visible:outline-accent {look} {theme === id ? 'ring-3 ring-ok' : 'ring-line hover:ring-edge'}">
				<span class="font-zh text-[19px] font-semibold" lang="zh-Hans" aria-hidden="true">文</span><span class="text-[12px] font-medium opacity-80">{name}</span>
			</button>
		{/each}
	</div>
	{#if !page}
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">Pinyin</span>
			<div class={SEG} role="group" aria-label="Pinyin">{#each PINYIN as [id, name] (id)}<button type="button" class={chipClass(prefs.data.pinyin === id)} aria-pressed={prefs.data.pinyin === id} onclick={() => prefs.set({ pinyin: id })}>{name}{#if id === 'new'}<span class="-ml-0.5 max-[359px]:hidden">words</span>{/if}</button>{/each}</div>
		</div>
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">Size</span>
			<div class={SEG} role="group" aria-label="Text size">{#each SIZES as [id, name, cls] (id)}<button type="button" class="{chipClass(prefs.data.size === id)} font-zh leading-none {cls}" aria-label={name} aria-pressed={prefs.data.size === id} onclick={() => prefs.set({ size: id })}>字</button>{/each}</div>
		</div>
		<div class={row}>
			<span class="text-[15px] font-semibold text-ink">Font</span>
			<div class={SEG} role="group" aria-label="Font" lang="zh-Hans">{#each FONTS as [id, name, cls] (id)}<button type="button" class="{chipClass(prefs.data.font === id)} {cls} !text-[15px]" aria-pressed={prefs.data.font === id} onclick={() => prefs.set({ font: id })}>{name}</button>{/each}</div>
		</div>
		{#if pages}
			<div class={row}>
				<span class="text-[15px] font-semibold text-ink">Turn</span>
				<div class={SEG} role="group" aria-label="Pages or scroll">{#each LAYOUTS as [id, name] (id)}<button type="button" class={chipClass(prefs.data.layout === id)} aria-pressed={prefs.data.layout === id} onclick={() => prefs.set({ layout: id })}>{name}</button>{/each}</div>
			</div>
		{/if}
	{/if}
	<Switch label="Tone colours" bind:checked={() => prefs.data.colorize, (v) => prefs.set({ colorize: v })} />
	<div class={row}>
		<span class="text-[15px] font-semibold text-ink">I know</span>
		<LevelSelect />
	</div>
</div>
