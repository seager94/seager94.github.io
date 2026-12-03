/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "-2(x + 5)" -> maths markup. Every lower-case letter becomes a variable (y is purple), so pass maths only, never words.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−').replace(/[a-z]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>') + '</span>';
}
const num = n => n < 0 ? '−' + (-n) : String(n);
const X = mx('x');
// A chain of equal expressions that may wrap at each equals sign on a narrow screen.
const eq = (...parts) => parts.map(mx).join(' = ');

/* ---------- components ---------- */
function makeChoices(host, items, ctx, multi) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
      ctx.touch(sel().length > 0);
    };
    wrap.append(b);
    return b;
  });
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  host.append(wrap);
  return {
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// Answer boxes inside a line of text: 'Value when x = 6 {}'. Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const val = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => val(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- typed linear expressions (from like-terms) ---------- */
// "4a + 3 - a - 5" -> [{c: 4, v: 'a'}, {c: 3, v: ''}, {c: -1, v: 'a'}, {c: -5, v: ''}]. null if unreadable.
function parseLin(s) {
  s = String(s).replace(/[−–]/g, '-').replace(/[×*·]/g, '').replace(/\s+/g, '').toLowerCase();
  if (!s) return null;
  const re = /([+-])?(\d+)?([a-z]*)/y, out = [];
  let i = 0;
  while (i < s.length) {
    re.lastIndex = i;
    const m = re.exec(s);
    if (!m || (!m[2] && !m[3]) || (!m[1] && out.length)) return null;
    out.push({ c: (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), v: m[3].split('').sort().join('') });
    i = re.lastIndex;
  }
  return out;
}
const collect = t => { const m = {}; t.forEach(z => { m[z.v] = (m[z.v] || 0) + z.c; }); Object.keys(m).forEach(k => { if (!m[k]) delete m[k]; }); return m; };
const same = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))].every(k => (a[k] || 0) === (b[k] || 0));
const isSimple = t => new Set(t.map(z => z.v)).size === t.length && t.every(z => z.c !== 0);
const evalT = (t, vals) => t.reduce((s, z) => s + z.c * z.v.split('').reduce((p, l) => p * (vals[l] != null ? vals[l] : 3), 1), 0);
const fmtT = t => t.map((z, i) => { const a = Math.abs(z.c), body = (a === 1 && z.v ? '' : a) + z.v; return i === 0 ? (z.c < 0 ? '−' : '') + body : (z.c < 0 ? ' − ' : ' + ') + body; }).join('');
const TESTS = [{ x: 2, y: 3 }, { x: 5, y: 1 }, { x: 1, y: 4 }];
const at = (p, letters) => mx(letters.map(l => l + ' = ' + p[l]).join(', '));

function makeExpr(host, label, ctx) {
  const row = h('<div class="answer"><label for="ex">' + label + '</label><input id="ex" class="wide" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="32"></div>');
  const prev = h('<div class="live"></div>');
  const inp = $('input', row);
  const paint = () => {
    const t = parseLin(inp.value);
    prev.innerHTML = !inp.value.trim() ? '<small>Type terms like 3x or −2. Use the minus key for −.</small>' : t ? '<span class="lab">You typed</span>' + mx(fmtT(t)) : '<small>The marker can’t read that yet.</small>';
  };
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); paint(); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  paint();
  host.append(row, prev);
  return {
    terms: () => parseLin(inp.value),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; paint(); },
    lock: () => { inp.disabled = true; }
  };
}

/* ---------- multiplication grid (box method) ---------- */
// One row, two cells. The row heading is the number outside the bracket, sign included; the column headings are the
// terms inside it, signs included; each cell is row heading × column heading.
// Blue heading = a term in x, yellow = a known number, purple = a term in y.
const INPUT = '\u0000input';
// A term with its sign: tm(-4, '') = '−4', tm(5, '') = '+5', tm(1, 'x', true) = 'x' (first: no plus sign).
const tm = (c, v, first) => { const a = Math.abs(c); return (c < 0 ? '−' : first ? '' : '+') + (a === 1 && v ? '' : a) + v; };
const kindOf = v => v === 'y' ? 'var2' : v ? 'var' : 'num';
const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '');
// A grid item. out: number (or a string such as '?'); cols: [[coefficient, letter], ...] or { lab, kind };
// cells: maths strings, INPUT for a typing box, or left out for '?'.
function G(out, cols, cells) {
  return { out: mx(typeof out === 'string' ? out : num(out)),
    cols: cols.map((c, i) => Array.isArray(c) ? { lab: mx(tm(c[0], c[1], i === 0)), kind: kindOf(c[1]) } : c),
    cells: cells || cols.map(() => '?') };
}
// items: grid items from G(), or { txt: html, kind } for a term that sits beside a grid. Returns HTML.
function boxHTML(items) {
  return '<div class="bx-row">' + items.map(it => {
    if (it.txt != null) return '<span class="bx-txt' + (it.kind ? ' ' + it.kind : '') + '">' + it.txt + '</span>';
    const typing = it.cells.includes(INPUT);
    const label = 'Multiplication grid. Row heading ' + plain(it.out) + '. Column headings ' + it.cols.map(c => plain(c.lab)).join(' and ') + '.' +
      (typing ? '' : ' Cells: ' + it.cells.map(c => c === '?' ? 'not shown' : plain(mx(c))).join(' and ') + '.');
    return '<div class="bx" role="' + (typing ? 'group' : 'img') + '" aria-label="' + label + '">' +
      '<span class="bx-x" aria-hidden="true">×</span>' + it.cols.map(c => '<span class="bx-ch ' + c.kind + '">' + c.lab + '</span>').join('') +
      '<span class="bx-rh">' + it.out + '</span>' +
      it.cells.map((c, i) => '<span class="bx-c">' + (c === INPUT
        ? '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="6" aria-label="Cell: ' + plain(it.out) + ' times ' + plain(it.cols[i].lab) + '">'
        : mx(c)) + '</span>').join('') + '</div>';
  }).join('') + '</div>';
}
const lead = n => ({ txt: mx(n), kind: 'num' });

function whyBox(pic, lines) {
  return '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}
// A still grid with one line of maths under it, for bridge screens.
function bridgeBox(stage, items, line) {
  stage.append(h(boxHTML(items)), h('<div class="live">' + line + '</div>'));
}

// Feedback for one wrong cell. t is the typed term, col the column heading, out the row heading.
function cellMsg(out, col, t, i) {
  const head = tm(col.c, col.v, true), e = out * col.c;
  const prod = mx(num(out) + ' × ' + (col.c < 0 ? '(' + head + ')' : head));
  const where = i === 0 ? 'first' : 'second';
  if (t.v !== col.v) return col.v ? 'The ' + where + ' cell is ' + prod + ', so it needs the letter.' : 'The ' + where + ' cell is ' + prod + ': two numbers multiplied, so it has no letter.';
  if (t.c === -e) return out < 0 && col.c < 0
    ? 'Look at the ' + where + ' cell: ' + prod + '. Both numbers are negative. What sign does a negative times a negative give?'
    : 'Check the sign in the ' + where + ' cell. It is ' + prod + ', with both signs included.';
  if (t.c === col.c) return 'The ' + where + ' cell repeats its column heading. Multiply the heading by the ' + num(out) + ' outside: ' + prod + '.';
  if (t.c === out + col.c) return 'You added in the ' + where + ' cell. A grid multiplies: ' + prod + '.';
  return 'Check the ' + where + ' cell. It is ' + prod + '.';
}

// A card where the student types one term into each cell of the grid.
// cfg: { out, cols: [[c, v], [c, v]], expr, win, tip(terms) -> feedback or nothing, recap }
function cellBuild(cfg) {
  return function (stage, ctl, ctx) {
    stage.replaceChildren();
    const cols = cfg.cols.map(c => ({ c: c[0], v: c[1] }));
    const want = cols.map(c => ({ c: cfg.out * c.c, v: c.v }));
    const hold = h('<div class="bx-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(hold, live);
    hold.innerHTML = boxHTML([G(cfg.out, cfg.cols, cols.map(() => INPUT))]);
    const inps = [...hold.querySelectorAll('input')];
    const read = () => inps.map(n => { const t = parseLin(n.value); return t && t.length === 1 ? t[0] : null; });
    function paint() {
      const ts = read();
      live.innerHTML = mx(cfg.expr) + ' = ' + (ts.every(Boolean) ? mx(fmtT(ts)) : '<span class="bx-dots">…</span>');
    }
    inps.forEach(n => {
      n.addEventListener('input', () => { n.classList.remove('bad', 'good'); paint(); ctx.touch(inps.every(k => k.value.trim() !== '')); });
      n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
    paint();
    return {
      check() {
        const ts = read();
        const unread = ts.map((t, i) => t ? -1 : i).filter(i => i >= 0);
        if (unread.length) { unread.forEach(i => inps[i].classList.add('bad')); return 'Type one term in each cell, like ' + mx('4x') + ' or ' + mx('-7') + '.'; }
        const bad = ts.map((t, i) => t.c === want[i].c && t.v === want[i].v ? -1 : i).filter(i => i >= 0);
        if (!bad.length) return true;
        bad.forEach(i => inps[i].classList.add('bad'));
        const tip = cfg.tip && cfg.tip(ts);
        if (tip) return tip;
        const i = bad[0], t = ts[i], col = cols[i];
        // the target misconception: the negative reaches the first term only
        if (bad.length === 1 && i === 1 && t.v === col.v && t.c === -want[1].c && cfg.out < 0 && col.c > 0)
          return 'The first cell is right, but the negative stopped there. The ' + num(cfg.out) + ' multiplies <b>every</b> term in the bracket, so the second cell is ' + mx(num(cfg.out) + ' × ' + col.c) + '.';
        return cellMsg(cfg.out, col, t, i);
      },
      win: cfg.win,
      won() { inps.forEach(n => { n.classList.remove('bad'); n.classList.add('good'); n.disabled = true; }); },
      solve() { inps.forEach((n, i) => { n.value = tm(want[i].c, want[i].v, true); }); paint(); },
      recap: cfg.recap,
      live,
      redraw(items) { hold.innerHTML = boxHTML(items); }
    };
  };
}

// A card where the grid is empty and the student types the whole answer in simplest form (any order of terms).
// cfg: { expr, want, items(solved) -> grid items, line, wrong: [['13 - x', feedback], ...], win, recap }
function exprBuild(cfg) {
  return function (stage, ctl, ctx) {
    stage.replaceChildren();
    const hold = h('<div class="bx-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(hold, live);
    hold.innerHTML = boxHTML(cfg.items(false));
    const ex = makeExpr(ctl, 'Simplest form', ctx);
    const orig = parseLin(cfg.want), want = collect(orig);
    const letters = Object.keys(want).filter(k => k).sort();
    const shown = mx(cfg.expr);
    function judge() {
      const t = ex.terms();
      if (!t) return 'The marker can’t read that. Type terms like ' + mx('3x') + ' or ' + mx('-2') + ', joined by + or −, with no brackets.';
      const got = collect(t);
      if (same(got, want)) return isSimple(t) ? true : 'That has the right value, but it still has like terms to collect. Write each kind of term only once.';
      if (Object.keys(got).some(k => k.length > 1)) return 'Your answer has letters multiplied together. Adding and subtracting terms never multiplies their letters.';
      if (Object.keys(got).some(k => k && !letters.includes(k))) return 'Your answer uses a letter that isn’t in ' + shown + '.';
      const w = cfg.wrong.find(p => same(collect(parseLin(p[0])), got));
      if (w) return w[1];
      const p = TESTS.find(q => evalT(t, q) !== evalT(orig, q)) || TESTS[0];
      return 'Test it with ' + at(p, letters) + '. ' + shown + ' gives ' + num(evalT(orig, p)) + ', but your answer gives ' + num(evalT(t, p)) + '.';
    }
    return {
      check() { const r = judge(); if (r !== true) ex.mark('bad'); return r; },
      win: cfg.win,
      won() { ex.mark('good'); ex.lock(); hold.innerHTML = boxHTML(cfg.items(true)); live.innerHTML = cfg.line; },
      solve() { ex.set(cfg.want); },
      recap: cfg.recap,
      live,
      redraw(items) { hold.innerHTML = boxHTML(items); }
    };
  };
}

/* ---------- grids used on more than one screen ---------- */
const gA = s => [G(5, [[1, 'x'], [-2, '']], s ? ['5x', '-10'] : null)];
const gB = s => [G(-2, [[1, 'x'], [5, '']], s ? ['-2x', '-10'] : null)];
const gC = s => [G(-3, [[1, 'x'], [-4, '']], s ? ['-3x', '12'] : null)];
const gD = s => [G(-1, [[1, 'x'], [6, '']], s ? ['-x', '-6'] : null)];
const gE = s => [lead('10'), G(-1, [[1, 'x'], [3, '']], s ? ['-x', '-3'] : null)];
const gF = s => [lead('20'), G(-2, [[1, 'x'], [3, '']], s ? ['-2x', '-6'] : null)];
const gG = s => [G(3, [[1, 'x'], [2, '']], s ? ['3x', '6'] : null), G(-2, [[1, 'x'], [-4, '']], s ? ['-2x', '8'] : null)];
const gH = s => [G(5, [[1, 'x'], [2, 'y']], s ? ['5x', '10y'] : null), { txt: mx('+ 3x - 4y') }];
const gI = s => [G(2, [[3, 'x'], [-1, '']], s ? ['6x', '-2'] : null), G(-1, [[1, 'x'], [-5, '']], s ? ['-x', '5'] : null)];
const gJ = s => [G(-2, [[1, 'x'], [-5, '']], s ? ['-2x', '10'] : null)];
const gL = s => [lead('8'), G(-1, [[1, 'x'], [-2, '']], s ? ['-x', '2'] : null)];

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'Fill in the grid to expand ' + mx('5(x - 2)') + '.',
  sub: 'Five items at ' + X + ' dollars each, with $2 off every item, cost ' + mx('5(x - 2)') + ' dollars. Each cell is the number outside times the term above it.',
  why: () => whyBox(boxHTML(gA(true)), [
    mx('5 × x = 5x') + ': five items at full price.',
    mx('5 × (-2) = -10') + ': $2 comes off five times, so $10 comes off altogether.'
  ]),
  build: cellBuild({
    out: 5, cols: [[1, 'x'], [-2, '']], expr: '5(x - 2)',
    tip(ts) {
      if (ts[0].c === 5 && ts[0].v === 'x' && ts[1].v === '' && ts[1].c === -2) return 'That takes $2 off once. The discount comes off all 5 items, so the second cell is ' + mx('5 × (-2)') + '.';
    },
    win: () => mx('5(x - 2) = 5x - 10') + '. Five full prices, less five discounts of $2. The 5 multiplies both terms in the bracket.'
  })
},

/* 2 */ {
  prompt: 'Now the number outside is negative. Fill in the grid to expand ' + mx('-2(x + 5)') + '.',
  sub: 'The row heading is the number outside, sign included.',
  why: () => whyBox(boxHTML(gB(true)), [
    mx('-2 × x = -2x') + ' and ' + mx('-2 × 5 = -10') + '. Adding −10 is written as subtracting 10.',
    'Check with ' + mx('x = 1') + ': ' + mx('-2 × (1 + 5) = -12') + ' and ' + mx('-2 × 1 - 10 = -12') + '.'
  ]),
  build: cellBuild({
    out: -2, cols: [[1, 'x'], [5, '']], expr: '-2(x + 5)',
    win: () => mx('-2(x + 5) = -2x - 10') + '. The −2 multiplies the ' + X + ' <b>and</b> the 5, so both terms come out negative.'
  })
},

/* 3 */ {
  bridge: true,
  prompt: 'You multiplied <b>every term inside</b> the bracket by the number outside, <b>sign included</b>. A negative number outside reaches every term, not only the first.',
  show(stage) { bridgeBox(stage, gB(true), mx('-2(x + 5) = -2x - 10')); }
},

/* 4 */ {
  prompt: 'Fill in the grid to expand ' + mx('-3(x - 4)') + '.',
  sub: 'Both headings of the second cell are negative.',
  why: () => whyBox(boxHTML(gC(true)), [
    mx('-3 × x = -3x') + '.',
    'A negative times a negative is positive: ' + mx('-3 × (-4) = 12') + '. So ' + mx('-3(x - 4) = -3x + 12') + '.'
  ]),
  then: {
    prompt: 'Check it. When ' + mx('x = 6') + ', what is the value of ' + mx('-3(x - 4)') + '?',
    sub: 'Then work out ' + mx('-3x + 12') + ' for the same ' + X + '. The two should agree.',
    reset: false,
    why: () => whyBox(boxHTML([G(-3, [{ lab: mx('x = 6'), kind: 'var' }, [-4, '']], ['-18', '12'])]), [
      'Bracket form: ' + mx('6 - 4 = 2') + ', then ' + mx('-3 × 2 = -6') + '.',
      'Expanded form: ' + mx('-3 × 6 = -18') + ' and ' + mx('-18 + 12 = -6') + '. With −12 it would be −30, which does not match.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, 'Value when ' + mx('x = 6') + ' {}', ctx);
      return {
        check() {
          const v = bl.vals()[0];
          if (v === -6) return true;
          bl.mark('bad');
          if (isNaN(v)) return 'Type a whole number. Use the minus key if it is negative.';
          if (v === 6) return 'The bracket is ' + mx('6 - 4 = 2') + '. Then ' + mx('-3 × 2') + ' is a negative times a positive. Check the sign.';
          if (v === -30) return '−30 is ' + mx('-18 - 12') + '. The second term of your expansion is +12, not −12, because ' + mx('-3 × (-4)') + ' is positive.';
          if (v === -18) return 'That is ' + mx('-3 × 6') + ' only. In the bracket form, work out ' + mx('6 - 4') + ' first.';
          if (v === -22) return mx('-3 × 6 - 4') + ' multiplies only the 6. Work out the bracket first, ' + mx('6 - 4') + ', then multiply by −3.';
          if (v === 30) return 'Check the signs: ' + mx('-3 × 6') + ' is negative.';
          return 'Brackets first: ' + mx('6 - 4') + '. Then multiply that by −3.';
        },
        win: () => 'Both forms give −6: ' + eq('-3 × (6 - 4)', '-3 × 2', '-6') + ' and ' + eq('-3 × 6 + 12', '-18 + 12', '-6') + '. The +12 is right.',
        won() {
          bl.mark('good'); bl.lock();
          p1.redraw([G(-3, [{ lab: mx('x = 6'), kind: 'var' }, [-4, '']], ['-18', '12'])]);
          p1.live.innerHTML = '<span class="lab">When ' + mx('x = 6') + '</span>' + mx('-18 + 12 = -6');
        },
        solve() { bl.set(['-6']); }
      };
    }
  },
  build: cellBuild({
    out: -3, cols: [[1, 'x'], [-4, '']], expr: '-3(x - 4)',
    win: () => mx('-3(x - 4) = -3x + 12') + '. A negative times a negative is positive, so the second term is +12.',
    recap: () => mx('-3(x - 4) = -3x + 12')
  })
},

/* 5 */ {
  prompt: 'There is no number outside ' + mx('-(x + 6)') + ', only a minus sign. Which number belongs in the row heading?',
  why: () => whyBox(boxHTML([G(-1, [[1, 'x'], [6, '']])]), [
    mx('-x') + ' means ' + mx('-1 × x') + ', and ' + mx('-(x + 6)') + ' means ' + mx('-1 × (x + 6)') + '. A 1 that multiplies is usually not written.',
    'Check with ' + mx('x = 1') + ': ' + mx('-(1 + 6) = -7') + ' and ' + mx('-1 × 7 = -7') + '.'
  ]),
  then: {
    prompt: 'Now fill in the grid to expand ' + mx('-(x + 6)') + '.',
    reset: false,
    why: () => whyBox(boxHTML(gD(true)), [
      mx('-1 × x = -x') + ' and ' + mx('-1 × 6 = -6') + ', so ' + mx('-(x + 6) = -x - 6') + '.',
      'Multiplying by −1 changes the sign of every term in the bracket. Check with ' + mx('x = 1') + ': ' + mx('-(1 + 6) = -7') + ' and ' + mx('-1 - 6 = -7') + '.'
    ]),
    build(stage, ctl, ctx) {
      return cellBuild({
        out: -1, cols: [[1, 'x'], [6, '']], expr: '-(x + 6)',
        win: () => mx('-(x + 6) = -x - 6') + '. The hidden −1 multiplies both terms, so both signs change.'
      })(stage, ctl, ctx);
    }
  },
  build(stage, ctl, ctx) {
    const hold = h('<div class="bx-hold"></div>');
    stage.append(hold);
    const draw = out => { hold.innerHTML = boxHTML([G(out, [[1, 'x'], [6, '']])]); };
    draw('?');
    const ch = makeChoices(ctl, [mx('-6'), mx('-1'), mx('0'), mx('1')], ctx);
    const why = [
      'The 6 is inside the bracket, so it is already a column heading. The row heading is what multiplies the whole bracket.',
      '',
      'Zero times anything is 0, so the bracket would vanish. Try ' + mx('x = 1') + ': ' + mx('-(1 + 6)') + ' is not 0.',
      mx('1 × (x + 6)') + ' is just ' + mx('x + 6') + '. The minus sign in front has to change something.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('-(x + 6)') + ' means ' + mx('-1 × (x + 6)') + ', just as ' + mx('-x') + ' means ' + mx('-1 × x') + '. The 1 is there, but not written.',
      won() { ch.mark(1, 'good'); ch.lock(); draw(-1); },
      solve() { ch.set([1]); },
      recap: () => mx('-(x + 6)') + ' means ' + mx('-1 × (x + 6)')
    };
  }
},

/* 6 */ {
  bridge: true,
  prompt: 'A minus sign in front of a bracket is a <b>hidden −1</b>. It multiplies every term inside, so <b>every sign changes</b>.',
  show(stage) { bridgeBox(stage, gD(true), mx('-(x + 6) = -x - 6')); }
},

/* 7 */ {
  prompt: 'Write ' + mx('10 - (x + 3)') + ' without brackets, as simply as you can.',
  sub: 'You pay with a $10 note for a drink costing ' + X + ' dollars and a $3 snack. This is your change.',
  why: () => whyBox(boxHTML(gE(true)), [
    mx('-1 × x = -x') + ' and ' + mx('-1 × 3 = -3') + ', so ' + mx('10 - x - 3 = 7 - x') + '. The drink and the snack both come off the $10.',
    'Check with a $2 drink: ' + mx('10 - (2 + 3) = 5') + ' and ' + mx('7 - 2 = 5') + '.'
  ]),
  build: exprBuild({
    expr: '10 - (x + 3)', want: '7 - x', items: gE, line: mx('10 - x - 3 = 7 - x'),
    wrong: [
      ['13 - x', 'You subtracted the ' + X + ' but added the 3. The snack costs money too. The minus sign is a hidden −1, and it multiplies <b>both</b> terms in the bracket.'],
      ['7 + x', 'The 3 is right, but the ' + X + ' is subtracted as well: the first cell is ' + mx('-1 × x') + '.'],
      ['13 + x', 'The whole bracket is being subtracted, so neither term is added. Multiply each term by the hidden −1.'],
      ['-x - 3', 'That expands the bracket. The 10 in front is still there: collect it with the number from the grid.']
    ],
    win: () => eq('10 - (x + 3)', '10 - x - 3', '7 - x') + '. Subtracting a bracket subtracts every term inside it.'
  })
},

/* 8 */ {
  prompt: 'Write ' + mx('20 - 2(x + 3)') + ' without brackets, as simply as you can.',
  sub: 'A $20 note pays for 2 tickets. Each ticket costs ' + X + ' dollars plus a $3 booking fee. This is the change.',
  why: () => whyBox(boxHTML(gF(true)), [
    mx('-2 × x = -2x') + ' and ' + mx('-2 × 3 = -6') + ', so ' + mx('20 - 2x - 6 = 14 - 2x') + '.',
    'Check with $1 tickets: ' + mx('20 - 2 × (1 + 3) = 12') + ' and ' + mx('14 - 2 × 1 = 12') + '.'
  ]),
  build: exprBuild({
    expr: '20 - 2(x + 3)', want: '14 - 2x', items: gF, line: mx('20 - 2x - 6 = 14 - 2x'),
    wrong: [
      ['26 - 2x', 'You multiplied the ' + X + ' by −2 but the 3 by +2. Both tickets have a booking fee to pay. The row heading is −2 for <b>both</b> cells.'],
      ['17 - 2x', 'The 3 was not multiplied. There are 2 booking fees, so the second cell is ' + mx('-2 × 3') + '.'],
      ['23 - 2x', 'The second cell is ' + mx('-2 × 3') + '. Multiply, and keep the sign.'],
      ['14 - x', 'There are 2 tickets, so the first cell is ' + mx('-2 × x') + ', not ' + mx('-x') + '.'],
      ['18x + 54', 'You worked out ' + mx('20 - 2') + ' first. Multiplying comes before subtracting, so the 2 belongs to the bracket. Expand ' + mx('-2(x + 3)') + ' first.'],
      ['-2x - 6', 'That expands the bracket. The 20 in front is still there: collect it with the number from the grid.']
    ],
    win: () => eq('20 - 2(x + 3)', '20 - 2x - 6', '14 - 2x') + '. The number in front of the bracket is −2, sign included.'
  })
},

/* 9 */ {
  prompt: 'Expand both brackets in ' + mx('3(x + 2) - 2(x - 4)') + ', then collect like terms.',
  sub: 'One grid for each bracket. The second row heading is −2, sign included.',
  why: () => whyBox(boxHTML(gG(true)), [
    'The four cells are ' + mx('3x') + ', ' + mx('6') + ', ' + mx('-2x') + ' and ' + mx('-2 × (-4) = 8') + '.',
    'Collect like terms: ' + mx('3x - 2x = x') + ' and ' + mx('6 + 8 = 14') + '.'
  ]),
  then: {
    prompt: 'Check it. When ' + mx('x = 1') + ', what is the value of ' + mx('3(x + 2) - 2(x - 4)') + '?',
    sub: 'Then work out ' + mx('x + 14') + ' for the same ' + X + '. The two should agree.',
    reset: false,
    why: () => whyBox(boxHTML([G(3, [{ lab: mx('x = 1'), kind: 'var' }, [2, '']], ['3', '6']), G(-2, [{ lab: mx('x = 1'), kind: 'var' }, [-4, '']], ['-2', '8'])]), [
      'Brackets first: ' + mx('1 + 2 = 3') + ' and ' + mx('1 - 4 = -3') + '. Then ' + eq('3 × 3 - 2 × (-3)', '9 + 6', '15') + '.',
      'The expanded form gives ' + mx('1 + 14 = 15') + ' too. An answer of ' + mx('x - 2') + ' would give −1, so it cannot be right.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, 'Value when ' + mx('x = 1') + ' {}', ctx);
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 15) return true;
          bl.mark('bad');
          if (isNaN(v)) return 'Type a whole number. Use the minus key if it is negative.';
          if (v === 3) return 'You have ' + mx('9 - 6') + '. The second part is ' + mx('-2 × (-3)') + ': a negative times a negative.';
          if (v === 9) return 'That is the first bracket only, ' + mx('3 × 3') + '. Now subtract ' + mx('2 × (1 - 4)') + '.';
          if (v === -1) return '−1 is what ' + mx('x - 2') + ' gives. Use the brackets: ' + mx('3 × (1 + 2)') + ' and ' + mx('2 × (1 - 4)') + '.';
          if (v === 19) return 'Check the second bracket: ' + mx('1 - 4') + ' is negative, and it is multiplied by −2.';
          return 'Work out each bracket first: ' + mx('1 + 2') + ' and ' + mx('1 - 4') + '. Then multiply by 3 and by −2.';
        },
        win: () => eq('3 × 3 - 2 × (-3)', '9 + 6', '15') + ', and ' + mx('x + 14') + ' gives ' + mx('1 + 14 = 15') + '. They agree, so the expansion works for ' + mx('x = 1') + '.',
        won() {
          bl.mark('good'); bl.lock();
          p1.redraw([G(3, [{ lab: mx('x = 1'), kind: 'var' }, [2, '']], ['3', '6']), G(-2, [{ lab: mx('x = 1'), kind: 'var' }, [-4, '']], ['-2', '8'])]);
          p1.live.innerHTML = '<span class="lab">When ' + mx('x = 1') + '</span>' + mx('3 + 6 - 2 + 8 = 15');
        },
        solve() { bl.set(['15']); }
      };
    }
  },
  build: exprBuild({
    expr: '3(x + 2) - 2(x - 4)', want: 'x + 14', items: gG, line: eq('3x + 6 - 2x + 8', 'x + 14'),
    wrong: [
      ['x - 2', 'Look at the last cell: ' + mx('-2 × (-4)') + '. Both numbers are negative. What sign does a negative times a negative give?'],
      ['5x + 14', 'The second row heading is −2, so its first cell is ' + mx('-2 × x') + '. That is taken away from ' + mx('3x') + ', not added.'],
      ['5x - 2', 'The second bracket is multiplied by −2, not 2. Its cells are ' + mx('-2 × x') + ' and ' + mx('-2 × (-4)') + '.'],
      ['x + 2', 'The −4 was not multiplied. The last cell is ' + mx('-2 × (-4)') + '.'],
      ['x + 10', 'The −4 was not multiplied by the 2. The last cell is ' + mx('-2 × (-4)') + '.']
    ],
    win: () => eq('3(x + 2) - 2(x - 4)', '3x + 6 - 2x + 8', 'x + 14') + '. The last cell is ' + mx('-2 × (-4) = 8') + '.',
    recap: () => eq('3(x + 2) - 2(x - 4)', 'x + 14')
  })
},

/* 10 */ {
  bridge: true,
  prompt: 'You expanded each bracket, then collected the like terms. Doing both is called <b>expand and simplify</b>.',
  show(stage) { bridgeBox(stage, gG(true), eq('3(x + 2) - 2(x - 4)', '3x + 6 - 2x + 8', 'x + 14')); }
},

/* 11 */ {
  prompt: 'Expand and simplify ' + mx('5(x + 2y) + 3x - 4y') + '.',
  why: () => whyBox(boxHTML(gH(true)), [
    mx('5 × x = 5x') + ' and ' + mx('5 × 2y = 10y') + '.',
    'Collect like terms: ' + mx('5x + 3x = 8x') + ' and ' + mx('10y - 4y = 6y') + '. The ' + X + ' terms and the ' + mx('y') + ' terms stay apart.'
  ]),
  build: exprBuild({
    expr: '5(x + 2y) + 3x - 4y', want: '8x + 6y', items: gH, line: eq('5x + 10y + 3x - 4y', '8x + 6y'),
    wrong: [
      ['8x - 2y', 'The 5 multiplied the ' + X + ' but not the ' + mx('2y') + '. The second cell is ' + mx('5 × 2y') + '.'],
      ['8x + 3y', 'You added 5 and 2. The second cell is ' + mx('5 × 2y') + ': multiply.'],
      ['8x + 14y', 'Check the last term. ' + mx('4y') + ' is subtracted, so take it away from the ' + mx('y') + ' term in the grid.'],
      ['2x + 6y', 'The ' + mx('3x') + ' is added, not subtracted. Collect it with the ' + X + ' term in the grid.'],
      ['5x + 10y', 'That expands the bracket. Now collect the ' + mx('+ 3x - 4y') + ' that follows it.']
    ],
    win: () => eq('5(x + 2y) + 3x - 4y', '5x + 10y + 3x - 4y', '8x + 6y') + '. Only like terms are collected.'
  })
},

/* 12 */ {
  prompt: 'Expand and simplify ' + mx('2(3x - 1) - (x - 5)') + '.',
  why: () => whyBox(boxHTML(gI(true)), [
    'The four cells are ' + mx('6x') + ', ' + mx('-2') + ', ' + mx('-x') + ' and ' + mx('-1 × (-5) = 5') + '.',
    'Collect like terms: ' + mx('6x - x = 5x') + ' and ' + mx('-2 + 5 = 3') + '. Check with ' + mx('x = 1') + ': ' + mx('2 × 2 - (-4) = 8') + ' and ' + mx('5 + 3 = 8') + '.'
  ]),
  build: exprBuild({
    expr: '2(3x - 1) - (x - 5)', want: '5x + 3', items: gI, line: mx('6x - 2 - x + 5 = 5x + 3'),
    wrong: [
      ['5x - 7', 'The minus sign in front of ' + mx('(x - 5)') + ' is a hidden −1. It multiplies the −5 as well: ' + mx('-1 × (-5)') + '.'],
      ['7x + 3', 'The second bracket is subtracted, so its first cell is ' + mx('-1 × x') + ', not ' + mx('+x') + '.'],
      ['7x - 7', 'The second bracket is subtracted. Its row heading is −1, so both of its terms change sign.'],
      ['5x + 4', 'The 2 multiplies both terms of the first bracket. Its second cell is ' + mx('2 × (-1)') + '.'],
      ['2x + 3', 'The 2 multiplies both terms of the first bracket. Its first cell is ' + mx('2 × 3x') + '.']
    ],
    win: () => eq('2(3x - 1) - (x - 5)', '6x - 2 - x + 5', '5x + 3') + '. The hidden −1 turned the −5 into +5.'
  })
},

/* 13 */ {
  prompt: 'Three students expand ' + mx('-2(x - 5)') + '. Whose answer is right?',
  why: () => whyBox(boxHTML(gJ(true)), [
    mx('-2 × x = -2x') + ' and ' + mx('-2 × (-5) = 10') + ', so ' + mx('-2(x - 5) = -2x + 10') + '.',
    'Check with ' + mx('x = 1') + ': ' + mx('-2 × (1 - 5) = 8') + '. Ben’s gives ' + mx('-2 + 10 = 8') + ', Ava’s gives ' + mx('-2 - 10 = -12') + ' and Cal’s gives ' + mx('2 + 10 = 12') + '.'
  ]),
  build(stage, ctl, ctx) {
    const hold = h('<div class="bx-hold"></div>');
    stage.append(hold);
    const draw = s => { hold.innerHTML = boxHTML(gJ(s)); };
    draw(false);
    const ch = makeChoices(ctl, ['Ava: ' + mx('-2x - 10'), 'Ben: ' + mx('-2x + 10'), 'Cal: ' + mx('2x + 10')], ctx);
    const why = [
      'Ava’s first term is right. Her second term comes from ' + mx('-2 × (-5)') + ': both numbers are negative. What sign does that give?',
      '',
      'Cal’s second term is right. Check the first cell: ' + mx('-2 × x') + '. The row heading is negative.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ben is right: ' + mx('-2(x - 5) = -2x + 10') + '. Ava kept the −5 negative, but ' + mx('-2 × (-5)') + ' is positive. Cal lost the negative on ' + mx('-2 × x') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); draw(true); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'Tap every expression that equals ' + mx('-4x + 8') + '.',
  sub: 'Expand each one to check.',
  why: () => whyBox(boxHTML([G(-4, [[1, 'x'], [-2, '']], ['-4x', '8']), G(4, [[2, ''], [-1, 'x']], ['8', '-4x'])]), [
    mx('-4(x - 2)') + ' and ' + mx('4(2 - x)') + ' fill their grids with the same two terms, ' + mx('-4x') + ' and 8, in a different order.',
    mx('-4(x + 2)') + ' gives ' + mx('-4 × 2 = -8') + ', so it equals ' + mx('-4x - 8') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('-4(x - 2)'), mx('4(2 - x)'), mx('-4(x + 2)')], ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (has(2)) { ch.mark(2, 'bad'); return 'In ' + mx('-4(x + 2)') + ' the −4 multiplies the 2 as well, and ' + mx('-4 × 2') + ' is negative. Its number term is not +8.'; }
        if (has(0) && has(1)) return true;
        if (!has(0)) return 'Expand ' + mx('-4(x - 2)') + ' yourself: ' + mx('-4 × x') + ' and ' + mx('-4 × (-2)') + '. Does it match?';
        return 'Expand ' + mx('4(2 - x)') + ' yourself: ' + mx('4 × 2') + ' and ' + mx('4 × (-x)') + '. The terms may come out in a different order.';
      },
      win: () => mx('-4(x - 2) = -4x + 8') + ', and ' + mx('4(2 - x) = 8 - 4x') + ', the same two terms in the other order. ' + mx('-4(x + 2) = -4x - 8') + '.',
      won() { ch.mark(0, 'good'); ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students explain ' + mx('8 - (x - 2)') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(boxHTML(gL(true)), [
    mx('-1 × x = -x') + ' and ' + mx('-1 × (-2) = 2') + ', so ' + mx('8 - x + 2 = 10 - x') + '.',
    'Check with ' + mx('x = 3') + ': ' + mx('8 - (3 - 2) = 7') + '. Raj: ' + mx('10 - 3 = 7') + '. Zoe: ' + mx('6 - 3 = 3') + '. Lily: ' + mx('10 + 3 = 13') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Zoe', say: '“' + eq('8 - (x - 2)', '8 - x - 2', '6 - x') + '. The minus sign goes with the ' + X + ', because that’s the term next to it.”', agree: false,
        hint: 'Test with ' + mx('x = 3') + ': work out ' + mx('8 - (3 - 2)') + ' and ' + mx('6 - 3') + '. Do they match?',
        why: 'The minus sign is a hidden −1, and it multiplies every term in the bracket, not only the first: ' + mx('-1 × (-2)') + ' is +2.' },
      { who: 'Raj', say: '“' + eq('8 - (x - 2)', '8 - x + 2', '10 - x') + '. The minus sign is −1, and it multiplies both terms.”', agree: true,
        hint: 'Test Raj’s answer with ' + mx('x = 3') + ': work out ' + mx('8 - (3 - 2)') + ' and ' + mx('10 - 3') + '. Do they match?',
        why: 'This is the rule: multiply every term inside by the number outside, sign included.' },
      { who: 'Lily', say: '“It’s ' + mx('10 + x') + '. Two minus signs make a plus, so everything turns positive.”', agree: false,
        hint: 'Test with ' + mx('x = 3') + ': work out ' + mx('8 - (3 - 2)') + ' and ' + mx('10 + 3') + '. Do they match?',
        why: 'Only the −2 meets two negatives. The ' + X + ' is multiplied by −1 once, so it becomes ' + mx('-x') + '.' }
    ];
    const pick = claims.map(() => null);
    let locked = false;
    const list = h('<div class="claims"></div>');
    const rows = claims.map((c, i) => {
      const row = h('<div class="claim"><span class="av" aria-hidden="true">' + c.who[0] + '</span><p><span class="who">' + c.who + ':</span> ' + c.say + '</p><div class="yn" role="group" aria-label="' + c.who + '">' +
        '<button type="button" aria-pressed="false">Agree</button><button type="button" aria-pressed="false">Disagree</button></div></div>');
      const btns = row.querySelectorAll('.yn button');
      btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
      list.append(row);
      return { row, btns };
    });
    function paint(i) {
      const r = rows[i];
      r.btns[0].setAttribute('aria-pressed', pick[i] === true);
      r.btns[1].setAttribute('aria-pressed', pick[i] === false);
      r.row.classList.remove('bad', 'good');
      const w = $('.why', r.row); if (w) w.remove();
    }
    const explain = (i, cls, txt) => { rows[i].row.classList.add(cls); const w = $('.why', rows[i].row); if (w) w.remove(); rows[i].row.append(h('<p class="why">' + txt + '</p>')); };
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them give hints.';
      },
      win: () => 'Raj has it: ' + mx('8 - (x - 2) = 10 - x') + '. Zoe changed the sign of the first term only, and Lily changed too much. The −1 multiplies each term in the bracket exactly once.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Negative outside'], [4, 'Hidden −1'], [6, 'Subtracting a bracket'], [8, 'Expand and simplify'], [12, 'Spot the error'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Multiply every term in the bracket by the number outside, sign included.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mx('-2( )') + '</span><span>A negative outside reaches <b>every</b> term: ' + mx('-2(x + 5) = -2x - 10') + ', not ' + mx('-2x + 10') + '.</span></li>' +
    '<li><span class="art">' + mx('- × -') + '</span><span>A negative times a negative is positive: ' + mx('-3(x - 4) = -3x + 12') + '.</span></li>' +
    '<li><span class="art">' + mx('-( )') + '</span><span>A minus sign in front of a bracket is a hidden −1, so every sign changes: ' + mx('10 - (x + 3) = 7 - x') + '.</span></li>' +
    '<li><span class="art">' + mx('x = 1') + '</span><span>Check an expansion by substituting a number. Both forms must give the same value.</span></li></ul>'));
}
