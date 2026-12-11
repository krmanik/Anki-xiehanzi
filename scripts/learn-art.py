#!/usr/bin/env python3
"""Copy the Learn pages' pictures from Ink Brush Chinese, as WebP.

The cast and the landscapes are painted by ink_cast and rendered in
../ink_brush_chinese/appstore-studio (the same files the Ink Brush site
publishes). This cuts them to the size /learn shows them at, into
static/img/learn/. Run it again after the studio re-renders them.

    python3 scripts/learn-art.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
STUDIO = ROOT.parent / 'ink_brush_chinese' / 'appstore-studio' / 'art'
OUT = ROOT / 'static' / 'img' / 'learn'

CAST = ['teacher-lin-wave', 'anna-cheer', 'mark-cheer', 'chen-jia-read', 'paul-point', 'mark-rest', 'anna-read']
# One landscape per chapter, HSK 1 → 6.
LAND = ['meadow', 'courtyard', 'lakeside', 'market', 'city', 'karst']


def save(source: Path, target: Path, width: int) -> None:
    image = Image.open(source)
    if image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, 'WEBP', quality=84, method=6)


for name in CAST:
    save(STUDIO / 'cast' / f'{name}.png', OUT / 'cast' / f'{name}.webp', 360)
for name in LAND:
    save(STUDIO / 'land' / f'{name}-wide.png', OUT / 'land' / f'{name}.webp', 1600)
print(f'{len(CAST)} people, {len(LAND)} places → {OUT.relative_to(ROOT)}')
