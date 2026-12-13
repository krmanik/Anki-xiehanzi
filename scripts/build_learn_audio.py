"""Spoken audio for the Learn path's example sentences.

    npm run build:learn-audio      (after build:learn-sentences and build:learn-pinyin)

Every sentence in static/data/learn/sentences-<N>.json is read by Qwen3-TTS —
the model and reference voice the syllable clips use (build_syllable_audio.py),
so a word and its sentence sound like one speaker — and saved as
static/data/learn/audio/<id>.mp3. Each entry becomes
[hanzi, pinyin, english, id].

Before: the browser stitched a sentence together from per-syllable clips,
which reads as a list of syllables, not a sentence (no tone sandhi, no
phrasing). Piper was tried: two of its three Mandarin voices garbled one
sentence in three, and the best still sounded flat next to Qwen.

  * Qwen is fed hanzi, never pinyin (see dictionary.md: latin text gets
    sentence-final intonation on every syllable).
  * Every take is heard back by Whisper and compared with the sentence. A take
    that drops or swaps characters (a TTS sometimes skips a word or repeats one)
    is generated again, up to TAKES times; the closest take is kept, and any
    sentence still off is listed in .cache/learn-audio-review.json to listen to.
    Homophones count as a match (他/她/它, 的/地/得): Whisper cannot hear the
    difference and neither can a learner.
  * <id> hashes the sentence and AUDIO_VERSION: an unchanged sentence is not
    synthesized again, a changed one gets a new file, and files no sentence
    names are deleted.

Needs mlx-audio, the Qwen3-TTS model (MODEL), the reference voice (REF_AUDIO)
and ffmpeg; Whisper (mlx-community/whisper-large-v3-turbo) downloads on first
use. The slides project's venv or miniconda has the Python side.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
LEARN = ROOT / "static/data/learn"
AUDIO = LEARN / "audio"
REVIEW = ROOT / ".cache/learn-audio-review.json"
MODEL = Path.home() / "Downloads/Qwen3-TTS-12Hz-1.7B-Base-8bit"
SLIDES = Path.home() / "Desktop/hanzi-slides-svelte/backend"
REF_AUDIO = SLIDES / "audio_000.wav"
REF_TEXT = "Let's learn about the Chinese character. 爱. Here is how it is written, along with its pinyin and meaning."
ASR = "mlx-community/whisper-large-v3-turbo"
# Bump to re-synthesize everything (new voice, new settings).
AUDIO_VERSION = "qwen-1"
TAKES = 4
# Characters Whisper may get wrong without the audio being wrong.
SAME = str.maketrans("她它地得哪", "他他的的那")


def audio_id(text: str) -> str:
    return hashlib.sha1(f"{AUDIO_VERSION}|{text}".encode()).hexdigest()[:10]


def han(text: str) -> str:
    return "".join(re.findall(r"[㐀-鿿]", text)).translate(SAME)


def distance(a: str, b: str) -> int:
    """Edit distance, in characters."""
    row = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, cb in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (ca != cb))
    return row[-1]


def load_asr():
    # mlx-audio's Whisper ships without its tokenizer file; openai-whisper has it.
    import whisper.tokenizer as wt
    import mlx_audio.stt.models.whisper.tokenizer as mt
    from mlx_audio.stt.utils import load_model

    mt.get_encoding = wt.get_encoding
    return load_model(ASR)


def to_mp3(audio: np.ndarray, rate: int, dest: Path) -> None:
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af",
             # Trim the silence around the take, leave 80 ms either side (some
             # phones clip the first syllable), and level every file alike.
             "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
             "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
             "adelay=80,apad=pad_dur=0.08,loudnorm=I=-18:TP=-1.5:LRA=11",
             "-ac", "1", "-ar", "24000", "-b:a", "32k", str(dest)],
            check=True,
        )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0, help="stop after this many new files (a trial run)")
    ap.add_argument("--no-check", action="store_true", help="skip the Whisper check")
    args = ap.parse_args()

    files = sorted(LEARN.glob("sentences-*.json"))
    data = {f: json.loads(f.read_text()) for f in files}
    todo: dict[str, str] = {}
    for d in data.values():
        for examples in d.values():
            for ex in examples:
                aid = audio_id(ex[0])
                del ex[3:]
                ex.append(aid)
                if not (AUDIO / f"{aid}.mp3").exists():
                    todo.setdefault(aid, ex[0])
    print(f"{len(todo)} sentences to read")

    review = json.loads(REVIEW.read_text()) if REVIEW.exists() else {}
    if todo:
        from mlx_audio.tts.utils import load_model

        AUDIO.mkdir(parents=True, exist_ok=True)
        tts = load_model(str(MODEL))
        asr = None if args.no_check else load_asr()
        started = time.time()
        for n, (aid, text) in enumerate(todo.items(), 1):
            if args.limit and n > args.limit:
                break
            best = None
            for take in range(TAKES):
                result = list(tts.generate(text=text, ref_audio=str(REF_AUDIO), ref_text=REF_TEXT,
                                           lang_code="chinese", temperature=0.7 + 0.05 * take))
                audio = np.concatenate([np.array(r.audio) for r in result])
                rate = result[0].sample_rate
                if asr is None:
                    best = (0, audio, rate, "")
                    break
                with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                    with wave.open(tmp.name, "wb") as w:
                        w.setnchannels(1)
                        w.setsampwidth(2)
                        w.setframerate(rate)
                        w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
                    heard = asr.generate(tmp.name, language="zh").text.strip()
                off = distance(han(text), han(heard))
                if best is None or off < best[0]:
                    best = (off, audio, rate, heard)
                if off == 0:
                    break
            off, audio, rate, heard = best
            to_mp3(audio, rate, AUDIO / f"{aid}.mp3")
            if off:
                review[aid] = {"text": text, "heard": heard, "off": off}
            else:
                review.pop(aid, None)
            if n % 50 == 0:
                left = (time.time() - started) / n * (len(todo) - n)
                print(f"  {n}/{len(todo)}, ~{left / 60:.0f} min left, {len(review)} to review", flush=True)
                REVIEW.write_text(json.dumps(review, ensure_ascii=False, indent=1))

    keep = set()
    for f, d in data.items():
        for examples in d.values():
            for ex in examples:
                if (AUDIO / f"{ex[3]}.mp3").exists():
                    keep.add(f"{ex[3]}.mp3")
                else:
                    del ex[3:]  # not read yet (--limit): the card falls back to the syllable clips
        f.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    stale = [p for p in AUDIO.glob("*.mp3") if p.name not in keep] if not args.limit else []
    for p in stale:
        p.unlink()
    review = {k: v for k, v in review.items() if f"{k}.mp3" in keep}
    REVIEW.parent.mkdir(exist_ok=True)
    REVIEW.write_text(json.dumps(review, ensure_ascii=False, indent=1))
    size = sum(p.stat().st_size for p in AUDIO.glob("*.mp3"))
    print(f"{len(keep)} files ({size / 1e6:.1f} MB), {len(stale)} removed, {len(review)} to review → {REVIEW.relative_to(ROOT)}")


if __name__ == "__main__":
    sys.exit(main())
