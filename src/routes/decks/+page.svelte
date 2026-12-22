<script lang="ts">
	// Word lists and prebuilt decks live on one page now. This older URL keeps
	// working — external links and releases point at it — and renders the same
	// content, with /hsk as the canonical address.
	import DeckLibrary from '$lib/components/DeckLibrary.svelte';

	let { data } = $props();
</script>

<DeckLibrary index={data.index} decks={data.decks} />
