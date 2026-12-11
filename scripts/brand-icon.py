"""Render the Anki-xiehanzi icon and write the site's sizes of it.

    python3 scripts/brand-icon.py

The icon is 写 on a ruled practice sheet, painted in ink_cast's flat style by
`tool/xiehanzi_icon.dart` in the sibling ink_brush_chinese checkout (it holds
the stroke data and the brush). Writes static/img/brand/:

  mark-32.png, mark-64.png   favicon (no brush; reads at 16 px)
  mark-128.png               the header logo (34 px, sharp at 3x)
  icon-180.png               apple-touch-icon
  icon-512.png               README and sharing
"""
import os
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = os.path.join(os.path.dirname(ROOT), 'ink_brush_chinese')
OUT = os.path.join(ROOT, 'static', 'img', 'brand')

tmp = tempfile.mkdtemp(prefix='xhz-icon-')
subprocess.run(['flutter', 'test', 'tool/xiehanzi_icon.dart', f'--dart-define=OUT={tmp}'], cwd=INK, check=True)
os.makedirs(OUT, exist_ok=True)
for variant, sizes in (('mark', (32, 64, 128)), ('icon', (180, 512))):
    src = Image.open(os.path.join(tmp, f'{variant}.png')).convert('RGBA')
    for size in sizes:
        src.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, f'{variant}-{size}.png'), optimize=True)
print('wrote', sorted(os.listdir(OUT)))
