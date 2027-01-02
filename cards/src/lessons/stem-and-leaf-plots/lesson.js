// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['stem-and-leaf plot', 'median', 'mode', 'range'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const asc = a => a.slice().sort((x, y) => x - y);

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
    wrap, sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// One typed number, 0 or more. A decimal is read as a number, so 4.5 gets its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, pre, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="sl-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="sl-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/^\$\s*/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    filled: () => inp.value.trim() !== '',
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sl-wy"><div class="sl-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sl-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// Agree or disagree with each student. claims: [{ who, say, agree, hint, why }]
function makeClaims(host, claims, ctx) {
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
  host.append(list);
  return {
    wrong: () => claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0),
    hint: i => explain(i, 'bad', claims[i].hint),
    lock() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
    solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
  };
}

/* ---------- stem-and-leaf plots ---------- */
// The rows of an ordered plot: for each stem, the last digits of the values on it, smallest first.
// Values are whole numbers; the stem of a value is the value without its last digit (157 is 15 | 7).
// For a plot with a decimal key, give the values without the decimal point (4.2 s as 42) and say so in the key.
const rowsOf = (values, stems) => stems.map(s => asc(values.filter(v => Math.floor(v / 10) === s)).map(v => v % 10));
// The name of one leaf for hi: the k-th leaf (from 0) that stands for value v on the right ('r') or left ('l') side.
const leafKey = (stems, rows, v, side, k) => { const si = stems.indexOf(Math.floor(v / 10)); return (side || 'r') + si + '-' + (rows[si].indexOf(v % 10) + (k || 0)); };
const slLeaf = lf => lf !== null && typeof lf === 'object' ? lf : { d: lf };
const slKey = (pair, means) => 'Key: <span class="sl-kk">' + pair + '</span> means ' + means;

// stemHtml(o, live): the plot and its key as an HTML string. stemPic and makeStem both draw with it.
// o: { stems: [14, 15, 16],
//      rows: for each stem, its leaves in the order they are written (use rowsOf for an ordered plot). A leaf is a
//            digit, or { d: digit, cls: 'b' } for a leaf the student added (blue),
//      left, names: a second group for a back-to-back plot. left has the same shape as rows, smallest first; it is
//            drawn on the left of the stems in purple with its leaves reading outwards from the stem.
//            names: [left name, right name] are printed over the two sides,
//      key: the key under the plot, as HTML (slKey('15 | 7', '157 cm'); a decimal key is slKey('2 | 3', '2.3 s')),
//      hi: { 'r1-3': 'ring' | 'good' | 'bad' | 'sel' } marks one leaf: side, row and place counted from 0 in the
//            order of rows or left (leafKey gives the name for a value),
//      rowHi: { 1: 'sel' | 'good' | 'bad' } shades a whole row,
//      ghost: a row that ends with a blue ? (the leaf still to write), room: the fewest leaf places to leave room
//            for on the right, say: a description for a screen reader }
// A leaf is 1.9 units wide and its place 2.05: 28.5 px and 30.75 px on a 390 px phone, where a unit is 15 px.
function stemHtml(o, live) {
  live = live || {};
  const two = !!o.left, hi = o.hi || {}, rowHi = o.rowHi || {}, names = o.names || [];
  const ghost = typeof o.ghost === 'number' ? o.ghost : -1;
  const nR = Math.max(o.room || 1, ...o.rows.map((r, i) => r.length + (i === ghost ? 1 : 0)));
  const nL = two ? Math.max(1, ...o.left.map(r => r.length)) : 0;
  const w = n => 'calc(' + (n * 2.05 + 0.55).toFixed(2) + ' * var(--sl-u))';
  const digits = r => r.length ? r.map(l => slLeaf(l).d).join(', ') : 'no leaves';
  const say = o.say || (two ? 'A back-to-back stem-and-leaf plot. ' : 'A stem-and-leaf plot. ') + o.stems.map((st, i) =>
    'Stem ' + st + ': ' + (two ? (names[0] || 'left') + ' ' + digits(o.left[i]) + '; ' + (names[1] || 'right') + ' ' : '') + digits(o.rows[i])).join('. ') + '.';
  const leaf = (side, si, li, lf) => {
    const L = slLeaf(lf), mark = hi[side + si + '-' + li];
    const cls = 'sl-leaf' + (side === 'l' ? ' v' : '') + (L.cls ? ' ' + L.cls : '') + (mark ? ' ' + mark : '');
    if (live.leaf && live.leaf(side, si, li, L)) return '<button type="button" class="' + cls + '" data-s="' + si + '" data-l="' + li + '" aria-pressed="' + (mark === 'sel') + '" aria-label="Leaf ' + L.d + ' on stem ' + o.stems[si] + ', place ' + (li + 1) + '">' + L.d + '</button>';
    return '<span class="' + cls + '">' + L.d + '</span>';
  };
  let s = '<div class="sl-plot' + (two ? ' two' : '') + '" style="--sl-r:' + w(nR) + (two ? ';--sl-l:' + w(nL) : '') + '" role="' + (live.stem || live.leaf ? 'group' : 'img') + '" aria-label="' + say + '">';
  if (two && names.length) s += '<div class="sl-row sl-head" aria-hidden="true"><span class="sl-nm l">' + names[0] + '</span><span></span><span class="sl-nm">' + names[1] + '</span></div>';
  o.stems.forEach((st, si) => {
    const left = two ? '<span class="sl-lv l">' + o.left[si].map((lf, li) => leaf('l', si, li, lf)).reverse().join('') + '</span>' : '';
    const right = o.rows[si].map((lf, li) => leaf('r', si, li, lf)).join('') + (si === ghost ? '<span class="sl-leaf q">?</span>' : '');
    const stem = live.stem ? '<button type="button" class="sl-stem" data-sb="' + si + '" aria-pressed="' + (rowHi[si] === 'sel') + '" aria-label="Stem ' + st + '"><span>' + st + '</span></button>'
                           : '<span class="sl-stem"><span>' + st + '</span></span>';
    s += '<div class="sl-row' + (live.stem ? ' tap' : '') + (rowHi[si] ? ' ' + rowHi[si] : '') + '" data-s="' + si + '">' + left + stem + '<span class="sl-lv">' + right + '</span></div>';
  });
  return s + '</div>' + (o.key ? '<p class="sl-key">' + o.key + '</p>' : '');
}

// stemPic(o): a still stem-and-leaf plot, as HTML (for a Why? panel or a bridge). o is as for stemHtml, with
// cap: a line under the key.
const stemPic = o => '<div class="sl-sp">' + stemHtml(o) + (o.cap ? '<p class="sl-cap">' + o.cap + '</p>' : '') + '</div>';

// makeStem(host, o, ctx): a stem-and-leaf plot on the card, with its stems given and its key under it.
// o is as for stemHtml, with:
//   tray: [values] waiting above the plot. The student taps a value and then the stem it belongs to (the whole row
//         takes the tap), and its leaf, the value's last digit, is added to the end of that row in blue. Tapping a
//         blue leaf takes it off again. A leaf can be put on any row: the card's check says which are wrong.
//   pick: true: the rows can be tapped to choose one. With ghost: true the chosen row ends with a blue ?.
//   ready(api): returns true when there is something to check. cap: a line under the key.
// With none of these it is a still plot that can be marked later.
// Returns { placed(): [{ v, at: the stem it is on, or null }], picked(): the chosen stem or null, pickRow(stem),
//           leaves(stem): the digits on a row as they stand, add(stem, digit, cls): write one more leaf,
//           solvePlace(): put every tray value on its own stem, placing(on),
//           sorting(stem | null): the leaves on that row can be swapped (tap two), moved(): true once two have been,
//           sortNow(stem): put that row in order, setReady(f), keyOf(i): the hi name of tray value i's leaf,
//           mark({ hi, rowHi }), show(more): redraw with more options, lock() }.
function makeStem(host, o, ctx) {
  const rows = o.rows.map(r => r.map(l => Object.assign({}, slLeaf(l))));
  const tray = (o.tray || []).map(v => ({ v, at: null }));
  let place = tray.length > 0, sortRow = -1, selVal = -1, selLeaf = -1, picked = -1, moved = false, locked = false;
  let hi = {}, rowHi = {}, extra = {}, ready = o.ready || null, note = '';
  const room = Math.max(o.room || 1, Math.max(...rows.map(r => r.length)) + tray.length + (o.ghost ? 1 : 0));
  const wrap = h('<div class="sl-sp"></div>');
  const trayEl = h('<div class="sl-tray" role="group" aria-label="Values to put on the plot"></div>');
  const body = h('<div class="sl-body"></div>');
  const cap = h('<p class="sl-cap" aria-live="polite"></p>');
  wrap.append(trayEl, body, cap);
  host.append(wrap);
  function draw(focus) {
    trayEl.hidden = !place;
    trayEl.replaceChildren(...tray.map((t, i) => {
      const b = h('<button type="button" class="sl-val' + (i === selVal ? ' sel' : '') + (t.at !== null ? ' gone' : '') + '" data-t="' + i + '" aria-pressed="' + (i === selVal) + '">' + t.v + '</button>');
      b.disabled = locked || t.at !== null;
      b.onclick = () => { selVal = selVal === i ? -1 : i; note = ''; hi = {}; rowHi = {}; draw('[data-t="' + i + '"]'); };
      return b;
    }));
    const rh = Object.assign({}, rowHi), lh = Object.assign({}, hi);
    if (o.pick && picked >= 0 && !rh[picked]) rh[picked] = 'sel';
    if (sortRow >= 0 && selLeaf >= 0) lh['r' + sortRow + '-' + selLeaf] = 'sel';
    body.innerHTML = stemHtml(Object.assign({}, o, extra, { rows, hi: lh, rowHi: rh, room, ghost: o.ghost && !extra.noGhost && picked >= 0 ? picked : -1 }), {
      stem: !locked && (place || !!o.pick),
      leaf: (side, si, li, L) => !locked && side === 'r' && ((place && L.t !== undefined) || si === sortRow)
    });
    cap.innerHTML = [o.cap, note, place && !locked ? 'Tap a blue leaf to take it off again.' : '', sortRow >= 0 && !locked ? 'Tap two leaves to swap them.' : ''].filter(Boolean).join(' ');
    cap.hidden = !cap.innerHTML;
    if (focus) { const el = $(focus, wrap); if (el && !el.disabled) el.focus({ preventScroll: true }); }
  }
  function changed(focus) { hi = {}; rowHi = {}; note = ''; draw(focus); if (ready && ctx) ctx.touch(ready(api)); }
  function tapRow(si) {
    if (place) {
      if (selVal < 0) { note = tray.some(t => t.at === null) ? 'Tap a value first, then its row.' : ''; draw(); return; }
      rows[si].push({ d: tray[selVal].v % 10, cls: 'b', t: selVal });
      tray[selVal].at = si; selVal = -1;
      const next = tray.findIndex(t => t.at === null);
      changed(next < 0 ? '[data-sb="' + si + '"]' : '[data-t="' + next + '"]');
    } else if (o.pick) { picked = si; changed('[data-sb="' + si + '"]'); }
  }
  function tapLeaf(si, li) {
    const L = rows[si][li];
    if (place && L.t !== undefined) { tray[L.t].at = null; rows[si].splice(li, 1); changed('[data-t="' + L.t + '"]'); return; }
    if (si !== sortRow) return;
    const me = '[data-s="' + si + '"][data-l="' + li + '"]';
    if (selLeaf < 0) { selLeaf = li; hi = {}; rowHi = {}; draw(me); return; }
    if (selLeaf === li) { selLeaf = -1; draw(me); return; }
    const t = rows[si][selLeaf]; rows[si][selLeaf] = rows[si][li]; rows[si][li] = t;
    selLeaf = -1; moved = true;
    changed(me);
  }
  body.addEventListener('click', e => {
    if (locked) return;
    const lb = e.target.closest('button.sl-leaf');
    if (lb) { tapLeaf(+lb.dataset.s, +lb.dataset.l); return; }
    const row = e.target.closest('.sl-row.tap');
    if (row) tapRow(+row.dataset.s);
  });
  const ix = st => o.stems.indexOf(st);
  const api = {
    placed: () => tray.map(t => ({ v: t.v, at: t.at === null ? null : o.stems[t.at] })),
    picked: () => picked < 0 ? null : o.stems[picked],
    pickRow(st) { picked = ix(st); changed(); },
    leaves: st => rows[ix(st)].map(l => l.d),
    add(st, d, cls) { rows[ix(st)].push({ d, cls: cls || '' }); draw(); },
    solvePlace() {
      rows.forEach((r, i) => { rows[i] = r.filter(l => l.t === undefined); });
      tray.forEach((t, i) => { t.at = ix(Math.floor(t.v / 10)); rows[t.at].push({ d: t.v % 10, cls: 'b', t: i }); });
      selVal = -1; changed();
    },
    placing(on) { place = on; selVal = -1; draw(); },
    sorting(st) { sortRow = st === null ? -1 : ix(st); selLeaf = -1; moved = false; draw(); },
    moved: () => moved,
    sortNow(st) { rows[ix(st)].sort((a, b) => a.d - b.d); selLeaf = -1; moved = true; changed(); },
    setReady(f) { ready = f; },
    keyOf(i) { const si = tray[i].at; return 'r' + si + '-' + rows[si].findIndex(l => l.t === i); },
    mark(m) { hi = (m && m.hi) || {}; rowHi = (m && m.rowHi) || {}; draw(); },
    show(m) { extra = Object.assign({}, extra, m); draw(); },
    lock() { locked = true; selVal = -1; selLeaf = -1; draw(); }
  };
  draw();
  return api;
}
// The first leaf that is smaller than the leaf before it, as [before, leaf], for feedback on a row not yet in order.
const firstDrop = a => { const i = a.findIndex((v, j) => j && a[j - 1] > v); return i < 0 ? null : [a[i - 1], a[i]]; };

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const S3 = [14, 15, 16];                                                              // the stems for heights in cm
const D1 = [146, 148, 149, 151, 153, 154, 157, 158, 160, 162, 165];                   // card 1, before 159 is added
const D2 = [142, 145, 147, 147, 150, 153, 154, 156, 158, 159, 161, 164];
const PRE3 = [156, 141, 163, 152], TRAY3 = [148, 159, 167, 151, 154];                 // card 3: on the plot, and to place
const D5 = [143, 149, 150, 152, 152, 155, 156, 158, 161, 164];
const D6 = [143, 146, 147, 151, 153, 155, 155, 158, 160, 162, 169];
const D7 = [145, 148, 150, 152, 154, 156, 158, 159, 161, 163, 165, 166, 168];
const D8 = [146, 146, 149, 152, 152, 152, 156, 157, 160, 164, 166, 168, 168];
const S10 = [3, 4, 5], D10 = [36, 38, 39, 40, 42, 42, 45, 47, 51, 54];                // 20 m sprint times, in tenths of a second
const S11 = [2, 3, 4];                                                                // quiz marks out of 50
const A11 = [21, 24, 26, 28, 30, 31, 37, 38, 39, 41, 49], B11 = [25, 29, 31, 34, 36, 38, 42, 44, 46];
const S13 = [13, 14, 15, 16], R13 = [[8, 9], [2, 5, 7, 7], [0, 6, 3, 8, 9], [1, 4]];  // card 13: the 15 row is out of order
const S14 = [14, 15, 16, 17], D14 = [143, 147, 160, 162, 165, 168, 171, 174];

const more = (a, b) => Object.assign({}, a, b);
const plot = (values, stems, key) => ({ stems, rows: rowsOf(values, stems), key });
const P1 = plot(D1, S3, slKey('15 | 7', '157 cm'));
const P2 = plot(D2, S3, slKey('15 | 3', '153 cm'));
const P3 = { stems: S3, rows: S3.map(s => PRE3.filter(v => Math.floor(v / 10) === s).map(v => v % 10)), key: slKey('15 | 6', '156 cm') };
const P3DONE = plot(PRE3.concat(TRAY3), S3, slKey('15 | 6', '156 cm'));
const P5 = plot(D5, S3, slKey('15 | 5', '155 cm'));
const P6 = plot(D6, S3, slKey('14 | 6', '146 cm'));
const P7 = plot(D7, S3, slKey('16 | 1', '161 cm'));
const P8 = plot(D8, S3, slKey('14 | 9', '149 cm'));
const P10 = plot(D10, S10, slKey('4 | 2', '4.2 s'));
const P11 = more(plot(B11, S11, slKey('8 | 2 | 5', '28 marks in Class A and 25 marks in Class B')), { left: rowsOf(A11, S11), names: ['Class A', 'Class B'] });
const P13 = { stems: S13, rows: R13, key: slKey('13 | 8', '138 cm') };
const P14 = plot(D14, S14, slKey('14 | 3', '143 cm'));
const K = (p, v, side, k) => leafKey(p.stems, side === 'l' ? p.left : p.rows, v, side, k);
const ring = (p, ...vs) => { const m = {}; vs.forEach(v => { m[K(p, v)] = 'ring'; }); return m; };
const good = (p, ...vs) => { const m = {}; vs.forEach(v => { m[K(p, v)] = 'good'; }); return m; };

/* ---------- cards ---------- */
/* ---------- cards ---------- */
// A single-choice card. q: { draw(stage), items, ans, fb, win, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  if (!q.draw) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('sl-three');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number, or one part of a two-part card. q: { draw(stage, p1), label, unit, ans, fb(v), win, done(pic, p1), recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const an = makeAnswer(ctl, q.label, ctx, '', q.unit);
  return Object.assign({
    pic,
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? q.nan || DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); if (q.done) q.done(pic, p1); },
    solve() { an.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
};

// A still plot on the card that can be marked once the card is answered.
const still = (p, hi) => stage => { const st = makeStem(stage, p, null); if (hi) st.mark({ hi }); return st; };

const cards = [

/* 1 */ {
  prompt: 'One more student is 159 cm tall. Tap the row this height belongs on, then type the leaf to write there.',
  sub: 'Made-up data: the heights of some students in a Year 7 class. A plot like this keeps every height and still shows where most of them sit.',
  why: () => whyBox(stemPic(more(P1, { rows: rowsOf(D1.concat(159), S3), hi: good(more(P1, { rows: rowsOf(D1.concat(159), S3) }), 159) })), 15, [
    'The number on the left of the line is the start of each height on its row. 159 starts with 15, so it goes on the 15 row with 151, 153, 154, 157 and 158.',
    'The row already says 15, so only the last digit, 9, is written. Writing 159 there would make the row read as a height of 15,159 cm.'
  ]),
  build(stage, ctl, ctx) {
    let an = null;
    const ready = () => !!an && st.picked() !== null && an.filled();
    const st = makeStem(stage, more(P1, { pick: true, ghost: true, ready }), ctx);
    an = makeAnswer(ctl, 'Leaf', { touch: () => ctx.touch(ready()), submit: () => ctx.submit() });
    return {
      check() {
        const v = an.value(), p = st.picked();
        if (isNaN(v)) { an.mark('bad'); return DIGITS; }
        if (p !== 15) {
          st.mark({ rowHi: { [S3.indexOf(p)]: 'bad' } });
          return 'The ' + p + ' row holds the heights from ' + p + '0 cm to ' + p + '9 cm. Look at the key under the plot: which part of a height is written on the left of the line?';
        }
        if (v === 9) return true;
        an.mark('bad');
        return v === 159 ? 'That is the whole height. The row already shows part of it on the left of the line, so that part is not written again. Look at the key: how many digits does a leaf have?'
          : v === 15 ? 'That is the number on the left of the line, and the row already shows it. The leaf is the part of 159 that the row does not show yet.'
          : v === 59 ? 'A leaf is one digit. The row already shows more than the 1 of 159: look at the number on the left of the line.'
          : v === 1 || v === 5 ? 'That digit is already in the number on the left of the line. The leaf is the digit of 159 that the row does not show yet.'
          : v > 9 || !Number.isInteger(v) ? 'A leaf is a single digit. Look at the key: 15 | 7 means 157 cm.'
          : 'Read your leaf with its row, the way the key does: 15 | ' + v + ' means 15' + v + ' cm. The new height is 159 cm.';
      },
      win: () => 'Row 15, leaf 9. The row gives the 15 and the leaf gives the last digit, so the new leaf stands for 159 cm.',
      won() { an.mark('good'); an.lock(); st.show({ noGhost: true }); st.add(15, 9, 'b'); st.mark({ hi: { 'r1-5': 'good' } }); st.lock(); },
      solve() { st.pickRow(15); an.set(9); }
    };
  }
},

/* 2 */ {
  prompt: 'One leaf on this plot has a ring around it. What height does it stand for?',
  sub: 'Made-up data: the heights of some students in another Year 7 class. The key under the plot shows how to read a leaf.',
  why: () => whyBox(stemPic(more(P2, { hi: good(P2, 164) })), 16, [
    'The key says 15 | 3 means 153 cm: the number on the left of the line, then the leaf as the last digit.',
    'The ringed 4 is on the 16 row, so it stands for 164 cm. On its own a 4 could be 144, 154 or 164: the row tells you which.'
  ]),
  build: typed({
    draw: still(P2, ring(P2, 164)),
    label: 'Height', unit: 'cm', ans: 164,
    fb: v => v === 4 ? 'That is the leaf on its own. Nobody in Year 7 is 4 cm tall. A leaf is only the last digit of a height: its row gives the rest.'
      : v === 16 ? 'That is the number at the start of the row. It is the first part of the height, and the leaf finishes it. Use the key to put the two together.'
      : v === 20 ? 'You added the 16 and the leaf. The key does not add them: look at how 15 and 3 make 153.'
      : v === 416 ? 'The leaf goes last, not first. Look at the key: 15 | 3 means 153 cm.'
      : v === 1614 || v === 14 || v === 614 ? 'Each leaf on a row is a different student. Read only the ringed leaf with the number at the start of its row.'
      : v === 161 ? 'That is the other leaf on the same row. Read the ringed one.'
      : v === 154 || v === 144 ? 'Right leaf, wrong row. Which row is the ringed leaf on?'
      : 'Use the key under the plot. It shows how the number on the left of the line and one leaf make one height.',
    win: '164 cm. The row gives 16 and the leaf gives the last digit, 4.',
    done(st) { st.mark({ hi: good(P2, 164) }); }
  })
},

/* 3 */ {
  prompt: 'Five more heights need to go on this plot. Tap a height, then tap the row it belongs on.',
  sub: 'Made-up data, in cm. Four heights are already on the plot.',
  why: () => whyBox(stemPic(more(P3, { rows: S3.map((s, i) => P3.rows[i].concat(TRAY3.filter(v => Math.floor(v / 10) === s).map(v => ({ d: v % 10, cls: 'b' })))) })), 15, [
    '148 starts with 14, so its leaf, 8, goes on the 14 row. 159, 151 and 154 start with 15, and 167 starts with 16.',
    'Only the last digit of each height is written, because its row already shows the rest. Every height is still there: none has been lost or rounded.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeStem(stage, more(P3, { tray: TRAY3, ready: a => a.placed().every(t => t.at !== null) }), ctx);
    return {
      st,
      check() {
        const pl = st.placed(), wrong = pl.map((t, i) => t.at !== Math.floor(t.v / 10) ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        const hi = {}; wrong.forEach(i => { hi[st.keyOf(i)] = 'bad'; });
        st.mark({ hi });
        const t = pl[wrong[0]];
        return 'Look at the leaf for ' + t.v + '. On the ' + t.at + ' row it reads as ' + t.at + (t.v % 10) + ' cm, not ' + t.v + ' cm. Tap that leaf to take it off, then find the row that shows the start of ' + t.v + '.' +
          (wrong.length > 1 ? ' ' + (wrong.length === 2 ? 'One other leaf is' : (wrong.length - 1) + ' other leaves are') + ' on the wrong row too.' : '');
      },
      win: () => 'Each height is on the row that shows its first two digits, and only its last digit is written as the leaf.',
      won() { st.placing(false); },      // not lock(): part 2 swaps the leaves on the 15 row
      solve() { st.solvePlace(); },
      recap: () => 'All nine heights are on the plot.'
    };
  },
  then: {
    prompt: 'The leaves on the 15 row are in the order the heights were collected. Put them in order, with the smallest next to the line.',
    why: () => whyBox(stemPic(more(P3DONE, { rowHi: { 1: 'good' } })), 15, [
      'In order the 15 row reads 1 2 4 6 9, so the heights on it are 151, 152, 154, 156 and 159 cm, from shortest to tallest.',
      'With every row in order, the whole plot runs from the shortest height to the tallest. That is what lets you count along it to find the middle.'
    ]),
    build(stage, ctl, ctx, p1) {
      const st = p1.st;
      st.setReady(a => a.moved());
      st.sorting(15);
      const dir = a => a.every((v, i) => !i || a[i - 1] <= v) ? 'asc' : a.every((v, i) => !i || a[i - 1] >= v) ? 'desc' : null;
      return {
        check() {
          const a = st.leaves(15), d = dir(a);
          if (d === 'asc') return true;
          st.mark({ rowHi: { 1: 'bad' } });
          if (d === 'desc') return 'That is largest to smallest. The smallest leaf goes next to the line, so that the heights get taller as you read along the row.';
          const p = firstDrop(a);
          return 'Not in order yet: ' + p[0] + ' is written before ' + p[1] + '. Read along the row from the line. No leaf should be smaller than the one before it.';
        },
        win: () => 'The row now reads 15 | 1 2 4 6 9: the heights 151, 152, 154, 156 and 159 cm, in order.',
        won() { st.sorting(null); st.mark({ rowHi: { 1: 'good' } }); st.lock(); },
        solve() { st.sortNow(15); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>stem-and-leaf plot</b> splits each value into a <b>stem</b> and a <b>leaf</b>. The leaf is the last digit.',
  sub: 'The leaves on each row are written in order, and a key says how to read them: 15 | 6 means 156 cm.',
  show(stage) { stage.append(h(stemPic(more(P3DONE, { cap: 'Stems on the left of the line, leaves on the right.' })))); }
},

/* 5 */ {
  prompt: 'This stem-and-leaf plot shows the heights of the players in a netball squad. How many players are in the squad?',
  sub: 'Made-up data.',
  why: () => whyBox(stemPic(P5), 16, [
    'Each leaf is one player. There are 2 leaves on the 14 row, 6 on the 15 row and 2 on the 16 row: ' + mx('2 + 6 + 2 = 10') + '.',
    'The 3 stems are groups of ten centimetres, not players. And the two 2s on the 15 row are two players who are both 152 cm tall, so both are counted.'
  ]),
  build: typed({
    draw: still(P5),
    label: 'Players', ans: 10,
    fb: v => v === 3 ? 'That is the number of stems. A stem is a group of heights: 15 stands for everyone from 150 cm to 159 cm. What on the plot is written once for each player?'
      : v === 13 ? 'You counted the stems as well as the leaves. A stem is not a player: it is the first part of every height on its row.'
      : v === 9 ? 'Close. Two players are 152 cm tall, so the leaf 2 is written twice on the 15 row. Each of them counts.'
      : v === 6 ? 'That is the number of leaves on the longest row. The squad is every row together.'
      : v > 100 ? 'That is a height. The question asks how many players there are. What on the plot is written once for each player?'
      : 'What on the plot is written once for each player? Count those, on every row.',
    win: '10 players. Every leaf is one player: ' + mx('2 + 6 + 2 = 10') + '.'
  })
},

/* 6 */ {
  prompt: 'What is the range of the heights in this stem-and-leaf plot?',
  sub: 'Made-up data: the heights of the students in a choir.',
  why: () => whyBox(stemPic(more(P6, { hi: more(ring(P6, 143), ring(P6, 169)) })), 16, [
    'The plot is in order, so the shortest height is the first leaf on the first row, 143 cm, and the tallest is the last leaf on the last row, 169 cm.',
    'The range is ' + mx('169 − 143 = 26') + ' cm. Taking the leaves on their own gives ' + mx('9 − 3 = 6') + ', which leaves out the 20 cm between the 14 row and the 16 row.'
  ]),
  build: typed({
    draw: still(P6),
    label: 'Range', unit: 'cm', ans: 26,
    fb: v => v === 6 ? 'You took one leaf from another. A leaf is only the last digit of a height. Read each of the two heights in full, with its stem, before you subtract.'
      : v === 2 ? 'That is the gap between the first stem and the last stem. The range is the gap between two heights, each read with its stem and its leaf.'
      : v === 169 ? 'That is the tallest height. The range is how far it is above the shortest height.'
      : v === 143 ? 'That is the shortest height. The range is how far the tallest height is above it.'
      : v === 25 || v === 17 || v === 8 ? 'A stem and a leaf are not added together. The key shows how they make one height. Read the tallest and the shortest height that way, then find the gap between them.'
      : v === 312 ? 'You added the tallest and the shortest. The range is the gap between them, so take one away from the other.'
      : v === 11 ? 'That is the number of students. The range uses only two of them: the tallest and the shortest.'
      : v === 20 || v === 30 ? 'Check the two heights you used. The shortest is the first leaf on the first row and the tallest is the last leaf on the last row, each read with its stem.'
      : 'The range is the largest value take away the smallest. On an ordered plot they are at the two ends: read each one with its stem.',
    win: '26 cm. The tallest is 169 cm and the shortest is 143 cm, and ' + mx('169 − 143 = 26') + '.',
    done(st) { st.mark({ hi: more(ring(P6, 143), ring(P6, 169)) }); }
  })
},

/* 7 */ {
  prompt: 'This stem-and-leaf plot shows 13 heights. What is the median?',
  sub: 'Made-up data: the heights of the students in a drama class.',
  why: () => whyBox(stemPic(more(P7, { hi: good(P7, 158) })), 16, [
    'With 13 values the median is the 7th: six values are before it and six after. The plot is already in order, so count the leaves from the top row.',
    'Two leaves on the 14 row, then the 5th leaf on the 15 row is the 7th value. It is 15 | 8, which is 158 cm. Nothing had to be rewritten.'
  ]),
  build: typed({
    draw: still(P7),
    label: 'Median', unit: 'cm', ans: 158,
    fb: v => v === 8 ? 'That is the leaf on its own. Which row is it on? The median is a height, so read the leaf with its stem.'
      : v === 7 ? 'The median is the 7th value. The answer is the height in that place, not the place itself. Count along the leaves and read the 7th one with its stem.'
      : v === 15 ? 'That is the middle stem. The median is one height: the leaf in the middle of all 13, read with its stem.'
      : v === 154 || v === 155 ? 'That is from the middle of the 15 row. But the rows are not the same length, so the middle of the middle row is not the middle of the data. Count all 13 leaves from the top row.'
      : v === 156.5 ? 'That is halfway between the shortest and the tallest. The median is the middle value when you count along the data: with 13 values, the one with six before it and six after.'
      : v === 13 ? 'That is the number of heights. The median is the height in the middle of them.'
      : v === 156 || v === 159 ? 'Close: that leaf is next to the middle one. With 13 values there are six before the median and six after it. Count again from the top row.'
      : 'With 13 values, the median has six values before it and six after it. Count along the leaves, starting on the top row, and read the one you land on with its stem.',
    win: '158 cm. It is the 7th of the 13 leaves, with six heights below it and six above.',
    done(st) { st.mark({ hi: good(P7, 158) }); }
  })
},

/* 8 */ {
  prompt: 'What is the mode of the heights in this stem-and-leaf plot?',
  sub: 'Made-up data: the heights of 13 students in a dance group.',
  why: () => whyBox(stemPic(more(P8, { hi: { 'r1-0': 'good', 'r1-1': 'good', 'r1-2': 'good' } })), 16, [
    'A value appears more than once when its leaf repeats on one row. On the 15 row the leaf 2 is written three times, so three students are 152 cm tall.',
    'The leaf 6 is written four times on the plot, but on three different rows: 146, 146, 156 and 166 cm are not all the same height.'
  ]),
  build: typed({
    draw: still(P8),
    label: 'Mode', unit: 'cm', ans: 152,
    fb: v => v === 2 ? 'That is the leaf on its own. The mode is a height, so read the leaf with its stem.'
      : v === 3 ? 'That is how many times the most common height appears. The mode is the height itself.'
      : v === 6 ? 'The leaf 6 is written more often than any other, but on different rows it stands for different heights. A height repeats only when its leaf repeats on the same row.'
      : v === 146 || v === 168 ? 'Two students are ' + v + ' cm tall. Another height appears more often than that.'
      : v === 156 || v === 166 ? 'Only one student is ' + v + ' cm tall. The other 6s are on different rows, so they are different heights. Look for a leaf that repeats on one row.'
      : v === 15 ? 'That is a stem, not a height. The mode is one height, read with its stem and its leaf: the one that appears most often.'
      : 'A height appears more than once when its leaf is written more than once on the same row. Which leaf repeats the most on one row?',
    win: '152 cm. The leaf 2 is written three times on the 15 row, so three students are 152 cm tall.',
    done(st) { st.mark({ hi: { 'r1-0': 'good', 'r1-1': 'good', 'r1-2': 'good' } }); },
    recap: 'The mode of the heights is 152 cm.'
  }),
  then: {
    prompt: 'How many of the students are taller than 152 cm?',
    why: () => whyBox(stemPic(more(P8, { hi: { 'r1-3': 'good', 'r1-4': 'good', 'r2-0': 'good', 'r2-1': 'good', 'r2-2': 'good', 'r2-3': 'good', 'r2-4': 'good' } })), 16, [
      'On the 15 row, the leaves after the 2s are 6 and 7: 156 and 157 cm. Everyone on the 16 row is taller as well, and there are 5 of them.',
      mx('2 + 5 = 7') + '. The three students who are exactly 152 cm are not taller than 152 cm, and a big leaf on the 14 row, like the 9 of 149, is still a shorter height.'
    ]),
    build: typed({
      draw(stage, p1) { return p1.pic; },
      label: 'Students', ans: 7,
      fb: v => v === 10 ? 'You counted the three students who are exactly 152 cm. They are not taller than 152 cm.'
        : v === 5 ? 'That is everyone on the 16 row. Some of the students on the 15 row are taller than 152 cm too.'
        : v === 9 ? 'Check which leaves you counted. Only heights above 152 cm count: not the other 152s, and not the leaves on the 14 row, which stand for heights below 150 cm however big the leaf is.'
        : v === 3 ? 'That is the number of students shorter than 152 cm. The question asks for the ones who are taller.'
        : v === 2 ? 'Those are the two on the 15 row. Every student on the row below is taller than 152 cm as well.'
        : v === 6 || v === 8 ? 'Close. Count the leaves after the 2s on the 15 row, then every leaf on the 16 row.'
        : 'Find 152 on the plot. The plot is in order, so everyone taller comes after it: later on the same row, and on the row below.',
      win: '7 students: 156 and 157 cm on the 15 row, and all five on the 16 row.',
      done(st) { st.mark({ hi: { 'r1-3': 'good', 'r1-4': 'good', 'r2-0': 'good', 'r2-1': 'good', 'r2-2': 'good', 'r2-3': 'good', 'r2-4': 'good' } }); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An ordered plot keeps every value, so the <b>range</b>, the <b>median</b> and the <b>mode</b> can be read straight from it.',
  sub: 'Read every leaf together with its stem.',
  show(stage) { stage.append(h(stemPic(more(P8, { hi: { 'r1-3': 'ring' }, cap: 'Range ' + mx('168 − 146 = 22') + ' cm. Median 156 cm, the 7th of the 13 leaves. Mode 152 cm.',
    say: 'The plot of 13 heights from the last card. The 7th leaf, 15 | 6, has a ring around it' })))); }
},

/* 10 */ {
  prompt: 'This plot shows the times ten students took to run 20 m. What time does the ringed leaf stand for?',
  sub: 'Made-up data. Read the key before you answer.',
  why: () => whyBox(stemPic(more(P10, { hi: good(P10, 54) })), 15, [
    'This key says 4 | 2 means 4.2 s. Here the stem is the whole seconds and the leaf is the tenths of a second.',
    'So 5 | 4 means 5.4 s. Read with the key from the heights plots it would be 54 s, far too long for a 20 m run. The same stem and leaf mean different values under different keys.'
  ]),
  build: typed({
    draw: still(P10, ring(P10, 54)),
    label: 'Time', unit: 's', ans: 5.4, nan: 'Type the time as a number only, such as 3.5, with no letters or other marks.',
    fb: v => v === 54 ? 'That reads the leaf the way the heights plots did. This plot has its own key. Would a student take that long to run 20 m? Read the key again.'
      : v === 4 ? 'That is the leaf on its own. Its stem gives the first part of the time, and the key shows how the two go together.'
      : v === 5 ? 'That is the stem on its own. The leaf adds something to it: the key shows what.'
      : v === 0.4 ? 'That is what the leaf is worth under this key. The stem gives the whole seconds that go with it.'
      : v === 4.5 ? 'The stem comes first and the leaf comes last. Which of the two numbers is on the left of the line?'
      : v === 9 ? 'You added the stem and the leaf as whole numbers. Look at the key: what does the leaf 2 do to the stem 4?'
      : v === 5.1 ? 'That is the other leaf on the same row. Read the ringed one.'
      : 'Read the key under the plot. It shows how a stem and a leaf make one time on this plot.',
    win: '5.4 s. On this plot the key puts a decimal point between the stem and the leaf.',
    done(st) { st.mark({ hi: good(P10, 54) }); }
  })
},

/* 11 */ {
  prompt: 'A back-to-back plot shows two classes on the same stems. What mark does the ringed leaf stand for?',
  sub: 'Made-up data: quiz marks out of 50. Class A’s leaves are on the left of the stems.',
  why: () => whyBox(stemPic(more(P11, { hi: { 'l1-4': 'good' } })), 19, [
    'Both classes share the stems in the middle. The ringed leaf is on the 3 row, so the mark is 39: stem first, then leaf, on either side.',
    'On the left the leaves are in order going outwards from the stems, so the row reads 30, 31, 37, 38, 39. The ringed leaf is furthest from the stems because it is the largest.'
  ]),
  build: typed({
    draw: still(P11, { 'l1-4': 'ring' }),
    label: 'Mark', unit: 'marks', ans: 39,
    fb: v => v === 93 ? 'The quiz was out of 50. On the left side the stem still comes first and the leaf last: start at the stem in the middle and read outwards.'
      : v === 9 ? 'That is the leaf on its own. It shares a stem with the rest of its row. Which stem?'
      : v === 3 ? 'That is the stem on its own. The leaf gives the last digit of the mark.'
      : v === 12 ? 'You added the stem and the leaf. The key shows how they go together: 8 | 2 on the left means 28.'
      : v === 34 || v === 36 ? 'That mark is on the 3 row, but in Class B, on the right. The ringed leaf is on the left.'
      : [30, 31, 37, 38].includes(v) ? 'That is another leaf on the same row. Read the ringed one.'
      : v > 50 ? 'The quiz was out of 50. Use the key: for Class A, the stem in the middle comes first and the leaf on the left comes last.'
      : 'Use the key under the plot. For Class A, read the stem in the middle first, then the leaf on the left.',
    win: '39 marks. The stem, 3, comes first and the leaf, 9, comes last, even on the left side.',
    done(st) { st.mark({ hi: { 'l1-4': 'good' } }); }
  })
},

/* 12 */ {
  prompt: 'Here are the two classes again. Which class has the greater median?',
  sub: 'Class A has 11 students and Class B has 9.',
  why: () => whyBox(stemPic(more(P11, { hi: { 'l1-1': 'good', 'r1-2': 'good' } })), 19, [
    'Class A has 11 marks, so its median is the 6th. Counting outwards from the stems: four on the 2 row, then the 2nd on the 3 row, which is 31.',
    'Class B has 9 marks, so its median is the 5th: two on the 2 row, then the 3rd on the 3 row, which is 36. Class A has more students and the top mark, 49, but its middle mark is lower.'
  ]),
  build: choice({
    draw: still(P11),
    items: ['Class A', 'Class B', 'They are the same'], ans: 1, three: true,
    fb: ['Class A has more students and the highest mark, but the median is the middle mark. Count to the middle of each class: the 6th of Class A’s 11 marks and the 5th of Class B’s 9. On the left, count outwards from the stems.', ,
      'Both middle marks are on the 3 row, but they are different leaves. Count to the 6th of Class A’s 11 marks and to the 5th of Class B’s 9. On the left, count outwards from the stems.'],
    win: 'Class B. Its median is 36 marks, the 5th of 9. Class A’s median is 31 marks, the 6th of 11.',
    done(st) { st.mark({ hi: { 'l1-1': 'good', 'r1-2': 'good' } }); }
  })
},

/* 13 */ {
  prompt: 'One row of this stem-and-leaf plot has a mistake in it. Tap that row.',
  sub: 'Made-up data: the heights of some students in a Year 7 class, in cm.',
  why: () => whyBox(stemPic(more(P13, { rows: R13.map(asc), rowHi: { 2: 'good' } })), 15, [
    'The 15 row was written 0 6 3 8 9, with the 6 before the 3. The leaves on a row go in order, so it should read 0 3 6 8 9, as it does here.',
    'The two 7s on the 14 row are fine: two students are 147 cm tall. A row can also be short. Out of order, the plot still holds every height, but you can no longer count along it to find the median.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeStem(stage, more(P13, { pick: true, ready: a => a.picked() !== null }), ctx);
    return {
      check() {
        const p = st.picked();
        if (p === 15) return true;
        st.mark({ rowHi: { [S13.indexOf(p)]: 'bad' } });
        return p === 14 ? 'The 14 row has the leaf 7 twice. That is allowed: two students are 147 cm tall, and each of them gets a leaf. Look for a row that breaks a different rule.'
          : 'The ' + p + ' row has only two leaves, but a row can have any number of leaves. Read along each row from the line: what should the leaves always do?';
      },
      win: () => 'The 15 row. Its leaves read 0 6 3 8 9, and the 6 is written before the 3. In order the row is 15 | 0 3 6 8 9.',
      won() { st.mark({ rowHi: { 2: 'good' }, hi: { 'r2-1': 'ring', 'r2-2': 'ring' } }); st.lock(); },
      solve() { st.pickRow(15); }
    };
  }
},

/* 14 */ {
  prompt: 'Nobody in this group is between 150 cm and 159 cm tall, but the stem 15 is still written on the plot. Why?',
  sub: 'Made-up data: the heights of eight students in a volleyball team.',
  why: () => whyBox(stemPic(more(P14, { rowHi: { 1: 'good' } })), 14, [
    'The empty row shows that there is a gap: two students are under 150 cm, then nobody until 160 cm.',
    'If the stem were left out, 14 and 16 would sit next to each other and the heights would look closer together than they are. The stems count up evenly, like the numbers on a number line.'
  ]),
  build: choice({
    draw: still(P14),
    items: ['Because it is the key for the plot', 'Because every stem must have at least one leaf', 'To show that there is a gap in the data'], ans: 2,
    fb: ['The key is the line under the plot. It tells you how to read a stem and a leaf together. What would the plot look like if the 15 row were left out?',
      'The 15 row has no leaves at all, and the plot is still correct. Think about what you would see if that row were left out: would 147 cm and 160 cm look close together or far apart?'],
    win: 'It shows the gap. With the empty row in place, you can see that nobody is between 147 cm and 160 cm.',
    done(st) { st.mark({ rowHi: { 1: 'good' } }); }
  })
},

/* 15 */ {
  prompt: 'Three students talk about stem-and-leaf plots. Agree or disagree with each one.',
  why: () => whyBox(stemPic({ stems: [16], rows: [[2, 5]], key: slKey('16 | 2', '162 cm') }), 9, [
    'Ava: each leaf is a value of its own, so 16 | 2 5 is two heights, 162 cm and 165 cm. Ben: the plot is already in order, so you can count along the leaves to the middle one, as you did with the 13 heights.',
    'Cam: the netball squad’s plot had 3 stems and 10 players. It is the leaves that are counted, one for each value.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“On a plot of heights, the row <span class="sl-kk">16 | 2 5</span> means the single value 1625.”', agree: false,
        hint: 'How many leaves are on that row? Think about what each leaf stands for.', why: 'Each leaf is one value: the row holds 162 cm and 165 cm.' },
      { who: who[1], say: '“You can find the median from an ordered stem-and-leaf plot without rewriting the data.”', agree: true,
        hint: 'Think back to the 13 heights. Did you write them out in a list first?', why: 'The leaves are already in order, so you can count along them to the middle.' },
      { who: who[2], say: '“The number of stems tells you how many values there are.”', agree: false,
        hint: 'The netball squad’s plot had 3 stems. How many players were there?', why: 'Count the leaves: there is one for each value.' }
    ], ctx);
    $('.claims', ctl).classList.add('sl-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Every leaf is one value, read with its stem, and an ordered plot can be counted along like an ordered list.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Stems and leaves'], [4, 'Reading the plot'], [9, 'Keys and two groups']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A stem-and-leaf plot keeps every value and puts them in order.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap sl-recap">' +
    '<li><span><b>Stem:</b> the leading digits. <b>Leaf:</b> the last digit.</span></li>' +
    '<li><span>Leaves go in order, and the key says how to read a row.</span></li>' +
    '<li><span>Every value is kept, so the range, median and mode can be read from the plot.</span></li>' +
    '<li><span>A back-to-back plot compares two groups on the same stems.</span></li></ul>'));
}
