<!--
  The reader: a shelf of opened books, files and pasted texts, and the open book
  over it. The book is in the address (`?book=`), so Back closes it and a reload
  keeps the place. Everything stays in this browser (`$lib/reader/library`).
-->
<script lang="ts">
	import '@fontsource-variable/fredoka';
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import BookView from '$lib/components/reader/BookView.svelte';
	import Shelf from '$lib/components/reader/Shelf.svelte';
	import { PAGE } from '$lib/ui';

	const book = $derived(browser ? page.url.searchParams.get('book') : null);
	/** Opened from the shelf in this visit: closing goes back, so the book does not pile up in the history. */
	let fromShelf = false;
	const open = (id: string) => {
		fromShelf = true;
		void goto(`${base}/tools/reader?book=${id}`, { noScroll: true, keepFocus: true });
	};
	const close = () => {
		if (fromShelf) history.back();
		else void goto(`${base}/tools/reader`, { replaceState: true, noScroll: true });
		fromShelf = false;
	};
</script>

<div class="xhz-learn {PAGE} pt-5 pb-16 sm:pt-7">
	{#if !book}<Shelf onopen={open} />{/if}
</div>

{#if book}
	{#key book}<BookView id={book} onclose={close} />{/key}
{/if}
