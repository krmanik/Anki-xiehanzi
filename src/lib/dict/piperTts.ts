/**
 * Mandarin speech for running text, made on the device by Piper. The text is
 * never sent anywhere: only the voice and its engine are fetched, once.
 *
 * The model stays loaded between sentences. Loading it for each one, as the
 * decks' anki-tts does, puts a second or more of silence after every full stop.
 */
import { clauses, toWav, trimSilence } from './speechAudio';
import { tr } from '../tr';

const VOICE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/zh/zh_CN/huayan/medium/zh_CN-huayan-medium.onnx';
const PHONEMIZER = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
/**
 * The big files, with their size unpacked. The sizes are written down because a
 * packed download does not tell, and the bar must cover all three: the last two
 * alone can take a minute on a slow line.
 */
const SPEECH_DATA = `${PHONEMIZER}piper_phonemize.data`;
const RUNTIME = 'ort-wasm-simd.wasm';
const BIG: Record<string, number> = { [VOICE]: 63_201_294, [SPEECH_DATA]: 18_077_249, [ORT + RUNTIME]: 10_595_041 };
/** anki-tts's cache, so a voice fetched before is not fetched again. */
const CACHE = 'anki-tts-piper-v1';
/** A little slower than the voice's own pace, for a learner to follow. */
const PACE = 1.1;

/** What a listener waits for: the download, in bytes, then the start. */
export type Loading = { step: 'download'; loaded: number; total: number } | { step: 'start' };
export type StatusCallback = (now: Loading) => void;

interface Tensor {
	data: Float32Array;
}
interface Session {
	run(feeds: Record<string, unknown>): Promise<{ output: Tensor }>;
}
interface Ort {
	env: { wasm: { wasmPaths: Record<string, string>; numThreads: number; proxy: boolean } };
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

/** Gets files from the cache, or the network with one count over all that are missing. */
async function getAll(urls: string[], signal: AbortSignal, onStatus: StatusCallback): Promise<Blob[]> {
	// No Cache Storage in some private windows: the voice then lasts for the visit.
	const cache = await globalThis.caches?.open(CACHE).catch(() => undefined);
	const hits = await Promise.all(urls.map((u) => cache?.match(u)));
	const total = urls.reduce((n, u, i) => n + (hits[i] ? 0 : (BIG[u] ?? 0)), 0);
	let loaded = 0;
	if (total) onStatus({ step: 'download', loaded, total });
	return Promise.all(
		urls.map(async (url, i) => {
			const hit = hits[i];
			if (hit) return hit.blob();
			const res = await fetch(url, { signal });
			if (!res.ok || !res.body) throw new Error(`Could not load the voice (${res.status})`);
			const reader = res.body.getReader();
			const chunks: BlobPart[] = [];
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				chunks.push(value);
				if (BIG[url]) onStatus({ step: 'download', loaded: (loaded += value.length), total });
			}
			const blob = new Blob(chunks, { type: url.endsWith('.wasm') ? 'application/wasm' : '' });
			await cache?.put(url, new Response(blob)).catch(() => {});
			return blob;
		})
	);
}

async function load(signal: AbortSignal): Promise<Engine> {
	tell({ step: 'start' }); // at once: even from the cache it takes seconds
	const g = globalThis as unknown as Globals;
	const [[voice, speechData, runtime, settings]] = await Promise.all([
		getAll([VOICE, SPEECH_DATA, ORT + RUNTIME, `${VOICE}.json`], signal, tell),
		script(`${ORT}ort.min.js`),
		script(`${PHONEMIZER}piper_phonemize.js`)
	]);
	tell({ step: 'start' });
	const config = JSON.parse(await settings.text()) as Config;
	const runtimeUrl = URL.createObjectURL(runtime);
	const dataUrl = URL.createObjectURL(speechData);
	const { ort } = g;
	// One thread, because more need headers GitHub Pages cannot send; in a worker,
	// so that pages still turn while the next sentence is made.
	Object.assign(ort.env.wasm, { wasmPaths: { [RUNTIME]: runtimeUrl }, numThreads: 1, proxy: true });
	let lines: string[] = [];
	const [session, phonemizer] = await Promise.all([
		ort.InferenceSession.create(await voice.arrayBuffer()),
		g.createPiperPhonemize({ print: (l) => void lines.push(l), locateFile: (p) => (p.endsWith('.data') ? dataUrl : PHONEMIZER + p) })
	]).finally(() => [runtimeUrl, dataUrl].forEach((u) => URL.revokeObjectURL(u)));
	return {
		ort,
		session,
		config,
		phonemeIds(text) {
			lines = [];
			const args = ['--espeak_data', '/espeak-ng-data', '--language', config.espeak.voice, '--input', JSON.stringify([{ text }])];
			if (phonemizer.callMain(args)) throw new Error(tr('The text could not be read'));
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
