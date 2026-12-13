#!/usr/bin/env python3
"""Make the Learn pages' pictures from Ink Brush Chinese, as WebP.

The cast is painted here by ink_cast (scripts/learn_cast_test.dart, run with
Flutter inside ../ink_brush_chinese): each person in a pose with a face to
match, cut to the figure. The landscapes are copied from
../ink_brush_chinese/appstore-studio (the same files the Ink Brush site
publishes). Everything lands in static/img/learn/ at the size /learn shows it.

    python3 scripts/learn-art.py
"""
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INK_BRUSH = ROOT.parent / 'ink_brush_chinese'
STUDIO = INK_BRUSH / 'appstore-studio' / 'art'
OUT = ROOT / 'static' / 'img' / 'learn'

# One landscape per chapter, HSK 1 → 6.
LAND = ['meadow', 'courtyard', 'lakeside', 'market', 'city', 'karst']


def save(source: Path, target: Path, width: int, crop: tuple[int, int, int, int] | None = None) -> None:
    image = Image.open(source)
    if crop:  # the figure alone: no see-through margin, so layouts can place it by its feet
        image = image.crop(crop)
        image.thumbnail((width, width * 2), Image.LANCZOS)
    elif image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, 'WEBP', quality=84, method=6)


with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['flutter', 'test', str(ROOT / 'scripts' / 'learn_cast_test.dart'), f'--dart-define=OUT={tmp}'], cwd=INK_BRUSH, check=True)
    cast = sorted(p for p in Path(tmp).glob('*.png') if not p.stem.endswith('-blink'))
    for old in (OUT / 'cast').glob('*.webp'):
        old.unlink()
    for png in cast:
        # The blink frame is cut to the open-eyed figure's box, so the two line up exactly.
        box = Image.open(png).getbbox()
        save(png, OUT / 'cast' / f'{png.stem}.webp', 320, crop=box)
        save(png.with_name(f'{png.stem}-blink.png'), OUT / 'cast' / f'{png.stem}-blink.webp', 320, crop=box)
for name in LAND:
    save(STUDIO / 'land' / f'{name}-wide.png', OUT / 'land' / f'{name}.webp', 1600)
print(f'{len(cast)} cast pictures, {len(LAND)} places → {OUT.relative_to(ROOT)}')
