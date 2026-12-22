"""Pinyin for the Learn path's example sentences.

    npm run build:learn-pinyin    (after build:learn-sentences, before build:learn-audio)

Corpus sentences keep the corpus pinyin; hand-written ones (empty pinyin) get
pypinyin's. Both then get the same three fixes, in place in
static/data/learn/sentences-<N>.json:

  * erhua joined: the corpus splits 哪儿 into "nǎ ér" and 男孩儿 into
    "hái er"; a card shows nǎr and háir. 儿 stays a syllable only in words
    like 儿子 and 女儿.
  * the Learn word list's reading wins for every word of two or more
    characters it knows, when the syllables agree and only tones differ:
    neutral tones (朋友 péng you, 东西 dōng xi, 喜欢 xǐ huan) are what
    both sources drop, and a card should read the word the way its own
    flashcard does.
  * 一 and 不 in their own tone (yī, bù), as the dictionary writes them:
    the audio says the changed tone, the text shows the word.
  * pypinyin's polyphone slips: a few context rules (努力地 de, 这只猫 zhī,
    这种花 zhǒng, 都会 dōu …), then the "readings" table in
    scripts/data/learn-sentences-curated.json for one-offs: "给我[量]了体温":
    "liáng" sets the bracketed character wherever that context appears.

g2pW (the model Piper uses) was tried and dropped: it reads Taiwan's standard,
和 hàn, 危 wéi, 质 zhí, 期 qí, 突 tú.

Needs pypinyin (the slides project's venv and miniconda have it).
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

from pypinyin import Style, pinyin

ROOT = Path(__file__).resolve().parent.parent
LEARN = ROOT / "static/data/learn"
CURATED = ROOT / "scripts/data/learn-sentences-curated.json"

PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "：": ":", "；": ";", "、": ","}
HAN = re.compile(r"[\u3400-\u9fff]")
# 儿 is a syllable of its own only in these words; everywhere else it is erhua.
ER_WORDS = ("儿子", "女儿", "儿童", "婴儿", "幼儿", "儿女", "孤儿", "男儿", "健儿",
            "儿科", "儿媳", "胎儿", "少儿", "托儿所", "儿歌", "儿时", "宠儿", "妻儿")
# Words that take adverbial 地 (de) in the hand-written sentences and beyond;
# a doubled character before 地 (偷偷地, 慢慢地) counts too.
ADVERBS = {"勇敢", "努力", "快速", "疯狂", "无奈", "虚心", "自觉", "客观", "熟练", "顽强",
           "理性", "民主", "不停", "匆忙", "有序", "认真", "仔细", "高兴", "安静", "大声",
           "小心", "热情", "顺利", "积极", "主动", "耐心", "迅速", "激动", "热烈", "逐渐",
           "突然", "不断", "清楚", "详细", "简单", "准确", "及时", "拼命", "尽情", "愉快",
           "开心", "礼貌", "平静", "坚定", "坚决", "用力", "使劲", "彻底", "全面", "专心",
           "刻苦", "艰难", "明显", "公平", "正确", "轻松", "满意", "生气", "难过", "伤心",
           "亲切", "如此", "稳定", "谨慎", "勉强", "急切", "迫切", "严厉", "不时"}
TONE_MARKS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}


def mark(numbered: str) -> str:
    """'hao3' → 'hǎo', 'lu:4' / 'lv4' → 'lǜ', 'men5' → 'men'."""
    base = numbered[:-1].replace("u:", "ü").replace("v", "ü")
    tone = int(numbered[-1])
    if tone == 5:
        return base
    # The vowel that carries the mark: a or e first, the o of ou, else the last vowel.
    if "a" in base:
        i = base.index("a")
    elif "e" in base:
        i = base.index("e")
    elif "ou" in base:
        i = base.index("o")
    else:
        i = max(base.rfind(v) for v in "iouü")
    return base[:i] + TONE_MARKS[base[i]][tone - 1] + base[i + 1:]


def bare(syl: str) -> str:
    """Tone marks off, ü kept: 'lǜ' → 'lü'."""
    decomposed = unicodedata.normalize("NFD", syl.lower())
    kept = "".join(c for c in decomposed if c not in "̄́̌̀")
    return unicodedata.normalize("NFC", kept)


def lexicon() -> dict[str, list[str]]:
    """Every Learn word of two or more characters → its tone-marked syllables."""
    topics = json.loads((LEARN / "topics.json").read_text())
    out: dict[str, list[str]] = {}
    for chapter in topics["chapters"]:
        for topic in chapter["topics"]:
            for w in topic["words"]:
                word, numbered = w[0], w[2].lower().split()
                if len(word) >= 2 and len(numbered) == len(word):
                    out.setdefault(word, [mark(s) for s in numbered])
    return out


LEX = lexicon()
LONGEST = max(len(w) for w in LEX)


def readings() -> list[tuple[str, int, str]]:
    """The curated one-offs: ("给我量了体温", 2, "liáng") from "给我[量]了体温"."""
    table = json.loads(CURATED.read_text()).get("readings", {})
    return [(k.replace("[", "").replace("]", ""), k.index("["), v) for k, v in table.items()]


READINGS = readings()


def syllables_of(text: str, given: str) -> list[str]:
    """One tone-marked syllable per Han character."""
    sylls = re.findall(r"[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüê]+", given)
    hans = HAN.findall(text)
    if len(sylls) != len(hans):
        sylls = [p[0] for p in pinyin("".join(hans), style=Style.TONE, errors="ignore")]
    if len(sylls) != len(hans):
        raise ValueError(f"cannot align pinyin for {text!r}")
    return [s.lower() for s in sylls]


def fix(text: str, given: str) -> str:
    hans = HAN.findall(text)
    sylls = syllables_of(text, given)
    # The word list's reading, longest word first, where only tones differ.
    i = 0
    while i < len(hans):
        for n in range(min(LONGEST, len(hans) - i), 1, -1):
            ref = LEX.get("".join(hans[i:i + n]))
            if ref and all(bare(a) == bare(b) for a, b in zip(sylls[i:i + n], ref)):
                sylls[i:i + n] = ref
                i += n
                break
        else:
            i += 1
    joined = "".join(hans)
    # Where each Han character sits in the text, to see punctuation between two.
    at = [m.start() for m in HAN.finditer(text)]
    for i, ch in enumerate(hans):
        prev = hans[i - 1] if i and at[i - 1] == at[i] - 1 else ""
        prev2 = joined[i - 2:i] if i > 1 and at[i - 2] == at[i] - 2 else ""
        nxt = hans[i + 1] if i + 1 < len(hans) else ""
        # pypinyin's slips, which the corpus pinyin shares: 睡得很晚 dé,
        # 两只猫 zhǐ, 头发很长 zhǎng, 努力地 dì, 这种花 zhòng, 都会 dū.
        if ch == "得" and sylls[i] == "dé" and nxt and nxt in "很太非真不更好多快慢越那这挺特像睡顾高开比怎离少浓跳":
            sylls[i] = "de"
        elif (ch == "得" and sylls[i] == "dé" and nxt and nxt in "去做给尽打来走"
              and prev not in "获取赢难懂舍记觉显晓"):
            sylls[i] = "děi"  # 我得去 "I have to go"
        elif ch == "只" and sylls[i] == "zhǐ" and prev and (
                prev in "一二两三四五六七八九十几每"
                or (prev in "这那哪" and nxt and nxt not in "是能有会要好")):
            sylls[i] = "zhī"
        elif ch == "长" and sylls[i] == "zhǎng" and prev and prev in "很太真多不":
            sylls[i] = "cháng"
        elif ch == "地" and sylls[i] == "dì" and prev2 and (prev2 in ADVERBS or prev2[0] == prev2[1]):
            sylls[i] = "de"
        elif ch == "种" and sylls[i] == "zhòng" and prev and prev in "这那哪一各几两每某多":
            sylls[i] = "zhǒng"
        elif ch == "为" and sylls[i] == "wèi" and prev and prev in "选称视":
            sylls[i] = "wéi"  # 选她为总统, 被称为
        elif ch == "都" and sylls[i] == "dū" and nxt == "会":
            sylls[i] = "dōu"
        elif ch == "了" and sylls[i] == "liǎo" and not nxt and prev not in ("不", "得"):
            sylls[i] = "le"
        if ch == "一":
            sylls[i] = "yī"
        elif ch == "不":
            sylls[i] = "bù"
        elif ch == "儿" and i > 0 and not any(w in joined[max(0, i - 2):i + 3] for w in ER_WORDS):
            sylls[i] = "r"
    for ctx, off, reading in READINGS:
        start = joined.find(ctx)
        while start != -1:
            sylls[start + off] = reading
            start = joined.find(ctx, start + 1)
    # Rebuild with the sentence's own punctuation.
    out: list[str] = []
    k = 0
    for ch in text:
        if HAN.match(ch):
            s = sylls[k]
            k += 1
            if s == "r" and out:
                out[-1] += "r"
            else:
                out.append(s)
        elif ch in PUNCT and out:
            out[-1] += PUNCT[ch]
    return " ".join(out)


def main() -> None:
    for file in sorted(LEARN.glob("sentences-*.json")):
        data = json.loads(file.read_text())
        changed = 0
        for examples in data.values():
            for ex in examples:
                p = fix(ex[0], ex[1])
                if p != ex[1]:
                    changed += 1
                    ex[1] = p
        file.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        print(f"{file.name}: {changed} of {sum(len(v) for v in data.values())} readings changed")
    # The grammar points' sentences (build-learn-grammar.mjs), same fixes.
    file = LEARN / "grammar.json"
    points = json.loads(file.read_text())
    for p in points:
        for ex in p["examples"]:
            ex["y"] = fix("".join(ex["t"]), ex["y"])
    file.write_text(json.dumps(points, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    sys.exit(main())
