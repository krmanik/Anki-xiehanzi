/**
 * Mandarin speech for running text, made on the device by Piper. The text is
 * never sent anywhere: only the voice (60 MB, once) and its engine are fetched.
 *
 * The model stays loaded between sentences. Loading it for each one, as the
 * decks' anki-tts does, puts a second or more of silence after every full stop.
 */
import { clauses, toWav, trimSilence } from './speechAudio';

const VOICE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/zh/zh_CN/huayan/medium/zh_CN-huayan-medium.onnx';
const PHONEMIZER = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
/** anki-tts's cache, so a voice fetched before is not fetched again. */
const CACHE = 'anki-tts-piper-v1';
/** A little slower than the voice's own pace, for a learner to follow. */
const PACE = 1.1;

/** What a listener waits for: the download, in bytes (`total` 0 when unknown), then the start. */
export type Loading = { step: 'download'; loaded: number; total: number } | { step: 'start' };
export type StatusCallback = (now: Loading) => void;

interface Tensor {
	data: Float32Array;
}
interface Session {
	run(feeds: Record<string, unknown>): Promise<{ output: Tensor }>;
}
interface Ort {
	env: { wasm: { wasmPaths: string; numThreads: number; proxy: boolean } };
	Tensor: new (type: string, data: unknown, dims: number[]) => unknown;
	InferenceSession: { create(model: ArrayBuffer): Promise<Session> };
}
interface PhonemizerModule {
	callMain(args: string[]): number;
}
interface Config {
	audio: { sample_rate: number };
	espeak: { voice: string };
	inference: { noise_scale: number; length_scale: number; noise_w: number };
}
interface Engine {
	ort: Ort;
	session: Session;
	config: Config;
	phonemeIds(text: string): number[];
}
type Globals = {
	ort: Ort;
	createPiperPhonemize(o: { print(line: string): void; locateFile(path: string): string }): Promise<PhonemizerModule>;
};

function script(src: string): Promise<void> {
	return new Promise((ok, no) => {
		const s = document.createElement('script');
		s.src = src;
		s.onload = () => ok();
		s.onerror = () => (s.remove(), no(new Error(`Could not load ${src}`)));
		document.head.appendChild(s);
	});
}

async function cached(url: string, signal: AbortSignal, onStatus?: StatusCallback): Promise<Response> {
	// No Cache Storage in some private windows: the voice then lasts for the visit.
	const cache = await globalThis.caches?.open(CACHE).catch(() => undefined);
	const hit = await cache?.match(url);
	if (hit) return hit;
	onStatus?.({ step: 'download', loaded: 0, total: 0 });
	const res = await fetch(url, { signal });
	if (!res.ok || !res.body) throw new Error(`Could not load the voice (${res.status})`);
	const total = Number(res.headers.get('content-length')) || 0;
	const reader = res.body.getReader();
	const chunks: BlobPart[] = [];
	for (let loaded = 0; ; ) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		loaded += value.length;
		onStatus?.({ step: 'download', loaded, total });
	}
	const blob = new Blob(chunks);
	await cache?.put(url, new Response(blob)).catch(() => {});
	return new Response(blob);
}

async function load(signal: AbortSignal): Promise<Engine> {
	const g = globalThis as unknown as Globals;
	const [model, config] = await Promise.all([
		cached(VOICE, signal, tell).then((r) => (tell({ step: 'start' }), r.arrayBuffer())),
		cached(`${VOICE}.json`, signal).then((r) => r.json() as Promise<Config>),
		script(`${ORT}ort.min.js`),
		script(`${PHONEMIZER}piper_phonemize.js`)
	]);
	const { ort } = g;
	// One thread, because more need headers GitHub Pages cannot send; in a worker,
	// so that pages still turn while the next sentence is made.
	Object.assign(ort.env.wasm, { wasmPaths: ORT, numThreads: 1, proxy: true });
	let lines: string[] = [];
	const [session, phonemizer] = await Promise.all([
		ort.InferenceSession.create(model),
		g.createPiperPhonemize({ print: (l) => void lines.push(l), locateFile: (p) => PHONEMIZER + p })
	]);
	return {
		ort,
		session,
		config,
		phonemeIds(text) {
			lines = [];
			const args = ['--espeak_data', '/espeak-ng-data', '--language', config.espeak.voice, '--input', JSON.stringify([{ text }])];
			if (phonemizer.callMain(args)) throw new Error('The text could not be read');
			return lines.flatMap((l) => (JSON.parse(l) as { phoneme_ids: number[] }).phoneme_ids);
		}
	};
}

let engine: Promise<Engine> | null = null;
let loading: AbortController | null = null;
let progress: StatusCallback | undefined;
const tell: StatusCallback = (now) => progress?.(now);
/** One at a time: the engine cannot make two sentences at once. */
let queue: Promise<unknown> = Promise.resolve();

/** Makes the recording of `text`. `pause` replaces the silence at its end, in ms. */
export function synthesize(text: string, pause?: number, onStatus?: StatusCallback): Promise<Blob> {
	if (onStatus) progress = onStatus;
	const made = queue.then(async () => {
		if (!engine) engine = load((loading = new AbortController()).signal);
		const { ort, session, config, phonemeIds } = await engine.catch((e) => {
			engine = null; // so that the next try loads again
			throw e;
		});
		loading = null;
		const { noise_scale, length_scale, noise_w } = config.inference;
		const rate = config.audio.sample_rate;
		const parts: { pcm: Float32Array; pause: number }[] = [];
		for (const c of clauses(text)) {
			const ids = phonemeIds(c.text);
			if (!ids.length) continue;
			const { output } = await session.run({
				input: new ort.Tensor('int64', ids, [1, ids.length]),
				input_lengths: new ort.Tensor('int64', [ids.length], [1]),
				scales: new ort.Tensor('float32', [noise_scale, length_scale * PACE, noise_w], [3])
			});
			parts.push({ pcm: trimSilence(output.data, rate), pause: c.pause });
		}
		if (parts.length && pause !== undefined) parts.at(-1)!.pause = pause;
		return new Blob([toWav(parts, rate)], { type: 'audio/wav' });
	});
	queue = made.catch(() => {});
	return made;
}

/** Stops a download that is still running. A loaded voice stays loaded. */
export function cancelLoading(): void {
	loading?.abort();
	loading = null;
}
