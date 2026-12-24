"""Pick and render one ink_cast picture per learning-path topic.

    python3 scripts/learn-icons.py            # pick, render, convert
    python3 scripts/learn-icons.py --pick     # only print the picks

The pictures are ink_cast's own Dart painters, rendered by ink_brush_chinese's
`tool/word_pictures.dart` (a sibling checkout). A topic gets the picture whose
words overlap its words most; object pictures first, then cast and scenes, and
no picture twice in one chapter. Writes:

  scripts/learn-topics/icons.json     {"1-0": "rice", ...}  (topic key → picture id)
  static/img/learn/topics/<id>.webp   112 px squares

`npm run build:learn` then copies each topic's icon into topics.json.
"""
import json
import os
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = os.path.join(os.path.dirname(ROOT), 'ink_brush_chinese')
TOPICS = os.path.join(ROOT, 'scripts', 'learn-topics')
OUT = os.path.join(ROOT, 'static', 'img', 'learn', 'topics')
SIDE = 112

# Hand picks where the overlap chose badly: grammar topics read as speech,
# linking topics as a bridge, and a few plain misses (the body got coins).
OVERRIDES = {
    '1-23': 'do', '1-24': 'speech',
    '2-4': 'noodles', '2-8': 'city', '2-17': 'speech', '2-18': 'bridge',
    '3-25': 'number', '3-34': 'hand', '3-41': 'bridge', '3-42': 'speech',
    '4-15': 'rubbish', '4-65': 'speech',
    '5-2': 'couple', '5-5': 'whole_body', '5-17': 'home', '5-44': 'forest', '5-69': 'sizes',
    '6-0': 'family', '6-6': 'comfy', '6-41': 'trophy', '6-45': 'great_wall', '6-48': 'flag',
    '6-60': 'place_middle', '6-68': 'medal', '6-73': 'bridge',
}


def specs():
    out = []
    for lv in range(1, 7):
        with open(os.path.join(INK, 'data', 'source', 'pictures', f'hsk{lv}.json')) as f:
            for cat in json.load(f)['categories']:
                out.extend(cat['pictures'])
    return out


def topics():
    for lv in range(1, 7):
        with open(os.path.join(TOPICS, f'hsk{lv}.txt')) as f:
            rows = [line.rstrip('\n').split('|', 1) for line in f if '|' in line]
        for i, (name, words) in enumerate(rows):
            yield lv, i, name, words.split()


def pick():
    by_word = defaultdict(list)
    ids = {s['id'] for s in specs()}
    bad = [v for v in OVERRIDES.values() if v not in ids]
    if bad:
        sys.exit(f'unknown picture ids: {bad}')
    for s in specs():
        for w in s['words']:
            by_word[w].append(s)
    picks, used = {}, defaultdict(set)
    for lv, i, name, words in topics():
        score = Counter()
        first = {}
        for n, w in enumerate(words):
            for s in by_word.get(w, []):
                # objects beat people and scenes: they read at icon size
                score[s['id']] += 2 if 'picture' in s else 1
                first.setdefault(s['id'], n)
        ranked = sorted(score, key=lambda k: (-score[k], first[k]))
        fresh = [k for k in ranked if k not in used[lv]]
        choice = OVERRIDES.get(f'{lv}-{i}') or (fresh or ranked or [None])[0]
        if choice:
            used[lv].add(choice)
            picks[f'{lv}-{i}'] = choice
        print(f'{lv}-{i:<3} {name[:34]:<34} {choice}')
    return picks


def render(ids):
    tmp = tempfile.mkdtemp(prefix='learn-icons-')
    subprocess.run(
        ['flutter', 'test', 'tool/word_pictures.dart', f'--dart-define=ONLY={",".join(sorted(ids))}', f'--dart-define=OUT={tmp}', '--dart-define=SIDE=400'],
        cwd=INK,
        check=True,
    )
    from PIL import Image

    os.makedirs(OUT, exist_ok=True)
    for name in os.listdir(OUT):
        os.remove(os.path.join(OUT, name))
    for pid in sorted(ids):
        src = os.path.join(tmp, f'{pid}.png')
        if not os.path.exists(src):
            sys.exit(f'not rendered: {pid}')
        im = Image.open(src).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{pid}.webp'), 'WEBP', quality=88, method=6)


if __name__ == '__main__':
    picks = pick()
    missing = 310 - len(picks)
    print(f'{len(picks)} topics, {len(set(picks.values()))} pictures, {missing} without')
    if '--pick' in sys.argv:
        sys.exit(0)
    # HSK 7-9 is grouped too (hsk7-9.txt), its pictures picked by hand; the
    # website has no lessons for it, so they are kept here and not rendered.
    path = os.path.join(TOPICS, 'icons.json')
    with open(path) as f:
        by_hand = {k: v for k, v in json.load(f).items() if k.startswith('7-9-')}
    with open(path, 'w') as f:
        json.dump({**by_hand, **picks}, f, indent=1, sort_keys=True)
        f.write('\n')
    render(set(picks.values()))
    size = sum(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT))
    print(f'wrote {len(os.listdir(OUT))} icons, {size // 1024} KB')
