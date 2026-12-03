/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "3x + 2" -> maths markup. A lower-case letter, alone or after a number, becomes a variable.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^\d*[a-z]$/.test(t) ? t.slice(0, -1) + '<i class="v">' + t.slice(-1) + '</i>' : t).join(' ') + '</span>';
}
const sm = t => '<small>' + t + '</small>';
const signed = n => n < 0 ? '−' + (-n) : String(n);

/* ---------- drawn objects ---------- */
function marbleG(cx, cy, r, cls) {
  return '<g class="mb' + (cls ? ' ' + cls : '') + '"><circle class="mb-b" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
    '<ellipse class="mb-h" cx="' + (cx - r * 0.32) + '" cy="' + (cy - r * 0.36) + '" rx="' + (r * 0.28) + '" ry="' + (r * 0.18) + '"/></g>';
}
// A 62 x 70 bag with its top-left corner at (x, y). o.inside = n draws a see-through bag holding n marbles.
function bagG(x, y, o) {
  o = o || {};
  const xray = o.inside != null;
  let g = '<g class="bag' + (xray ? ' xray' : '') + '" transform="translate(' + x + ',' + y + ')">' +
    '<path class="bag-neck" d="M20 16 L15 4 Q23 9 31 4 Q39 9 47 4 L42 16 Z"/>' +
    '<path class="bag-body" d="M19 15 C8 25 3 40 5 52 C7 64 18 69 31 69 C44 69 55 64 57 52 C59 40 54 25 43 15 Z"/>' +
    '<rect class="bag-tie" x="17" y="12" width="28" height="6.5" rx="3.2"/>';
  if (xray) {
    for (let k = 0; k < o.inside; k++) {
      const row = Math.floor(k / 4), inRow = Math.min(4, o.inside - row * 4), col = k % 4;
      g += marbleG(31 + (col - (inRow - 1) / 2) * 11, 59 - row * 11, 5);
    }
  }
  return g + '</g>';
}
const SVG_MARBLE = '<svg viewBox="0 0 30 30" aria-hidden="true">' + marbleG(15, 15, 12.5) + '</svg>';
const svgBag = o => '<svg viewBox="-5 -10 76 83" aria-hidden="true">' + bagG(0, 0, o) + '</svg>';

/* ---------- components ---------- */
function makeScale(host) {
  const wrap = h('<div class="scale-wrap"><svg class="scale" viewBox="16 66 528 218" role="img" aria-label="Balance scale">' +
    '<rect class="sc-ink" x="205" y="262" width="150" height="14" rx="7"/><path class="sc-ink" d="M280 212 L310 264 L250 264 Z"/>' +
    '<g class="sc-beam"><rect class="sc-ink" x="102" y="208" width="356" height="13" rx="6.5"/></g>' +
    '<g class="sc-pan"><rect class="sc-ink" x="104" y="184" width="12" height="30" rx="3"/><rect class="sc-hit" x="20" y="62" width="180" height="140" rx="16"/><rect class="sc-plate" x="25" y="178" width="170" height="11" rx="5.5"/><g class="sc-load"></g></g>' +
    '<g class="sc-pan"><rect class="sc-ink" x="444" y="184" width="12" height="30" rx="3"/><rect class="sc-hit" x="360" y="62" width="180" height="140" rx="16"/><rect class="sc-plate" x="365" y="178" width="170" height="11" rx="5.5"/><g class="sc-load"></g></g>' +
    '<circle class="sc-pivot" cx="280" cy="214.5" r="9"/></svg>' +
    '<div class="eqbar"><div class="eq-l"></div><div class="eq-m"></div><div class="eq-r"></div></div></div>');
  const svg = $('svg', wrap), beam = $('.sc-beam', wrap), pans = wrap.querySelectorAll('.sc-pan');
  host.append(wrap);
  return {
    // lw and rw are the weights on each side; they set the tilt.
    tilt(lw, rw) {
      const diff = rw - lw;
      const a = 10 * Math.tanh(diff / 3) * Math.PI / 180;      // positive: right side goes down
      const dy = 170 * Math.sin(a), dx = 170 * (1 - Math.cos(a));
      beam.style.transform = 'rotate(' + a + 'rad)';
      pans[0].style.transform = 'translate(' + dx + 'px,' + (-dy) + 'px)';
      pans[1].style.transform = 'translate(' + (-dx) + 'px,' + dy + 'px)';
      svg.classList.toggle('level', diff === 0);
      svg.setAttribute('aria-label', 'Balance scale. ' + (diff === 0 ? 'It is balanced.' : diff > 0 ? 'The right side is heavier.' : 'The left side is heavier.'));
    },
    load(l, r) { $('.sc-load', pans[0]).innerHTML = l; $('.sc-load', pans[1]).innerHTML = r; },
    bar(l, m, r, ok, word) {
      $('.eq-l', wrap).innerHTML = l;
      const mid = $('.eq-m', wrap);
      mid.innerHTML = m; mid.classList.toggle('ok', !!ok); mid.classList.toggle('word', !!word);
      $('.eq-r', wrap).innerHTML = r;
    }
  };
}

// One pan's load: nb bags (in rows of 3 or 4) and some loose marbles beside them, shrunk to fit the pan.
// o.inside = n draws see-through bags holding n; o.nums = n writes n above each bag.
const MS = 21, MR = 9.6, BW = 44, BROW = 52;
function panLoad(cx, nb, loose, o) {
  o = o || {};
  const per = nb > 6 ? 4 : 3, rows = Math.ceil(nb / per), inRow = Math.min(nb, per);
  const pitch = BROW + (o.nums != null ? 18 : 0);
  const bw = inRow ? inRow * BW + (inRow - 1) * 4 : 0;
  const H = !loose ? 1 : nb ? (loose > 8 ? 5 : Math.min(loose, 4)) : (loose <= 7 ? 1 : loose <= 14 ? 2 : 3);
  const lw = Math.ceil(loose / H) * MS, gap = bw && lw ? 6 : 0;
  const w = bw + gap + lw, ht = Math.max(rows * pitch, loose ? H * MS : 0);
  if (!w) return '';
  const s = Math.min(1, 172 / w, 110 / ht);
  let out = '<g transform="translate(' + cx + ',177) scale(' + s + ')">';
  for (let i = 0; i < nb; i++) {
    const row = Math.floor(i / per), n = Math.min(per, nb - row * per), col = i % per;
    const x = -w / 2 + (bw - (n * BW + (n - 1) * 4)) / 2 + col * (BW + 4), y = -48.5 - row * pitch;
    out += '<g transform="translate(' + x + ',' + y + ') scale(0.7)">' + bagG(0, 0, o.inside != null ? { inside: o.inside } : {}) + '</g>';
    if (o.nums != null) out += '<text class="sc-n" x="' + (x + 21.7) + '" y="' + (y - 2) + '" text-anchor="middle">' + o.nums + '</text>';
  }
  const x0 = -w / 2 + bw + gap;
  for (let k = 0; k < loose; k++) out += marbleG(x0 + Math.floor(k / H) * MS + MS / 2, -MR - 0.4 - (k % H) * MS, MR);
  return out + '</g>';
}
const sideText = (nb, n) => nb ? (nb > 1 ? nb : '') + 'x' + (n ? ' + ' + n : '') : String(n);
const sideCount = (nb, n) => [nb ? plural(nb, 'bag') : '', n ? plural(n, 'marble') : ''].filter(Boolean).join(', ') || 'nothing';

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
// A single-choice card: `right` is the index of the correct option, why[i] the feedback for each wrong one.
function choiceCard(ctl, ctx, items, right, why, win) {
  const ch = makeChoices(ctl, items, ctx);
  return {
    check() { const s = ch.sel()[0]; if (s === right) return true; ch.mark(s, 'bad'); return why[s]; },
    win,
    won() { ch.mark(right, 'good'); ch.lock(); },
    solve() { ch.set([right]); },
    sel: () => ch.sel()[0]
  };
}

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
// A typed whole-number card. wrong(x) returns the feedback for the wrong value x (NaN when it isn't a whole number).
function typedCard(ctl, ctx, label, ans, wrong, win) {
  const a = makeAnswer(ctl, label, ctx);
  return {
    check() { const x = a.value(); if (x === ans) return true; a.mark('bad'); return wrong(x); },
    win,
    won() { a.mark('good'); a.lock(); },
    solve() { a.set(ans); },
    value: a.value
  };
}

// Written lines with typed blanks. rows: [step note, left side, right side]; an underscore in a side is a blank.
function makeLines(host, rows, ctx) {
  const g = h('<div class="work ub-work"></div>'), ins = [];
  const ready = () => ins.every(i => i.value.trim() !== '');
  const side = (s, cls, name) => {
    const sp = h('<span class="' + cls + '"></span>');
    s.split('_').forEach((p, i) => {
      if (i) {
        const inp = h('<input type="text" inputmode="numeric" autocomplete="off" maxlength="5" aria-label="' + name + '">');
        inp.addEventListener('input', () => { ins.forEach(k => k.classList.remove('bad', 'good')); ctx.touch(ready()); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
        ins.push(inp); sp.append(inp);
      }
      if (p.trim()) sp.append(h(mx(p.trim())));
    });
    return sp;
  };
  rows.forEach(([op, l, r], n) => {
    g.append(h('<span class="op">' + op + '</span>'), side(l, 'l', 'Line ' + (n + 1) + ', left side'), h('<span>=</span>'), side(r, 'r', 'Line ' + (n + 1) + ', right side'));
  });
  host.append(g);
  return {
    vals: () => ins.map(i => { const v = i.value.trim().replace('−', '-'); return /^-?\d+$/.test(v) ? +v : NaN; }),
    mark: (k, c) => ins[k].classList.add(c),
    set: (k, x) => { ins[k].value = x; },
    lock: () => ins.forEach(i => { i.disabled = true; })
  };
}

/* ---------- this lesson: a balance with bags on both pans ---------- */
// Three moves, each applied to both sides: take a bag off, take a marble off, share into equal groups.
// Sharing only works once bags are on one side and no marbles are loose beside them.
// cfg: { lb, ll, rb, rl (bags and loose marbles, left and right), ans }
function makeBagSolver(stage, ctl, ctx, cfg) {
  const sc = makeScale(stage), live = h('<div class="live"></div>');
  stage.append(live);
  const row = h('<div class="btnrow"></div>');
  const bagB = h('<button type="button" class="act">1 bag off each side</button>');
  const mbB = h('<button type="button" class="act">1 marble off each side</button>');
  const shareB = h('<button type="button" class="act">Share into equal groups</button>');
  const again = h('<button type="button" class="linkbtn">Start again</button>');
  row.append(bagB, mbB, shareB, again);
  ctl.append(row);
  let st, warn, locked = false, shown = false;
  const solved = () => st.lb === 1 && st.ll === 0 && st.rb === 0;
  function start() { st = { lb: cfg.lb, ll: cfg.ll, rb: cfg.rb, rl: cfg.rl }; warn = ''; draw(); }
  function draw() {
    const o = shown ? { inside: cfg.ans, nums: cfg.ans } : {};
    sc.tilt(0, 0);
    sc.load(panLoad(110, st.lb, st.ll, o), panLoad(450, st.rb, st.rl, o));
    sc.bar(mx(sideText(st.lb, st.ll)) + sm(sideCount(st.lb, st.ll)), '=', mx(sideText(st.rb, st.rl)) + sm(sideCount(st.rb, st.rl)), true);
    live.innerHTML = warn ? '<small class="warn">' + warn + '</small>' : '';
    bagB.disabled = locked || !st.lb || !st.rb;
    mbB.disabled = locked || !st.ll || !st.rl;
    shareB.disabled = locked || solved();
    again.hidden = locked;
  }
  bagB.onclick = () => { if (locked || !st.lb || !st.rb) return; st.lb--; st.rb--; warn = ''; draw(); ctx.touch(true); };
  mbB.onclick = () => { if (locked || !st.ll || !st.rl) return; st.ll--; st.rl--; warn = ''; draw(); ctx.touch(true); };
  shareB.onclick = () => {
    if (locked || solved()) return;
    if (st.rb) warn = 'Sharing can’t work yet: there are bags on both sides, so no pile of marbles matches the bags.';
    else if (st.ll) warn = 'Sharing can’t work yet: the loose marbles beside the bags would have to be split too.';
    else { st.rl = st.rl / st.lb; st.lb = 1; warn = ''; }
    draw(); ctx.touch(true);
  };
  again.onclick = () => { if (!locked) { start(); ctx.touch(false); } };
  start();
  return {
    check() {
      if (solved()) return true;
      if (st.rb) return 'There are still bags on both sides, so you can’t tell what one bag holds. Take a bag off each side until only one side has bags.';
      if (st.ll) return 'The bags are on one side now, but ' + plural(st.ll, 'loose marble') + ' sit' + (st.ll === 1 ? 's' : '') + ' beside them. Take the loose marbles off both sides.';
      return plural(st.lb, 'bag') + ' balance ' + plural(st.rl, 'marble') + '. Share each side into ' + st.lb + ' equal groups to see what one bag holds.';
    },
    won() { locked = true; shown = true; warn = ''; draw(); },
    solve() { st = { lb: 1, ll: 0, rb: 0, rl: cfg.ans }; warn = ''; draw(); }
  };
}

/* ---------- still diagrams for Why? panels and bridges ---------- */
const whyBox = (fig, lines) => '<div class="why-fig">' + fig + '</div>' + lines.map(l => '<p class="why-ln">' + l + '</p>').join('');
// A still balance: see-through bags holding `val` (written above each bag) and loose marbles on each pan.
// L and R are [bags, loose marbles]; l and r are written under the pans; weights = [left, right] tilts it.
function stillScale(L, R, val, l, r, weights) {
  const d = document.createElement('div'), sc = makeScale(d);
  sc.tilt(weights ? weights[0] : 0, weights ? weights[1] : 0);
  const o = val == null ? {} : { inside: val, nums: val };
  sc.load(panLoad(110, L[0], L[1], o), panLoad(450, R[0], R[1], o));
  sc.bar(l, weights ? '≠' : '=', r, !weights);
  return '<div class="still-scale">' + d.innerHTML + '</div>';
}
// Each side of an equation as a row of tiles: blue tiles carry the value of the unknown, yellow tiles the known numbers.
// rows: [label, tokens, total]; a token is ['v', value], ['n', number] or a plain string (an operation sign).
const lots = (k, val) => Array.from({ length: k }, () => ['v', val]);
function sidesFig(cap, rows) {
  return '<div class="ub-sides">' + rows.map(r => '<div class="ub-row"><span class="ub-lab">' + r[0] + '</span><span class="ub-tiles">' +
    r[1].map(t => Array.isArray(t) ? '<span class="ub-t ' + t[0] + '">' + t[1] + '</span>' : '<span class="ub-op">' + t + '</span>').join('') +
    '</span><span class="ub-tot">' + (r[2] == null ? '' : '= ' + r[2]) + '</span></div>').join('') +
    (cap ? '<div class="ub-cap">' + cap + '</div>' : '') + '</div>';
}
// The two gyms after n visits: the joining fee and one tile per visit. totals adds what each has cost.
function gymFig(n, totals) {
  const each = p => Array.from({ length: n }, () => ['n', '$' + p]);
  return sidesFig(mx('v = ' + n) + ' visits', [
    ['Gym A', [['n', '$20'], '+'].concat(each(8)), totals ? '$' + (20 + 8 * n) : null],
    ['Gym B', each(12), totals ? '$' + 12 * n : null]]);
}
const workLines = rows => '<div class="wl">' + rows.map(r => '<span class="l' + (r[2] ? ' fin' : '') + '">' + r[0] + '</span><span' + (r[2] ? ' class="fin"' : '') + '>=</span><span class="r' + (r[2] ? ' fin' : '') + '">' + r[1] + '</span>').join('') + '</div>';

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'The scale is balanced. How many marbles are in each bag?',
  sub: 'Two gyms charge in different ways: when do they cost the same? It is this puzzle. Every bag holds the same number of marbles.',
  why: () => whyBox(stillScale([3, 2], [1, 10], 4, mx('3 × 4 + 2') + sm('14 marbles'), mx('4 + 10') + sm('14 marbles')), [
    'Take one bag off each side: 2 bags and 2 marbles balance 10 marbles, so the 2 bags hold 8.',
    'Each bag holds 8 ÷ 2 = 4. Check: 3 × 4 + 2 = 14 and 4 + 10 = 14.']),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage);
    // n = null: the puzzle as given. Otherwise the scale with n marbles in every bag.
    function show(n) {
      if (n == null) {
        sc.tilt(0, 0);
        sc.load(panLoad(110, 3, 2), panLoad(450, 1, 10));
        sc.bar('3 bags + 2' + sm('2 loose marbles'), 'balanced', '1 bag + 10' + sm('10 loose marbles'), true, true);
        return;
      }
      const L = 3 * n + 2, R = n + 10, o = { nums: n, inside: n <= 12 ? n : null };
      sc.tilt(L, R);
      sc.load(panLoad(110, 3, 2, o), panLoad(450, 1, 10, o));
      sc.bar(mx('3 × ' + n + ' + 2') + sm(plural(L, 'marble')), L === R ? '=' : '≠', mx(n + ' + 10') + sm(plural(R, 'marble')), L === R);
    }
    show(null);
    const card = typedCard(ctl, ctx, 'Marbles in each bag', 4, n => {
      if (isNaN(n)) return 'Type a whole number, using digits only.';
      show(n);
      const L = 3 * n + 2, R = n + 10;
      const test = 'With ' + n + ' in each bag the left side has 3 × ' + n + ' + 2 = ' + L + ' but the right side has ' + n + ' + 10 = ' + R + '. ';
      if (n === 2) return test + 'Sharing the extra marbles among all 4 bags doesn’t work, because the bags sit on different sides.';
      if (n === 8) return test + '8 is how many more loose marbles the right side has. They make up for the extra bags on the left, and there is more than one extra bag.';
      return test + 'The ' + (L > R ? 'left' : 'right') + ' side is heavier, so try a ' + (L > R ? 'smaller' : 'larger') + ' number.';
    }, () => '4 in each bag: 3 × 4 + 2 = 14 on the left and 4 + 10 = 14 on the right. The same unknown number sits on both sides of this scale.');
    $('input', ctl).addEventListener('input', () => show(null));
    const won = card.won;
    card.won = () => { won(); show(4); };
    return card;
  }
},

/* 2 */ {
  prompt: 'Which move keeps the scale level and leaves bags on one side only?',
  sub: 'With ' + mx('x') + ' marbles in each bag, the scale shows ' + mx('3x + 2 = x + 10') + '.',
  why: () => whyBox(stillScale([2, 2], [0, 10], 4, mx('2 × 4 + 2') + sm('10 marbles'), mx('10') + sm('10 marbles')), [
    'Left side: ' + mx('3x + 2 − x') + ' leaves ' + mx('2x + 2') + '. Right side: ' + mx('x + 10 − x') + ' leaves 10.',
    'The same bag came off both sides, so they still balance, and now only the left side has bags.']),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage);
    // What the scale looks like after each move (4 in each bag, kept hidden).
    const after = [
      { L: [4, 2], R: [0, 10], w: [18, 10] },
      { L: [2, 2], R: [0, 10] },
      { L: [3, 2], R: [0, 10], w: [14, 10] },
      { L: [3, 0], R: [1, 8] }
    ];
    function paint(k) {
      const a = k == null ? { L: [3, 2], R: [1, 10] } : after[k];
      sc.tilt(a.w ? a.w[0] : 0, a.w ? a.w[1] : 0);
      sc.load(panLoad(110, a.L[0], a.L[1]), panLoad(450, a.R[0], a.R[1]));
      sc.bar(mx(sideText(a.L[0], a.L[1])) + sm(sideCount(a.L[0], a.L[1])), a.w ? '≠' : '=', mx(sideText(a.R[0], a.R[1])) + sm(sideCount(a.R[0], a.R[1])), !a.w);
    }
    paint(null);
    const why = [
      'The left side gained a bag and the right side lost one, so the left is now heavier. Bags can’t cross from one pan to the other.',
      '',
      'Only the right side changed. It lost a bag, so it is lighter than the left now. What must happen on the left as well?',
      'That does keep the scale level, but there are still bags on both sides. Which move clears the bags from one side?'
    ];
    const card = choiceCard(ctl, { touch(r) { paint(null); ctx.touch(r); }, submit: ctx.submit },
      ['Move the bag from the right pan to the left pan', 'Take 1 bag off each side', 'Take the bag off the right side only', 'Take 2 marbles off each side'], 1, why,
      () => 'Taking 1 bag off each side keeps the scale level: ' + mx('3x + 2 = x + 10') + ' becomes ' + mx('2x + 2 = 10') + '. That is a two-step equation, with the bags on one side only.');
    const check = card.check, won = card.won;
    card.check = () => { const r = check(); if (r !== true) paint(card.sel()); return r; };
    card.won = () => { won(); paint(1); };
    return card;
  }
},

/* 3 */ {
  bridge: true,
  prompt: 'Taking one bag off each side kept the scale level. In symbols, you <b>subtract the same number of unknowns from both sides</b>.',
  sub: mx('3x + 2 = x + 10') + ' became ' + mx('2x + 2 = 10') + ' when ' + mx('x') + ' came off both sides.',
  show(stage) { stage.append(h(stillScale([2, 2], [0, 10], 4, mx('2 × 4 + 2'), mx('10')))); }
},

/* 4 */ {
  prompt: 'Find the number in each bag. Keep going until one bag balances some marbles.',
  sub: 'The scale shows ' + mx('5x + 3 = 2x + 15') + ', where ' + mx('x') + ' is the number of marbles in each bag.',
  why: () => whyBox(stillScale([5, 3], [2, 15], 4, mx('5 × 4 + 3') + sm('23 marbles'), mx('2 × 4 + 15') + sm('23 marbles')), [
    'Take 2 bags off each side: ' + mx('3x + 3 = 15') + '. Take 3 marbles off each side: ' + mx('3x = 12') + '.',
    'Share into 3 groups: ' + mx('x = 4') + '. Check: 5 × 4 + 3 = 23 and 2 × 4 + 15 = 23.']),
  build(stage, ctl, ctx) {
    return Object.assign(makeBagSolver(stage, ctl, ctx, { lb: 5, ll: 3, rb: 2, rl: 15, ans: 4 }), {
      win: () => mx('x = 4') + '. Two bags off each side left ' + mx('3x + 3 = 15') + ', then 3 marbles off each side left ' + mx('3x = 12') + '. Check: 5 × 4 + 3 = 23 and 2 × 4 + 15 = 23.'
    });
  }
},

/* 5 */ {
  prompt: 'The real scale was ' + mx('5x + 3 = 2x + 15') + '. Leo wrote ' + mx('7x + 3 = 15') + ' for it. What went wrong?',
  sub: 'This is the scale for Leo’s equation, with 4 in each bag.',
  why: () => whyBox(stillScale([3, 3], [0, 15], 4, mx('3 × 4 + 3') + sm('15 marbles'), mx('15') + sm('15 marbles')), [
    'Moving 2 bags across adds 8 marbles to the left and takes 8 from the right: 31 against 15.',
    'Taking 2 bags off each side removes 8 from both: 3 × 4 + 3 = 15, and the scale stays level.']),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage);
    $('.scale-wrap', stage).classList.add('ub-small');
    sc.tilt(31, 15);
    sc.load(panLoad(110, 7, 3), panLoad(450, 0, 15));
    sc.bar(mx('7x + 3') + sm('7 bags, 3 marbles'), '≠', mx('15') + sm('15 marbles'), false);
    return choiceCard(ctl, ctx, [
      'Nothing. ' + mx('5x') + ' and ' + mx('2x') + ' are like terms, so they add to ' + mx('7x') + '.',
      'He moved 2 bags from the right pan to the left pan.',
      'He left out the 3 loose marbles.',
      'He should have added the marbles too: ' + mx('7x + 18') + '.'
    ], 1, [
      'Like terms add only when they are on the same side. The ' + mx('2x') + ' is on the other pan: it balances part of the left side, it does not join it.',
      '',
      'The ' + mx('+ 3') + ' is still in Leo’s equation. Look at where his 7 came from instead.',
      'Adding everything makes one big pile with nothing left to balance it. An equation needs two sides. What should happen to the 2 bags on the right?'
    ], () => 'Leo added unknowns from opposite sides, so the scale tips: 7 × 4 + 3 = 31, not 15. Take 2 bags off both sides instead: ' + mx('3x + 3 = 15') + '.');
  }
},

/* 6 */ {
  prompt: 'This scale shows ' + mx('2x + 11 = 5x + 2') + '. How many bags should come off each side so that only one side has bags?',
  why: () => whyBox(stillScale([0, 11], [3, 2], 3, mx('11') + sm('11 marbles'), mx('3 × 3 + 2') + sm('11 marbles')), [
    'Left side: ' + mx('2x + 11 − 2x') + ' leaves 11. Right side: ' + mx('5x + 2 − 2x') + ' leaves ' + mx('3x + 2') + '.',
    'Taking 5 bags off each side would need more bags than the left pan has. Removing the smaller number keeps every count positive.']),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage);
    function paint(k) {
      sc.tilt(0, 0);
      sc.load(panLoad(110, 2 - k, 11), panLoad(450, 5 - k, 2));
      sc.bar(mx(sideText(2 - k, 11)) + sm(sideCount(2 - k, 11)), '=', mx(sideText(5 - k, 2)) + sm(sideCount(5 - k, 2)), true);
    }
    paint(0);
    const card = typedCard(ctl, ctx, 'Bags off each side', 2, n => {
      if (isNaN(n)) return 'Type a whole number, using digits only.';
      if (n === 5) return 'The left pan only has 2 bags, so 5 can’t come off it. In symbols, ' + mx('2x − 5x') + ' would leave a negative number of bags.';
      if (n === 3) return '3 is how many bags would be left on the right pan afterwards. How many came off each side to leave that?';
      if (n === 7) return 'Bags on opposite pans don’t add together. Take the same number off each pan, and stop when one pan has none.';
      if (n === 1) return 'Taking 1 off each side leaves ' + mx('x + 11 = 4x + 2') + ': there are still bags on both sides. Keep going.';
      if (n === 0) return 'With no bags taken off, both sides still have bags.';
      return 'The same number has to come off each pan, and the left pan only has 2 bags. Which pan runs out first?';
    }, () => 'Take off 2, the smaller number of bags: ' + mx('11 = 3x + 2') + '. The unknowns are on the right now, and that is fine. Then ' + mx('9 = 3x') + ', so ' + mx('x = 3') + '.');
    const won = card.won;
    card.won = () => { won(); paint(2); };
    return card;
  }
},

/* 7 */ {
  bridge: true,
  prompt: 'Subtract the smaller number of unknowns from both sides and the unknown is left on one side only. This is called <b>collecting the unknowns on one side</b>.',
  sub: mx('2x + 11 = 5x + 2') + ' became ' + mx('11 = 3x + 2') + ', a two-step equation.',
  show(stage) { stage.append(h(stillScale([0, 11], [3, 2], 3, mx('11'), mx('3 × 3 + 2')))); }
},

/* 8 */ {
  prompt: 'No scale this time. Fill in each line to solve ' + mx('4x − 5 = x + 10') + '.',
  sub: 'Every step is done to both sides.',
  why: () => whyBox(sidesFig(mx('x = 5'), [
    [mx('4x − 5'), lots(4, 5).concat(['−', ['n', 5]]), 15],
    [mx('x + 10'), lots(1, 5).concat(['+', ['n', 10]]), 15]]), [
    'Subtracting ' + mx('x') + ' from both sides takes one blue tile off each row: ' + mx('3x − 5 = 10') + '.',
    'Adding 5 undoes the ' + mx('− 5') + ': ' + mx('3x = 15') + ', so ' + mx('x = 5') + '. Both sides come to 15.']),
  build(stage, ctl, ctx) {
    const wk = makeLines(stage, [['', '4x − 5', 'x + 10'], ['subtract ' + mx('x') + ' from both sides', '_x − 5', '10'],
      ['add 5 to both sides', '_x', '_'], ['divide both sides by the number of ' + mx('x') + '’s', 'x', '_']], ctx);
    return {
      check() {
        const [a, b, c, d] = wk.vals(), v = [a, b, c, d];
        const nan = v.findIndex(isNaN);
        if (nan >= 0) { wk.mark(nan, 'bad'); return 'Type whole numbers, using digits only.'; }
        if (a !== 3) {
          wk.mark(0, 'bad');
          if (a === 5) return 'You added the unknowns: ' + mx('4x + x') + '. To clear ' + mx('x') + ' from the right side you subtract it, and it comes off the left side too: ' + mx('4x − x') + '.';
          if (a === 4) return mx('x') + ' came off the right side. Take it off the left side as well, or the sides no longer balance: ' + mx('4x − x') + '.';
          return 'The left side has 4 lots of ' + mx('x') + '. Take one lot away: ' + mx('4x − x') + ' = ?';
        }
        wk.mark(0, 'good');
        if (b !== 3) {
          wk.mark(1, 'bad');
          return 'Adding 5 changes the numbers, not how many lots of ' + mx('x') + ' there are. Copy the number of ' + mx('x') + '’s down from the line above.';
        }
        wk.mark(1, 'good');
        if (c !== 15) {
          wk.mark(2, 'bad');
          if (c === 5) return 'You subtracted 5. The left side has ' + mx('− 5') + ', so add 5 to both sides: 10 + 5.';
          if (c === 10) return 'Add 5 to the right side too, or the sides no longer balance: 10 + 5.';
          return 'Add 5 to both sides. On the right: 10 + 5 = ?';
        }
        wk.mark(2, 'good');
        if (d === 5) return true;
        wk.mark(3, 'bad');
        if (d === 45) return 'To undo × 3, divide by 3. ' + mx('3x') + ' means 3 × ' + mx('x') + ', so ' + mx('x') + ' is 15 ÷ 3.';
        if (d === 12) return mx('3x') + ' means 3 × ' + mx('x') + ', not 3 + ' + mx('x') + '. Divide 15 by 3 instead of subtracting 3.';
        if (d === 15) return '15 is still ' + mx('3x') + ', all three together. Divide both sides by 3.';
        return 'Divide both sides by 3: 15 ÷ 3 = ?';
      },
      win: () => mx('3x − 5 = 10') + ', then ' + mx('3x = 15') + ', then ' + mx('x = 5') + '. Subtracting ' + mx('x') + ' from both sides is taking a bag off each pan. Check: 4 × 5 − 5 = 15 and 5 + 10 = 15.',
      won() { [0, 1, 2, 3].forEach(k => wk.mark(k, 'good')); wk.lock(); },
      solve() { wk.set(0, 3); wk.set(1, 3); wk.set(2, 15); wk.set(3, 5); }
    };
  }
},

/* 9 */ {
  prompt: 'In ' + mx('2x + 9 = 21 − x') + ', the right side has ' + mx('x') + ' taken away. Which move clears the ' + mx('x') + ' from the right side and keeps the equation balanced?',
  why: () => whyBox(workLines([[mx('2x + 9'), mx('21 − x')], [mx('2x + 9 + x'), mx('21 − x + x')], [mx('3x + 9'), '21', true]]), [
    'The right side is 21 with ' + mx('x') + ' taken away. Adding ' + mx('x') + ' puts it back: ' + mx('21 − x + x') + ' is 21.',
    'The left side has to gain ' + mx('x') + ' as well: ' + mx('2x + 9 + x') + ' is ' + mx('3x + 9') + '.']),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="eqbig">' + mx('2x + 9 = 21 − x') + '</div>'));
    const card = choiceCard(ctl, ctx, [
      'Subtract ' + mx('x') + ' from both sides',
      'Add ' + mx('x') + ' to the right side only',
      'Add ' + mx('x') + ' to both sides',
      'Take ' + mx('x') + ' from the ' + mx('2x') + ' to get ' + mx('x + 9 = 21')
    ], 2, [
      'On the right, ' + mx('21 − x − x') + ' is ' + mx('21 − 2x') + ': even more is being taken away. Which operation undoes ' + mx('− x') + '?',
      'That clears the ' + mx('x') + ' on the right, but the left side has not changed, so the two sides are no longer equal.',
      '',
      'That treats the ' + mx('− x') + ' as if it were on the left side. The two ' + mx('x') + ' terms are on opposite sides of the equals sign, so they can’t be combined like that.'
    ], () => 'Adding ' + mx('x') + ' to both sides undoes the ' + mx('− x') + ': the right side becomes 21 and the left side becomes ' + mx('3x + 9') + '. The unknown is now on one side only.');
    const won = card.won;
    card.won = () => {
      won();
      stage.replaceChildren(h(workLines([[mx('2x + 9'), mx('21 − x')], [mx('2x + 9 + x'), mx('21 − x + x')], [mx('3x + 9'), '21']])));
    };
    card.recap = () => mx('2x + 9 = 21 − x') + ': add ' + mx('x') + ' to both sides to get ' + mx('3x + 9 = 21') + '.';
    return card;
  },
  then: {
    prompt: 'Now finish it. What is ' + mx('x') + '?',
    why: () => whyBox(sidesFig(mx('x = 4'), [
      [mx('2x + 9'), lots(2, 4).concat(['+', ['n', 9]]), 17],
      [mx('21 − x'), [['n', 21], '−', ['v', 4]], 17]]), [
      mx('3x + 9 = 21') + ': subtract 9 from both sides, ' + mx('3x = 12') + ', then divide by 3, ' + mx('x = 4') + '.',
      'Check in the first equation: 2 × 4 + 9 = 17 and 21 − 4 = 17.']),
    build(stage, ctl, ctx) {
      return typedCard(ctl, ctx, mx('x ='), 4, x => {
        if (isNaN(x)) return 'Type a whole number using digits. If you got a decimal, subtract 9 from both sides before you divide.';
        if (x === 12) return mx('3x = 12') + ' is right so far, but 12 is all 3 lots of ' + mx('x') + ' together. Divide both sides by 3.';
        if (x === 6) return 'That solves ' + mx('2x + 9 = 21') + '. Adding ' + mx('x') + ' to both sides made the left side ' + mx('3x + 9') + '.';
        if (x === 10 || x === 30) return 'You added 9. To undo ' + mx('+ 9') + ', subtract 9 from both sides.';
        if (x === 9) return mx('3x') + ' means 3 × ' + mx('x') + ', not 3 + ' + mx('x') + '. Divide by 3 instead of subtracting 3.';
        return 'Test ' + mx('x = ' + x) + ' in ' + mx('3x + 9 = 21') + ': 3 × ' + x + ' + 9 = ' + (3 * x + 9) + ', not 21.';
      }, () => mx('3x = 12') + ', so ' + mx('x = 4') + '. Check in the first equation: 2 × 4 + 9 = 17 and 21 − 4 = 17.');
    }
  }
},

/* 10 */ {
  prompt: 'Solve ' + mx('6x − 4 = 2x + 8') + '. What is ' + mx('x') + '?',
  sub: 'Write your steps on paper. Type only the answer.',
  why: () => whyBox(workLines([[mx('6x − 4'), mx('2x + 8')], [mx('4x − 4'), '8'], [mx('4x'), '12'], [mx('x'), '3', true]]), [
    'Subtract ' + mx('2x') + ' from both sides, the smaller number of unknowns: ' + mx('4x − 4 = 8') + '.',
    'Add 4 to both sides: ' + mx('4x = 12') + '. Divide both sides by 4: ' + mx('x = 3') + '.']),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="eqbig">' + mx('6x − 4 = 2x + 8') + '</div>'));
    const card = typedCard(ctl, ctx, mx('x ='), 3, x => {
      if (isNaN(x)) return 'Type a whole number using digits. If you got a decimal, check whether you added ' + mx('6x') + ' and ' + mx('2x') + '. They are on opposite sides, so subtract ' + mx('2x') + ' from both sides.';
      if (x === 1) return 'After subtracting ' + mx('2x') + ' you have ' + mx('4x − 4 = 8') + '. To undo ' + mx('− 4') + ', add 4 to both sides. You subtracted it.';
      if (x === 12) return mx('4x = 12') + ' is right so far. 12 is all 4 lots of ' + mx('x') + ', so divide both sides by 4.';
      if (x === 2) return 'That solves ' + mx('6x − 4 = 8') + '. The ' + mx('2x') + ' on the right can’t just disappear: subtract ' + mx('2x') + ' from both sides.';
      return 'Test ' + mx('x = ' + x) + ': the left side is 6 × ' + x + ' − 4 = ' + signed(6 * x - 4) + ', but the right side is 2 × ' + x + ' + 8 = ' + (2 * x + 8) + '.';
    }, () => 'Subtract ' + mx('2x') + ' from both sides: ' + mx('4x − 4 = 8') + '. Add 4 to both sides: ' + mx('4x = 12') + '. Divide by 4: ' + mx('x = 3') + '.');
    card.recap = () => mx('6x − 4 = 2x + 8') + ': subtract ' + mx('2x') + ', add 4, divide by 4, so ' + mx('x = 3') + '.';
    return card;
  },
  then: {
    prompt: 'Check ' + mx('x = 3') + '. Substitute it into each side. What does each side come to?',
    reset: false,
    why: () => whyBox(sidesFig(mx('x = 3'), [
      [mx('6x − 4'), lots(6, 3).concat(['−', ['n', 4]]), 14],
      [mx('2x + 8'), lots(2, 3).concat(['+', ['n', 8]]), 14]]), [
      'Left side: 6 × 3 − 4 = 18 − 4 = 14. Right side: 2 × 3 + 8 = 6 + 8 = 14.',
      'Both sides come to the same number, so 3 is the solution.']),
    build(stage, ctl, ctx) {
      const wk = makeLines(stage, [['left side', '6 × 3 − 4', '_'], ['right side', '2 × 3 + 8', '_']], ctx);
      return {
        check() {
          const [a, b] = wk.vals();
          if (isNaN(a) || isNaN(b)) { wk.mark(isNaN(a) ? 0 : 1, 'bad'); return 'Type whole numbers, using digits only.'; }
          if (a !== 14) {
            wk.mark(0, 'bad');
            if (a === 18) return '18 is 6 × 3. The left side is ' + mx('6x − 4') + ', so take 4 away as well.';
            if (a === 22) return 'The left side takes 4 away. You added it.';
            if (a === 59) return mx('6x') + ' means 6 × ' + mx('x') + ', not the digits 6 and 3 side by side.';
            if (a === 5) return mx('6x') + ' means 6 × ' + mx('x') + ', not 6 + ' + mx('x') + '. Work out 6 × 3 first.';
            return 'Multiply first, then subtract: 6 × 3 − 4 = ?';
          }
          wk.mark(0, 'good');
          if (b === 14) return true;
          wk.mark(1, 'bad');
          if (b === 6) return '6 is 2 × 3. The right side is ' + mx('2x + 8') + ', so add the 8 as well.';
          if (b === 31) return mx('2x') + ' means 2 × ' + mx('x') + ', not the digits 2 and 3 side by side.';
          if (b === 13) return mx('2x') + ' means 2 × ' + mx('x') + ', not 2 + ' + mx('x') + '. Work out 2 × 3 first.';
          return 'Multiply first, then add: 2 × 3 + 8 = ?';
        },
        win: () => 'Both sides come to 14 when ' + mx('x = 3') + ', so the solution is right. With the unknown on both sides, substitute into both sides: they have to give the same number.',
        won() { wk.mark(0, 'good'); wk.mark(1, 'good'); wk.lock(); },
        solve() { wk.set(0, 14); wk.set(1, 14); }
      };
    }
  }
},

/* 11 */ {
  prompt: 'Two rules, one table. Tap the column where ' + mx('5x + 3') + ' and ' + mx('2x + 15') + ' are equal.',
  sub: 'That value of ' + mx('x') + ' is the solution of ' + mx('5x + 3 = 2x + 15') + '.',
  why: () => whyBox(sidesFig(mx('x = 4'), [
    [mx('5x + 3'), lots(5, 4).concat(['+', ['n', 3]]), 23],
    [mx('2x + 15'), lots(2, 4).concat(['+', ['n', 15]]), 23]]), [
    'At ' + mx('x = 0') + ' the rules are 12 apart. Each step adds 5 to the top row but only 2 to the bottom row, so the gap closes by 3.',
    '12 ÷ 3 = 4 steps, so they meet at ' + mx('x = 4') + ', where both give 23.']),
  build(stage, ctl, ctx) {
    const xs = [0, 1, 2, 3, 4, 5], top = x => 5 * x + 3, bot = x => 2 * x + 15;
    const tab = h('<div class="ub-tab" role="group" aria-label="Table of values"><div class="ub-lc"><span>' + mx('x') + '</span>' +
      '<span><span class="m"><i class="v2">y</i> = 5<i class="v">x</i> + 3</span></span><span><span class="m"><i class="v2">y</i> = 2<i class="v">x</i> + 15</span></span></div></div>');
    let pick = -1, locked = false;
    const cols = xs.map(x => {
      const b = h('<button type="button" class="ub-col" aria-pressed="false" aria-label="x = ' + x + ': ' + top(x) + ' and ' + bot(x) + '"><span>' + x + '</span><span>' + top(x) + '</span><span>' + bot(x) + '</span></button>');
      b.onclick = () => { if (locked) return; pick = x; paint(); ctx.touch(true); };
      tab.append(b);
      return b;
    });
    function paint() { cols.forEach((b, i) => { b.setAttribute('aria-pressed', i === pick); b.classList.remove('bad', 'good'); }); }
    stage.append(tab);
    return {
      check() {
        if (pick === 4) return true;
        cols[pick].classList.add('bad');
        const a = top(pick), b = bot(pick);
        return 'At ' + mx('x = ' + pick) + ' the rules give ' + a + ' and ' + b + ', which are ' + Math.abs(a - b) + ' apart. ' +
          (pick < 4 ? 'The top row is catching up by 3 each step. Keep going until the two numbers match.' : 'The top row has gone past the bottom row. Look back for the column where they match.');
      },
      win: () => 'At ' + mx('x = 4') + ' both rules give 23, so ' + mx('x = 4') + ' solves ' + mx('5x + 3 = 2x + 15') + '. It is the scale from earlier: 4 in each bag and 23 on each side.',
      won() { locked = true; cols.forEach(b => { b.disabled = true; }); cols[4].classList.add('good'); },
      solve() { pick = 4; paint(); }
    };
  }
},

/* 12 */ {
  prompt: 'Three students solve ' + mx('7x − 2 = 3x + 10') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(sidesFig(mx('x = 3'), [
    [mx('7x − 2'), lots(7, 3).concat(['−', ['n', 2]]), 19],
    [mx('3x + 10'), lots(3, 3).concat(['+', ['n', 10]]), 19]]), [
    'Substitution settles it. Priya’s 3 gives 19 on both sides. Tom’s 2 gives 12 and 16. Leo’s 0.8 gives 3.6 and 12.4.',
    'Take 3 blue tiles off each row and ' + mx('4x − 2 = 10') + ' is left. Add 2 to both sides: ' + mx('4x = 12') + ', so ' + mx('x = 3') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Tom', say: '“Subtract ' + mx('3x') + ' from both sides: ' + mx('4x − 2 = 10') + '. Take 2 off the 10: ' + mx('4x = 8') + ', so ' + mx('x = 2') + '.”', agree: false,
        hint: 'Tom: substitute his answer into both sides. Do they match?', why: 'Tom changed the right side only, and undoing ' + mx('− 2') + ' needs + 2 on both sides. Test: 7 × 2 − 2 = 12 but 3 × 2 + 10 = 16.' },
      { who: 'Priya', say: '“Subtract ' + mx('3x') + ' from both sides: ' + mx('4x − 2 = 10') + '. Add 2 to both sides: ' + mx('4x = 12') + ', so ' + mx('x = 3') + '.”', agree: true,
        hint: 'Priya: did she do the same thing to both sides each time?', why: 'Check: 7 × 3 − 2 = 19 and 3 × 3 + 10 = 19.' },
      { who: 'Leo', say: '“' + mx('7x') + ' and ' + mx('3x') + ' make ' + mx('10x') + ', and 10 − 2 is 8. So ' + mx('10x = 8') + ' and ' + mx('x = 0.8') + '.”', agree: false,
        hint: 'Leo: are ' + mx('7x') + ' and ' + mx('3x') + ' on the same side of the equals sign?', why: 'Leo added terms from opposite sides. Test: 7 × 0.8 − 2 = 3.6 but 3 × 0.8 + 10 = 12.4.' }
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
    const explain = (i, cls) => { rows[i].row.classList.add(cls); if (!$('.why', rows[i].row)) rows[i].row.append(h('<p class="why">' + claims[i].why + '</p>')); };
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        return (wrong.length === 1 ? '1 choice needs another look. ' : wrong.length + ' choices need another look. ') + wrong.map(i => claims[i].hint).join(' ');
      },
      win: () => 'Priya has it: ' + mx('x = 3') + ' makes both sides 19. Tom changed one side only, and Leo added unknowns from opposite sides. Whatever you do, do it to both sides.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good'); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
},

/* 13 */ {
  prompt: 'Gym A costs $20 to join plus $8 a visit. Gym B has no joining fee and costs $12 a visit. After how many visits have they cost the same?',
  sub: 'If ' + mx('v') + ' is the number of visits, then ' + mx('20 + 8v = 12v') + '.',
  why: () => whyBox(gymFig(5, false), [
    'Subtract ' + mx('8v') + ' from both sides: ' + mx('20 = 4v') + '. Divide both sides by 4: ' + mx('v = 5') + '.',
    'Each visit costs $4 more at Gym B. Those $4 extras add up to the $20 joining fee after 20 ÷ 4 = 5 visits.']),
  build(stage, ctl, ctx) {
    stage.append(h(sidesFig('', [
      ['Gym A', [['n', '$20'], '+', ['n', '$8'], '× ' + mx('v') + ' visits'], null],
      ['Gym B', [['n', '$12'], '× ' + mx('v') + ' visits'], null]])));
    const card = typedCard(ctl, ctx, 'Number of visits, ' + mx('v ='), 5, x => {
      if (isNaN(x)) return 'Type a whole number of visits, using digits only.';
      if (x === 60) return '$60 is what each gym has cost when they match. The question asks for the number of visits.';
      if (x === 20) return mx('20 = 4v') + ' is right so far, but 20 is all 4 lots of ' + mx('v') + ' together. Divide both sides by 4.';
      if (x === 4) return '4 is how many dollars more Gym B costs per visit. How many visits until those $4 extras add up to the $20 joining fee?';
      const A = 20 + 8 * x, B = 12 * x;
      const test = 'After ' + plural(x, 'visit') + ' Gym A has cost 20 + 8 × ' + x + ' = $' + A + ' and Gym B has cost 12 × ' + x + ' = $' + B + '. ';
      if (x === 1) return 'It looks like you added ' + mx('8v') + ' and ' + mx('12v') + '. They are on opposite sides, so subtract ' + mx('8v') + ' from both sides instead. ' + test;
      return test + (A > B ? 'Gym B is still catching up.' : 'Gym B has gone past Gym A.');
    }, () => 'Subtract ' + mx('8v') + ' from both sides: ' + mx('20 = 4v') + ', so ' + mx('v = 5') + '. The unknown ended up on the right side, which is fine.');
    card.recap = () => 'Gym A is $20 plus $8 a visit. Gym B is $12 a visit. ' + mx('20 + 8v = 12v') + ', so ' + mx('v = 5') + ' visits.';
    return card;
  },
  then: {
    prompt: 'Check it. How many dollars has each gym cost after 5 visits?',
    why: () => whyBox(gymFig(5, true), [
      'Gym A: 20 + 8 × 5 = 20 + 40 = $60. Gym B: 12 × 5 = $60.',
      'Both sides of ' + mx('20 + 8v = 12v') + ' come to 60 when ' + mx('v = 5') + ', so 5 visits is right.']),
    build(stage, ctl, ctx) {
      stage.replaceChildren(h(gymFig(5, false)));
      return typedCard(ctl, ctx, 'Each gym has cost $', 60, x => {
        if (isNaN(x)) return 'Type a whole number of dollars, using digits only.';
        if (x === 40) return '$40 is 5 visits at $8. Gym A also charged $20 to join.';
        if (x === 28) return '$28 is Gym A after 1 visit. Count all 5 visits.';
        if (x === 140) return 'The $20 joining fee is paid once, not on every visit.';
        if (x === 100) return 'Only the $8 is paid on each visit. The $20 is paid once.';
        if (x === 5) return '5 is the number of visits. Work out what 5 visits cost at each gym.';
        return 'Work out both: 20 + 8 × 5 for Gym A and 12 × 5 for Gym B. They should match.';
      }, () => 'Gym A: 20 + 8 × 5 = $60. Gym B: 12 × 5 = $60. Both sides match, so 5 visits is right. After that, Gym A is the cheaper one.');
    }
  }
},

/* 14 */ {
  prompt: 'Mia starts ' + mx('5x + 3 = 2x + 15') + ' by subtracting ' + mx('2x') + ' from both sides. Which student best explains why that step is allowed?',
  why: () => whyBox(stillScale([3, 3], [0, 15], 4, mx('3 × 4 + 3') + sm('15 marbles'), mx('15') + sm('15 marbles')), [
    'Two bags came off each pan: ' + mx('5x + 3 − 2x') + ' leaves ' + mx('3x + 3') + ', and ' + mx('2x + 15 − 2x') + ' leaves 15.',
    'Equal amounts off equal sides leave equal sides. Then ' + mx('3x = 12') + ' and ' + mx('x = 4') + '.']),
  build(stage, ctl, ctx) {
    stage.append(h(workLines([[mx('5x + 3'), mx('2x + 15')], [mx('3x + 3'), '15']])));
    return choiceCard(ctl, ctx, [
      '<b>Ben:</b> “The ' + mx('2x') + ' crosses the equals sign and joins the ' + mx('5x') + '.”',
      '<b>Cai:</b> “Subtracting only changes the right side, where the ' + mx('2x') + ' is.”',
      '<b>Ava:</b> “The same amount comes off both sides, so they stay equal, like taking 2 bags off each pan.”',
      '<b>Dee:</b> “The ' + mx('x') + ' terms always have to end up on the left.”'
    ], 2, [
      'If the ' + mx('2x') + ' joined the ' + mx('5x') + ', the left side would be ' + mx('7x') + '. Mia’s next line has ' + mx('3x') + '. Nothing crossed over.',
      'The left side changed as well: ' + mx('5x') + ' became ' + mx('3x') + '. If only the right side changed, the two sides would stop being equal.',
      '',
      'Unknowns can end up on either side: ' + mx('11 = 3x + 2') + ' worked earlier. Where they end up is not what makes the step allowed.'
    ], () => 'Ava has the standard idea: do the same thing to both sides and the equation stays true. Subtract the smaller number of unknowns from both sides, solve the two-step equation that is left, then check in both sides.');
  }
}
];

const SECTIONS = [[0, 'Bags on both sides'], [3, 'Take off the smaller'], [7, 'Symbols'], [10, 'Tables and stories'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Take the same unknowns off both sides.';
  subEl.hidden = false; subEl.innerHTML = 'Solving ' + mx('5x + 3 = 2x + 15') + ' starts by clearing the unknown from one side. Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const bag = svgBag({}), mb = SVG_MARBLE.replace('<svg', '<svg class="sm"');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + bag + bag + '</span><span>Subtract the same number of unknowns from both sides: ' + mx('5x + 3 = 2x + 15') + ' becomes ' + mx('3x + 3 = 15') + '.</span></li>' +
    '<li><span class="art"><span class="tile op still">−</span></span><span>Subtract the smaller number of unknowns, so none go negative. If a side has ' + mx('− x') + ', add ' + mx('x') + ' to both sides.</span></li>' +
    '<li><span class="art"><span class="tile op still">≠</span></span><span>Unknowns on opposite sides never add together: ' + mx('5x') + ' and ' + mx('2x') + ' do not make ' + mx('7x') + ' here.</span></li>' +
    '<li><span class="art">' + svgBag({ inside: 4 }) + mb + '</span><span>Check in both sides: 5 × 4 + 3 = 23 and 2 × 4 + 15 = 23, so ' + mx('x = 4') + ' is right.</span></li></ul>'));
}
