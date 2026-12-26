"""Build the card lessons and the course map.

    py cards/build_cards.py               build every page and the map
    py cards/build_cards.py --only <slug>  build one page only (used while editing a lesson)

Reads  cards/src/card_frame.html   shared frame: look, engine, fonts
       cards/src/lessons.json      units, order and settings for every lesson
       cards/src/lessons/<slug>/   lesson.js (helpers, cards, sections, finish) and lesson.css
       cards/src/glossary.json     definitions of maths words; a lesson asks for some with
                                   const TERMS = ['numerator', 'denominator'];  in its lesson.js
Writes cards/<slug>.html           one self-contained page per lesson
       cards/lessons.json          published list of lessons (slug, title, unit, href)
       cards/index.html            the course map

Each lesson's address is cards/<slug>.html and never carries a version, so the map and
any shared links keep working when a lesson is updated. Raise "version" in
src/lessons.json when a lesson's card list changes: students then start that lesson
from the first card, but its tick on the map stays.
"""
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def has_source(slug):
    return os.path.exists(os.path.join(SRC, 'lessons', slug, 'lesson.js'))


def lesson_terms(slug, js, glossary):
    """The definitions a lesson asks for with  const TERMS = ['word', ...];  (none if it has no such line)."""
    m = re.search(r'^const TERMS = \[(.*?)\];', js, flags=re.S | re.M)
    if not m:
        return None
    words = re.findall(r"'([^']*)'|\"([^\"]*)\"", m.group(1))
    words = [a or b for a, b in words]
    unknown = [w for w in words if w not in glossary]
    if unknown:
        raise SystemExit('%s: TERMS has words that are not in cards/src/glossary.json: %s' % (slug, ', '.join(unknown)))
    return {w: {k: v for k, v in glossary[w].items() if k in ('forms', 'def', 'eg')} for w in words}


def lesson_choice_order(slug, js):
    """The order a lesson shows its choices in, from one line:  const CHOICE_ORDER = {"3": [1, 2, 0], "7b": [2, 0, 1]};
    The key is the card number (b for part 2); the list gives the choices, numbered from 0 as the card wrote them,
    in the order to show them. The text between the braces must be JSON."""
    m = re.search(r'^const CHOICE_ORDER = (\{.*?\});', js, flags=re.M)
    if not m:
        return None
    try:
        order = json.loads(m.group(1))
    except ValueError as e:
        raise SystemExit('%s: CHOICE_ORDER is not valid JSON (%s)' % (slug, e))
    for k, v in order.items():
        if not re.fullmatch(r'\d+b?', k) or sorted(v) != list(range(len(v))):
            raise SystemExit('%s: CHOICE_ORDER["%s"] must list each choice once, numbered from 0: %s' % (slug, k, v))
    return order


def main():
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    glossary = json.loads(read(SRC, 'glossary.json'))['terms']
    manifest = json.loads(read(SRC, 'lessons.json'))
    frame = read(SRC, 'card_frame.html')
    lessons = manifest['lessons']
    # A unit's Level Check ("check": slug) goes live once its source folder exists; until then the map says Coming soon.
    checks = {u['id']: u['check'] for u in manifest['units'] if u.get('check') and has_source(u['check'])}
    # A lesson listed in a unit also goes live only once its source folder exists; until then it is left off
    # the map, so a course with lessons still to be written can be built and published.
    live = {u['id']: [s for s in u['lessons'] if has_source(s)] for u in manifest['units']}
    order = []          # every live page in course order: each unit's lessons, then its Level Check
    for u in manifest['units']:
        order += live[u['id']] + ([checks[u['id']]] if u['id'] in checks else [])
    missing = [s for s in order if s not in lessons]
    if missing:
        raise SystemExit('In units but not in lessons: ' + ', '.join(missing))
    if only and only not in order:
        raise SystemExit('Not in the course: ' + only)

    published = {'title': manifest['title'], 'intro': manifest.get('intro', ''), 'units': [], 'lessons': {}}
    for u in manifest['units']:
        # soon: the unit has a Level Check planned that is not built yet (the map shows Coming soon).
        published['units'].append({'id': u['id'], 'title': u['title'], 'year': u['year'], 'strand': u.get('strand', ''), 'lessons': live[u['id']],
                                   'check': checks.get(u['id']), 'soon': bool(u.get('check')) and u['id'] not in checks})

    for i, slug in enumerate(order):
        L = lessons[slug]
        nxt = order[i + 1] if i + 1 < len(order) else None
        config = {
            'slug': slug, 'title': L['title'], 'version': L['version'], 'map': 'index.html',
            'next': {'title': lessons[nxt]['title'], 'href': nxt + '.html'} if nxt else None,
        }
        if L.get('kind') == 'check':
            unit = next(u for u in manifest['units'] if u.get('check') == slug)
            config['kind'] = 'check'
            config['review'] = {s: lessons[s]['title'] for s in unit['lessons']}
        published['lessons'][slug] = {'title': L['title'], 'description': L['description'], 'year': L['year'],
                                      'ac9': L['ac9'], 'version': L['version'], 'href': slug + '.html',
                                      'kind': L.get('kind', 'lesson')}
        if only and slug != only:
            continue
        js = read(SRC, 'lessons', slug, 'lesson.js')
        terms = lesson_terms(slug, js, glossary)
        if terms:
            config['terms'] = terms
        choice_order = lesson_choice_order(slug, js)
        if choice_order:
            config['choiceOrder'] = choice_order
        meta = '\n'.join('<meta name="%s" content="%s">' % (k, html.escape(str(v), quote=True)) for k, v in [
            ('description', L['description']), ('lesson-id', slug),
            ('lesson-format', 'card-check' if L.get('kind') == 'check' else 'card'),
            ('lesson-version', L['version']), ('ac9-descriptor', L['ac9']),
            ('sa-year', L['year']), ('sa-strand', L['strand'])])
        page = (frame
                .replace('{{TITLE}}', html.escape(L['title']))
                .replace('{{HEAD_META}}', meta)
                .replace('{{LESSON_CSS}}', read(SRC, 'lessons', slug, 'lesson.css'))
                .replace('{{LESSON_CONFIG}}', json.dumps(config, ensure_ascii=False))
                .replace('{{LESSON_JS}}', js))
        write(os.path.join(HERE, slug + '.html'), page)
        print('built', slug + '.html')

    if only:
        return

    write(os.path.join(HERE, 'lessons.json'), json.dumps(published, indent=1, ensure_ascii=False) + '\n')
    # The map uses the lessons' embedded maths font (the frame's fonts block) for its headings.
    start = frame.index('<script id="fonts">')
    fonts = frame[start:frame.index('</script>', start) + len('</script>')]
    mp = (read(SRC, 'map_template.html')
          .replace('{{TITLE}}', html.escape(manifest['title']))
          .replace('{{INTRO}}', html.escape(manifest.get('intro', '')))
          .replace('{{MAP_JSON}}', json.dumps(published, ensure_ascii=False))
          .replace('{{FONTS}}', fonts))
    write(os.path.join(HERE, 'index.html'), mp)
    waiting = [s for u in manifest['units'] for s in u['lessons'] if s not in live[u['id']]]
    print('built index.html and lessons.json:', len(order) - len(checks), 'lessons and', len(checks),
          'Level Checks in', len(manifest['units']), 'units')
    if waiting:
        print('not on the map yet (no source):', ', '.join(waiting))


if __name__ == '__main__':
    main()
