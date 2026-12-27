/**
 * Reading aloud, a sentence at a time, with Piper: made on the device, so a
 * learner's files stay there. The next sentence is made while one plays, so the
 * pause between them is the one we chose. If Piper cannot load (offline before
 * the first use, an old phone), a good Mandarin voice of the device reads instead.
 */
import { cancelLoading, synthesize, type Loading } from '$lib/dict/piperTts';
import { toWav } from '$lib/dict/speechAudio';
import { tr } from '../tr';

export interface Part {
	text: string;
	/** Silence after it, in ms; without one, a sentence's. */
	pause?: number;
}

let turn = 0;
/** One element for everything: a phone lets it speak on later because a tap started it. */
let player: HTMLAudioElement | null = null;
let ready: { key: string; sound: Promise<Blob> } | null = null;
let piperFailed = false;

const keyOf = (p: Part) => `${p.pause ?? ''}|${p.text}`;

function make(part: Part, onStatus?: (now: Loading) => void): Promise<Blob> {
	const key = keyOf(part);
	if (ready?.key === key) return ready.sound;
	const sound = synthesize(part.text, part.pause, onStatus);
	// A failure is told to whoever plays it, not here.
	sound.catch(() => {});
	ready = { key, sound };
	return sound;
}

/** Call inside the tap, before any await: phones block sound that starts later on its own. */
export function wake(): void {
	piperFailed = false;
	player ??= new Audio();
	player.src = URL.createObjectURL(new Blob([toWav([{ pcm: new Float32Array(0), pause: 50 }], 8000)], { type: 'audio/wav' }));
	void player.play().catch(() => {});
}

function play(sound: Blob, mine: number): Promise<boolean> {
	const audio = (player ??= new Audio());
	const url = URL.createObjectURL(sound);
	return new Promise<boolean>((ok, no) => {
		audio.onended = () => ok(mine === turn);
		// Stopped by us, or by the phone: a call, headphones pulled out.
		audio.onpause = () => audio.paused && !audio.ended && ok(false);
		audio.onerror = () => no(new Error(tr('The recording did not play.')));
		if (audio.src) URL.revokeObjectURL(audio.src);
		audio.src = url;
		audio.play().catch((e) => (mine === turn ? no(e) : ok(false)));
	});
}

/** Speaks one part. `next` is made ready meanwhile. True at its end, false if it was stopped. */
export async function say(part: Part, next?: Part, onStatus?: (now: Loading | null) => void): Promise<boolean> {
	const mine = ++turn;
	if (!piperFailed) {
		let sound: Blob | null = null;
		try {
			sound = await make(part, (now) => mine === turn && onStatus?.(now));
		} catch (e) {
			ready = null;
			if (mine !== turn) return false;
			console.warn('Piper could not speak', e);
			piperFailed = true;
		}
		if (mine !== turn) return false;
		onStatus?.(null);
		if (sound) {
			const done = play(sound, mine);
			if (next) void make(next).catch(() => {});
			return done;
		}
	}
	return sayWithDevice(part, mine);
}

export function hush(): void {
	turn++;
	cancelLoading();
	player?.pause();
	globalThis.speechSynthesis?.cancel();
}

// ─── the device's own voice ─────────────────────────────────────────────────

/** Apple's old synthetic voices: they mangle tones, so a learner should not copy them. */
const ROBOTIC = /^(?:Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;

/** Only `localService` voices: the others send the text to a server. */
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

async function sayWithDevice(part: Part, mine: number): Promise<boolean> {
	const voice = await deviceVoice();
	if (mine !== turn) return false;
	if (!voice) throw new Error('No voice');
	return new Promise((ok, no) => {
		const u = new SpeechSynthesisUtterance(part.text);
		u.voice = voice;
		u.lang = voice.lang;
		u.rate = 0.9;
		u.onend = () => ok(mine === turn);
		u.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? ok(false) : no(new Error(tr('The voice did not start.'))));
		speechSynthesis.speak(u);
	});
}
