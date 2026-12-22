/**
 * Records the learner's voice and hands back samples and a playable URL. The
 * sound stays in this page's memory: never saved, never sent.
 */
import { decodeAudio } from './decodeAudio';

export interface Take {
	samples: Float32Array;
	rate: number;
	/** Object URL; `free()` releases it. */
	url: string;
}

export class Mic {
	state = $state<'idle' | 'opening' | 'recording'>('idle');
	/** Why it could not record. */
	error = $state('');
	#recorder: MediaRecorder | undefined;
	#stream: MediaStream | undefined;
	#timer: ReturnType<typeof setTimeout> | undefined;
	#urls: string[] = [];
	#gone = false;

	/** Records until `stop()` or `seconds`; null when there is no microphone or no sound. */
	async record(seconds: number): Promise<Take | null> {
		if (this.state !== 'idle') return null;
		this.error = '';
		this.state = 'opening';
		try {
			this.#stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false } });
		} catch {
			this.state = 'idle';
			this.error = 'No microphone. Allow it in the browser and try again.';
			return null;
		}
		if (this.#gone) return (this.#release(), null);
		const chunks: Blob[] = [];
		const r = (this.#recorder = new MediaRecorder(this.#stream));
		r.ondataavailable = (e) => chunks.push(e.data);
		const stopped = new Promise<void>((ok) => (r.onstop = () => ok()));
		r.start();
		this.state = 'recording';
		this.#timer = setTimeout(() => this.stop(), seconds * 1000);
		await stopped;
		this.#release();
		if (this.#gone) return null;
		const blob = new Blob(chunks, { type: r.mimeType });
		try {
			const { samples, rate } = await decodeAudio(await blob.arrayBuffer());
			const url = URL.createObjectURL(blob);
			this.#urls.push(url);
			return { samples, rate, url };
		} catch {
			this.error = 'Nothing was recorded. Try again.';
			return null;
		}
	}
	stop() {
		if (this.#recorder?.state === 'recording') this.#recorder.stop();
	}
	#release() {
		clearTimeout(this.#timer);
		this.#stream?.getTracks().forEach((t) => t.stop());
		this.state = 'idle';
	}
	/** On leaving the page. */
	free() {
		this.#gone = true;
		this.stop();
		this.#release();
		for (const u of this.#urls) URL.revokeObjectURL(u);
	}
}
