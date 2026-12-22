/** Decodes a sound file to one channel of samples, for the pitch maths. */
let context: OfflineAudioContext | AudioContext | undefined;

export async function decodeAudio(bytes: ArrayBuffer): Promise<{ samples: Float32Array; rate: number }> {
	// An offline context decodes without a tap and never takes the speakers.
	context ??= new OfflineAudioContext(1, 1, 44_100);
	const b = await context.decodeAudioData(bytes);
	return { samples: b.getChannelData(0), rate: b.sampleRate };
}
