<!--
  A spoken answer: record, stop by hand or when the time is up, hear it back.
  The recording stays in this page's memory: never saved, never sent.
-->
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import Mic from '@lucide/svelte/icons/mic';
	import Square from '@lucide/svelte/icons/square';
	import { clock, SPOKEN, type TestQuestion } from '$lib/learn/hskTest';
	import { buttonClass } from '$lib/ui/styles';
	import { tr } from '$lib/tr';

	interface Props {
		q: TestQuestion;
		disabled?: boolean;
		/** An earlier recording of this answer. */
		voice?: string;
		/** Exam: true while the recording leaves time to speak. Starts and stops the microphone. */
		live?: boolean;
		/** Before recording: silence the paper's own audio, so it is not recorded over. */
		onstart?: () => void;
		/** `voice` is the recording's object URL; the caller frees it. */
		onchange: (value: string, voice?: string) => void;
	}
	let { q, disabled = false, voice, live, onstart, onchange }: Props = $props();

	let recorder: MediaRecorder | undefined;
	let stream: MediaStream | undefined;
	let timer: ReturnType<typeof setInterval> | undefined;
	let left = $state<number | null>(null);
	let error = $state('');
	let gone = false;
	/** Waiting for the microphone. */
	let opening = false;

	$effect(() => {
		if (live === undefined) return;
		if (live) untrack(() => !voice && left === null && start());
		else stop();
	});

	async function start() {
		if (opening) return;
		opening = true;
		error = '';
		onstart?.();
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			error = tr('No microphone. Allow it in the browser, or say it aloud.');
			onchange(SPOKEN);
			return;
		} finally {
			opening = false;
		}
		if (gone || live === false) return release();
		const chunks: Blob[] = [];
		const r = (recorder = new MediaRecorder(stream));
		r.ondataavailable = (e) => chunks.push(e.data);
		r.onstop = () => {
			release();
			onchange(SPOKEN, URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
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
		if (recorder?.state === 'recording') stop();
		else release();
	});
</script>

<div class="flex flex-wrap items-center gap-3">
	{#if left !== null}
		<button type="button" class={buttonClass('primary', 'lg')} onclick={stop}><Square class="size-4 fill-current" />{tr('Stop')} <span class="tabular-nums">{clock(left)}</span></button>
	{:else if !disabled}
		<button type="button" class={buttonClass(voice ? 'secondary' : 'primary', 'lg')} aria-label={tr('Record answer {n}', { n: q.n })} onclick={start}><Mic class="size-5" />{voice ? tr('Again') : tr('Record')} <span class="font-medium tabular-nums opacity-70">{clock(q.speak!)}</span></button>
	{/if}
	{#if voice}<audio controls src={voice} class="h-11 max-w-full"></audio>{/if}
</div>
{#if error}<p class="mt-2 mb-0 text-[14.5px] text-muted" role="alert">{error}</p>{/if}
