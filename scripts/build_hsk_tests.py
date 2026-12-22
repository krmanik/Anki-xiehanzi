#!/usr/bin/env python3
"""Media and checks for the HSK test papers in static/data/tests/.

    python3 scripts/build_hsk_tests.py --zip <HSK3.0.zip> [hsk2-sample ...]

Each paper.json is written by hand from the exam board's sample paper (the zip:
PDF, answer key, mp3). This cuts the pictures from the PDF, re-encodes the audio
small, and stops if an answer differs from the official key or a picture is
missing. Needs ffmpeg, pymupdf and pillow.
"""
import argparse, io, json, re, subprocess, tempfile, zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pymupdf
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "static/data/tests"
bank = lambda n, letters="abcdef": [f"{n}{x}" for x in letters]
rows = lambda *ns: [f"1-{n}{x}" for n in ns for x in "abc"]

# The pictures of each paper: PDF page (from 0) -> their names in reading order.
PAPERS = {
    "hsk1-sample": ("一级", "样卷", {2: rows(0, 1, 2, 3), 3: rows(4, 5), 5: bank(3), 9: bank(5)}),
    "hsk2-sample": ("二级", "样卷", {2: rows(0, 1, 2, 3), 3: rows(4, 5), 4: bank(2), 5: bank(3, "abcde"), 9: bank(5), 17: [f"7-{n}" for n in range(6)]}),
    "hsk3-sample": ("三级", "样卷", {2: bank(1), 3: bank(2, "abcde"), 16: [f"7-{n}" for n in range(6)]}),
    "hsk4-sample": ("四级", "样卷", {14: [f"7-{n}" for n in range(1, 6)]}),
    "hsk5-sample": ("五级", "样卷", {17: ["8-1"]}),
    "hsk6-sample": ("六级", "样卷", {}),
}


def names(z):
    """Zip entries by their real names (GBK, or Unicode where given)."""
    out = {}
    for i in z.infolist():
        try:
            n = i.filename.encode("cp437").decode("gbk")
        except UnicodeError:  # Python already read the Unicode name
            n = i.filename
        out[n.rsplit("/", 1)[-1]] = i
    return out


def pictures(doc, page, dest, ids):
    """Each picture of a page, row by row, saved under `ids`."""
    p = doc[page]
    boxes = [pymupdf.Rect(b["bbox"]) for b in p.get_image_info()]
    # A picture inside another one is part of it (the character grids of HSK 2).
    boxes = [r for r in boxes if r.width > 25 and not any(o != r and o.contains(r) for o in boxes)]
    boxes.sort(key=lambda r: r.y0 + r.y1)
    lines = []
    for r in boxes:
        if lines and (r.y0 + r.y1) / 2 < lines[-1][0].y1 - 4:
            lines[-1].append(r)
        else:
            lines.append([r])
    boxes = [r for line in lines for r in sorted(line, key=lambda r: r.x0)]
    if dest.name == "hsk2-sample" and page == 17:
        boxes = [r for r in boxes if r.x0 < 200]  # not the example's solution
    assert len(boxes) == len(ids), (dest.name, page, len(boxes), len(ids))
    for r, name in zip(boxes, ids):
        px = p.get_pixmap(clip=r, dpi=260)
        im = Image.frombytes("RGB", (px.width, px.height), px.samples)
        im.thumbnail((360, 360) if len(ids) > 1 else (760, 760))
        im.save(dest / f"{name}.webp", quality=82)


def check(paper, dest, key_text):
    """Our answers against the official key, in order (HSK 2's key misnumbers its last part)."""
    text = re.sub(r"\s+", " ", key_text)
    key = re.findall(r"\d+．\s*([A-F一-鿿])(?![一-鿿])", text)
    qs = [q for p in paper["parts"] for q in p["questions"]]
    ours = [q["answer"] for q in qs if "write" not in q]
    assert ours == key, [(q["n"], a, k) for q, a, k in zip(qs, ours, key) if a != k] or (len(ours), len(key))
    assert [q["n"] for q in qs] == list(range(1, len(qs) + 1))
    last = 0
    for p in paper["parts"]:
        for q in p["questions"]:
            options = q.get("options", p.get("bank", []))
            assert "accept" in q or "write" in q or "ABCDEFGH".index(q["answer"]) < len(options), q["n"]
            if "at" in q:
                assert last <= q["at"][0] < q["at"][1], q["n"]
                last = q["at"][1]
    for name in re.findall(r'"img": ?"([^"]+)"', json.dumps(paper)) + [x for p in paper["parts"] for q in p["questions"] for x in q.get("pics", [])]:
        assert (dest / f"{name}.webp").exists(), name


def build(path, id):
    z = zipfile.ZipFile(path)
    byname = names(z)
    level, kind, pages = PAPERS[id]
    dest = OUT / id
    paper = json.loads((dest / "paper.json").read_text())
    pdf = lambda n: pymupdf.open(stream=io.BytesIO(z.read(byname[n])), filetype="pdf")
    doc = pdf(f"HSK（{level}）{kind}.pdf")
    for page, ids in pages.items():
        pictures(doc, page, dest, ids)
    check(paper, dest, "".join(p.get_text() for p in pdf(f"HSK（{level}）{kind}答案.pdf")))
    with tempfile.NamedTemporaryFile(suffix=".mp3") as f:
        f.write(z.read(byname[f"HSK（{level}）{kind}.mp3"]))
        f.flush()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-ac", "1", "-ar", "24000", "-b:a", "32k", str(dest / "audio.mp3")], check=True)
    return f"{id}: {sum(p.stat().st_size for p in dest.iterdir()) // 1024} KB, {len(list(dest.glob('*.webp')))} pictures, key matches"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--zip", required=True)
    ap.add_argument("ids", nargs="*")
    a = ap.parse_args()
    with ProcessPoolExecutor(4) as pool:
        for line in pool.map(build, [a.zip] * 99, a.ids or PAPERS):
            print(line)


if __name__ == "__main__":
    main()
