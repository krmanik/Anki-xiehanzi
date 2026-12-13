/**
 * Plays an example sentence: its Qwen3-TTS recording (`npm run build:learn-audio`),
 * else the syllable clips. The clips spoke every sentence before the
 * recordings existed; they read a sentence as a list of syllables, with no
 * tone sandhi or phrasing, so they are only the fallback now.
 */

import { base } from '$app/paths';
import { speak, stopSpeaking } from '$lib/dict/audio';
import { exampleAudioPath, type Example } from './examples';

let current: HTMLAudioElement | null = null;

export async function playExample(e: Example): Promise<void> {
	current?.pause();
	current = null;
	stopSpeaking();
	const path = exampleAudioPath(e, base);
	if (path) {
		const audio = new Audio(path);
		current = audio;
		try {
			// play() inside the tap, before any await: phones block late starts.
			await audio.play();
			return;
		} catch {
			// Offline, or blocked: the clips still cover it.
			if (current !== audio) return;
			current = null;
		}
	}
	await speak(e[0], { pinyin: e[1], spacing: 0.055, skipRecording: true });
}
