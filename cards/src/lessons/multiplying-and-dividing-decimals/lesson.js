// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['estimate'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// A calculation that must stay on one line of a prompt: non-breaking spaces as well as nowrap.
const ex = (s, after) => '<span class="md-nw">' + s.replace(/ /g, '\u00a0') + (after || '') + '</span>';
// k tenths as a decimal: 3 is 0.3, 12 is 1.2, 10 is 1.
const tenths = k => k % 10 === 0 ? String(k / 10) : (k / 10).toFixed(1);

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

// A whole-number answer. raw() is what was typed, to spot a decimal in a whole-number box.
function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    raw: () => inp.value.trim().replace(/\s+/g, ''),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
function makeDecimal(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="md-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const value = () => { const v = inp.value.replace(/\s+/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? parseFloat(v) : NaN; };
  return {
    value,
    is: want => Math.abs(value() - want) < 1e-9,
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a number using digits, with a decimal point if it needs one, like 0.75.';

// The controller for a card with one typed decimal.
// o: { want, wrong(v, is): this card's feedback for a wrong number (is(x) tests v against x), hint: the fallback, win, onwin }
function decCtl(ans, o) {
  return {
    check() {
      if (ans.is(o.want)) return true;
      ans.mark('bad');
      const v = ans.value();
      if (isNaN(v)) return DEC;
      return (o.wrong && o.wrong(v, x => Math.abs(v - x) < 1e-9)) || o.hint;
    },
    win: o.win,
    won() { ans.mark('good'); ans.lock(); if (o.onwin) o.onwin(); },
    solve() { ans.set(String(o.want)); }
  };
}

// A money answer in dollars and cents. 6.9, 6.90 and $6.90 are all read as 690 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="md-box"><span class="m">$</span>' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="9"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    cents: () => { const v = inp.value.trim().replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1'); return /^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(v) ? Math.round(parseFloat(v) * 100) : NaN; },
    mark: c => inp.classList.add(c),
    set: c => { inp.value = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2); },
    lock: () => { inp.disabled = true; }
  };
}
const MONEY = 'Type the amount in dollars and cents, like 3.20.';

// The hundred grid as a square 1 wide and 1 high: each column is 0.1 wide, each row is 0.1 high, each cell is 0.01 of the square.
// A block w columns wide and h rows high is shaded from the top left corner.
// o: { w, h, lab: true (the width and the height written on the block's edges as decimals), tap: true (the student shades the block) }
const GC = 20, GL = 38, GT = 24;
function gridSvg(o, live, at) {
  let s = '';
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    s += '<rect class="md-c' + (c < o.w && r < o.h ? ' on' : '') + '" x="' + (GL + c * GC) + '" y="' + (GT + r * GC) + '" width="' + GC + '" height="' + GC + '"/>';
  }
  s += '<rect class="md-go" x="' + GL + '" y="' + GT + '" width="200" height="200" rx="2"/>';
  if (o.w && o.h) {
    s += '<rect class="md-blk" x="' + GL + '" y="' + GT + '" width="' + o.w * GC + '" height="' + o.h * GC + '"/>';
    if (o.lab) {
      const xe = GL + o.w * GC, ye = GT + o.h * GC;
      s += '<path class="md-dim" d="M' + GL + ' ' + (GT - 4) + 'v-4H' + xe + 'v4M' + (GL - 4) + ' ' + GT + 'h-4V' + ye + 'h4"/>' +
        '<text class="md-dt" x="' + (GL + xe) / 2 + '" y="' + (GT - 11) + '" text-anchor="middle">' + tenths(o.w) + '</text>' +
        '<text class="md-dt" x="' + (GL - 11) + '" y="' + ((GT + ye) / 2 + 5) + '" text-anchor="end">' + tenths(o.h) + '</text>';
    }
  }
  if (live) {
    for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) {
      s += '<rect class="md-ch" data-c="' + c + '" data-r="' + r + '" tabindex="' + (c === at[0] && r === at[1] ? 0 : -1) + '" role="button" aria-pressed="' + (c <= o.w && r <= o.h) +
        '" aria-label="Column ' + c + ', row ' + r + '" x="' + (GL + (c - 1) * GC) + '" y="' + (GT + (r - 1) * GC) + '" width="' + GC + '" height="' + GC + '"/>';
    }
  }
  return '<svg viewBox="0 0 ' + (GL + 204) + ' ' + (GT + 204) + '" role="' + (live ? 'group' : 'img') + '" aria-label="A square cut into 10 columns and 10 rows. ' +
    (o.w && o.h ? 'A block ' + plural(o.w, 'column') + ' wide and ' + plural(o.h, 'row') + ' high is shaded from the top left corner.' : 'Nothing is shaded.') + '">' + s + '</svg>';
}
const gridPic = o => '<div class="md-grid">' + gridSvg(o, false) + '</div>';

// The grid on a card. With tap: tapping a cell shades the block from the top left corner to that cell, and tapping the
// block's far corner again clears it. Arrow keys move between cells; Enter or Space shades. side: HTML beside the grid, or a function of (w, h).
function makeGrid(host, o, onchange) {
  o = Object.assign({ w: 0, h: 0 }, o);
  const box = h('<div class="md-hbox"><div class="md-grid"></div><div class="md-side"></div></div>');
  const gridEl = box.firstElementChild, sideEl = box.lastElementChild;
  let locked = false, at = [1, 1], side = o.side;
  function draw(focus) {
    gridEl.innerHTML = gridSvg(o, o.tap && !locked, at);
    sideEl.innerHTML = typeof side === 'function' ? side(o.w, o.h) : side || '';
    if (focus) { const el = gridEl.querySelector('.md-ch[data-c="' + at[0] + '"][data-r="' + at[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(c, r, key) {
    if (locked) return;
    at = [c, r];
    if (o.w === c && o.h === r) { o.w = 0; o.h = 0; } else { o.w = c; o.h = r; }
    gridEl.classList.remove('bad', 'good');
    draw(key);
    if (onchange) onchange();
  }
  gridEl.addEventListener('click', e => { const el = e.target.closest('.md-ch'); if (el) tap(+el.dataset.c, +el.dataset.r, false); });
  gridEl.addEventListener('keydown', e => {
    const el = e.target.closest('.md-ch');
    if (!el) return;
    const c = +el.dataset.c, r = +el.dataset.r, move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (move) { e.preventDefault(); const nc = c + move[0], nr = r + move[1]; if (nc >= 1 && nc <= 10 && nr >= 1 && nr <= 10) { at = [nc, nr]; draw(true); } }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tap(c, r, true); }
  });
  draw();
  host.append(box);
  return {
    w: () => o.w, h: () => o.h,
    set(w, hh) { o.w = w; o.h = hh; draw(); },
    label() { o.lab = true; draw(); },
    side(s) { side = s; draw(); },
    mark(c) { gridEl.classList.remove('bad', 'good'); if (c) gridEl.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// "How many fit" on a number line from 0: a yellow strip for the amount, cut by equal jumps. Every jump carries its number.
// o: { hi: the whole number at the right end, den: steps in one whole (10 for tenths, 2 for halves, 4 for quarters), step: steps in one jump,
//      amt: steps in the amount (default: the whole line), n: jumps drawn, tap: true (each tap adds the next jump), end: a label under the end of the amount }
const FX0 = 30, FX1 = 450, FY = 64;
const fitMax = o => Math.floor((o.amt || o.hi * o.den) / o.step);
function fitSvg(o, live) {
  const N = o.hi * o.den, X = k => FX0 + k / N * (FX1 - FX0), amt = o.amt || N, n = o.n || 0, f = v => v.toFixed(1), H = FY + (o.end ? 56 : 36);
  let s = '<rect class="md-amt" x="' + FX0 + '" y="' + (FY - 16) + '" width="' + f(X(amt) - FX0) + '" height="16"/>';
  s += '<line class="md-ax" x1="' + FX0 + '" y1="' + FY + '" x2="' + (FX1 + 14) + '" y2="' + FY + '"/>';
  for (let k = 0; k <= N; k++) {
    const big = k % o.den === 0;
    s += '<line class="md-tk' + (big ? '' : ' s') + '" x1="' + f(X(k)) + '" y1="' + (FY - (big ? 16 : 0)) + '" x2="' + f(X(k)) + '" y2="' + (FY + (big ? 10 : 6)) + '"/>';
    if (big) s += '<text class="md-int" x="' + f(X(k)) + '" y="' + (FY + 29) + '" text-anchor="middle">' + k / o.den + '</text>';
  }
  if (o.end) {
    s += '<line class="md-el" x1="' + f(X(amt)) + '" y1="' + (FY + 6) + '" x2="' + f(X(amt)) + '" y2="' + (FY + 36) + '"/>' +
      '<text class="md-int" x="' + f(X(amt)) + '" y="' + (FY + 52) + '" text-anchor="middle">' + o.end + '</text>';
  }
  for (let j = 0; j < n; j++) {
    const xa = X(j * o.step), xb = X((j + 1) * o.step), xm = (xa + xb) / 2;
    s += '<path class="md-jump" d="M' + f(xa) + ' ' + (FY - 18) + 'Q' + f(xm) + ' ' + (FY - 50) + ' ' + f(xb) + ' ' + (FY - 18) + '"/>' +
      '<line class="md-cut" x1="' + f(xb) + '" y1="' + (FY - 18) + '" x2="' + f(xb) + '" y2="' + FY + '"/>' +
      '<text class="md-num" x="' + f(xm) + '" y="' + (FY - 40) + '" text-anchor="middle">' + (j + 1) + '</text>';
  }
  if (live && o.tap) s += '<rect class="md-hit" tabindex="0" role="button" aria-label="Add a jump. ' + plural(n, 'jump') + ' so far." x="0" y="0" width="480" height="' + H + '"/>';
  return '<svg class="md-fit" viewBox="0 0 480 ' + H + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="A number line from 0 to ' + o.hi + ' with ' + o.den +
    ' equal steps in each whole. A strip from 0 covers ' + amt + ' steps. ' + plural(n, 'jump') + ' drawn from 0, each ' + plural(o.step, 'step') + ' long.">' + s + '</svg>';
}
const fitPic = o => '<div class="md-fitbox">' + fitSvg(o, false) + '</div>';
function makeFit(host, o, onchange) {
  o = Object.assign({ n: 0 }, o);
  const box = h('<div class="md-fitbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = fitSvg(o, !locked) + (o.tap && !locked ? '<p class="md-tip">' + (o.n < fitMax(o) ? 'Tap the line to add a jump.' : 'No more jumps fit.') + '</p>' : '');
    if (focus) { const el = box.querySelector('.md-hit'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key) {
    if (locked || o.n >= fitMax(o)) return;
    o.n++; draw(key);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { if (e.target.closest('.md-hit')) tap(false); });
  box.addEventListener('keydown', e => {
    if (!e.target.closest('.md-hit') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(true);
  });
  draw();
  host.append(box);
  return {
    n: () => o.n,
    full() { o.n = fitMax(o); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A bar cut into parts, each drawn to scale. parts: [{ w: size, t: text in the part, cap: text under it, on: false leaves it white }]. top: a label for the whole bar.
function barPic(parts, top) {
  const total = parts.reduce((a, p) => a + p.w, 0), W = 400, x0 = 10, y0 = top ? 30 : 6, BH = 44;
  const caps = parts.some(p => p.cap);
  let x = x0, s = '';
  if (top) {
    s += '<path class="md-dim" d="M' + x0 + ' ' + (y0 - 5) + 'v-5H' + (x0 + W) + 'v5"/><text class="md-dt" x="' + (x0 + W / 2) + '" y="' + (y0 - 15) + '" text-anchor="middle">' + top + '</text>';
  }
  parts.forEach(p => {
    const w = p.w / total * W;
    s += '<rect class="md-bp' + (p.on === false ? '' : ' on') + '" x="' + x.toFixed(1) + '" y="' + y0 + '" width="' + w.toFixed(1) + '" height="' + BH + '"/>';
    if (p.t) s += '<text class="md-bt" x="' + (x + w / 2).toFixed(1) + '" y="' + (y0 + BH / 2 + 6) + '" text-anchor="middle">' + p.t + '</text>';
    if (p.cap) s += '<text class="md-bc" x="' + (x + w / 2).toFixed(1) + '" y="' + (y0 + BH + 19) + '" text-anchor="middle">' + p.cap + '</text>';
    x += w;
  });
  const say = (top ? 'A bar for ' + top + ', ' : 'A bar ') + 'cut into ' + plural(parts.length, 'part') + ': ' + parts.map(p => [p.cap, p.t].filter(Boolean).join(' ')).join(', ') + '.';
  return '<div class="md-barbox"><svg class="md-bar" viewBox="0 0 420 ' + (y0 + BH + (caps ? 28 : 6)) + '" role="img" aria-label="' + say + '">' + s + '</svg></div>';
}

// A rectangle 4.2 wide and 3.1 high on unit squares, with the 4 by 3 block of whole squares shaded: the estimate inside the product.
function estPic() {
  const U = 40, x0 = 40, y0 = 26;
  let s = '<rect class="md-bp" x="' + x0 + '" y="' + y0 + '" width="' + 4.2 * U + '" height="' + 3.1 * U + '"/>' +
    '<rect class="md-bp on" x="' + x0 + '" y="' + y0 + '" width="' + 4 * U + '" height="' + 3 * U + '"/>';
  for (let i = 1; i <= 4; i++) s += '<line class="md-ul" x1="' + (x0 + i * U) + '" y1="' + y0 + '" x2="' + (x0 + i * U) + '" y2="' + (y0 + 3.1 * U) + '"/>';
  for (let i = 1; i <= 3; i++) s += '<line class="md-ul" x1="' + x0 + '" y1="' + (y0 + i * U) + '" x2="' + (x0 + 4.2 * U) + '" y2="' + (y0 + i * U) + '"/>';
  s += '<rect class="md-go" x="' + x0 + '" y="' + y0 + '" width="' + 4.2 * U + '" height="' + 3.1 * U + '"/>' +
    '<path class="md-dim" d="M' + x0 + ' ' + (y0 - 4) + 'v-4H' + (x0 + 4.2 * U) + 'v4M' + (x0 - 4) + ' ' + y0 + 'h-4V' + (y0 + 3.1 * U) + 'h4"/>' +
    '<text class="md-dt" x="' + (x0 + 2.1 * U) + '" y="' + (y0 - 12) + '" text-anchor="middle">4.2</text>' +
    '<text class="md-dt" x="' + (x0 - 12) + '" y="' + (y0 + 1.55 * U + 5) + '" text-anchor="end">3.1</text>';
  return '<div class="md-est"><svg viewBox="0 0 216 156" role="img" aria-label="A rectangle 4.2 wide and 3.1 high drawn on unit squares. A block of 4 by 3 whole squares is shaded, with thin strips left over on the right and along the bottom.">' + s + '</svg></div>';
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="md-wy"><div class="md-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="md-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- cards ---------- */
const CELL = 'Each small cell is 0.01 of the square.';
const cellsSide = (w, hh) => '<p>' + mx(w + ' × ' + hh + ' = ' + w * hh) + ' cells</p>';
// A card with a fixed block on the grid and a typed product. o: { w, h, want, wrong, hint, win }
function blockCard(stage, ctl, ctx, o) {
  const grid = makeGrid(stage, { w: o.w, h: o.h, lab: true });
  const ans = makeDecimal(ctl, mx(tenths(o.w) + ' × ' + tenths(o.h) + ' ='), ctx);
  return decCtl(ans, Object.assign({}, o, {
    onwin() { grid.mark('good'); grid.side(cellsSide(o.w, o.h) + '<p>' + mx(tenths(o.w) + ' × ' + tenths(o.h) + ' = ' + o.want) + '</p>'); }
  }));
}
const PLANK = n => ({ hi: 3, den: 10, step: 3, amt: 24, end: '2.4', n });
const TWELVE = n => ({ hi: 2, den: 10, step: 3, amt: 12, end: '1.2', n });
const HALVES = n => ({ hi: 6, den: 2, step: 1, n });
const THIRTYSIX = n => ({ hi: 4, den: 10, step: 4, amt: 36, end: '3.6', n });

const cards = [

/* 1 */ {
  prompt: 'A tile is 0.3 m wide and 0.2 m high. The grid is a square 1 m wide and 1 m high. Shade the tile.',
  sub: 'Tilers price a job by the square metre, so they need the area of each tile. Every column is 0.1 m wide and every row is 0.1 m high. Tap a cell to shade a block from the top left corner to it.',
  why: () => whyBox(gridPic({ w: 3, h: 2, lab: true }), 11, [
    'Each column is 0.1 m wide, so 0.3 m is 3 columns. Each row is 0.1 m high, so 0.2 m is 2 rows.',
    'The tile is the block where the 3 columns and the 2 rows cross: ' + mx('3 × 2 = 6') + ' cells.'
  ]),
  then: {
    prompt: 'The tile covers 6 cells, and each small cell is 0.01 of the square. What is ' + ex('0.3 × 0.2?'),
    why: () => whyBox(gridPic({ w: 3, h: 2, lab: true }), 11, [
      'The block is 3 tenths wide and 2 tenths high, and it covers ' + mx('3 × 2 = 6') + ' cells.',
      'Each cell is 1 hundredth, so the block is 6 hundredths: ' + mx('0.3 × 0.2 = 0.06') + '. That is 0.06 of a square metre.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, mx('0.3 × 0.2 ='), ctx);
      return decCtl(ans, {
        want: 0.06,
        wrong(v, is) {
          if (is(0.6)) return '0.6 is 6 tenths. One tenth of the square is a full row of 10 cells, so 0.6 would be 60 cells. Count the cells in the tile.';
          if (is(6)) return '6 is the number of cells. Each cell is only 0.01 of the square, so the tile is much less than 1.';
          if (is(0.5)) return '0.5 is ' + mx('0.3 + 0.2') + ', which adds the two lengths. Multiplying gives the block of cells where the 3 columns and the 2 rows cross.';
          if (is(0.006)) return '0.006 is 6 thousandths. Each cell is one hundredth, and hundredths are the second decimal place.';
          if (v >= 1) return 'The tile sits inside one square, so the answer is less than 1.';
        },
        hint: 'Count the cells in the tile. Each one is 1 hundredth of the square, and hundredths are the second decimal place.',
        win: () => '0.06. The tile covers 6 cells and each cell is 1 hundredth, so ' + mx('0.3 × 0.2 = 0.06') + ', not 0.6.',
        onwin() { p1.grid.side(cellsSide(3, 2) + '<p>' + mx('0.3 × 0.2 = 0.06') + '</p>'); }
      });
    }
  },
  build(stage, ctl, ctx) {
    const live = (w, hh) => w ? '<p>' + plural(w, 'column') + ' wide</p><p>' + plural(hh, 'row') + ' high</p>' : '<p>Nothing shaded yet</p>';
    const grid = makeGrid(stage, { tap: true, side: live }, () => ctx.touch(grid.w() > 0));
    return {
      grid,
      check() {
        const w = grid.w(), hh = grid.h();
        if (w === 3 && hh === 2) return true;
        grid.mark('bad');
        const yours = 'Your block is ' + tenths(w) + ' m wide and ' + tenths(hh) + ' m high. ';
        if (w === 2 && hh === 3) return yours + 'That is the tile turned on its side. The width goes across and the height goes down.';
        if (w === 3) return 'The width is right. ' + yours + 'Each row is 0.1 m high, so change the number of rows.';
        if (hh === 2) return 'The height is right. ' + yours + 'Each column is 0.1 m wide, so change the number of columns.';
        if (w * hh === 6) return yours + 'It covers the same area as the tile, but it is not the tile’s shape. Match the width first, then the height.';
        return yours + 'Each column is 0.1 m wide and each row is 0.1 m high. Match the width first, then the height.';
      },
      win: () => 'The tile is 3 columns wide and 2 rows high, so it covers ' + mx('3 × 2 = 6') + ' cells.',
      won() { grid.lock(); grid.label(); grid.mark('good'); grid.side(cellsSide(3, 2)); },
      solve() { grid.set(3, 2); },
      recap: () => 'A tile 0.3 m wide and 0.2 m high is 3 columns by 2 rows.'
    };
  }
},

/* 2 */ {
  prompt: 'A bigger tile is 0.4 m wide and 0.7 m high. What is ' + ex('0.4 × 0.7?'),
  sub: CELL,
  why: () => whyBox(gridPic({ w: 4, h: 7, lab: true }), 11, [
    'The block is 4 columns wide and 7 rows high: ' + mx('4 × 7 = 28') + ' cells.',
    'Each cell is 1 hundredth, so the block is 28 hundredths: ' + mx('0.4 × 0.7 = 0.28') + '.'
  ]),
  build(stage, ctl, ctx) {
    return blockCard(stage, ctl, ctx, {
      w: 4, h: 7, want: 0.28,
      wrong(v, is) {
        if (is(2.8)) return '2.8 is more than 2 whole squares. The tile sits inside one square, so the answer is less than 1.';
        if (is(0.028)) return '0.028 is 28 thousandths. Each cell is one hundredth, and hundredths end at the second decimal place.';
        if (is(28)) return '28 is the number of cells. Each cell is only 0.01 of the square, so the tile is less than 1.';
        if (is(1.1)) return '1.1 is ' + mx('0.4 + 0.7') + ', which adds the two lengths. Multiplying gives the block of cells where the columns and the rows cross.';
        if (v >= 1) return 'The tile sits inside one square, so the answer is less than 1.';
      },
      hint: 'Count the cells in the block: the number of columns times the number of rows. Each cell is 1 hundredth of the square.',
      win: () => '0.28. The block is ' + mx('4 × 7 = 28') + ' cells, and 28 hundredths is 0.28.'
    });
  }
},

/* 3 */ {
  prompt: 'This block is 0.5 wide and 0.5 high. What is ' + ex('0.5 × 0.5?'),
  sub: CELL,
  why: () => whyBox(gridPic({ w: 5, h: 5, lab: true }), 11, [
    'The block is 5 columns wide and 5 rows high: ' + mx('5 × 5 = 25') + ' cells.',
    '25 hundredths is 0.25. Half of a half is a quarter, and 0.25 is smaller than 0.5.'
  ]),
  build(stage, ctl, ctx) {
    return blockCard(stage, ctl, ctx, {
      w: 5, h: 5, want: 0.25,
      wrong(v, is) {
        if (is(2.5)) return '2.5 is more than 2 whole squares. The block sits inside one square, so the answer is less than 1.';
        if (is(1)) return '1 is ' + mx('0.5 + 0.5') + ', which adds. 1 would be the whole square, and the block covers only part of it.';
        if (is(0.5)) return '0.5 is half of the square, which is 50 cells. The block is smaller than that: count its cells.';
        if (is(25)) return '25 is the number of cells. Each cell is only 0.01 of the square, so the block is less than 1.';
        if (is(0.025)) return '0.025 is 25 thousandths. Each cell is one hundredth, and hundredths end at the second decimal place.';
        if (v >= 1) return 'The block sits inside one square, so the answer is less than 1.';
      },
      hint: 'Count the cells in the block: the number of columns times the number of rows. Each cell is 1 hundredth of the square.',
      win: () => '0.25. The block is ' + mx('5 × 5 = 25') + ' cells, and 25 hundredths is 0.25. The answer is smaller than 0.5.'
    });
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Tenths times tenths are <b>hundredths</b>.',
  sub: '3 tenths × 2 tenths = 6 hundredths, so ' + mx('0.3 × 0.2 = 0.06') + '. The answer has two decimal places, not one.',
  show(stage) { stage.append(h('<div class="md-hbox">' + gridPic({ w: 3, h: 2, lab: true }) + '<div class="md-side">' + cellsSide(3, 2) + '<p>' + mx('0.3 × 0.2 = 0.06') + '</p></div></div>')); }
},

/* 5 */ {
  prompt: 'You know that ' + ex('3 × 4 = 12.') + ' So what is ' + ex('0.3 × 4?'),
  sub: '0.3 is 3 tenths.',
  why: () => whyBox(fitPic(TWELVE(4)), 22, [
    'Four jumps of 3 tenths make ' + mx('3 × 4 = 12') + ' tenths.',
    '12 tenths is 1 whole and 2 tenths: ' + mx('0.3 × 4 = 1.2') + '. The digits are the same as in 12, and the answer is ten times smaller.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('0.3 × 4 ='), ctx);
    return decCtl(ans, {
      want: 1.2,
      wrong(v, is) {
        if (is(0.12)) return '0.12 is less than 0.3. Four lots of 0.3 must be more than one lot of 0.3.';
        if (is(12)) return '12 is ' + mx('3 × 4') + '. Here the first number is 0.3, which is less than 1, so four lots of it are less than 4.';
        if (is(4.3)) return '4.3 is ' + mx('0.3 + 4') + ', which adds. Four lots of 0.3 are less than four lots of 1.';
        if (v >= 4) return '0.3 is less than 1, so four lots of it are less than 4.';
        if (v <= 0.3) return 'Four lots of 0.3 must be more than one lot of 0.3.';
      },
      hint: '0.3 is 3 tenths, so four lots of it are 12 tenths. How many wholes is that, and how many tenths are left over?',
      win: () => '1.2. Four lots of 3 tenths are 12 tenths, which is 1.2.'
    });
  }
},

/* 6 */ {
  prompt: 'Before you work out ' + ex('4.2 × 3.1,') + ' estimate it. Round each number to the nearest whole number, then multiply.',
  why: () => whyBox(estPic(), 12, [
    '4.2 is close to 4 and 3.1 is close to 3, so ' + mx('4.2 × 3.1') + ' is about ' + mx('4 × 3 = 12') + '.',
    'In the picture, the 12 whole squares are shaded. The thin strips are the extra, so the exact answer is a little more than 12.'
  ]),
  then: {
    prompt: 'A calculator shows ' + ex('42 × 31 = 1302.') + ' Use your estimate to choose ' + ex('4.2 × 3.1.'),
    why: () => whyBox(estPic(), 12, [
      'The digits are 1302 and the estimate is 12. Only 13.02 is close to 12.',
      '4.2 is 42 tenths and 3.1 is 31 tenths. Tenths times tenths are hundredths, and 1302 hundredths is 13.02.'
    ]),
    build(stage, ctl, ctx) {
      const ch = makeChoices(ctl, ['1.302', '13.02', '130.2', '1302'].map(mx), ctx);
      ch.wrap.classList.add('md-four');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return '1.302 is close to 1. Your estimate was 12, so this is about ten times too small.';
          if (s === 2) return '130.2 is about ten times your estimate of 12. Which choice is close to 12?';
          return '1302 is ' + mx('42 × 31') + '. Both 4.2 and 3.1 are ten times smaller than those numbers, and your estimate was 12.';
        },
        win: () => '13.02. The digits are 1302, and the estimate of 12 shows where the decimal point goes.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, mx('4.2 × 3.1') + ' is about', ctx);
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 12 || (/^\d+\.0+$/.test(raw) && parseFloat(raw) === 12)) return true;
        ans.mark('bad');
        if (/^\d*\.\d+$/.test(raw)) return 'An estimate uses easy numbers. Round 4.2 and 3.1 to whole numbers first, then multiply those.';
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 7) return '7 is ' + mx('4 + 3') + ', which adds the rounded numbers. Multiply them.';
        if (v === 15 || v === 16 || v === 20) return 'Round to the nearest whole number. 4.2 is closer to 4 than to 5, and 3.1 is closer to 3 than to 4.';
        if (v === 1302) return '1302 is ' + mx('42 × 31') + '. Round 4.2 and 3.1 to the nearest whole numbers and multiply those.';
        return '4.2 is close to 4 and 3.1 is close to 3. Multiply those two whole numbers.';
      },
      win: () => 'About 12. ' + mx('4 × 3 = 12') + ', so ' + mx('4.2 × 3.1') + ' is a little more than 12.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('12'); },
      recap: () => mx('4.2 × 3.1') + ' is about ' + mx('4 × 3 = 12') + '.'
    };
  }
},

/* 7 */ {
  prompt: 'What is ' + ex('0.25 × 8?'),
  sub: '0.25 is the decimal for one quarter.',
  why: () => whyBox(barPic([{ w: 2, t: '2' }, { w: 2, t: '2', on: false }, { w: 2, t: '2', on: false }, { w: 2, t: '2', on: false }], '8'), 22, [
    '0.25 is one quarter, so ' + mx('0.25 × 8') + ' is a quarter of 8: ' + mx('8 ÷ 4 = 2') + '.',
    'Check the digits: ' + mx('25 × 8 = 200') + ', and 0.25 is 100 times smaller than 25, so the answer is ' + mx('200 ÷ 100 = 2') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('0.25 × 8 ='), ctx);
    return decCtl(ans, {
      want: 2,
      wrong(v, is) {
        if (is(0.2)) return '0.2 is less than 0.25. Eight lots of 0.25 must be more than one lot of 0.25.';
        if (is(20)) return '20 is more than 8. 0.25 is less than 1, so 8 lots of it are less than 8.';
        if (is(200)) return '200 is ' + mx('25 × 8') + '. 0.25 is less than 1, so 8 lots of it are less than 8.';
        if (is(8.25)) return '8.25 is ' + mx('0.25 + 8') + ', which adds. 0.25 is less than 1, so 8 lots of it are less than 8.';
        if (v >= 8) return '0.25 is less than 1, so 8 lots of it are less than 8.';
        if (v <= 0.25) return 'Eight lots of 0.25 must be more than one lot of 0.25.';
      },
      hint: '0.25 is one quarter. Four lots of 0.25 make 1 whole, so think about what 8 lots make.',
      win: () => '2. 0.25 is one quarter, and a quarter of 8 is 2.'
    });
  }
},

/* 8 */ {
  prompt: 'Apples cost $4.60 a kilogram. How much do 1.5 kg of apples cost?',
  sub: '1.5 kg is 1 kg and another half a kilogram.',
  why: () => whyBox(barPic([{ w: 1, t: '$4.60', cap: '1 kg' }, { w: .5, t: '$2.30', cap: '0.5 kg' }]), 22, [
    '1 kg costs $4.60. Half a kilogram costs half of that: $2.30.',
    mx('$4.60 + $2.30 = $6.90') + ', so ' + mx('1.5 × 4.60 = 6.90') + '. The estimate ' + mx('2 × 5 = 10') + ' is a little high, because both numbers were rounded up.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeMoney(ctl, 'Cost of 1.5 kg:', ctx);
    return {
      check() {
        const c = ans.cents();
        if (c === 690) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 610) return '$6.10 is ' + mx('1.5 + 4.60') + ', which adds the mass to the price. Find the cost of 1 kg and the cost of half a kilogram, then add those.';
        if (c === 6900) return 'Estimate first: about 2 kg at about $5 a kilogram is about $10. $69 is far too much.';
        if (c === 69) return 'One kilogram already costs $4.60, so 1.5 kg must cost more than that.';
        if (c === 460) return '$4.60 is the cost of 1 kg. Add the cost of the extra half a kilogram.';
        if (c === 230) return '$2.30 is the cost of the half a kilogram alone. Add the cost of the 1 kg as well.';
        if (c === 920) return '$9.20 is the cost of 2 kg. The apples weigh 1.5 kg.';
        if (c < 460) return 'One kilogram already costs $4.60, so 1.5 kg must cost more than that.';
        if (c > 920) return 'Two kilograms would cost $9.20, so 1.5 kg must cost less than that.';
        return '1 kg costs $4.60, and half a kilogram costs half of $4.60. Add the two amounts.';
      },
      win: () => '$6.90. That is $4.60 for 1 kg and $2.30 for the half a kilogram.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(690); }
    };
  }
},

/* 9 */ {
  prompt: 'What is ' + ex('7 × 0.9?'),
  sub: 'Before you type, decide: will the answer be more than 7 or less than 7?',
  why: () => whyBox(fitPic({ hi: 7, den: 10, step: 9, amt: 63, n: 7 }), 22, [
    'Each jump is 0.9, a little less than 1. Seven jumps stop a little short of 7.',
    mx('7 × 9 = 63') + ', and 63 tenths is 6.3. Multiplying by a number less than 1 gives a smaller number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('7 × 0.9 ='), ctx);
    return decCtl(ans, {
      want: 6.3,
      wrong(v, is) {
        if (is(7)) return '7 is ' + mx('7 × 1') + '. 0.9 is a little less than 1, so 7 lots of 0.9 are a little less than 7.';
        if (v > 7) return 'That is more than 7. 0.9 is less than 1, so 7 lots of 0.9 are less than 7 lots of 1. Multiplying does not always make a number bigger.';
        if (is(0.63)) return '0.63 is less than 1. 0.9 is close to 1, so 7 lots of it are close to 7.';
        if (v < 6) return '0.9 is close to 1, so 7 lots of it are close to 7, and a little less.';
      },
      hint: 'Work out ' + mx('7 × 9') + ' for the digits. Then use the estimate ' + mx('7 × 1') + ' to place the decimal point.',
      win: () => '6.3. That is less than 7, because 0.9 is less than 1.'
    });
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Estimate</b> first. The estimate tells you where the <b>decimal point</b> goes.',
  sub: mx('4.2 × 3.1') + ' is about ' + mx('4 × 3 = 12') + ', so the digits 1302 are 13.02. An estimate also shows which way the answer moves: ' + mx('7 × 0.9') + ' is less than 7.',
  show(stage) { stage.append(h(estPic())); }
},

/* 11 */ {
  prompt: 'How many jumps of 0.5 fit in 6? That is ' + ex('6 ÷ 0.5.'),
  sub: 'The yellow strip is 6. Each jump is 0.5.',
  why: () => whyBox(fitPic(HALVES(12)), 22, [
    'Two jumps of 0.5 fit in every 1, and there are 6 ones: ' + mx('6 × 2 = 12') + ' jumps.',
    mx('6 ÷ 0.5 = 12') + '. The answer is bigger than 6, because 0.5 is less than 1.'
  ]),
  build(stage, ctl, ctx) {
    const fit = makeFit(stage, Object.assign(HALVES(0), { tap: true }));
    const ans = makeDecimal(ctl, mx('6 ÷ 0.5 ='), ctx);
    return decCtl(ans, {
      want: 12,
      wrong(v, is) {
        if (is(3)) return '3 is half of 6, which is ' + mx('6 ÷ 2') + '. Dividing by 0.5 asks how many jumps of 0.5 fit in 6.';
        if (is(1.2)) return '1.2 is less than 6. More than one jump of 0.5 fits in every 1, so far more than 1.2 jumps fit in 6.';
        if (is(6)) return '6 jumps of 0.5 only reach 3. Keep adding jumps to the end of the strip.';
        if (is(6.5) || is(5.5)) return 'Adding or subtracting 0.5 is a different question. Count how many jumps of 0.5 fit along the strip.';
        if (v < 6) return 'Each jump is shorter than 1, so more than one fits in every 1. The count must be more than 6.';
      },
      hint: 'Tap the line until no more jumps fit, then read the number on the last jump.',
      win: () => '12. Two jumps of 0.5 fit in every 1, so ' + mx('6 ÷ 0.5 = 12') + ': more than 6.',
      onwin() { fit.full(); fit.lock(); fit.mark('good'); }
    });
  }
},

/* 12 */ {
  prompt: 'What is ' + ex('1.2 ÷ 0.3?') + ' Think of it as 12 tenths ÷ 3 tenths.',
  sub: 'The yellow strip is 1.2. Each small step on the line is 0.1.',
  why: () => whyBox(fitPic(TWELVE(4)), 22, [
    '1.2 is 12 tenths and 0.3 is 3 tenths. How many lots of 3 tenths fit in 12 tenths? ' + mx('12 ÷ 3 = 4') + '.',
    'Four jumps of 0.3 reach 1.2 exactly, so ' + mx('1.2 ÷ 0.3 = 4') + '.'
  ]),
  build(stage, ctl, ctx) {
    const fit = makeFit(stage, TWELVE(0));
    const ans = makeDecimal(ctl, mx('1.2 ÷ 0.3 ='), ctx);
    return decCtl(ans, {
      want: 4,
      wrong(v, is) {
        if (is(0.4)) return '0.4 is less than 1, which would mean that 0.3 does not fit into 1.2 even once. Look at the strip: 0.3 fits several times.';
        if (is(0.36)) return '0.36 is ' + mx('1.2 × 0.3') + ', which multiplies. Dividing asks how many lots of 0.3 fit in 1.2.';
        if (is(40)) return '40 lots of 0.3 would be 12, which is ten times the strip. Count in tenths: 12 tenths ÷ 3 tenths.';
        if (is(0.9) || is(1.5)) return 'Adding or subtracting 0.3 is a different question. How many lots of 0.3 fit in 1.2?';
        if (v < 1) return '0.3 is smaller than 1.2, so it fits more than once. The answer is more than 1.';
      },
      hint: 'The strip is 12 small steps long and one lot of 0.3 is 3 small steps. How many lots of 3 steps fit in 12 steps?',
      win: () => '4. Four lots of 3 tenths make 12 tenths, so ' + mx('1.2 ÷ 0.3 = 4') + '.',
      onwin() { fit.full(); fit.lock(); fit.mark('good'); }
    });
  }
},

/* 13 */ {
  prompt: 'To work out ' + ex('3.6 ÷ 0.4,') + ' make both numbers 10 times bigger. 3.6 becomes 36. What does 0.4 become?',
  why: () => whyBox(fitPic(THIRTYSIX(0)), 22, [
    '3.6 is 36 tenths and 0.4 is 4 tenths. Making both numbers 10 times bigger turns tenths into ones: 36 and 4.',
    'The strip and each lot of 0.4 are both 10 times as long, so the same number of lots fit: ' + mx('3.6 ÷ 0.4 = 36 ÷ 4') + '.'
  ]),
  then: {
    prompt: ex('36 ÷ 4') + ' has the same answer as ' + ex('3.6 ÷ 0.4.') + ' So what is ' + ex('3.6 ÷ 0.4?'),
    why: () => whyBox(fitPic(THIRTYSIX(9)), 22, [
      mx('36 ÷ 4 = 9') + ', so ' + mx('3.6 ÷ 0.4 = 9') + ' as well.',
      'On the line, 9 jumps of 0.4 reach 3.6. Check by multiplying: ' + mx('9 × 0.4 = 3.6') + '.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeDecimal(ctl, mx('3.6 ÷ 0.4 ='), ctx);
      return decCtl(ans, {
        want: 9,
        wrong(v, is) {
          if (is(0.9)) return '0.9 is less than 1, which would mean that 0.4 does not fit into 3.6 even once. The answer is the same as ' + mx('36 ÷ 4') + ', with no change to the decimal point.';
          if (is(90)) return '90 lots of 0.4 would be 36, which is ten times too much. The answer is the same as ' + mx('36 ÷ 4') + ', with no change to the decimal point.';
          if (is(1.44)) return '1.44 is ' + mx('3.6 × 0.4') + ', which multiplies. Dividing asks how many lots of 0.4 fit in 3.6.';
          if (is(4) || is(36)) return 'That is one of the two new numbers. Now divide: how many 4s fit in 36?';
        },
        hint: 'Both numbers were made 10 times bigger, so the answer does not change. Work out ' + mx('36 ÷ 4') + '.',
        win: () => '9. Making both numbers 10 times bigger keeps the answer the same: ' + mx('3.6 ÷ 0.4 = 36 ÷ 4 = 9') + '.'
      });
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, mx('3.6 ÷ 0.4 = 36 ÷'), ctx);
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 4) return true;
        ans.mark('bad');
        if (raw === '0.4' || raw === '.4') return '0.4 has not changed. 3.6 was made 10 times bigger, so make 0.4 10 times bigger as well.';
        if (raw === '0.04' || raw === '.04') return '0.04 is 10 times smaller than 0.4. Make it 10 times bigger, the same as 3.6.';
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 40) return '40 is 100 times bigger than 0.4. Both numbers must be made bigger by the same number of times, and 3.6 was made 10 times bigger.';
        if (v === 9) return 'The box holds 0.4 made 10 times bigger. The division comes next.';
        if (v === 36) return '36 is 3.6 made 10 times bigger. The box holds 0.4 made 10 times bigger.';
        return 'Make 0.4 ten times bigger, the same as 3.6 was. Ten lots of 1 tenth make 1 whole.';
      },
      win: () => '4. Both numbers are now 10 times bigger: ' + mx('3.6 ÷ 0.4') + ' becomes ' + mx('36 ÷ 4') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('4'); },
      recap: () => 'Both numbers 10 times bigger: ' + mx('3.6 ÷ 0.4') + ' becomes ' + mx('36 ÷ 4') + '.'
    };
  }
},

/* 14 */ {
  prompt: 'What is ' + ex('7.2 ÷ 6?'),
  sub: 'Estimate first to place the decimal point.',
  why: () => whyBox(barPic([1, 2, 3, 4, 5, 6].map(() => ({ w: 1, t: '1.2' })), '7.2'), 22, [
    '7.2 is 72 tenths, and ' + mx('72 ÷ 6 = 12') + ' tenths, which is 1.2. The estimate ' + mx('6 ÷ 6 = 1') + ' agrees.',
    'Check by multiplying: ' + mx('6 × 1.2 = 7.2') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('7.2 ÷ 6 ='), ctx);
    return decCtl(ans, {
      want: 1.2,
      wrong(v, is) {
        if (is(12)) return '12 is more than 7.2. Sharing 7.2 into 6 equal parts makes each part smaller than 7.2. Estimate with ' + mx('6 ÷ 6') + '.';
        if (is(0.12)) return 'Six lots of 0.12 come to less than 1, not 7.2. Estimate with ' + mx('6 ÷ 6') + ' to place the decimal point.';
        if (is(43.2)) return '43.2 is ' + mx('7.2 × 6') + ', which multiplies. Share 7.2 into 6 equal parts.';
        if (is(1)) return '1 is the estimate. Six lots of 1 make only 6, so each part is a little more than 1.';
        if (v >= 7.2) return 'Sharing 7.2 into 6 equal parts makes each part smaller than 7.2.';
      },
      hint: 'Work out ' + mx('72 ÷ 6') + ' for the digits. Then use the estimate ' + mx('6 ÷ 6') + ' to place the decimal point.',
      win: () => '1.2. 72 tenths ÷ 6 is 12 tenths, and the estimate of about 1 shows where the point goes.'
    });
  }
},

/* 15 */ {
  prompt: 'A plank 2.4 m long is cut into pieces 0.3 m long. How many pieces are there?',
  sub: 'The yellow strip is the plank. Each small step on the line is 0.1 m.',
  why: () => whyBox(fitPic(PLANK(8)), 22, [
    'Make both numbers 10 times bigger: ' + mx('2.4 ÷ 0.3 = 24 ÷ 3 = 8') + '.',
    'On the line, 8 pieces of 0.3 m reach 2.4 m. More pieces than metres, because each piece is shorter than 1 m.'
  ]),
  build(stage, ctl, ctx) {
    const fit = makeFit(stage, PLANK(0));
    const ans = makeDecimal(ctl, 'Pieces:', ctx);
    return decCtl(ans, {
      want: 8,
      wrong(v, is) {
        if (is(0.8)) return '0.8 is less than one piece. Each piece is shorter than 1 m, so more than one piece comes out of every metre.';
        if (is(0.72)) return '0.72 is ' + mx('2.4 × 0.3') + ', which multiplies. The question asks how many pieces 0.3 m long fit along 2.4 m.';
        if (is(80)) return '80 pieces of 0.3 m would make a plank 24 m long. Make both numbers 10 times bigger, then divide.';
        if (is(2.1) || is(2.7)) return 'Adding or subtracting 0.3 is a different question. How many pieces 0.3 m long fit along 2.4 m?';
        if (v <= 2.4) return 'Each piece is shorter than 1 m, so more than one piece comes out of every metre. There are more pieces than metres.';
      },
      hint: 'Make both numbers 10 times bigger: 2.4 becomes 24. What does 0.3 become? Then divide.',
      win: () => '8 pieces. ' + mx('2.4 ÷ 0.3 = 24 ÷ 3 = 8') + '.',
      onwin() { fit.full(); fit.lock(); fit.mark('good'); }
    });
  }
},

/* 16 */ {
  prompt: 'Work out ' + ex('2.75 + 1.8 + 0.25.') + ' Add the two numbers that make a whole number first.',
  why: () => whyBox(barPic([{ w: 2.75, cap: '2.75' }, { w: .25, cap: '0.25' }, { w: 1.8, cap: '1.8', on: false }], '4.8'), 22, [
    '75 hundredths and 25 hundredths make 1 whole, so ' + mx('2.75 + 0.25 = 3') + '.',
    'Then ' + mx('3 + 1.8 = 4.8') + '. Numbers can be added in any order, so pick the order that is easy.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('2.75 + 1.8 + 0.25 ='), ctx);
    return decCtl(ans, {
      want: 4.8,
      wrong(v, is) {
        if (is(4.08)) return 'The 8 in 1.8 is 8 tenths, not 8 hundredths. Tenths go in the first decimal place.';
        if (is(3.18)) return '1.8 is 1 whole and 8 tenths. Add its 1 whole to the whole number you made, and keep its 8 tenths as tenths.';
        if (is(3)) return '3 is ' + mx('2.75 + 0.25') + '. Now add the 1.8.';
        if (is(4.55)) return '4.55 is ' + mx('2.75 + 1.8') + '. Now add the 0.25.';
        if (is(3.8)) return 'Check the whole numbers: 2.75 and 0.25 make a whole number, and 1.8 has 1 whole of its own.';
      },
      hint: '0.75 and 0.25 make 1 whole. Add 2.75 and 0.25 first, then add 1.8 to that whole number.',
      win: () => '4.8. ' + mx('2.75 + 0.25 = 3') + ', then ' + mx('3 + 1.8 = 4.8') + '.'
    });
  }
},

/* 17 */ {
  prompt: 'What is ' + ex('0.2 × 0.4?') + ' Agree or disagree with each student.',
  why: () => whyBox(gridPic({ w: 2, h: 4, lab: true }), 11, [
    'A block 2 columns wide and 4 rows high covers ' + mx('2 × 4 = 8') + ' cells. Each cell is 1 hundredth, so ' + mx('0.2 × 0.4 = 0.08') + '.',
    '0.8 would be 80 cells. Lining up the decimal point works for adding. For multiplying, tenths times tenths are hundredths.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“0.8. 2 × 4 = 8, with one decimal place like the question.”', agree: false,
        hint: 'Picture a block 0.2 wide and 0.4 high on the hundred grid. 0.8 would be 80 of the 100 cells. Is the block that big?', why: 'One decimal place is the rule for adding tenths. Tenths times tenths are hundredths.' },
      { who: who[1], say: '“0.08. 2 tenths of 4 tenths is 8 hundredths.”', agree: true,
        hint: 'A block 2 columns wide and 4 rows high has how many cells? Each cell is 1 hundredth.', why: '2 × 4 = 8 cells, and each cell is 0.01.' },
      { who: who[2], say: '“It has to be less than 0.4, because 0.2 is less than 1. So 0.08.”', agree: true,
        hint: '0.2 of an amount is only part of that amount. Can part of 0.4 be more than 0.4?', why: 'Multiplying by a number less than 1 gives a smaller number.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + mx('0.2 × 0.4 = 0.08') + ': tenths times tenths are hundredths, and the answer is smaller than 0.4.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Tenths of tenths'], [4, 'Estimate, then place the point'], [10, 'Dividing'], [15, 'Quick ways']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'You can multiply and divide decimals, and check that the answer makes sense.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('0.06') + '<span>Tenths times tenths are hundredths: ' + mx('0.3 × 0.2 = 0.06') + '.</span></li>' +
    '<li>' + art('13.02') + '<span>Estimate first to place the decimal point: ' + mx('4.2 × 3.1') + ' is about 12, so 1302 becomes 13.02.</span></li>' +
    '<li>' + art('÷ 0.5') + '<span>Dividing by a decimal less than 1 gives a bigger number: ' + mx('6 ÷ 0.5 = 12') + '.</span></li>' +
    '<li>' + art('× 10') + '<span>Make both numbers 10 times bigger and the answer stays the same: ' + mx('3.6 ÷ 0.4 = 36 ÷ 4 = 9') + '.</span></li></ul>'));
}
