/**
 * The sound side of Piper speech: where to pause, for how long, and one even WAV.
 * Pure, so it is tested without a voice.
 *
 * Piper's Mandarin voice runs over commas and leaves an uneven bit of silence at
 * each end. So a text is spoken a clause at a time, each clause is trimmed to its
 * sound, and the pauses between them are ours.
 */

export interface Clause {
	text: string;
	/** Silence after it, in ms. */
	pause: number;
}

/** After the last sentence of a paragraph. */
export const PARAGRAPH_PAUSE = 850;
const SENTENCE = 520;
const PAUSES: [RegExp, number][] = [
	[/[。！？!?.…\n]/, SENTENCE],
	[/[；;：:—]/, 340],
	[/[，,]/, 240],
	[/、/, 130]
];
/** Marks with no sound: the voice stumbles over some of them. */
const SILENT = /[“”‘’"「」『』《》〈〉（）()【】[\]*_~]/gu;
/** Spoken alone, one or two characters come out clipped or drawled. */
const SHORT = 3;

const letters = (s: string) => s.match(/[\p{L}\p{N}]/gu)?.length ?? 0;

/** Cuts a text at its marks. A number such as 3.5, 1,000 or 8:30 stays whole. */
export function clauses(text: string): Clause[] {
	const chars = [...text.replace(SILENT, '')];
	const cut: Clause[] = [];
	let buf = '';
	const push = (pause: number) => {
		if (letters(buf)) cut.push({ text: buf.trim(), pause });
		// "？！" and "……" are one pause, the longest of them.
		else if (cut.length) cut.at(-1)!.pause = Math.max(cut.at(-1)!.pause, pause);
		buf = '';
	};
	chars.forEach((ch, i) => {
		buf += ch;
		if (/[.,:]/.test(ch) && /[A-Za-z\d]/.test(chars[i + 1] ?? '')) return;
		const pause = PAUSES.find(([mark]) => mark.test(ch))?.[1];
		if (pause) push(pause);
	});
	push(SENTENCE);

	// A short piece before a light mark is said together with what follows.
	const out: Clause[] = [];
	for (const c of cut) {
		const last = out.at(-1);
		if (last && last.pause <= 240 && letters(last.text) < SHORT) out[out.length - 1] = { text: last.text + c.text, pause: c.pause };
		else out.push(c);
	}
	return out;
}

/** The sound without the silence around it, with soft edges so that it does not click. */
export function trimSilence(pcm: Float32Array, rate: number): Float32Array {
	const step = Math.max(1, Math.round(rate * 0.005));
	const level: number[] = [];
	for (let i = 0; i < pcm.length; i += step) {
		let sum = 0;
		const end = Math.min(pcm.length, i + step);
		for (let j = i; j < end; j++) sum += pcm[j] * pcm[j];
		level.push(Math.sqrt(sum / (end - i)));
	}
	const floor = level.reduce((a, b) => Math.max(a, b), 0) * 0.015;
	const first = level.findIndex((l) => l > floor);
	if (first < 0) return new Float32Array(0);
	const last = level.findLastIndex((l) => l > floor);
	// A little air: a soft s- or h- starts, and a last vowel fades, under the floor.
	const out = pcm.slice(Math.max(0, first * step - Math.round(rate * 0.025)), Math.min(pcm.length, (last + 1) * step + Math.round(rate * 0.05)));
	const fade = Math.min(out.length >> 1, Math.round(rate * 0.008));
	for (let i = 0; i < fade; i++) {
		out[i] *= i / fade;
		out[out.length - 1 - i] *= i / fade;
	}
	return out;
}

/** Joins the clauses and their pauses into one 16-bit WAV, always about equally loud. */
export function toWav(parts: { pcm: Float32Array; pause: number }[], rate: number): ArrayBuffer {
	let peak = 0;
	let sum = 0;
	let sounding = 0;
	for (const { pcm } of parts)
		for (const s of pcm) {
			peak = Math.max(peak, Math.abs(s));
			sum += s * s;
			sounding++;
		}
	const rms = Math.sqrt(sum / Math.max(1, sounding));
	const gain = peak ? Math.min(0.12 / rms, 0.95 / peak) : 0;
	const gap = (ms: number) => Math.round((ms / 1000) * rate);
	const length = parts.reduce((n, p) => n + p.pcm.length + gap(p.pause), 0);

	const buffer = new ArrayBuffer(44 + length * 2);
	const v = new DataView(buffer);
	const word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
	word(0, 'RIFF');
	v.setUint32(4, 36 + length * 2, true);
	word(8, 'WAVEfmt ');
	v.setUint32(16, 16, true);
	v.setUint16(20, 1, true);
	v.setUint16(22, 1, true);
	v.setUint32(24, rate, true);
	v.setUint32(28, rate * 2, true);
	v.setUint16(32, 2, true);
	v.setUint16(34, 16, true);
	word(36, 'data');
	v.setUint32(40, length * 2, true);
	let at = 44;
	for (const { pcm, pause } of parts) {
		for (const s of pcm) {
			v.setInt16(at, Math.round(s * gain * 32767), true);
			at += 2;
		}
		at += gap(pause) * 2;
	}
	return buffer;
}
