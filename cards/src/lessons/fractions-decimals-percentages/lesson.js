// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['percentage', 'simplest form', 'denominator'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="fd-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="fd-nw">' + f + after + '</span>' : f;
};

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

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer fd-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="fd-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// "a/b = ?/d" or "a/b = c/?" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="fd-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="fd-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator goes on top and the denominator goes on the bottom.';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="fd-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
    '<line x1="' + (x - w) + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/><text x="' + x + '" y="' + (y + 15) + '" text-anchor="middle">' + b + '</text></g>';
}

// Fraction strips stacked in a wall, so equal amounts end at the same place.
// rows: [{ n: equal parts, k: parts shaded from the left, name: label on the left (text, or [a, b] for a fraction),
//          cuts: c (each part cut into c smaller parts, dashed), groups: g (a thick line every g parts),
//          a strip of 50 or more parts has hairlines, with a darker line every `groups` parts,
//          lab: [a, b] or '?' or '' or text such as '25%' (beside the strip; default k over n), tap: true (the student shades it), cap: text under it }]
const SW = 360, RH = 42;
function wallSvg(rows, live) {
  const L = rows.some(r => r.name) ? 50 : 8, R = 50;
  let y = 6, s = '';
  const say = [];
  rows.forEach((r, i) => {
    const c = r.cuts || 1, m = r.n * c, w = SW / m, on = r.k * c;
    if (Array.isArray(r.name)) s += svgFr(L - 24, y + RH / 2 + 1, r.name[0], r.name[1]);
    else if (r.name) s += '<text class="fd-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="fd-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = m >= 50 ? (r.groups && j % r.groups === 0 ? 'fd-b' : 'fd-b hair') : r.groups ? (j % r.groups === 0 ? 'fd-g' : 'fd-b thin') : (j % c === 0 ? 'fd-b' : 'fd-cut');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="fd-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="fd-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (typeof lab === 'string' && lab && lab !== '?') s += '<text class="fd-rt" x="' + lx + '" y="' + (y + RH / 2 + 6) + '" text-anchor="middle">' + lab + '</text>';
    else if (lab === '?') s += '<text class="fd-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="fd-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? (Array.isArray(r.name) ? r.name.join(' over ') : r.name) + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="fd-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="fd-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.fd-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.fd-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.fd-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el, true);
  });
  draw();
  host.append(box);
  return {
    k: i => rows[i].k,
    set(i, o) { Object.assign(rows[i], typeof o === 'number' ? { k: o } : o); draw(); },
    setRows(rs) { rows = rs.map(r => Object.assign({}, r)); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A hundred grid: 10 rows of 10 cells, shaded from the top left along the rows. A row is one tenth, a cell is one hundredth.
// o: { k: cells shaded (12.5 shades half of cell 13) }. live adds a tap target on every cell.
function hundredSvg(o, live, at) {
  const C = 20, full = Math.floor(o.k), half = o.k > full;
  let s = '';
  for (let j = 0; j < 100; j++) {
    const x = 2 + (j % 10) * C, y = 2 + Math.floor(j / 10) * C;
    s += '<rect class="fd-c' + (j < full ? ' on' : '') + '" x="' + x + '" y="' + y + '" width="' + C + '" height="' + C + '"/>';
    if (half && j === full) s += '<rect class="fd-hf" x="' + (x + .4) + '" y="' + (y + .4) + '" width="' + (C / 2 - .4) + '" height="' + (C - .8) + '"/>';
  }
  s += '<rect class="fd-go" x="2" y="2" width="200" height="200" rx="2"/>';
  if (live) {
    for (let j = 1; j <= 100; j++) {
      s += '<rect class="fd-ch" data-j="' + j + '" tabindex="' + (j === at ? 0 : -1) + '" role="button" aria-pressed="' + (j <= o.k) + '" aria-label="Cell ' + j + ' of 100"' +
        ' x="' + (2 + ((j - 1) % 10) * C) + '" y="' + (2 + Math.floor((j - 1) / 10) * C) + '" width="' + C + '" height="' + C + '"/>';
    }
  }
  return '<svg viewBox="0 0 204 204" role="' + (live ? 'group' : 'img') + '" aria-label="A grid of 100 equal cells with ' + o.k + ' shaded">' + s + '</svg>';
}
const hundredPic = o => '<div class="fd-grid">' + hundredSvg(o, false) + '</div>';
// One whole grid beside a grid with 25 cells shaded: 1.25.
const twoPic = () => '<div class="fd-two">' + hundredPic({ k: 100 }) + hundredPic({ k: 25 }) + '</div>';

// The grid on a card. o: { k, tap: true (the student shades it: tapping cell j shades cells 1 to j, and tapping the last shaded cell clears it),
// side: HTML beside the grid, or a function of k for a live count }. Arrow keys move between cells; Enter or Space shades.
function makeHundred(host, o, onchange) {
  o = Object.assign({ k: 0 }, o);
  const box = h('<div class="fd-hbox"><div class="fd-grid"></div><div class="fd-side"></div></div>');
  const gridEl = box.firstElementChild, sideEl = box.lastElementChild;
  let locked = false, at = 1, side = o.side;
  function draw(focus) {
    gridEl.innerHTML = hundredSvg(o, o.tap && !locked, at);
    sideEl.innerHTML = typeof side === 'function' ? side(o.k) : side || '';
    if (focus) { const el = gridEl.querySelector('.fd-ch[data-j="' + at + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(j, key) {
    if (locked) return;
    at = j; o.k = o.k === j ? j - 1 : j;
    gridEl.classList.remove('bad', 'good');
    draw(key);
    if (onchange) onchange();
  }
  gridEl.addEventListener('click', e => { const el = e.target.closest('.fd-ch'); if (el) tap(+el.dataset.j, false); });
  gridEl.addEventListener('keydown', e => {
    const el = e.target.closest('.fd-ch');
    if (!el) return;
    const j = +el.dataset.j, move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (move) { e.preventDefault(); const to = j + move; if (to >= 1 && to <= 100) { at = to; draw(true); } }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tap(j, true); }
  });
  draw();
  host.append(box);
  return {
    k: () => o.k,
    set(k) { o.k = k; draw(); },
    side(s) { side = s; draw(); },
    mark(c) { gridEl.classList.remove('bad', 'good'); if (c) gridEl.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
// When a prompt states the number of decimal places, compare text() instead: the digits as typed, with a zero before the point (4.0 stays 4.0).
// o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="fd-box">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 8) + '">' + (o.post ? '<span class="m">' + o.post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => {
    let v = inp.value.replace(/\s+/g, '');
    if (o.pre && v.startsWith(o.pre)) v = v.slice(o.pre.length);
    if (o.post && v.endsWith(o.post)) v = v.slice(0, -o.post.length);
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return null;
    return v[0] === '.' ? '0' + v : v;
  };
  const value = () => { const t = text(); return t === null ? NaN : parseFloat(t); };
  return {
    text, value,
    is: want => Math.abs(value() - want) < 1e-9,
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a decimal using digits and a point, like 0.75.';
const PCT = 'Type a number, using digits only.';

// A number line from 0 to 1 cut into tenths, with one fixed point. o: { at: tenths, nums: true (a decimal under every mark) }
function tenSvg(o) {
  const X = k => 40 + k * 38, y = 30;
  let s = '<line class="fd-ax" x1="40" y1="' + y + '" x2="420" y2="' + y + '"/>';
  for (let k = 0; k <= 10; k++) {
    s += '<line class="fd-tk" x1="' + X(k) + '" y1="' + (y - 10) + '" x2="' + X(k) + '" y2="' + (y + 10) + '"/>';
    if (k === 0 || k === 10) s += '<text class="fd-n" x="' + X(k) + '" y="' + (y + 30) + '" text-anchor="middle">' + k / 10 + '</text>';
    else if (o.nums) s += '<text class="fd-n s" x="' + X(k) + '" y="' + (y + 29) + '" text-anchor="middle">0.' + k + '</text>';
  }
  s += '<circle class="fd-fx" cx="' + X(o.at) + '" cy="' + y + '" r="7.5"/>';
  return '<svg class="fd-ten" viewBox="0 0 460 70" role="img" aria-label="Number line from 0 to 1, cut into 10 equal steps, with a point on mark ' + o.at + ', counting from 0">' + s + '</svg>';
}
const tenPic = o => '<div class="fd-tenbox">' + tenSvg(o) + '</div>';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this card's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

/* ---------- cards ---------- */
const GRID16 = { k: 16 };
const tenth = 'One full row is 10 cells, which is one tenth of the grid. One cell is one hundredth.';

const cards = [

/* 1 */ {
  prompt: 'A phone shows 16% battery. This grid has 100 equal cells, and the shaded cells show the charge. What fraction of the grid is shaded?',
  sub: 'A battery level, a discount and a test mark can each be written as a percentage, a fraction or a decimal.',
  why: () => whyBox(hundredPic({ k: 16 }), 11, [
    'One full row is 10 cells, and 6 more cells are shaded: ' + mx('10 + 6 = 16') + '.',
    'The grid has 100 cells, so the shaded part is 16 out of 100, or ' + fr(16, 100, '.')
  ]),
  then: {
    prompt: 'Write ' + fr(16, 100) + ' in simplest form.',
    why: () => whyBox(wallPic([{ n: 100, k: 16, groups: 4, lab: [16, 100] }, { n: 25, k: 4 }]), 25, [
      'The biggest number that divides both 16 and 100 is 4: ' + mx('16 ÷ 4 = 4') + ' and ' + mx('100 ÷ 4 = 25') + '.',
      'Only 1 divides both 4 and 25, so ' + fr(16, 100) + ' = ' + fr(4, 25) + ' in simplest form.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeFrac(ctl, fr(16, 100) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          return gradeFrac(bl, [4, 25], {
            own(a, b) {
              if (a === 16 && b === 100) return 'That is the fraction you started with. Find a number that divides both 16 and 100.';
              if (a === 8 && b === 50) return fr(8, 50) + ' is equal to ' + fr(16, 100) + ', but 8 and 50 can both still be divided by 2. Keep going.';
              if (a === 4) return 'The numerator is right. Divide the denominator by the same number you divided the numerator by.';
              if (b === 25) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
            },
            equal: 'That is equal to ' + fr(16, 100) + ', but it is not in simplest form. Divide 16 and 100 by the biggest number that divides both.',
            hint: 'That fraction is not equal to ' + fr(16, 100) + '. Divide 16 and 100 by the same number: one that divides both.'
          });
        },
        win: () => fr(4, 25) + '. Dividing both numbers by 4 gives the same amount in simplest form.',
        won() { bl.mark('good'); bl.lock(); p1.grid.side('<p>' + mx(fr(16, 100) + ' = ' + fr(4, 25)) + '</p>'); },
        solve() { bl.set([4, 25]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const grid = makeHundred(stage, GRID16);
    const bl = makeBlanks(ctl, '<span>Shaded:</span>' + missFr(100, 'top'), ctx, ['The missing numerator']);
    return {
      grid,
      check() {
        const v = bl.vals()[0];
        if (v === 16) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v > 100) return 'The grid only has 100 cells, so the number shaded cannot be more than 100.';
        if (v === 84) return 'That is the number of cells left white. Count the shaded cells.';
        if (v === 6) return 'Count the full row as well. One full row is 10 cells.';
        if (v === 100) return 'That would be the whole grid. Count only the shaded cells.';
        return 'Count the shaded cells. One full row is 10 cells, then count on.';
      },
      win: () => fr(16, 100, '.') + ' 16 of the 100 cells are shaded, and that is what 16% means.',
      won() { bl.mark('good'); bl.lock(); grid.mark('good'); grid.side('<p>' + mx(fr(16, 100)) + '</p>'); },
      solve() { bl.set([16]); },
      recap: () => 'The grid shows 16%: ' + fr(16, 100) + ' of it is shaded.'
    };
  }
},

/* 2 */ {
  prompt: 'The same grid: 16 hundredths are shaded. Write 16 hundredths as a decimal.',
  sub: tenth,
  why: () => whyBox(hundredPic({ k: 16 }), 11, [
    '1 full row is 1 tenth, and 6 more cells are 6 hundredths.',
    '1 tenth and 6 hundredths is written 0.16: the 1 is in the tenths place and the 6 is in the hundredths place.'
  ]),
  build(stage, ctl, ctx) {
    const grid = makeHundred(stage, { k: 16, side: '<p>' + mx(fr(16, 100)) + '</p>' });
    const ans = makeDecimal(ctl, 'As a decimal:', ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(0.16)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(1.6)) return '1.6 is more than 1, and 1 is the whole grid. Less than one grid is shaded.';
        if (ans.is(0.016)) return '0.016 is 16 thousandths. Each cell is one hundredth, which is the second decimal place.';
        if (ans.is(16)) return '16 on its own means 16 whole grids. Only part of one grid is shaded, so the decimal starts with 0 and a point.';
        if (ans.is(0.6)) return '0.6 is 6 tenths, which is 6 full rows. Here 1 full row and 6 single cells are shaded.';
        if (ans.is(0.1)) return '0.1 is the 1 full row. Six more cells are shaded: they are hundredths.';
        if (ans.is(0.106)) return 'The 6 single cells are hundredths, so the 6 goes in the second decimal place.';
        if (v >= 1) return 'A decimal of 1 or more means at least one whole grid. Less than one grid is shaded.';
        return 'The first decimal place counts tenths (full rows). The second counts hundredths (single cells).';
      },
      win: () => '0.16. That is 1 tenth and 6 hundredths, which is 16 hundredths.',
      won() { ans.mark('good'); ans.lock(); grid.mark('good'); grid.side('<p>' + mx(fr(16, 100) + ' = 0.16') + '</p>'); },
      solve() { ans.set('0.16'); }
    };
  }
},

/* 3 */ {
  prompt: 'This grid has 7 cells shaded. Which pair matches it?',
  why: () => whyBox(hundredPic({ k: 7 }), 11, [
    '7 cells out of 100 is ' + fr(7, 100, ',') + ' which is 7%.',
    'No full row is shaded, so there are 0 tenths and 7 hundredths: 0.07. The decimal 0.7 is 7 tenths, which is 70 cells.'
  ]),
  build(stage, ctl, ctx) {
    const grid = makeHundred(stage, { k: 7 });
    const ch = makeChoices(ctl, ['7% and 0.7', '70% and 0.7', '7% and 0.07', '0.7% and 0.07'].map(mx), ctx);
    ch.wrap.classList.add('fd-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '7% fits: 7 cells out of 100. But 0.7 is 7 tenths, and one tenth of the grid is a full row. Are 7 full rows shaded?';
        if (s === 1) return 'These two match each other, but both mean 7 full rows. Count the shaded cells: is it 70?';
        return '0.07 fits: 7 hundredths. But 0.7% is less than 1%, and 1% is one whole cell.';
      },
      win: () => '7% and 0.07. Seven cells are 7 hundredths. The 0 after the point shows there are no tenths.',
      won() { ch.mark(2, 'good'); ch.lock(); grid.mark('good'); },
      solve() { ch.set([2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Per cent</b> means <b>out of 100</b>. 16% is 16 out of 100.',
  sub: 'A percentage, a fraction and a decimal are three ways to write one number: 16% = ' + fr(16, 100) + ' = 0.16.',
  show(stage) {
    stage.append(h('<div class="fd-hbox">' + hundredPic({ k: 16 }) + '<dl class="fd-names"><dt>Percentage</dt><dd>' + mx('16%') + '</dd><dt>Fraction</dt><dd>' + mx(fr(16, 100)) +
      '</dd><dt>Decimal</dt><dd>' + mx('0.16') + '</dd></dl></div>'));
  }
},

/* 5 */ {
  prompt: 'Shade ' + fr(1, 4) + ' of the grid.',
  sub: 'Tap a cell to shade every cell up to it, counting along the rows.',
  why: () => whyBox(hundredPic({ k: 25 }), 11, [
    'The 4 in ' + fr(1, 4) + ' cuts the 100 cells into 4 equal parts: ' + mx('100 ÷ 4 = 25') + ' cells in each part.',
    'One of those parts is 25 cells: 2 full rows and half of the next row.'
  ]),
  then: {
    prompt: 'You shaded ' + fr(1, 4) + ' of the grid. Write ' + fr(1, 4) + ' as a percentage.',
    why: () => whyBox(hundredPic({ k: 25 }), 11, [
      mx('4 × 25 = 100') + ', so multiply both numbers by 25: ' + fr(1, 4) + ' = ' + fr(25, 100, '.'),
      '25 out of 100 is 25%.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, fr(1, 4) + ' <span class="m">=</span>', ctx, { post: '%' });
      return {
        check() {
          const v = ans.value();
          if (ans.is(25)) return true;
          ans.mark('bad');
          if (isNaN(v)) return PCT;
          if (ans.is(4)) return '4% is 4 cells out of 100. You shaded more than that. The 4 in ' + fr(1, 4) + ' is the number of equal parts, not the number of cells.';
          if (ans.is(14)) return '14 puts the digits 1 and 4 side by side. A percentage counts cells out of 100: how many did you shade?';
          if (ans.is(40)) return '40% would be 40 cells, which is 4 full rows. Count the cells you shaded.';
          if (ans.is(0.25)) return '0.25 is the decimal. A percentage counts the cells out of 100.';
          if (ans.is(1)) return '1% is a single cell. One quarter of the grid is many more cells than that.';
          return 'Per cent means out of 100. How many of the 100 cells did you shade?';
        },
        win: () => '25%. ' + fr(1, 4) + ' = ' + fr(25, 100, ',') + ' and 25 out of 100 is 25%.',
        won() { ans.mark('good'); ans.lock(); p1.grid.side('<p>' + mx(fr(1, 4) + ' = ' + fr(25, 100) + ' = 25%') + '</p>'); },
        solve() { ans.set('25'); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const count = k => '<p>' + k + ' of 100 cells shaded</p>';
    const grid = makeHundred(stage, { k: 0, tap: true, side: count }, () => ctx.touch(grid.k() > 0));
    return {
      grid,
      check() {
        const k = grid.k();
        if (k === 25) return true;
        grid.mark('bad');
        if (k === 4) return 'You shaded 4 cells. The 4 in ' + fr(1, 4) + ' means the grid is cut into 4 equal parts, and you shade one of those parts.';
        if (k === 14) return '14 puts the digits 1 and 4 side by side. Cut the 100 cells into 4 equal parts, then shade one part.';
        if (k === 40) return '40 cells is 4 full rows, which is 4 tenths of the grid. Cut the 100 cells into 4 equal parts, then shade one part.';
        if (k === 50) return 'That is half of the grid. A quarter is half of a half.';
        if (k === 20) return '20 cells is one fifth of the grid, because 5 lots of 20 make 100. You need 4 equal parts.';
        if (k === 75) return 'That is three quarters of the grid. Shade just one quarter.';
        if (k === 10) return 'One row is one tenth of the grid. A quarter is more than that.';
        if (k > 25) return 'That is more than a quarter. Four lots of your shading would not fit in the grid.';
        return 'That is less than a quarter. Four lots of your shading would not fill the grid. A quarter is half of a half.';
      },
      win: () => '25 cells. ' + mx('100 ÷ 4 = 25') + ', so one quarter of the grid is 25 of the 100 cells.',
      won() { grid.lock(); grid.mark('good'); },
      solve() { grid.set(25); },
      recap: () => fr(1, 4) + ' of the grid is 25 of the 100 cells.'
    };
  }
},

/* 6 */ {
  prompt: 'Write ' + fr(3, 5) + ' with a denominator of 100.',
  sub: 'The second strip is cut into 100 equal parts, with a darker line every 20 parts.',
  why: () => whyBox(wallPic([{ n: 5, k: 3 }, { n: 100, k: 60, groups: 20 }]), 25, [
    mx('100 ÷ 5 = 20') + ', so each fifth is 20 hundredths.',
    '3 fifths are ' + mx('3 × 20 = 60') + ' hundredths: ' + fr(3, 5) + ' = ' + fr(60, 100) + ' = 60%.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 5, k: 3 }, { n: 100, k: 0, groups: 20, lab: ['?', 100] }]);
    const bl = makeBlanks(ctl, fixedFr(3, 5) + EQ + missFr(100, 'top'), ctx, ['The missing numerator']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 60) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 35) return '35 puts the digits 3 and 5 side by side. Look at the strips: how many of the 100 small parts sit under the 3 shaded fifths?';
        if (v === 30) return '30 is 3 × 10. But 5 × 10 is 50, not 100. What was 5 multiplied by to make 100?';
        if (v === 20) return '20 is what 5 was multiplied by to make 100, and it is the number of small parts in one fifth. Three fifths are shaded.';
        if (v === 98) return '98 is 3 + 95. Adding the same number to the numerator and the denominator changes the amount. What was 5 multiplied by to make 100?';
        if (v === 3) return 'The parts are now much smaller, so the same amount needs more than 3 of them.';
        if (v === 300) return '300 is 3 × 100. The denominator was not multiplied by 100: 5 was multiplied by a smaller number to make 100.';
        if (v > 100) return 'That is more than the whole strip of 100 parts. ' + fr(3, 5) + ' is less than a whole.';
        return '5 was multiplied by a number to make 100. Multiply the numerator by the same number.';
      },
      win: () => '60. ' + fr(3, 5) + ' = ' + fr(60, 100, ',') + ' and 60 out of 100 is 60%.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 5, k: 3 }, { n: 100, k: 60, groups: 20 }]); wall.mark('good'); },
      solve() { bl.set([60]); }
    };
  }
},

/* 7 */ {
  prompt: 'Write ' + fr(7, 20) + ' as a decimal.',
  sub: 'A decimal counts tenths, hundredths or thousandths.',
  why: () => whyBox(wallPic([{ n: 20, k: 7 }, { n: 100, k: 35, groups: 5 }]), 25, [
    mx('20 × 5 = 100') + ', so multiply both numbers by 5: ' + fr(7, 20) + ' = ' + fr(35, 100, '.'),
    '35 hundredths is 3 tenths and 5 hundredths: 0.35.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 20, k: 7 }]);
    const ans = makeDecimal(ctl, fr(7, 20) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(0.35)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(0.72) || ans.is(0.720)) return '0.72 puts the digits of 7 and 20 side by side. A decimal counts tenths or hundredths, so first write ' + fr(7, 20) + ' with a denominator of 100.';
        if (ans.is(7.2) || ans.is(7.20)) return '7.2 is more than 7 wholes, but ' + fr(7, 20) + ' is less than half of one whole. First write ' + fr(7, 20) + ' with a denominator of 100.';
        if (ans.is(0.7)) return '0.7 is 7 tenths. These parts are twentieths, which are half the size of tenths. Write ' + fr(7, 20) + ' with a denominator of 100.';
        if (ans.is(3.5)) return '3.5 is more than 3 wholes, but ' + fr(7, 20) + ' is less than half of one whole. Which decimal place holds hundredths?';
        if (ans.is(35)) return '35 is the number of hundredths. Now write 35 hundredths as a decimal: it is less than 1.';
        if (ans.is(0.035)) return '0.035 is 35 thousandths. ' + fr(7, 20) + ' is a number of hundredths.';
        if (v >= 1) return fr(7, 20) + ' is less than one whole, so the decimal starts with 0 and a point.';
        return 'First write ' + fr(7, 20) + ' with a denominator of 100: 20 was multiplied by a number to make 100. Then write the hundredths as a decimal.';
      },
      win: () => '0.35. ' + fr(7, 20) + ' = ' + fr(35, 100, ',') + ' and 35 hundredths is 0.35.',
      won() { ans.mark('good'); ans.lock(); wall.setRows([{ n: 20, k: 7 }, { n: 100, k: 35, groups: 5 }]); wall.mark('good'); },
      solve() { ans.set('0.35'); }
    };
  }
},

/* 8 */ {
  prompt: 'This number line from 0 to 1 is cut into 10 equal steps. Choose every name for the point.',
  why: () => whyBox(tenPic({ at: 4, nums: true }), 25, [
    'The point is 4 of 10 equal steps: ' + fr(4, 10) + ' = ' + fr(2, 5) + ' = 0.4. In hundredths, ' + fr(4, 10) + ' = ' + fr(40, 100, ',') + ' which is 0.40 and 40%.',
    fr(4, 100) + ' is 0.04 and ' + fr(1, 4) + ' is 0.25. Both are to the left of this point.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(tenPic({ at: 4 })));
    const ch = makeChoices(ctl, [fr(2, 5), '40%', '0.40', fr(4, 100), fr(1, 4)].map(mx), ctx, true);
    ch.wrap.classList.add('fd-five');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && s.includes(0) && s.includes(1) && s.includes(2)) return true;
        if (s.includes(3)) { ch.mark(3, 'bad'); return fr(4, 100) + ' is 4 hundredths. One step on this line is 10 hundredths, so 4 hundredths is less than half of the first step.'; }
        if (s.includes(4)) { ch.mark(4, 'bad'); return fr(1, 4) + ' uses the digit 4, but it is one quarter: 25 hundredths. One step on this line is 10 hundredths, so that is two and a half steps from 0.'; }
        if (!s.includes(2)) return 'There is another name here. A zero on the end of a decimal does not change the number: how many tenths is 40 hundredths?';
        if (!s.includes(0)) return 'There is another name here. The point is 4 of 10 equal steps. Can ' + fr(4, 10) + ' be written with smaller numbers?';
        return 'There is another name here. The point is 4 tenths. How many hundredths is that?';
      },
      win: () => fr(2, 5, ',') + ' 40% and 0.40 all name this point. A zero on the end of a decimal does not change the number: 0.40 = 0.4.',
      won() { [0, 1, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1, 2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To change a fraction to a percentage, write it <b>out of 100</b>.',
  sub: fr(3, 5) + ' = ' + fr(60, 100) + ' = 60%. To get a decimal, read the hundredths: 0.60, which is 0.6.',
  show(stage) { stage.append(h('<div class="fd-wallbox">' + wallPic([{ n: 5, k: 3 }, { n: 100, k: 60, groups: 20 }]) + '</div>')); }
},

/* 10 */ {
  prompt: 'Write 45% as a fraction in simplest form.',
  why: () => whyBox(wallPic([{ n: 100, k: 45, groups: 5, lab: [45, 100] }, { n: 20, k: 9 }]), 25, [
    '45% means 45 out of 100: ' + fr(45, 100, '.') + ' The biggest number that divides both 45 and 100 is 5.',
    mx('45 ÷ 5 = 9') + ' and ' + mx('100 ÷ 5 = 20') + ', so 45% = ' + fr(9, 20, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, '<span class="m">45% =</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [9, 20], {
          own(a, b) {
            if (a === 45 && b === 100) return 'Right so far: 45% is 45 out of 100. Now simplify it. Find a number that divides both 45 and 100.';
            if (a === 4 && b === 5) return fr(4, 5) + ' uses the digits 4 and 5, but it is 80 out of 100. Per cent means out of 100, so start with 45 over 100.';
            if (a === 45 && b === 10) return 'The hidden denominator of a percentage is 100, not 10. ' + fr(45, 10) + ' is more than 4 wholes.';
            if (a === 9) return 'The numerator is right. Divide the denominator by the same number you divided the numerator by.';
            if (b === 20) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'Per cent means out of 100. Write 45 over 100, then divide both numbers by a number that divides both.'
        });
      },
      win: () => fr(9, 20, '.') + ' 45% = ' + fr(45, 100, ',') + ' and dividing both numbers by 5 gives ' + fr(9, 20, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([9, 20]); }
    };
  }
},

/* 11 */ {
  prompt: 'Write 0.8 as a fraction in simplest form.',
  why: () => whyBox(wallPic([{ n: 10, k: 8, groups: 2 }, { n: 5, k: 4 }]), 25, [
    '0.8 has one decimal place, so it is 8 tenths: ' + fr(8, 10, '.'),
    'Divide both numbers by 2: ' + mx('8 ÷ 2 = 4') + ' and ' + mx('10 ÷ 2 = 5') + ', so 0.8 = ' + fr(4, 5, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, '<span class="m">0.8 =</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [4, 5], {
          own(a, b) {
            if (a === 8 && b === 100) return fr(8, 100) + ' is 8 hundredths, which is 0.08. The 8 in 0.8 is in the first decimal place. What does that place count?';
            if (a === 8 && b === 10) return 'Right so far: 0.8 is 8 tenths. Now simplify it. Find a number that divides both 8 and 10.';
            if (a === 80 && b === 100) return 'That is the right amount: 80 hundredths. Now simplify it. Find the biggest number that divides both 80 and 100.';
            if (a === 1 && b === 8) return fr(1, 8) + ' puts the 8 on the bottom, but the 8 in 0.8 counts tenths. Start with 8 over 10.';
            if (a === 0 && b === 8) return 'The 0 in 0.8 shows there are no whole ones. The 8 counts tenths, so start with 8 over 10.';
            if (a === 4) return 'The numerator is right. Divide the denominator by the same number you divided the numerator by.';
            if (b === 5) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'The first decimal place counts tenths. Write 0.8 as a number of tenths, then simplify.'
        });
      },
      win: () => fr(4, 5, '.') + ' 0.8 is 8 tenths, and ' + fr(8, 10) + ' = ' + fr(4, 5, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([4, 5]); }
    };
  }
},

/* 12 */ {
  prompt: 'This grid has 12 and a half cells shaded: 12.5%. Write 12.5% as a decimal.',
  why: () => whyBox(hundredPic({ k: 12.5 }), 11, [
    '12.5% is 12.5 out of 100. 12 cells are 12 hundredths: 0.12.',
    'Half a cell is half a hundredth, which is 5 thousandths. So 12.5% = 0.125.'
  ]),
  then: {
    prompt: '0.125 has three decimal places, so it is 125 thousandths: ' + fr(125, 1000, '.') + ' Write it in simplest form.',
    why: () => whyBox(hundredPic({ k: 12.5 }), 11, [
      mx('125 ÷ 125 = 1') + ' and ' + mx('1000 ÷ 125 = 8') + ', so ' + fr(125, 1000) + ' = ' + fr(1, 8, '.'),
      'On the grid, 8 lots of 12.5 cells fill it: ' + mx('8 × 12.5 = 100') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeFrac(ctl, fr(125, 1000) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          return gradeFrac(bl, [1, 8], {
            own(a, b) {
              if (a === 125 && b === 1000) return 'That is the fraction you started with. Both numbers end in 5 or 0, so 5 divides both.';
              if (a === 25 && b === 200) return fr(25, 200) + ' is the right amount, but 25 and 200 can both still be divided by 25.';
              if (a === 5 && b === 40) return fr(5, 40) + ' is the right amount, but 5 and 40 can both still be divided by 5.';
              if (a === 1) return 'The numerator is right. How many lots of 125 make 1000?';
              if (b === 8) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
            },
            equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
            hint: 'That fraction is not equal to ' + fr(125, 1000) + '. Divide both numbers by 5, and keep dividing by 5 until you cannot.'
          });
        },
        win: () => fr(1, 8, '.') + ' So 12.5% = 0.125 = ' + fr(1, 8, '.') + ' You will meet this one again in later lessons.',
        won() { bl.mark('good'); bl.lock(); p1.grid.side('<p>' + mx('12.5% = 0.125 = ' + fr(1, 8)) + '</p>'); },
        solve() { bl.set([1, 8]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const grid = makeHundred(stage, { k: 12.5 });
    const ans = makeDecimal(ctl, '<span class="m">12.5% =</span>', ctx);
    return {
      grid,
      check() {
        const v = ans.value();
        if (ans.is(0.125)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(12.5)) return '12.5 without the % sign means more than 12 whole grids. Per cent means out of 100, and less than one grid is shaded.';
        if (ans.is(1.25)) return '1.25 is more than 1, and 1 is the whole grid. 12.5 out of 100 is less than one whole.';
        if (ans.is(0.12)) return '0.12 is the 12 whole cells. The half cell is missing: half of a hundredth needs a third decimal place.';
        if (ans.is(0.13)) return '0.13 is 13 whole cells. Only half of cell 13 is shaded, and half of a hundredth needs a third decimal place.';
        if (ans.is(0.1205)) return 'Half a hundredth is 5 thousandths. Thousandths are the third decimal place.';
        if (ans.is(0.0125)) return '0.0125 is about 1 cell. More than 12 cells are shaded, so there is 1 tenth.';
        if (v >= 1) return 'Less than one whole grid is shaded, so the decimal starts with 0 and a point.';
        return 'Start with the 12 whole cells as hundredths. Then half a cell is half a hundredth, which is 5 thousandths.';
      },
      win: () => '0.125. That is 12 hundredths and 5 thousandths.',
      won() { ans.mark('good'); ans.lock(); grid.mark('good'); grid.side('<p>' + mx('12.5% = 0.125') + '</p>'); },
      solve() { ans.set('0.125'); },
      recap: () => '12.5% = 0.125.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A percentage or a decimal is a fraction with a hidden denominator: <b>100</b> for a percentage, and <b>10, 100 or 1000</b> for a decimal.',
  sub: 'Count the decimal places: one place is tenths, two places is hundredths, three places is thousandths.',
  show(stage) {
    stage.append(h('<div class="fd-eqs">' + [['45%', fr(45, 100)], ['0.8', fr(8, 10)], ['0.35', fr(35, 100)], ['0.125', fr(125, 1000)]].map(e => '<span>' + mx(e[0] + ' = ' + e[1]) + '</span>').join('') + '</div>'));
  }
},

/* 14 */ {
  prompt: 'Three shops sell the same bike at the same price. Each one takes a different amount off. Which is the biggest discount?',
  why: () => whyBox(wallPic([{ name: [1, 4], n: 100, k: 25, groups: 10, lab: '25%' }, { name: '0.3', n: 100, k: 30, groups: 10, lab: '30%' }, { name: '28%', n: 100, k: 28, groups: 10, lab: '28%' }]), 25, [
    'Write all three as percentages. ' + fr(1, 4) + ' = ' + fr(25, 100) + ' = 25%, and 0.3 is 3 tenths = ' + fr(30, 100) + ' = 30%.',
    '25%, 30% and 28%: the biggest is 30%, which is 0.3.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [fr(1, 4) + ' off', '0.3 off', '28% off'].map(mx), ctx);
    ch.wrap.classList.add('fd-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 2) return '28 has the biggest digits, but the three numbers are in different forms. Write all three as percentages, then compare.';
        return fr(1, 4) + ' is 25 out of 100. Write the other two as percentages as well, then compare all three.';
      },
      win: () => '0.3 off. As percentages the discounts are 25%, 30% and 28%, and 30% is the biggest.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 15 */ {
  prompt: 'The crowd at this year’s show is 1.25 times the size of last year’s. Write 1.25 as a percentage.',
  sub: 'One whole grid is 1.',
  why: () => whyBox(twoPic(), 17, [
    'One whole grid is ' + fr(100, 100) + ' = 100%. The extra 0.25 is 25 hundredths: 25%.',
    mx('100% + 25% = 125%') + '. A number bigger than 1 is more than 100%.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(twoPic()));
    const ans = makeDecimal(ctl, '<span class="m">1.25 =</span>', ctx, { post: '%' });
    return {
      check() {
        const v = ans.value();
        if (ans.is(125)) return true;
        ans.mark('bad');
        if (isNaN(v)) return PCT;
        if (ans.is(1.25)) return '1.25% is only a little more than 1 cell. A percentage counts hundredths: how many cells are shaded in the two grids?';
        if (ans.is(12.5)) return '12.5% is about 12 cells. A percentage counts hundredths, and one whole grid is already 100 of them.';
        if (ans.is(25)) return '25% is only the extra part in the second grid. Count the whole first grid as well.';
        if (ans.is(100)) return '100% is the first grid on its own. Count the extra cells in the second grid as well.';
        if (v < 100) return '1.25 is more than 1 whole, and 1 whole is 100%. So the percentage must be more than 100.';
        return 'One whole grid is 100%. Add the percentage shown by the shaded cells in the second grid.';
      },
      win: () => '125%. One whole is 100% and the extra 0.25 is 25%. This year’s crowd is 125% of last year’s.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('125'); }
    };
  }
},

/* 16 */ {
  prompt: 'Is 0.5 the same as 5%? Agree or disagree with each student.',
  why: () => whyBox('<div class="fd-two"><figure>' + hundredPic({ k: 50 }) + '<figcaption>0.5</figcaption></figure><figure>' + hundredPic({ k: 5 }) + '<figcaption>5%</figcaption></figure></div>', 17, [
    '0.5 is 5 tenths: 5 full rows, which is 50 cells out of 100, or 50%.',
    '5% is 5 cells out of 100: 5 hundredths, or 0.05. The digits match but the numbers do not.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Yes. The digits are the same.”', agree: false,
        hint: 'On a hundred grid, 0.5 is 5 tenths. Is that the same shading as 5 cells?', why: 'The same digit in a different place is a different number.' },
      { who: who[1], say: '“No. 0.5 is 5 tenths, which is 50 hundredths, so it is 50%.”', agree: true,
        hint: 'One tenth is a full row of 10 cells. How many cells are in 5 rows?', why: '5 tenths = 50 hundredths = 50%.' },
      { who: who[2], say: '“No. 5% is 5 hundredths, which is 0.05.”', agree: true,
        hint: 'Per cent means out of 100. Which decimal place holds hundredths?', why: '5 out of 100 is 0 tenths and 5 hundredths.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. 0.5 = 50% and 5% = 0.05. To change form, think about the place value, not just the digits.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Out of 100'], [4, 'Fraction to percentage'], [9, 'Back to a fraction'], [13, 'Compare'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A fraction, a decimal and a percentage can all name the same number.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('16%') + '<span>Per cent means out of 100: 16% = ' + fr(16, 100) + ' = 0.16.</span></li>' +
    '<li>' + art(fr(3, 5)) + '<span>Fraction to percentage: write it out of 100. ' + fr(3, 5) + ' = ' + fr(60, 100) + ' = 60%.</span></li>' +
    '<li>' + art('0.8') + '<span>A decimal’s last place gives the denominator: 0.8 = ' + fr(8, 10, ',') + ' 0.35 = ' + fr(35, 100, ',') + ' 0.125 = ' + fr(125, 1000, '.') + '</span></li>' +
    '<li>' + art('30%') + '<span>To compare, put every number in the same form: ' + fr(1, 4, ',') + ' 0.3 and 28% are 25%, 30% and 28%.</span></li></ul>'));
}
