<script lang="ts">
	import DeckLibrary from '$lib/components/DeckLibrary.svelte';

	let { data } = $props();
</script>

<DeckLibrary index={data.index} decks={data.decks} />
