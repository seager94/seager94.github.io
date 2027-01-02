"""Click-test every card lesson in a headless browser.

    py cards/check_cards.py              # all lessons and Level Checks
    py cards/check_cards.py substitution # one page
    py cards/check_cards.py --github-font substitution
    py cards/check_cards.py --jobs 1     # one page at a time

Needs Playwright for Python (py -m pip install playwright). On Windows it drives the
installed Microsoft Edge; elsewhere it uses Playwright's Chromium, or an installed
Chrome or Chromium if Playwright's own browser is missing.

--github-font lays the text out in DejaVu Sans, the font the GitHub check uses (it is
wider than the font on most laptops, so a card that fits here can still fail there).
It needs DejaVu Sans installed; if it is not, the checker says so and carries on.

When more than three pages are checked they are shared between up to three browser processes
(--jobs N to change it), so a full run stays well inside the pull-request check's time limit
as the course grows. The report is printed in course order either way.

For every card it checks that:
  - Check starts switched off (nothing to check yet)
  - the "Show me" state is accepted by the card's own check
  - nothing needs scrolling at 1366 x 650, before or after answering
  - nothing spills sideways at 390 wide (phone)
  - on a two-part card, Continue after part 1 opens part 2, and part 2 passes the same checks
  - a Why? panel is not empty, fits at 1366 x 650 without scrolling and doesn't spill sideways on a phone
It also checks a wrong-then-right flow on the first typed-answer card it finds (on a Level
Check: that a second wrong answer shows the answer), the finish screen, the course map,
and that no page logs an error.
Exit code 1 if anything fails.
"""
import json
import os
import pathlib
import subprocess
import sys

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
LAPTOP = {'width': 1366, 'height': 650}
PHONE = {'width': 390, 'height': 844}
SLACK = 2  # px of rounding allowed


GITHUB_FONT = 'DejaVu Sans'
SYSTEM_BROWSERS = ('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser')
OPTS = {'github_font': False}

HAS_FONT = """(name) => {
  const s = document.createElement('span');
  s.textContent = 'mmmmmmmmmmlliiWW0123456789';
  s.style.cssText = 'position:absolute;visibility:hidden;font-size:72px;white-space:nowrap';
  document.body.appendChild(s);
  const w = f => { s.style.fontFamily = f; return s.getBoundingClientRect().width; };
  const yes = w('"' + name + '",monospace') !== w('monospace') || w('"' + name + '",serif') !== w('serif');
  s.remove();
  return yes;
}"""


def launch(p):
    if os.name == 'nt':
        try:
            return p.chromium.launch(channel='msedge', headless=True)
        except Exception:
            pass
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        # Playwright's own Chromium is not installed (common in cloud sessions): use an installed browser.
        for path in SYSTEM_BROWSERS:
            if os.path.exists(path):
                return p.chromium.launch(executable_path=path, headless=True, args=['--no-sandbox'])
        raise


def new_context(browser, vp):
    ctx = browser.new_context(viewport=vp)
    if OPTS['github_font']:
        ctx.add_init_script("document.addEventListener('DOMContentLoaded', () => "
                            "document.documentElement.style.setProperty('--body', '\"%s\"'))" % GITHUB_FONT)
    return ctx


def font_installed(browser):
    ctx = browser.new_context(viewport=LAPTOP)
    page = ctx.new_page()
    page.goto((HERE / 'index.html').as_uri())
    ok = page.evaluate(HAS_FONT, GITHUB_FONT)
    ctx.close()
    return ok


CARD_PROBE = """async (k) => {
  const T = window.__T, m = document.getElementById('main');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Open the Why? panel if the card has one: it should fit without scrolling and not spill sideways.
  const whyProbe = async () => {
    const btn = document.getElementById('whyBtn');
    if (!btn || btn.hidden) return null;
    btn.click(); await wait(320);
    const p = document.querySelector('.why-panel'), de = document.documentElement;
    const r = { over: p.scrollHeight - p.clientHeight, side: Math.max(p.scrollWidth - p.clientWidth, de.scrollWidth - de.clientWidth), empty: !document.getElementById('whyBody').textContent.trim() && !document.querySelector('#whyBody svg') };
    document.getElementById('whyOk').click(); await wait(60);
    return r;
  };
  // Maths words (buttons with class "term"): each opens a definition that sits inside the window,
  // and Escape closes it.
  const termProbe = async () => {
    const res = [], pop = document.getElementById('termPop');
    for (const b of document.querySelectorAll('#card .term')) {
      b.click(); await wait(30);
      const open = !!pop && !pop.hidden, r = open ? pop.getBoundingClientRect() : null;
      const one = { key: b.dataset.term, open, empty: open && pop.textContent.trim().length < 12,
        off: open ? Math.round(Math.max(0, -r.left, -r.top, r.right - innerWidth, r.bottom - innerHeight)) : 0 };
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(20);
      one.stuck = !!pop && !pop.hidden;
      res.push(one);
    }
    return res;
  };
  T.go(k); await wait(80);
  const out = { startOff: document.getElementById('primary').disabled, bridge: !!T.cards[k].bridge };
  out.startOver = m.scrollHeight - m.clientHeight;
  out.terms = await termProbe();
  const ordOk = key => !(T.choiceOrder || {})[key] || !!document.querySelector('#card .choices[data-ordered]');
  out.ordOk = ordOk(String(k + 1));
  if (!out.bridge) {
    try { T.ctrl.solve(); await wait(80); out.solveOk = T.ctrl.check(1) === true; } catch (e) { out.err = String(e); }
    try { T.finishCard('good', true); } catch (e) { out.err = out.err || String(e); }
    await wait(150);
  }
  out.winOver = m.scrollHeight - m.clientHeight;
  // Nothing should cover the card once it is answered: no fixed-position element inside the card
  // (e.g. a lesson class that collides with a frame overlay class).
  out.covered = [...document.getElementById('card').querySelectorAll('*')].some(e => getComputedStyle(e).position === 'fixed');
  out.why = await whyProbe();
  out.sideways = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (!out.bridge && T.cards[k].then) {
    const primary = document.getElementById('primary');
    primary.click(); await wait(120);                      // Continue after part 1 should open part 2
    out.p2 = { opened: T.part === 1, startOff: primary.disabled, startOver: m.scrollHeight - m.clientHeight };
    if (out.p2.opened) {
      out.p2.terms = await termProbe();
      out.p2.ordOk = ordOk((k + 1) + 'b');
      try { T.ctrl.solve(); await wait(80); out.p2.solveOk = T.ctrl.check(1) === true; } catch (e) { out.p2.err = String(e); }
      try { T.finishCard('good', true); } catch (e) { out.p2.err = out.p2.err || String(e); }
      await wait(150);
      out.p2.winOver = m.scrollHeight - m.clientHeight;
      out.p2.why = await whyProbe();
      out.p2.label = primary.textContent;
    }
    out.sideways = Math.max(out.sideways, document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }
  return out;
}"""


def check_lesson(browser, slug):
    problems, n = [], 0
    url = (HERE / (slug + '.html')).as_uri() + '?test'
    for vp in (LAPTOP, PHONE):
        ctx = new_context(browser, vp)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(url)
        page.wait_for_timeout(300)
        n = page.evaluate('window.__T.cards.length')
        seen = set()
        for k in range(n):
            r = page.evaluate(CARD_PROBE, k)
            tag = 'card %d' % (k + 1)
            for ttag, terms in ((tag, r.get('terms')), (tag + ' part 2', (r.get('p2') or {}).get('terms'))):
                for t in terms or []:
                    seen.add(t['key'])
                    word = '%s: the definition of "%s"' % (ttag, t['key'])
                    if not t['open']:
                        problems.append(word + ' did not open')
                    elif t['empty']:
                        problems.append(word + ' is empty')
                    elif t['off'] > SLACK:
                        problems.append('%s is %dpx off the screen at %d wide' % (word, t['off'], vp['width']))
                    if t['stuck']:
                        problems.append(word + ' did not close on Escape')
            if vp is LAPTOP:
                for otag, ok in ((tag, r.get('ordOk', True)), (tag + ' part 2', (r.get('p2') or {}).get('ordOk', True))):
                    if not ok:
                        problems.append(otag + ': CHOICE_ORDER is set but was not used (it needs one group of choices with that many choices)')
                if not r['bridge'] and not r['startOff']:
                    problems.append(tag + ': Check is on before any answer')
                if not r['bridge'] and not r.get('solveOk'):
                    problems.append(tag + ': the Show me state is not accepted by check' + (' (' + r['err'] + ')' if r.get('err') else ''))
                if r['startOver'] > SLACK:
                    problems.append('%s: needs %dpx of scrolling at 1366 x 650' % (tag, r['startOver']))
                if r['winOver'] > SLACK:
                    problems.append('%s: needs %dpx of scrolling after answering at 1366 x 650' % (tag, r['winOver']))
                if r.get('covered'):
                    problems.append(tag + ': something covers the card after answering')
                for wtag, w in ((tag, r.get('why')), (tag + ' part 2', (r.get('p2') or {}).get('why'))):
                    if w and w['over'] > SLACK:
                        problems.append('%s: the Why? panel needs %dpx of scrolling at 1366 x 650' % (wtag, w['over']))
                    if w and w['empty']:
                        problems.append('%s: the Why? panel is empty' % wtag)
                p2 = r.get('p2')
                if p2 is not None:
                    t2 = tag + ' part 2'
                    if not p2['opened']:
                        problems.append(t2 + ': Continue after part 1 did not open part 2')
                    else:
                        if not p2['startOff']:
                            problems.append(t2 + ': Check is on before any answer')
                        if not p2.get('solveOk'):
                            problems.append(t2 + ': the Show me state is not accepted by check' + (' (' + p2['err'] + ')' if p2.get('err') else ''))
                        if p2['startOver'] > SLACK:
                            problems.append('%s: needs %dpx of scrolling at 1366 x 650' % (t2, p2['startOver']))
                        if p2.get('winOver', 0) > SLACK:
                            problems.append('%s: needs %dpx of scrolling after answering at 1366 x 650' % (t2, p2['winOver']))
            else:
                if r['sideways'] > SLACK:
                    problems.append('%s: %dpx wider than a 390px phone' % (tag, r['sideways']))
                for wtag, w in ((tag, r.get('why')), (tag + ' part 2', (r.get('p2') or {}).get('why'))):
                    if w and w['side'] > SLACK:
                        problems.append('%s: the Why? panel is %dpx wider than a 390px phone' % (wtag, w['side']))
        if vp is LAPTOP:
            # every card that CHOICE_ORDER names must exist
            for key in page.evaluate('Object.keys(window.__T.choiceOrder || {})'):
                if int(key.rstrip('b')) > n:
                    problems.append('CHOICE_ORDER names card %s but the lesson has %d cards' % (key, n))
            # every word a lesson lists in TERMS should be tappable on at least one card
            for word in page.evaluate('Object.keys(window.__T.terms || {})'):
                if word not in seen:
                    problems.append('TERMS lists "%s" but no prompt uses it outside a bridge or bold text' % word)
        page.evaluate('window.__T.go(window.__T.cards.length)')
        page.wait_for_timeout(150)
        if vp is LAPTOP:
            if page.inner_text('#count') != 'Finished':
                problems.append('finish screen did not open')
            if not page.inner_text('#primary').startswith(('Next lesson', 'Back to the course map')):
                problems.append('finish screen has no Next lesson / course map button')
        else:
            # the Next lesson button holds a lesson title, which once pushed the page wider than the phone
            side = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            if side > SLACK:
                problems.append('finish screen: %dpx wider than a 390px phone' % side)
        if errors:
            problems.append('%dpx wide: page errors: %s' % (vp['width'], ' | '.join(sorted(set(errors))[:3])))
        ctx.close()
    return n, problems


FLOW = """async () => {
  const T = window.__T, wait = ms => new Promise(r => setTimeout(r, ms));
  for (let k = 0; k < T.cards.length; k++) {
    T.go(k); await wait(60);
    const inp = document.querySelector('#ctl input:not([type=range]), #stage input:not([type=range])');
    if (!inp) continue;
    inp.value = '987654'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(40);
    const primary = document.getElementById('primary');
    if (primary.disabled) continue;
    primary.click(); await wait(80);
    const dock = document.getElementById('dock').className, label = primary.textContent;
    primary.click(); await wait(80);                       // Try again
    const back = T.mode, label2 = primary.textContent;
    const res = { card: k + 1, dock, label, back, label2, kind: T.kind };
    if (T.kind === 'check') {                              // a second wrong answer shows the answer
      const inp2 = document.querySelector('#ctl input:not([type=range]), #stage input:not([type=range])');
      if (inp2) { inp2.value = '987653'; inp2.dispatchEvent(new Event('input', { bubbles: true })); await wait(40); }
      if (!primary.disabled) { primary.click(); await wait(80); }
      res.reveal = { mode: T.mode, dock: document.getElementById('dock').className, showMe: !document.getElementById('showMe').hidden };
    }
    return res;
  }
  return null;
}"""


def check_flow(browser, slug):
    ctx = new_context(browser, LAPTOP)
    page = ctx.new_page()
    page.goto((HERE / (slug + '.html')).as_uri() + '?test')
    page.wait_for_timeout(300)
    r = page.evaluate(FLOW)
    ctx.close()
    if r is None:
        return []
    out = []
    if 'bad' not in r['dock'] or r['label'] != 'Try again':
        out.append('card %d: a wrong typed answer does not show the amber sheet with Try again' % r['card'])
    if r['back'] != 'check' or r['label2'] != 'Check':
        out.append('card %d: Try again does not return to Check' % r['card'])
    rv = r.get('reveal')
    if rv is not None and (rv['mode'] != 'done' or 'info' not in rv['dock'] or rv['showMe']):
        out.append('card %d: on a Level Check a second wrong answer should show the answer and move on' % r['card'])
    return out


def check_map(browser):
    ctx = browser.new_context(viewport=LAPTOP)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((HERE / 'index.html').as_uri())
    page.wait_for_timeout(200)
    links = page.eval_on_selector_all('.node a', 'as => as.map(a => a.getAttribute("href"))')
    nexts = page.eval_on_selector_all('.node.next', 'n => n.length')
    ctx.close()
    published = json.loads((HERE / 'lessons.json').read_text(encoding='utf-8'))
    out = []
    want = [published['lessons'][s]['href'] for u in published['units'] for s in u['lessons'] + ([u['check']] if u.get('check') else [])]
    if links != want:
        out.append('course map links do not match lessons.json')
    if nexts != 1:
        out.append('course map should highlight exactly one suggested lesson (found %d)' % nexts)
    out += ['course map error: ' + e for e in errors]
    return out


def run_jobs(slugs, jobs):
    """Check the pages in several browser processes at once. Prints the report in the order given
    and returns the number of pages with a problem."""
    flags = ['--github-font'] if OPTS['github_font'] else []
    chunks = [c for c in (slugs[i::jobs] for i in range(jobs)) if c]
    procs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), '--jobs', '1'] + flags + c,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
             for c in chunks]
    report = {}
    for proc, chunk in zip(procs, chunks):
        out = proc.communicate()[0]
        cur, stray = None, []
        for line in out.splitlines():
            head = line.split(' ')[0]
            if head in chunk and head not in report:
                cur = head
                report[cur] = [line]
            elif cur and line.startswith('    '):
                report[cur].append(line)
            elif not line.startswith(('text laid out', 'NOTE:')):
                stray.append(line)
        for slug in chunk:                # a page with no report means that process stopped early
            if slug not in report:
                report[slug] = ['%-26s    not checked: the checker stopped early' % slug] + ['    - ' + x for x in stray[-6:]]
    failed = 0
    for slug in slugs:
        failed += not report[slug][0].rstrip().endswith(' ok')
        print('\n'.join(report[slug]))
    return failed


def main():
    published = json.loads((HERE / 'lessons.json').read_text(encoding='utf-8'))
    args = sys.argv[1:]
    jobs = None
    if '--jobs' in args:
        i = args.index('--jobs')
        jobs = max(1, int(args[i + 1]))
        del args[i:i + 2]
    OPTS['github_font'] = '--github-font' in args
    named = [a for a in args if not a.startswith('--')]
    slugs = named or [s for u in published['units'] for s in u['lessons'] + ([u['check']] if u.get('check') else [])]
    if jobs is None:
        jobs = min(3, os.cpu_count() or 1) if len(slugs) > 3 else 1
    failed = 0
    with sync_playwright() as p:
        browser = launch(p)
        if OPTS['github_font']:
            if font_installed(browser):
                print('text laid out in %s (the GitHub check font)' % GITHUB_FONT)
            else:
                OPTS['github_font'] = False
                print('NOTE: %s is not installed here, so --github-font has no effect on this run' % GITHUB_FONT)
        sys.stdout.flush()
        if jobs > 1 and len(slugs) > 1:
            failed += run_jobs(slugs, jobs)
        else:
            for slug in slugs:
                n, problems = check_lesson(browser, slug)
                problems += check_flow(browser, slug)
                failed += bool(problems)
                print('%-26s %2d cards  %s' % (slug, n, 'ok' if not problems else '%d problem(s)' % len(problems)))
                for pr in problems:
                    print('    - ' + pr)
                sys.stdout.flush()
        if not named:
            mp = check_map(browser)
            failed += bool(mp)
            print('%-26s %s' % ('course map', 'ok' if not mp else ''))
            for pr in mp:
                print('    - ' + pr)
        browser.close()
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
