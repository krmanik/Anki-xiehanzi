/**
 * Reading aloud, a sentence at a time. A Mandarin voice already on the device is
 * used first: it starts at once. Only `localService` voices, because the others
 * send the text to a server and a learner's files stay on their device. With
 * none, Piper (runs in the browser, a 60 MB download the first time).
 */
import { speakPiper, stopPiper } from '$lib/dict/piperTts';

let turn = 0;
/** Apple's old synthetic voices: they mangle tones, so a learner should not copy them. */
const ROBOTIC = /^(?:Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;

async function deviceVoice(): Promise<SpeechSynthesisVoice | null> {
	const synth = globalThis.speechSynthesis;
	if (!synth) return null;
	// Chrome fills the list a moment after the first ask.
	if (!synth.getVoices().length)
		await new Promise<void>((ok) => {
			const t = setTimeout(ok, 600);
			synth.addEventListener('voiceschanged', () => (clearTimeout(t), ok()), { once: true });
		});
	const zh = synth.getVoices().filter((v) => v.localService && /^(?:zh[-_]CN|zh[-_]Hans|cmn)/i.test(v.lang) && !ROBOTIC.test(v.name));
	return zh.find((v) => /premium|enhanced/i.test(v.name)) ?? zh.find((v) => /ting|xiaoxiao|yunxi|huihui/i.test(v.name)) ?? zh[0] ?? null;
}

/** Speaks one sentence. Resolves true at its end, false if it was stopped. */
export async function say(text: string, onStatus?: (msg: string) => void): Promise<boolean> {
	hush();
	const mine = ++turn;
	const voice = await deviceVoice();
	if (mine !== turn) return false;
	if (voice) {
		return new Promise((ok, no) => {
			const u = new SpeechSynthesisUtterance(text);
			u.voice = voice;
			u.lang = voice.lang;
			u.rate = 0.9;
			u.onend = () => ok(mine === turn);
			u.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? ok(false) : no(new Error('The voice did not start.')));
			speechSynthesis.speak(u);
		});
	}
	onStatus?.('Loading voice…');
	await speakPiper(text, onStatus);
	onStatus?.('');
	if (mine !== turn) {
		void stopPiper();
		return false;
	}
	const audio = (window as unknown as { __ttsAudio?: HTMLAudioElement }).__ttsAudio;
	if (!audio) return true;
	return new Promise((ok) => {
		audio.addEventListener('ended', () => ok(mine === turn), { once: true });
		audio.addEventListener('pause', () => !audio.ended && ok(false), { once: true });
	});
}

export function hush(): void {
	turn++;
	globalThis.speechSynthesis?.cancel();
	const w = globalThis as unknown as { __ttsAudio?: HTMLAudioElement };
	if (w.__ttsAudio) void stopPiper();
}
