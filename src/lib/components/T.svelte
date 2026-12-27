<!--
  A sentence with something in it that is not text, so a translation can put
  the link or the bold word where its own grammar wants it:

    <T k={'Saved in this browser. {signin} to sync.'}>
      {#snippet signin()}<a href="/signin">{tr('Sign in^sentence')}</a>{/snippet}
    </T>

  A hole takes a snippet, a string or a number.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tr } from '$lib/tr';
	import { runs } from '$lib/tr';

	let { k, ...holes }: { k: string; [hole: string]: Snippet | string | number | undefined } = $props();
</script>

{#each runs(tr(k)) as run, i (i)}{#if typeof run === 'string'}{run}{:else}{@const v = holes[run.hole]}{#if typeof v === 'function'}{@render v()}{:else}{v}{/if}{/if}{/each}
