<!--
  A spoken answer: record, stop by hand or when the time is up, hear it back.
  The recording stays in this page's memory: never saved, never sent.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Mic from '@lucide/svelte/icons/mic';
	import Square from '@lucide/svelte/icons/square';
	import { clock, SPOKEN, type TestQuestion } from '$lib/learn/hskTest';
	import { buttonClass } from '$lib/ui/styles';

	interface Props {
		q: TestQuestion;
		disabled?: boolean;
		/** Before recording: silence the paper's own audio, so it is not recorded over. */
		onstart?: () => void;
		onchange: (value: string) => void;
	}
	let { q, disabled = false, onstart, onchange }: Props = $props();

	let recorder: MediaRecorder | undefined;
	let stream: MediaStream | undefined;
	let timer: ReturnType<typeof setInterval> | undefined;
	let left = $state<number | null>(null);
	let url = $state('');
	let error = $state('');
	let gone = false;

	async function start() {
		error = '';
		onstart?.();
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			error = 'No microphone. Allow it in the browser, or say it aloud.';
			onchange(SPOKEN);
			return;
		}
		if (gone) return release();
		const chunks: Blob[] = [];
		const r = (recorder = new MediaRecorder(stream));
		r.ondataavailable = (e) => chunks.push(e.data);
		r.onstop = () => {
			release();
			if (gone) return;
			if (url) URL.revokeObjectURL(url);
			url = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
			onchange(SPOKEN);
		};
		r.start();
		const end = Date.now() + q.speak! * 1000;
		left = q.speak!;
		timer = setInterval(() => {
			left = Math.max(0, (end - Date.now()) / 1000);
			if (left === 0) stop();
		}, 200);
	}
	function stop() {
		if (recorder?.state === 'recording') recorder.stop();
	}
	function release() {
		clearInterval(timer);
		left = null;
		stream?.getTracks().forEach((t) => t.stop());
	}
	onDestroy(() => {
		gone = true;
		stop();
		release();
		if (url) URL.revokeObjectURL(url);
	});
</script>

<div class="flex flex-wrap items-center gap-3">
	{#if left !== null}
		<button type="button" class={buttonClass('primary', 'lg')} onclick={stop}><Square class="size-4 fill-current" />Stop <span class="tabular-nums">{clock(left)}</span></button>
	{:else if !disabled}
		<button type="button" class={buttonClass(url ? 'secondary' : 'primary', 'lg')} aria-label="Record answer {q.n}" onclick={start}><Mic class="size-5" />{url ? 'Again' : 'Record'} <span class="font-medium tabular-nums opacity-70">{clock(q.speak!)}</span></button>
	{/if}
	{#if url}<audio controls src={url} class="h-11 max-w-full"></audio>{/if}
</div>
{#if error}<p class="mt-2 mb-0 text-[14.5px] text-muted" role="alert">{error}</p>{/if}
