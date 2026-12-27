<!-- One story: a picture story in its own view, a classic in the reader. -->
<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import BookView from '$lib/components/reader/BookView.svelte';
	import StoryCredit from '$lib/components/stories/StoryCredit.svelte';
	import StoryText from '$lib/components/stories/StoryText.svelte';
	import StoryView from '$lib/components/stories/StoryView.svelte';
	import { BookError } from '$lib/reader/book';
	import { addStory } from '$lib/reader/library';
	import { coverOf, loadLibrary, loadProgress, markStory, nextStory, type Story, type StoryCard } from '$lib/stories';
	import { buttonClass, PAGE } from '$lib/ui';
	import { tr } from '$lib/tr';

	let { data } = $props();
	const id = $derived(page.params.id!);
	let story = $state.raw<Story>();
	let next = $state.raw<StoryCard>();
	/** A classic on the reader's shelf. */
	let book = $state('');
	let error = $state('');

	$effect(() => void open(id));
	async function open(want: string) {
		story = undefined;
		book = error = '';
		try {
			const s = data.story;
			if (s.kind === 'classic') {
				const cover = await fetch(coverOf(base, s)).then((r) => (r.ok ? r.blob() : undefined), () => undefined);
				const shelf = await addStory(s, cover);
				if (want !== id) return;
				book = shelf;
			}
			story = s;
			const { stories } = await loadLibrary(base);
			if (want === id) next = nextStory(stories.filter((x) => x.kind === 'picture'), loadProgress(), want);
		} catch (e) {
			if (want === id) error = e instanceof BookError ? e.message : tr('This story could not load.');
		}
	}

	/** Opened from the site: closing goes back, so the story does not pile up in the history. */
	let inside = false;
	afterNavigate(({ from }) => (inside = from?.route.id === '/stories'));
	const close = () => (inside ? history.back() : void goto(`${base}/stories`, { replaceState: true }));
</script>

{#if error}
	<div class="{PAGE} grid min-h-[50vh] place-items-center text-center">
		<div>
			<p class="mt-0 mb-4 text-lg text-ink" role="alert">{error}</p>
			<button type="button" class={buttonClass('primary')} onclick={() => open(id)}>{tr('Try again')}</button>
			<a href="{base}/stories" class={buttonClass('ghost')}>{tr('All stories')}</a>
		</div>
	</div>
{:else if story && book}
	{#key book}
		<BookView id={book} onclose={close} back={tr('Back to the stories')} onread={(share) => markStory(id, 0, share >= 0.995)}>
			{#snippet about()}<StoryCredit credit={story!.credit} ai={story!.ai} />{/snippet}
		</BookView>
	{/key}
{:else if story}
	{#key story}<StoryView {story} {next} onclose={close} />{/key}
{:else}
	<StoryText story={data.story} />
{/if}
