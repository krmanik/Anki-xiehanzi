/**
 * Small session sounds, made in the browser (no audio files): a chime when
 * right, a low tone when wrong, a rising run on every fifth in a row, a short
 * tune at the end and a thud for a topic seal. Muted from Learn settings; the
 * switch is kept in this browser only.
 */

const KEY = 'xhz-learn-sound';

type Note = [freq: number, at: number, len: number];

const TUNES: Record<'right' | 'wrong' | 'streak' | 'done' | 'seal', { notes: Note[]; type: OscillatorType; gain: number }> = {
	right: { notes: [[880, 0, 0.12], [1318.5, 0.07, 0.18]], type: 'sine', gain: 0.16 },
	wrong: { notes: [[196, 0, 0.22]], type: 'triangle', gain: 0.14 },
	streak: { notes: [[659.3, 0, 0.1], [784, 0.07, 0.1], [988, 0.14, 0.1], [1318.5, 0.21, 0.25]], type: 'sine', gain: 0.14 },
	done: { notes: [[523.3, 0, 0.14], [659.3, 0.12, 0.14], [784, 0.24, 0.14], [1046.5, 0.36, 0.4]], type: 'sine', gain: 0.15 },
	seal: { notes: [[98, 0, 0.18], [1046.5, 0.12, 0.12], [1568, 0.2, 0.35]], type: 'triangle', gain: 0.18 }
};

class Sfx {
	on = $state(true);
	#ctx: AudioContext | null = null;

	constructor() {
		if (typeof localStorage !== 'undefined') this.on = localStorage.getItem(KEY) !== 'off';
	}

	set(on: boolean) {
		this.on = on;
		try {
			localStorage.setItem(KEY, on ? 'on' : 'off');
		} catch {
			// private mode: the switch lasts this visit
		}
	}

	play(name: keyof typeof TUNES) {
		if (!this.on || typeof AudioContext === 'undefined') return;
		try {
			this.#ctx ??= new AudioContext();
			const ctx = this.#ctx;
			if (ctx.state === 'suspended') void ctx.resume();
			const { notes, type, gain } = TUNES[name];
			const t0 = ctx.currentTime + 0.01;
			for (const [f, at, len] of notes) {
				const o = ctx.createOscillator();
				const g = ctx.createGain();
				o.type = type;
				o.frequency.value = f;
				g.gain.setValueAtTime(0, t0 + at);
				g.gain.linearRampToValueAtTime(gain, t0 + at + 0.015);
				g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
				o.connect(g).connect(ctx.destination);
				o.start(t0 + at);
				o.stop(t0 + at + len + 0.02);
			}
		} catch {
			// no audio: stay silent
		}
	}
}

export const sfx = new Sfx();
