"""Say which batch 3 task to build next.

    py cards/batch-3/next_task.py           the next task, or why there is none
    py cards/batch-3/next_task.py --all     the state of every task

Reads queue.txt and log.md in this folder and looks for cards/src/lessons/<slug>/lesson.js.
A task is done when that file exists. The next task is the first one in queue order that is
not done, whose needs are all done, and that has failed fewer than two times.
Prints one line starting NEXT, or one line starting NONE.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
LESSONS = HERE.parent / 'src' / 'lessons'
MAX_FAILS = 2


def read_queue():
    tasks = []
    for line in (HERE / 'queue.txt').read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        slug, kind, needs = [p.strip() for p in line.split('|')]
        tasks.append({'slug': slug, 'kind': kind, 'needs': [n.strip() for n in needs.split(',') if n.strip()]})
    return tasks


def fail_counts():
    counts = {}
    for line in (HERE / 'log.md').read_text(encoding='utf-8').splitlines():
        cells = [c.strip() for c in line.split('|')]
        if len(cells) >= 4 and re.fullmatch(r'\d{4}-\d{2}-\d{2}', cells[1]) and cells[3].lower().startswith('failed'):
            counts[cells[2]] = counts.get(cells[2], 0) + 1
    return counts


def state():
    done = lambda slug: (LESSONS / slug / 'lesson.js').exists()
    fails = fail_counts()
    out = []
    blocked = set()          # tasks that cannot be built because something they need was skipped
    for t in read_queue():
        s = t['slug']
        if done(s):
            status = 'done'
        elif fails.get(s, 0) >= MAX_FAILS:
            status = 'skipped (failed %d times)' % fails[s]
            blocked.add(s)
        else:
            waiting = [n for n in t['needs'] if not done(n)]
            dead = [n for n in waiting if n in blocked]
            if dead:
                status = 'blocked by ' + ', '.join(dead)
                blocked.add(s)
            elif waiting:
                status = 'waiting for ' + ', '.join(waiting)
            else:
                status = 'ready'
        out.append((t, status))
    return out


def main():
    rows = state()
    if '--all' in sys.argv:
        for t, status in rows:
            print('%-36s %-7s %s' % (t['slug'], t['kind'], status))
    ready = [t for t, status in rows if status == 'ready']
    left = [t for t, status in rows if status != 'done']
    if ready:
        t = ready[0]
        print('NEXT %s | %s | brief: cards/batch-3/briefs/%s.md | %d of %d tasks still to build'
              % (t['slug'], t['kind'], t['slug'], len(left), len(rows)))
    elif not left:
        print('NONE finished: all %d tasks are built' % len(rows))
    else:
        print('NONE blocked: %d task(s) left but none can be built: %s'
              % (len(left), '; '.join('%s (%s)' % (t['slug'], s) for t, s in rows if s != 'done')))


if __name__ == '__main__':
    main()
