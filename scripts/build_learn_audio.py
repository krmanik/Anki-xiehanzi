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
  * Every take is heard back by Whisper and compared with the sentence, sound
    for sound: each heard character is turned into toned pinyin and lined up
    with the sentence's own pinyin (the curated reading, not a fresh guess).
    A take that drops, repeats or mis-tones a syllable is generated again, up
    to TAKES times; the closest take is kept, and any sentence still off is
    listed in .cache/learn-audio-review.json to listen to.
    What Whisper writes differently but a learner hears the same counts as a
    match: homophones (大雨/大禹), digits (3000 for 三千, 2 for 两), a dropped erhua
    儿, and a neutral tone against any tone. An erhua 儿 voiced as its own
    syllable (没法而) is a miss.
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
DIGITS = "零一二三四五六七八九"


def audio_id(text: str) -> str:
    return hashlib.sha1(f"{AUDIO_VERSION}|{text}".encode()).hexdigest()[:10]


def han(text: str) -> str:
    return "".join(re.findall(r"[㐀-鿿]", text))


def cn_number(n: int) -> str:
    """3000 -> 三千, 180 -> 一百八十, 12 -> 十二: what a digit Whisper wrote was heard as."""
    if n < 10:
        return DIGITS[n]
    out, zero = "", False
    for value, unit in ((10**8, "亿"), (10**4, "万")):
        if n >= value:
            out += cn_number(n // value) + unit
            n %= value
            zero = 0 < n < value // 10
    for value, unit in ((1000, "千"), (100, "百"), (10, "十")):
        d, n = divmod(n, value)
        if d:
            out += ("零" if zero else "") + ("" if unit == "十" and d == 1 and not out else DIGITS[d]) + unit
            zero = False
        elif out:
            zero = True
    if n:
        out += ("零" if zero else "") + DIGITS[n]
    return out


def heard_sounds(heard: str) -> list[tuple[str, str]]:
    """(character, toned pinyin) for each character Whisper wrote."""
    from pypinyin import Style, lazy_pinyin

    chars = han(re.sub(r"\d+", lambda m: cn_number(int(m.group())), heard))
    return list(zip(chars, lazy_pinyin(chars, style=Style.TONE3, neutral_tone_with_five=True)))


def sentence_sounds(text: str, pinyin: str) -> list[tuple[str, str | None]] | None:
    """(character, toned pinyin) for each character of the sentence, from its own
    pinyin. An erhua 儿 has None: Whisper may write it or drop it. None when the
    pinyin does not line up with the characters."""
    from pypinyin.contrib.tone_convert import to_tone3

    sylls = [to_tone3(s, neutral_tone_with_five=True) for s in re.findall(r"[^\W\d_]+", pinyin.lower())]
    out: list[tuple[str, str | None]] = []
    k = 0
    for c in han(text):
        if c == "儿" and out and out[-1][1] and out[-1][1][:-1].endswith("r") and out[-1][1][:-1] != "er":
            prev = out[-1][1]
            out[-1] = (out[-1][0], prev[:-2] + prev[-1])
            out.append((c, None))
            continue
        if k >= len(sylls):
            return None
        out.append((c, sylls[k]))
        k += 1
    return out if k == len(sylls) else None


def same_sound(a: str, b: str) -> bool:
    return a[:-1] == b[:-1] and (a[-1] == b[-1] or "5" in (a[-1], b[-1]))


def distance(text: str, pinyin: str, heard: str) -> int:
    """How many syllables a take got wrong: edit distance over sounds."""
    a = sentence_sounds(text, pinyin)
    b = heard_sounds(heard)
    if a is None:  # fall back to characters
        a = [(c, c) for c in han(text)]
        b = [(c, c) for c, _ in b]
    row = list(range(len(b) + 1))
    for ca, sa in a:
        drop = sa is not None  # an erhua 儿 costs nothing to leave out
        prev, row[0] = row[0], row[0] + drop
        for j, (cb, sb) in enumerate(b, 1):
            match = ca == cb or {ca, cb} == {"两", "二"} or (sa is not None and same_sound(sa, sb))
            prev, row[j] = row[j], min(row[j] + drop, row[j - 1] + 1, prev + (not match))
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
    todo: dict[str, tuple[str, str]] = {}
    for d in data.values():
        for examples in d.values():
            for ex in examples:
                aid = audio_id(ex[0])
                del ex[3:]
                ex.append(aid)
                if not (AUDIO / f"{aid}.mp3").exists():
                    todo.setdefault(aid, (ex[0], ex[1]))
    # The grammar points' sentences: their id goes in `a`.
    grammar_file = LEARN / "grammar.json"
    grammar = json.loads(grammar_file.read_text())
    for p in grammar:
        for ex in p["examples"]:
            text = "".join(ex["t"])
            ex["a"] = audio_id(text)
            if not (AUDIO / f"{ex['a']}.mp3").exists():
                todo.setdefault(ex["a"], (text, ex["y"]))
    print(f"{len(todo)} sentences to read")

    review = json.loads(REVIEW.read_text()) if REVIEW.exists() else {}
    if todo:
        from mlx_audio.tts.utils import load_model

        AUDIO.mkdir(parents=True, exist_ok=True)
        tts = load_model(str(MODEL))
        asr = None if args.no_check else load_asr()
        started = time.time()
        for n, (aid, (text, pinyin)) in enumerate(todo.items(), 1):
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
                off = distance(text, pinyin, heard)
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
    for p in grammar:
        for ex in p["examples"]:
            if (AUDIO / f"{ex['a']}.mp3").exists():
                keep.add(f"{ex['a']}.mp3")
            else:
                del ex["a"]
    grammar_file.write_text(json.dumps(grammar, ensure_ascii=False, separators=(",", ":")))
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
