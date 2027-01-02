"""Check the numbers in the batch 3 briefs.

    py cards/batch-3/check_briefs.py            every brief
    py cards/batch-3/check_briefs.py rounding   one brief

Each brief ends with a ```python block of assert lines that recompute the brief's own numbers.
This runs every block and stops at the first line that is wrong. It also checks that each brief
states how many scored cards, bridges and two-part cards it has, that the card list agrees, and
that the words in its Terms row are in cards/src/glossary.json.
"""
import pathlib
import re
import sys
import traceback

import json

HERE = pathlib.Path(__file__).resolve().parent
BRIEFS = HERE / 'briefs'
GLOSSARY = json.loads((HERE.parent / 'src' / 'glossary.json').read_text(encoding='utf-8'))['terms']
NEED_BLOCK = True      # batch 4 briefs get their python block from the run: cards/batch-4/check_briefs.py turns this off


def terms(slug, text):
    """The Terms row must list words that are in cards/src/glossary.json (a Level Check lists none)."""
    m = re.search(r'^\| Terms \| (.*?) \|$', text, flags=re.M)
    if not m:
        return ['no Terms row']
    words = re.findall(r'`([^`]+)`', m.group(1))
    if slug.startswith('check-'):
        return []
    if not words:
        return ['the Terms row lists no words']
    return ['Terms word not in the glossary: ' + w for w in words if w not in GLOSSARY]


def blocks(text):
    return re.findall(r'```python\n(.*?)```', text, flags=re.S)


def shape(slug, text):
    """Compare the stated counts with the numbered card list. Level Checks are skipped."""
    m = re.search(r'Scored cards: (\d+)\. Bridges: (\d+)\. Two-part: cards ([\d, ]+)\.', text)
    if not m:
        return [] if slug.startswith('check-') else ['no "Scored cards: n. Bridges: n. Two-part: cards ..." line']
    cards = text[text.index('## Cards'):text.index('## Finish')]
    items = re.findall(r'^(\d+)\. (`\[(?:B|2P)\]` )?', cards, flags=re.M)
    nums = [int(n) for n, _ in items]
    bridges = [int(n) for n, tag in items if '[B]' in tag]
    twos = [int(n) for n, tag in items if '[2P]' in tag]
    out = []
    if nums != list(range(1, len(nums) + 1)):
        out.append('cards are not numbered 1 to %d in order' % len(nums))
    if len(nums) - len(bridges) != int(m.group(1)):
        out.append('says %s scored cards, the list has %d' % (m.group(1), len(nums) - len(bridges)))
    if len(bridges) != int(m.group(2)):
        out.append('says %s bridges, the list has %d' % (m.group(2), len(bridges)))
    if twos != [int(x) for x in m.group(3).split(',')]:
        out.append('says two-part cards %s, the list has %s' % (m.group(3).strip(), twos))
    scored = len(nums) - len(bridges)
    if not 12 <= scored <= 16:
        out.append('%d scored cards is outside 12 to 16' % scored)
    if not 2 <= len(bridges) <= 3 or not 2 <= len(twos) <= 3:
        out.append('needs 2 or 3 bridges and 2 or 3 two-part cards')
    if nums and (nums[0] in bridges or nums[-1] in bridges or 'Claims.' not in cards.strip().splitlines()[-1]):
        out.append('card 1 must be a scored hook and the last card a claims card')
    return out


def main():
    want = sys.argv[1:]
    files = sorted(BRIEFS.glob('*.md'))
    if want:
        files = [f for f in files if f.stem in want]
        missing = set(want) - {f.stem for f in files}
        if missing:
            sys.exit('no brief for: ' + ', '.join(sorted(missing)))
    failed = 0
    for f in files:
        text = f.read_text(encoding='utf-8')
        problems = shape(f.stem, text) + terms(f.stem, text)
        bl = blocks(text)
        if not bl and NEED_BLOCK:
            problems.append('no python block')
        n = 0
        for code in bl:
            n += sum(1 for line in code.splitlines() if line.startswith('assert'))
            try:
                exec(compile(code, f.name, 'exec'), {'__name__': 'brief'})
            except AssertionError:
                tb = traceback.extract_tb(sys.exc_info()[2])[-1]
                problems.append('wrong number: ' + code.splitlines()[tb.lineno - 1].strip())
            except Exception as e:  # a typo in the block itself
                problems.append('block does not run: %r' % e)
        failed += bool(problems)
        print('%-36s %2d checks  %s' % (f.stem, n, 'ok' if not problems else '%d problem(s)' % len(problems)))
        for p in problems:
            print('    - ' + p)
    print('%d brief(s), %d with problems' % (len(files), failed))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
