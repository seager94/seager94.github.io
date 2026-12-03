/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "V = lwh" -> maths markup. Every letter is italic: lower-case letters are blue variables,
// the letter named in two is the purple second variable, and out (or any capital) is the formula's subject in plain ink.
function mx(s, two, out) {
  return '<span class="m">' + String(s).replace(/[A-Za-z]/g, c => '<i class="' + (c === two ? 'v2' : c === out || /[A-Z]/.test(c) ? 'o' : 'v') + '">' + c + '</i>') + '</span>';
}
const FV = s => mx(s, 'w');          // boxes and rectangles: l and h blue, w purple, V / P / A in plain ink
const FD = s => mx(s, 't', 'd');     // distance: s blue, t purple, d the output
const FW = s => mx(s);               // wage: h blue, W the output

/* ---------- drawn objects ---------- */
// A box of unit cubes, l along the front, w going back, h up. The number sits beside each edge with its letter.
// o.base = [l, w, h]: cubes outside that starting box are drawn pale (they are new).
// o.frame = [l, w, h]: leave room for a box that big, so the picture does not jump when a slider moves.
function boxSVG(l, w, hh, o) {
  o = o || {};
  const U = o.U || 20, DX = U * 0.5, DY = U * 0.36, lab = o.lab !== false, F = o.frame || [l, w, hh], b = o.base;
  const mL = lab ? 50 : 3, mR = lab ? 54 : 3, mB = lab ? 23 : 3, mT = 4;
  const x0 = mL, y0 = mT + F[2] * U + F[1] * DY, W = mL + F[0] * U + F[1] * DX + mR, H = y0 + mB;
  const P = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  let g = '';
  const cell = (cls, isNew, pts) => { g += '<polygon class="fv-c ' + cls + (isNew ? ' new' : '') + '" points="' + P(pts) + '"/>'; };
  for (let i = 0; i < l; i++) for (let k = 0; k < hh; k++)
    cell('f', b && !(i < b[0] && k < b[2]), [[x0 + i * U, y0 - k * U], [x0 + (i + 1) * U, y0 - k * U], [x0 + (i + 1) * U, y0 - (k + 1) * U], [x0 + i * U, y0 - (k + 1) * U]]);
  const tp = (i, j) => [x0 + i * U + j * DX, y0 - hh * U - j * DY];
  for (let i = 0; i < l; i++) for (let j = 0; j < w; j++)
    cell('t', b && !(i < b[0] && j < b[1] && hh <= b[2]), [tp(i, j), tp(i + 1, j), tp(i + 1, j + 1), tp(i, j + 1)]);
  const rp = (j, k) => [x0 + l * U + j * DX, y0 - k * U - j * DY];
  for (let j = 0; j < w; j++) for (let k = 0; k < hh; k++)
    cell('r', b && !(l <= b[0] && j < b[1] && k < b[2]), [rp(j, k), rp(j + 1, k), rp(j + 1, k + 1), rp(j, k + 1)]);
  if (lab) {
    g += '<line class="fv-el" x1="' + x0 + '" y1="' + y0 + '" x2="' + (x0 + l * U) + '" y2="' + y0 + '"/>' +
      '<line class="fv-el" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (y0 - hh * U) + '"/>' +
      '<line class="fv-ew" x1="' + (x0 + l * U) + '" y1="' + y0 + '" x2="' + (x0 + l * U + w * DX) + '" y2="' + (y0 - w * DY) + '"/>' +
      '<text class="fv-bt" x="' + (x0 + l * U / 2) + '" y="' + (y0 + 18) + '" text-anchor="middle"><tspan class="v">l</tspan> = ' + l + '</text>' +
      '<text class="fv-bt" x="' + (x0 - 8) + '" y="' + (y0 - hh * U / 2 + 5) + '" text-anchor="end"><tspan class="v">h</tspan> = ' + hh + '</text>' +
      '<text class="fv-bt" x="' + (x0 + l * U + w * DX / 2 + 9) + '" y="' + (y0 - w * DY / 2 + 14) + '"><tspan class="v2">w</tspan> = ' + w + '</text>';
  }
  return '<svg class="' + (o.cls || 'fv-still') + '" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '"' + (o.cls ? '' : ' style="width:' + (W / 14).toFixed(2) + 'rem"') +
    ' role="img" aria-label="Box ' + l + ' long, ' + w + ' wide and ' + hh + ' high, made of ' + plural(l * w * hh, 'unit cube') + '">' + g + '</svg>';
}
// A still box with one line under it.
const boxFig = (l, w, hh, cap, o) => '<figure class="fv-fig">' + boxSVG(l, w, hh, o) + '<figcaption>' + cap + '</figcaption></figure>';

// A rectangle with l along the top and bottom (blue) and w up the sides (purple). o.cap: a line under it.
// o.quarters: dashed lines through the middle, showing four copies of a rectangle half as long and half as wide.
function rectG(x, y, l, w, U, o) {
  o = o || {};
  const W = l * U, H = w * U;
  let g = '<rect class="fv-bed" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/>';
  if (o.quarters) g += '<line class="fv-dash" x1="' + (x + W / 2) + '" y1="' + y + '" x2="' + (x + W / 2) + '" y2="' + (y + H) + '"/>' +
    '<line class="fv-dash" x1="' + x + '" y1="' + (y + H / 2) + '" x2="' + (x + W) + '" y2="' + (y + H / 2) + '"/>';
  g += '<line class="fv-el" x1="' + x + '" y1="' + y + '" x2="' + (x + W) + '" y2="' + y + '"/>' +
    '<line class="fv-el" x1="' + x + '" y1="' + (y + H) + '" x2="' + (x + W) + '" y2="' + (y + H) + '"/>' +
    '<line class="fv-ew" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + H) + '"/>' +
    '<line class="fv-ew" x1="' + (x + W) + '" y1="' + y + '" x2="' + (x + W) + '" y2="' + (y + H) + '"/>' +
    '<text class="fv-bt" x="' + (x + (o.labAt || W) / 2) + '" y="' + (y + H + 19) + '" text-anchor="middle"><tspan class="v">l</tspan> = ' + l + '</text>' +
    '<text class="fv-bt" x="' + (x + W + 9) + '" y="' + (y + H / 2 + 5) + '"><tspan class="v2">w</tspan> = ' + w + '</text>';
  if (o.cap) g += '<text class="fv-bt" x="' + (x + W / 2) + '" y="' + (y + H + 39) + '" text-anchor="middle">' + o.cap + '</text>';
  return g;
}
// The 5 m by 3 m garden bed. grow = true: l is 1 m longer, and the two new metres of edging are drawn thicker.
function bedSVG(grow) {
  const U = 26, x0 = 12, y0 = 24, H = 3 * U, xn = x0 + 5 * U;
  let g = rectG(x0, y0, grow ? 6 : 5, 3, U, { labAt: 5 * U });
  if (grow) g += '<line class="fv-dash" x1="' + xn + '" y1="' + y0 + '" x2="' + xn + '" y2="' + (y0 + H) + '"/>' +
    '<line class="fv-el fv-add" x1="' + xn + '" y1="' + y0 + '" x2="' + (xn + U) + '" y2="' + y0 + '"/>' +
    '<line class="fv-el fv-add" x1="' + xn + '" y1="' + (y0 + H) + '" x2="' + (xn + U) + '" y2="' + (y0 + H) + '"/>' +
    '<text class="fv-bt" x="' + (xn + U / 2) + '" y="' + (y0 - 9) + '" text-anchor="middle">+1</text>' +
    '<text class="fv-bt" x="' + (xn + U / 2) + '" y="' + (y0 + H + 19) + '" text-anchor="middle">+1</text>';
  return '<svg class="fv-bedsvg" viewBox="0 0 232 126" role="img" aria-label="Garden bed ' + (grow ? '6' : '5') + ' metres long and 3 metres wide' +
    (grow ? '. The top and bottom edges are each 1 metre longer' : '') + '">' + g + '</svg>';
}
// The bed and the bed with both lengths doubled. p2: what to write for the bigger bed's P.
function bedPairSVG(p2, quarters) {
  const pc = v => '<tspan class="o">P</tspan> = ' + v;
  return '<svg class="fv-pair" viewBox="0 0 325 128" role="img" aria-label="A bed 5 by 3 beside a bed 10 by 6">' +
    rectG(8, 47, 5, 3, 13, { cap: pc(16) }) + rectG(135, 8, 10, 6, 13, { cap: pc(p2), quarters }) + '</svg>';
}
// Rectangles of area 24 drawn to scale: l rows of w squares. n = how many to draw in full; the next is left open.
const AREA = [[1, 24], [2, 12], [3, 8], [4, 6]];
function areaSVG(n) {
  const U = 9, x0 = 10;
  let y = 8, g = '';
  AREA.forEach((r, i) => {
    const H = r[0] * U, W = r[1] * U, full = i < n;
    const lt = '<tspan class="v">l</tspan> = ' + r[0] + ', <tspan class="v2">w</tspan> = ';
    if (full) g += '<rect class="fv-ar" x="' + x0 + '" y="' + y + '" width="' + W + '" height="' + H + '"/>' +
      '<line class="fv-ew thin" x1="' + x0 + '" y1="' + (y + H) + '" x2="' + (x0 + W) + '" y2="' + (y + H) + '"/>';
    g += '<line class="fv-el thin" x1="' + x0 + '" y1="' + y + '" x2="' + x0 + '" y2="' + (y + H) + '"/>' +
      '<text class="fv-bt sm" x="' + (x0 + (full ? W : 0) + 10) + '" y="' + (y + H / 2 + 5) + '">' + lt + (full ? r[1] : '?') + '</text>';
    y += H + 10;
  });
  return '<svg class="fv-area" viewBox="0 0 340 136" role="img" aria-label="Rectangles of area 24: ' +
    AREA.slice(0, n).map(r => r[0] + ' by ' + r[1]).join(', ') + '">' + g + '</svg>';
}
// Two trips as bars drawn to scale: 2 hours at 60 km each, and 4 hours at 30 km each.
function tripsSVG() {
  const bar = (y, name, n, km) => {
    let g = '<text class="fv-bt sm" x="4" y="' + (y + 19) + '">' + name + '</text>';
    const W = km * 2;
    for (let i = 0; i < n; i++) g += '<rect class="fv-seg" x="' + (52 + i * W) + '" y="' + y + '" width="' + W + '" height="28" rx="4"/>' +
      '<text class="fv-bt" x="' + (52 + i * W + W / 2) + '" y="' + (y + 19) + '" text-anchor="middle">' + km + '</text>';
    return g + '<text class="fv-bt sm" x="' + (52 + n * W + 8) + '" y="' + (y + 19) + '">= 120 km</text>';
  };
  return '<svg class="fv-trips" viewBox="0 0 364 78" role="img" aria-label="Trip A is two hours of 60 kilometres. Trip B is four hours of 30 kilometres. The bars are the same length.">' +
    bar(4, 'Trip A', 2, 60) + bar(44, 'Trip B', 4, 30) + '</svg>';
}

// A small table: a corner label, the top row, then rows of { lab, cells, cls }.
const QM = '<span class="fv-q">?</span>';
function tbl(corner, heads, rows) {
  return '<table class="fv-tb"><tr><th>' + corner + '</th>' + heads.map(x => '<td>' + x + '</td>').join('') + '</tr>' +
    rows.map(r => '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '><th>' + r.lab + '</th>' + r.cells.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table>';
}
const HOURS = [1, 2, 3, 4, 5];
const dRow = s => HOURS.map(t => s * t);
const distTable = full => tbl(FD('t') + ' (hours)', HOURS, full ? [
  { lab: FD('d') + ' at ' + FD('s = 60'), cells: dRow(60) },
  { lab: FD('d') + ' at ' + FD('s = 80'), cells: dRow(80) },
  { lab: 'km further', cells: dRow(20), cls: 'fv-x' }] : []);
const wageTable = full => tbl(FW('h') + ' (hours)', [5, 6, 7, 8], [{ lab: FW('W') + ' (dollars)', cells: [125, 150, 175, full ? 200 : QM] }]
  .concat(full ? [{ lab: 'each extra hour', cells: ['', '+25', '+25', '+25'], cls: 'fv-x' }] : []));

/* ---------- components ---------- */
function makeSlider(host, name, min, max, value, onInput, two, step) {
  const row = h('<div class="slider' + (two ? ' two' : '') + '"><label for="sl-' + name + '"><span class="m"><i class="' + (two ? 'v2' : 'v') + '">' + name + '</i> = <span class="val">' + value + '</span></span></label>' +
    '<span class="end">' + min + '</span><input id="sl-' + name + '" type="range" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + value + '"><span class="end">' + max + '</span></div>');
  const inp = $('input', row), out = $('.val', row);
  const paint = () => { out.textContent = inp.value; inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
  inp.addEventListener('input', () => { paint(); onInput(+inp.value); });
  paint();
  host.append(row);
  return { value: () => +inp.value, set(v) { inp.value = v; paint(); onInput(+v); }, lock() { inp.disabled = true; } };
}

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

// The live box: the picture, and under it the formula with the three values in place and the cube count.
const LETTERS = ['l', 'w', 'h'], SMAX = [6, 4, 4];
function makeBox(host, dims, frame) {
  const fig = h('<div class="fv-boxw"></div>'), live = h('<div class="live"></div>');
  host.append(fig, live);
  let cur = dims.slice(), base = null, note = '';
  function draw() {
    fig.innerHTML = boxSVG(cur[0], cur[1], cur[2], { frame: frame || SMAX, base, cls: 'fv-box' });
    live.innerHTML = '<span class="m"><i class="o">V</i> = ' + cur.join(' × ') + ' = ' + cur[0] * cur[1] * cur[2] + '</span> unit cubes' + (note ? '<small>' + note + '</small>' : '');
  }
  draw();
  return {
    cur: () => cur.slice(),
    set(i, v) { cur[i] = v; draw(); },
    setAll(d) { cur = d.slice(); draw(); },
    setBase(b, n) { base = b; note = n || ''; draw(); },
    V: () => cur[0] * cur[1] * cur[2]
  };
}
// One slider for each listed length (0 = l, 1 = w, 2 = h), side by side on a wide screen.
function makeDimSliders(host, which, box, onMove) {
  const wrap = h('<div class="fv-sl n' + which.length + '"></div>');
  host.append(wrap);
  const sls = which.map(i => makeSlider(wrap, LETTERS[i], 1, SMAX[i], box.cur()[i], v => { box.set(i, v); onMove(); }, i === 1));
  return { set: d => which.forEach((i, k) => sls[k].set(d[i])), lock: () => sls.forEach(s => s.lock()) };
}

/* ---------- still pictures for Why? panels and bridges ---------- */
const whyBox = (pic, width, lines) => '<div class="fv-wy"><div class="fv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="fv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const B0 = [3, 2, 2];                 // the box the doubling cards start from: 12 cubes
const before = () => boxFig(3, 2, 2, '3 × 2 × 2 = 12', { U: 13 });
const chain = () => '<div class="fv-row">' + boxFig(3, 2, 2, '12', { U: 9, lab: false }) + boxFig(6, 2, 2, '× 2 = 24', { U: 9, lab: false, base: B0 }) +
  boxFig(6, 4, 2, '× 2 = 48', { U: 9, lab: false, base: B0 }) + boxFig(6, 4, 4, '× 2 = 96', { U: 9, lab: false, base: B0 }) + '</div>';

/* ---------- cards ---------- */
// Predict what doubling some of the lengths does to V (part 1, choices), then test it with sliders (part 2).
// The sliders only appear once the prediction is locked in.
function doubleCard(c) {
  const target = B0.map((v, i) => c.which.includes(i) ? 2 * v : v);
  return {
    prompt: c.prompt, sub: c.sub, why: c.why,
    build(stage, ctl, ctx) {
      const box = makeBox(stage, B0);
      const ch = makeChoices(ctl, c.choices, ctx);
      return {
        check() { const s = ch.sel()[0]; if (s === c.right) return true; ch.mark(s, 'bad'); return c.fb[s]; },
        win: c.win,
        won() { ch.mark(c.right, 'good'); ch.lock(); },
        solve() { ch.set([c.right]); },
        box, recap: c.recap
      };
    },
    then: {
      prompt: c.then.prompt, sub: c.then.sub, why: c.then.why,
      build(stage, ctl, ctx, p1) {
        const box = p1.box;
        box.setAll(B0);
        box.setBase(B0, 'You started with 12 cubes. New cubes are pale.');
        const sl = makeDimSliders(ctl, c.which, box, () => ctx.touch(true));
        return {
          check() {
            const cur = box.cur();
            const off = c.which.filter(i => cur[i] !== target[i]);
            if (!off.length) return true;
            const i = off[0], L = FV(LETTERS[i]);
            if (cur[i] === B0[i]) return L + ' is still ' + B0[i] + '. Slide it until it is twice that long.';
            return L + ' started at ' + B0[i] + ' and is now ' + cur[i] + '. Is ' + cur[i] + ' twice as long as ' + B0[i] + '?';
          },
          win: c.then.win,
          won() { sl.lock(); },
          solve() { sl.set(target); }
        };
      }
    }
  };
}

let built = [4, 3, 2];                // the 24-cube box the student made on card 1, for its Why? panel

const cards = [

/* 1 */ {
  prompt: 'A carton is packed with unit cubes, so its volume is ' + FV('V = l × w × h') + '. Build any carton that holds exactly 24 cubes.',
  sub: 'Packing with no gaps is how movers fit more in a truck. Slide ' + FV('l') + ', ' + FV('w') + ' and ' + FV('h') + '.',
  why: () => whyBox(boxSVG(built[0], built[1], built[2], { U: 16 }), 13, [
    'The bottom layer has ' + built[0] + ' × ' + built[1] + ' = ' + built[0] * built[1] + ' cubes.',
    'There are ' + plural(built[2], 'layer') + ' like it: ' + built[0] * built[1] + ' × ' + built[2] + ' = 24. Any three lengths that multiply to 24 work.']),
  build(stage, ctl, ctx) {
    const box = makeBox(stage, [2, 2, 2]);
    const sl = makeDimSliders(ctl, [0, 1, 2], box, () => ctx.touch(true));
    return {
      check() {
        const d = box.cur(), V = box.V();
        if (V === 24) { built = d; return true; }
        return 'Your carton holds ' + V + ' cubes: ' + d.join(' × ') + ' = ' + V + '. You need 24, so make one length ' + (V < 24 ? 'longer.' : 'shorter.');
      },
      win: () => built.join(' × ') + ' = 24. Other cartons hold 24 too: the formula only needs the three lengths to multiply to 24. Change one length and ' + FV('V') + ' changes with it.',
      won() { sl.lock(); },
      solve() { sl.set([4, 3, 2]); }
    };
  }
},

/* 2 */ doubleCard({
  which: [0], right: 2,
  prompt: 'This box holds 12 cubes. Predict: if ' + FV('l') + ' is made twice as long and ' + FV('w') + ' and ' + FV('h') + ' stay the same, what happens to ' + FV('V') + '?',
  choices: [FV('V') + ' stays the same', FV('V') + ' goes up by 3', FV('V') + ' doubles', FV('V') + ' is 6 times as big'],
  fb: [
    FV('l') + ' is one of the three numbers multiplied in ' + FV('V = lwh') + '. If one of them changes, can the product stay the same?',
    FV('l') + ' goes up by 3, but each extra unit of length is not one cube. Look at the box: how many cubes are in a slice 1 unit long?',
    '',
    '6 is the new value of ' + FV('l') + ', not how many times as big ' + FV('V') + ' is. How many times as long is the new ' + FV('l') + ' as the old one?'
  ],
  win: () => FV('V') + ' doubles. ' + FV('l') + ' is multiplied in the formula, so twice the ' + FV('l') + ' gives twice the ' + FV('V') + '. Next, test it.',
  recap: () => 'Your prediction: when ' + FV('l') + ' doubles, ' + FV('V') + ' doubles.',
  why: () => whyBox(boxSVG(6, 2, 2, { U: 16, base: B0 }), 15, [
    'Doubling ' + FV('l') + ' puts a second copy of the box on the end: the pale cubes.',
    'Two copies of 12 cubes is 24, so ' + FV('V') + ' doubles.']),
  then: {
    prompt: 'Now test it. Slide ' + FV('l') + ' until the box is twice as long.',
    sub: FV('w') + ' and ' + FV('h') + ' stay as they are.',
    win: () => FV('l') + ' went from 3 to 6 and ' + FV('V') + ' went from 12 to 24. The pale cubes are a second copy of the box you started with, so ' + FV('V') + ' doubled.',
    why: () => whyBox('<div class="fv-row">' + before() + boxFig(6, 2, 2, '6 × 2 × 2 = 24', { U: 13, base: B0 }) + '</div>', 27, [
      'Before: 3 × 2 × 2 = 12. After: 6 × 2 × 2 = 24.',
      'One number in the product doubled, so the product doubled: 24 = 2 × 12.'])
  }
}),

/* 3 */ doubleCard({
  which: [0, 1], right: 1,
  prompt: 'Back to 12 cubes. Predict: this time ' + FV('l') + ' and ' + FV('w') + ' are both made twice as long. ' + FV('h') + ' stays the same. What happens to ' + FV('V') + '?',
  choices: [FV('V') + ' doubles', FV('V') + ' is 4 times as big', FV('V') + ' is 3 times as big', FV('V') + ' is 8 times as big'],
  fb: [
    'Doubling ' + FV('l') + ' on its own already doubled ' + FV('V') + ', to 24. Now ' + FV('w') + ' doubles as well. What does that do to the 24?',
    '',
    'Two doublings do not add up to 3 times. Take them one at a time: doubling ' + FV('l') + ' doubles ' + FV('V') + '. Then doubling ' + FV('w') + ' doubles that new ' + FV('V') + '.',
    '8 times would need all three lengths to double. Here ' + FV('h') + ' stays the same.'
  ],
  win: () => '4 times as big. Doubling ' + FV('l') + ' doubles ' + FV('V') + ', and doubling ' + FV('w') + ' doubles it again. Next, test it.',
  recap: () => 'Your prediction: when ' + FV('l') + ' and ' + FV('w') + ' both double, ' + FV('V') + ' is 4 times as big.',
  why: () => whyBox(boxSVG(6, 4, 2, { U: 16, base: B0 }), 16, [
    'Doubling ' + FV('l') + ' makes 2 copies of the box. Doubling ' + FV('w') + ' then copies both of them again.',
    '2 copies of 2 copies is 4 copies: 4 × 12 = 48, not 2 × 12.']),
  then: {
    prompt: 'Now test it. Slide ' + FV('l') + ' and ' + FV('w') + ' until each is twice as long.',
    sub: FV('h') + ' stays as it is.',
    win: () => '6 × 4 × 2 = 48, which is 4 × 12. Doubling ' + FV('l') + ' doubles ' + FV('V') + ', then doubling ' + FV('w') + ' doubles it again: 2 × 2 = 4 times as big, not 2.',
    why: () => whyBox('<div class="fv-row">' + before() + boxFig(6, 4, 2, '6 × 4 × 2 = 48', { U: 13, base: B0 }) + '</div>', 28, [
      'Before: 3 × 2 × 2 = 12. After: 6 × 4 × 2 = 48.',
      'Two numbers in the product doubled, so the product is 2 × 2 = 4 times as big.'])
  }
}),

/* 4 */ doubleCard({
  which: [0, 1, 2], right: 3,
  prompt: 'Back to 12 cubes once more. Predict: all three lengths are made twice as long. What happens to ' + FV('V') + '?',
  choices: [FV('V') + ' doubles', FV('V') + ' is 4 times as big', FV('V') + ' is 6 times as big', FV('V') + ' is 8 times as big'],
  fb: [
    'One doubling doubles ' + FV('V') + '. Here there are three, and each one doubles the ' + FV('V') + ' before it.',
    '4 times is what two doublings gave, to 48. Now ' + FV('h') + ' doubles as well. What does that do to the 48?',
    '2 + 2 + 2 = 6 adds the doublings. Each doubling multiplies the ' + FV('V') + ' before it by 2: 12, then 24, then 48, then …',
    ''
  ],
  win: () => '8 times as big. Each of the three doublings multiplies ' + FV('V') + ' by 2. Next, test it.',
  recap: () => 'Your prediction: when ' + FV('l') + ', ' + FV('w') + ' and ' + FV('h') + ' all double, ' + FV('V') + ' is 8 times as big.',
  why: () => whyBox(boxSVG(6, 4, 4, { U: 14, base: B0 }), 14, [
    'Each doubling copies everything built so far: 12, then 24, then 48, then 96.',
    'That is 2 × 2 × 2 = 8 copies of the first box, not 2 + 2 + 2 = 6.']),
  then: {
    prompt: 'Now test it. Slide all three lengths until each is twice as long.',
    win: () => '6 × 4 × 4 = 96, which is 8 × 12. Three doublings, each one multiplying ' + FV('V') + ' by 2: 2 × 2 × 2 = 8 times as big, not 6.',
    why: () => whyBox('<div class="fv-row">' + before() + boxFig(6, 4, 4, '6 × 4 × 4 = 96', { U: 13, base: B0 }) + '</div>', 28, [
      'Before: 3 × 2 × 2 = 12. After: 6 × 4 × 4 = 96.',
      'All three numbers doubled: 2 × 2 × 2 = 8, and 8 × 12 = 96.'])
  }
}),

/* 5 */ {
  bridge: true,
  prompt: 'In ' + FV('V = lwh') + ' the inputs are multiplied, so doubling one input <b>doubles the output</b>.',
  sub: 'Every doubling multiplies ' + FV('V') + ' by 2 again. Two doublings make it 2 × 2 = 4 times as big. Three make it 2 × 2 × 2 = 8 times as big.',
  show(stage) { stage.append(h(chain())); }
},

/* 6 */ {
  prompt: 'Distance = speed × time: ' + FD('d = st') + '. Change the speed ' + FD('s') + ' from 60 to 80 km/h. How many km further does the car go in each hour?',
  sub: 'The table shows ' + FD('d') + ' for ' + FD('t') + ' = 1 to 5 hours. Slide ' + FD('s') + ' to explore.',
  why: () => whyBox(distTable(true), 22, [
    'Each hour at 80 km/h covers 80 km instead of 60 km: 20 km more.',
    'The extra adds up hour by hour: 20, 40, 60, 80, 100. Adding 20 to ' + FD('s') + ' adds 20 × ' + FD('t') + ' to ' + FD('d') + '.']),
  build(stage, ctl, ctx) {
    let s = 60, done = false;
    const tb = h('<div class="fv-tbw"></div>'), live = h('<div class="live"></div>');
    stage.append(tb, live);
    function draw() {
      if (done) { tb.innerHTML = distTable(true); live.innerHTML = '<span class="m">80 − 60 = 20</span> km further in every hour'; return; }
      tb.innerHTML = tbl(FD('t') + ' (hours)', HOURS, [{ lab: FD('d') + ' (km)', cells: dRow(s) }]);
      live.innerHTML = '<span class="m"><i class="o">d</i> = ' + s + ' × <i class="v2">t</i></span>';
    }
    const sl = makeSlider(ctl, 's', 40, 100, s, v => { s = v; draw(); }, false, 10);
    draw();
    const ans = makeAnswer(ctl, 'Extra km in each hour', ctx);
    const why = {
      80: '80 km is how far the faster car goes in one hour. How much further is that than the 60 km it went before?',
      60: '60 km is one hour at the old speed. Compare it with one hour at the new speed.',
      100: '100 km is how far ahead the faster car is after 5 hours. The question asks about each single hour.',
      40: '40 km is the gap after 2 hours. The question asks about each single hour.',
      140: 'You added the two speeds. Compare them instead: how much more is 80 than 60?',
      400: '400 km is the whole distance at 80 km/h for 5 hours. Look at one hour only, and compare it with 60 km/h.'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 20) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        return why[v] || 'Look at the ' + FD('t') + ' = 1 column when ' + FD('s') + ' is 60, then when ' + FD('s') + ' is 80. What is the difference?';
      },
      win: () => '80 − 60 = 20 km further in every hour, so the gap keeps growing: 20, 40, 60, 80, 100 km. A change in ' + FD('s') + ' is multiplied by ' + FD('t') + '.',
      won() { sl.set(80); sl.lock(); done = true; draw(); ans.mark('good'); ans.lock(); },
      solve() { ans.set(20); }
    };
  }
},

/* 7 */ {
  prompt: 'Trip A is 60 km/h for 2 hours. Trip B is half the speed for double the time. How far does B go compared with A?',
  why: () => whyBox(tripsSVG(), 23, [
    'A covers 60 km in each of 2 hours. B covers 30 km in each of 4 hours.',
    'Half as far each hour, for twice as many hours: 60 × 2 = 30 × 4 = 120.']),
  build(stage, ctl, ctx) {
    const trip = (name, s, t, d) => '<div class="fv-trip"><b>' + name + '</b><span>' + FD('s = ' + s) + ', ' + FD('t = ' + t) + '</span>' +
      '<span class="m fv-d"><i class="o">d</i> = ' + s + ' × ' + t + ' = ' + d + '</span></div>';
    const duo = h('<div class="fv-duo">' + trip('Trip A', 60, 2, 120) + trip('Trip B', 30, 4, QM) + '</div>');
    stage.append(duo);
    const ch = makeChoices(ctl, ['B goes the same distance', 'B goes half as far', 'B goes twice as far', 'B goes 4 times as far'], ctx);
    const why = [
      '',
      'Halving ' + FD('s') + ' on its own would halve ' + FD('d') + '. But ' + FD('t') + ' doubled as well. What does doubling ' + FD('t') + ' do to ' + FD('d') + '?',
      'Doubling ' + FD('t') + ' on its own would double ' + FD('d') + '. But ' + FD('s') + ' was halved as well. What does halving ' + FD('s') + ' do to ' + FD('d') + '?',
      '4 is the new value of ' + FD('t') + ', not how many times as far. Work out ' + FD('s') + ' × ' + FD('t') + ' for Trip B and compare it with Trip A.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '30 × 4 = 120 km, the same as 60 × 2. Halving ' + FD('s') + ' halves ' + FD('d') + ', and doubling ' + FD('t') + ' doubles it back. The two changes cancel out.',
      won() { $('.fv-q', duo).replaceWith(h('<span>120</span>')); ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 8 */ {
  prompt: 'A garden bed is 5 m by 3 m. Its edging is ' + FV('P = 2(l + w)') + ' = 16 m. If ' + FV('l') + ' grows by 1 m, how many more metres of edging does it need?',
  why: () => whyBox(bedSVG(true), 14, [
    FV('l') + ' is the length of two sides, the top and the bottom. Each one gets 1 m longer.',
    FV('P') + ' goes from 2 × (5 + 3) = 16 to 2 × (6 + 3) = 18. That is 2 more, not 1.']),
  build(stage, ctl, ctx) {
    const fig = h('<div class="fv-boxw">' + bedSVG(false) + '</div>'), live = h('<div class="live"><span class="m"><i class="o">P</i> = 2 × (5 + 3) = 16</span></div>');
    stage.append(fig, live);
    const ans = makeAnswer(ctl, 'Extra edging in metres', ctx);
    const why = {
      1: FV('l') + ' went up by 1. But walk around the bed: how many of its sides have length ' + FV('l') + '?',
      17: '17 is 16 + 1, the new edging if only one side grew. Walk around the bed: how many of its sides have length ' + FV('l') + '?',
      18: '18 m is the new edging altogether. The question asks how much more that is than 16 m.',
      4: '4 more would need ' + FV('w') + ' to grow by 1 m as well. Only ' + FV('l') + ' changes.',
      3: '3 is how many square metres the bed gains in area. The edging goes around the outside.',
      6: '6 is the new value of ' + FV('l') + '. Put it in the formula, then compare the new ' + FV('P') + ' with 16.'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        return why[v] || 'Work out 2 × (6 + 3), then compare it with 16.';
      },
      win: () => '2 more metres: 2 × (6 + 3) = 18. The top and the bottom each grow by 1 m. In the formula ' + FV('l') + ' is multiplied by 2, so adding 1 to ' + FV('l') + ' adds 2 to ' + FV('P') + '.',
      won() { fig.innerHTML = bedSVG(true); live.innerHTML = '<span class="m"><i class="o">P</i> = 2 × (6 + 3) = 18</span>'; ans.mark('good'); ans.lock(); },
      solve() { ans.set(2); }
    };
  }
},

/* 9 */ {
  prompt: 'Now double both lengths of the bed, to 10 m by 6 m. What happens to ' + FV('P') + '?',
  sub: 'Use ' + FV('P = 2(l + w)') + '.',
  why: () => whyBox(bedPairSVG(32, true), 21, [
    'Every side is twice as long, so the distance around is twice as long: 2 × (10 + 6) = 32.',
    FV('l') + ' and ' + FV('w') + ' are added here, not multiplied. (The area is 4 times as big: 4 copies of the small bed.)']),
  build(stage, ctl, ctx) {
    const fig = h('<div class="fv-boxw">' + bedPairSVG('?') + '</div>');
    stage.append(fig);
    const ch = makeChoices(ctl, [FV('P') + ' goes up by 2', FV('P') + ' is 4 times as big', FV('P') + ' goes up by 8', FV('P') + ' doubles'], ctx);
    const why = [
      'Adding 1 m to ' + FV('l') + ' added 2 m. Here ' + FV('l') + ' grows by 5 m and ' + FV('w') + ' grows by 3 m. Work out 2 × (10 + 6).',
      '4 times was right for ' + FV('V = lwh') + ', where the two lengths are multiplied together. Here they are added first. Work out 2 × (10 + 6) and compare it with 16.',
      '8 is how much ' + FV('l + w') + ' grows. The formula then multiplies by 2. Compare the new ' + FV('P') + ' with 16.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '2 × (10 + 6) = 32, which is 2 × 16. ' + FV('P') + ' only doubles, because ' + FV('l') + ' and ' + FV('w') + ' are added. In ' + FV('V = lwh') + ' they are multiplied, which is why ' + FV('V') + ' was 4 times as big.',
      won() { fig.innerHTML = bedPairSVG(32); ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 10 */ {
  prompt: 'You earn $25 an hour, so your pay in dollars is ' + FW('W = 25h') + '. What is ' + FW('W') + ' for 8 hours?',
  sub: 'The table shows your pay for 5, 6 and 7 hours.',
  why: () => whyBox(wageTable(true), 20, [
    'Each extra hour is one more lot of $25: 125, 150, 175, 200.',
    'Check with the formula: 25 × 8 = 200. Adding 1 to ' + FW('h') + ' adds 25 to ' + FW('W') + '.']),
  build(stage, ctl, ctx) {
    const tb = h('<div class="fv-tbw">' + wageTable(false) + '</div>');
    stage.append(tb);
    const ans = makeAnswer(ctl, 'Pay in dollars, ' + FW('W'), ctx);
    const why = {
      176: 'You added 1 to the pay. One more hour is one more lot of $25, not $1.',
      175: '$175 is the pay for 7 hours. What does the 8th hour add?',
      33: '25 + 8 adds the hours to the rate. ' + FW('25h') + ' means 25 × ' + FW('h') + ': $25 for every hour.',
      258: '258 is 25 and 8 written side by side. ' + FW('25h') + ' means 25 × ' + FW('h') + '.',
      225: '$225 is two more hours than 7. You need just one more.',
      25: '$25 is what one extra hour adds. Add it to the pay for 7 hours.'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 200) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        return why[v] || 'Look at how the pay changes from 5 to 6 to 7 hours. The 8th hour adds the same amount again.';
      },
      win: () => '25 × 8 = 200, so you earn $200. Each extra hour adds $25: 125, 150, 175, 200. ' + FW('h') + ' is multiplied by 25, so adding 1 to ' + FW('h') + ' adds 25 to ' + FW('W') + '.',
      won() { tb.innerHTML = wageTable(true); ans.mark('good'); ans.lock(); },
      solve() { ans.set(200); }
    };
  }
},

/* 11 */ {
  bridge: true,
  prompt: 'Adding 1 to an input adds <b>whatever that input is multiplied by</b>.',
  sub: 'In ' + FV('P = 2(l + w)') + ', each extra 1 in ' + FV('l') + ' adds 2. In ' + FW('W = 25h') + ', each extra hour adds 25. The output goes up by 1 only when the input is multiplied by 1.',
  show(stage) { stage.append(h('<div class="fv-tbw">' + wageTable(true) + '</div>')); }
},

/* 12 */ {
  prompt: 'A rectangle must have area 24, so ' + FV('lw = 24') + '. Three are drawn. What is ' + FV('w') + ' when ' + FV('l = 4') + '?',
  sub: 'Watch what happens to ' + FV('w') + ' as ' + FV('l') + ' goes up.',
  why: () => whyBox(areaSVG(4), 22, [
    'Every rectangle holds 24 squares: 1 × 24, 2 × 12, 3 × 8, 4 × 6.',
    'With more rows (' + FV('l') + '), each row needs fewer squares (' + FV('w') + ') to make 24. As ' + FV('l') + ' goes up, ' + FV('w') + ' goes down.']),
  build(stage, ctl, ctx) {
    const fig = h('<div class="fv-boxw">' + areaSVG(3) + '</div>');
    stage.append(fig);
    const ans = makeAnswer(ctl, 'Width, ' + FV('w'), ctx);
    const why = {
      4: 'The drops are not equal: 24 to 12 is a drop of 12, then 12 to 8 is a drop of 4. Use ' + FV('l') + ' × ' + FV('w') + ' = 24 instead: 4 times what makes 24?',
      7: FV('w') + ' does not go down by 1 each time: it went 24, 12, 8. Use ' + FV('l') + ' × ' + FV('w') + ' = 24: 4 times what makes 24?',
      20: '24 − 4 subtracts. The area is ' + FV('l') + ' × ' + FV('w') + ', so 4 × ' + FV('w') + ' must equal 24.',
      28: '24 + 4 adds. The area is ' + FV('l') + ' × ' + FV('w') + ', so 4 × ' + FV('w') + ' must equal 24.',
      96: '24 × 4 = 96 would make the area far bigger than 24. You need 4 × ' + FV('w') + ' = 24.',
      8: '8 goes with ' + FV('l = 3') + '. Now ' + FV('l') + ' is 4, and 4 × 8 is more than 24.',
      24: '24 is the area. With ' + FV('l = 4') + ', which ' + FV('w') + ' gives 4 × ' + FV('w') + ' = 24?'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        return why[v] || 'Check it: 4 × ' + v + ' = ' + 4 * v + ', not 24. Try a ' + (4 * v < 24 ? 'bigger' : 'smaller') + ' ' + FV('w') + '.';
      },
      win: () => '4 × 6 = 24. As ' + FV('l') + ' goes up, ' + FV('w') + ' comes down to keep the product at 24: 24, 12, 8, 6. Doubling ' + FV('l') + ' from 2 to 4 halves ' + FV('w') + ' from 12 to 6.',
      won() { fig.innerHTML = areaSVG(4); ans.mark('good'); ans.lock(); },
      solve() { ans.set(6); }
    };
  }
},

/* 13 */ {
  prompt: 'This box holds 2 × 3 × 4 = 24 cubes. You may add 1 to just one length. Which one adds the most cubes?',
  why: () => whyBox('<div class="fv-row">' + boxFig(3, 3, 4, '3 × 3 × 4 = 36 (+12)', { U: 12, base: [2, 3, 4] }) + boxFig(2, 4, 4, '2 × 4 × 4 = 32 (+8)', { U: 12, base: [2, 3, 4] }) +
    boxFig(2, 3, 5, '2 × 3 × 5 = 30 (+6)', { U: 12, base: [2, 3, 4] }) + '</div>', 36, [
    'Adding 1 to a length adds one slice, and the slice is the other two lengths multiplied.',
    'The slice for ' + FV('l') + ' is 3 × 4 = 12 cubes, for ' + FV('w') + ' it is 2 × 4 = 8, and for ' + FV('h') + ' it is 2 × 3 = 6.']),
  build(stage, ctl, ctx) {
    const box = makeBox(stage, [2, 3, 4], [3, 3, 4]);
    const ch = makeChoices(ctl, [FV('l') + ': 2 becomes 3', FV('w') + ': 3 becomes 4', FV('h') + ': 4 becomes 5', 'They all add the same number'], ctx);
    const why = [
      '',
      'Adding 1 to ' + FV('w') + ' adds a slice at the back that is ' + FV('l') + ' × ' + FV('h') + ' = 2 × 4 cubes. Would another length add a bigger slice?',
      FV('h') + ' is the longest length, but look at the layer it adds: a new top layer is ' + FV('l') + ' × ' + FV('w') + ' = 2 × 3 cubes. Compare the slices the other two would add.',
      'Each one adds a single slice, but the slices are different sizes. Work out ' + FV('V') + ' for each new box: 3 × 3 × 4, 2 × 4 × 4 and 2 × 3 × 5.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => FV('l') + ': 3 × 3 × 4 = 36, which is 12 more. ' + FV('w') + ' gives 32 (+8) and ' + FV('h') + ' gives 30 (+6). Adding 1 to ' + FV('l') + ' adds a whole ' + FV('w') + ' × ' + FV('h') + ' slice, the biggest of the three.',
      won() { box.setBase([2, 3, 4], '12 new cubes (pale): one slice of 3 × 4.'); box.setAll([3, 3, 4]); ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 14 */ {
  prompt: 'Three students talk about doubling. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(chain(), 30, [
    'Each doubling multiplies ' + FV('V') + ' by 2: 12, 24, 48, 96. Two doublings give 2 × 2 = 4 times, and three give 2 × 2 × 2 = 8 times.',
    'In ' + FD('d = st') + ', halving ' + FD('s') + ' and doubling ' + FD('t') + ' cancel out: 60 × 2 = 30 × 4 = 120.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Zoe', say: '“In ' + FV('V = lwh') + ', doubling ' + FV('l') + ' and ' + FV('w') + ' doubles ' + FV('V') + ', because each one was doubled.”', agree: false,
        why: 'Each doubling doubles ' + FV('V') + ' again: 2 × 2 = 4 times as big. A 3 × 2 × 2 box (12) becomes 6 × 4 × 2 (48).' },
      { who: 'Noah', say: '“In ' + FD('d = st') + ', if I halve ' + FD('s') + ' and double ' + FD('t') + ', ' + FD('d') + ' stays the same.”', agree: true,
        why: 'Halving one input halves ' + FD('d') + ', and doubling the other doubles it back: 60 × 2 = 30 × 4 = 120.' },
      { who: 'Priya', say: '“Doubling all three lengths makes ' + FV('V') + ' 6 times as big, because 2 + 2 + 2 = 6.”', agree: false,
        why: 'The doublings multiply, they do not add: 2 × 2 × 2 = 8 times as big. 12 cubes become 96.' }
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
    // On a wrong pick the note is a hint that does not give the verdict away; the full note shows once the card is right.
    const hint = [
      'Think back to the box: doubling ' + FV('l') + ' alone took 12 cubes to 24. What happened when ' + FV('w') + ' doubled as well?',
      'Try Noah’s idea with numbers: 60 km/h for 2 hours, then 30 km/h for 4 hours.',
      'Think back to the box: 12 cubes, then each doubling in turn. Did the doublings add or multiply?'
    ];
    const note = (i, cls, text) => { const r = rows[i].row; r.classList.remove('bad', 'good'); r.classList.add(cls); const w = $('.why', r); if (w) w.remove(); r.append(h('<p class="why">' + text + '</p>')); };
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => note(i, 'bad', hint[i]));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it has a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them have hints.';
      },
      win: () => 'Noah is right. Zoe and Priya added where the formula multiplies: two doublings make ' + FV('V') + ' 2 × 2 = 4 times as big, and three make it 2 × 2 × 2 = 8 times as big.',
      won() { locked = true; claims.forEach((c, i) => { note(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Doubling'], [5, 'Speed and time'], [7, 'Adding 1'], [11, 'Which input?'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Change an input, and the formula tells you how the output changes.';
  subEl.hidden = false; subEl.textContent = 'Look at what the input is multiplied by. Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const t = (k, s) => '<span class="tile ' + k + ' still">' + s + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + t('op', '×') + t('num', '2') + '</span><span>In ' + FV('V = lwh') + ', doubling one input doubles ' + FV('V') + ': 3 × 2 × 2 = 12 becomes 6 × 2 × 2 = 24.</span></li>' +
    '<li><span class="art">' + t('num', '2') + t('op', '×') + t('num', '2') + '</span><span>Doublings multiply, they do not add: two make ' + FV('V') + ' 4 times as big, and three make it 8 times as big.</span></li>' +
    '<li><span class="art">' + t('op', '+') + t('num', '1') + '</span><span>Adding 1 to an input adds whatever it is multiplied by: 2 in ' + FV('P = 2(l + w)') + ', and 25 in ' + FW('W = 25h') + '.</span></li>' +
    '<li><span class="art">' + t('var', 'l') + t('var2', 'w') + '</span><span>When a product is fixed, one input goes up as the other comes down: ' + FV('lw = 24') + ' gives 1 × 24, 2 × 12, 3 × 8, 4 × 6.</span></li></ul>'));
}
