// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['volume', 'prism'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);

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

// A typed number. post: the unit shown after the box. A decimal is read as well, so that it gets feedback and not
// "type a number"; a typed $, comma or space is ignored (9,000 is read as 9000).
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="vr-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="vr-wy"><div class="vr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="vr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- rectangular prisms, drawn to scale ---------- */
// One rectangular prism in an oblique view, drawn from its numbers. The length l runs across, the width w runs
// back (drawn up and to the right at half its length: DX across and DY up for each unit) and the height ht runs
// up. The front, the top and the right-hand side can be seen. All lengths are in units; k is pixels to a unit.
// o: { l, w, ht, k,
//      cubes: true draws the prism as unit cubes, one layer at a time, with the layers shaded alternately,
//      lift: true lifts each layer clear of the one below, so that the top of every layer can be seen,
//      liftRoom: true keeps room above the block for the lifted layers, so the picture does not change size,
//      bh: the height of the picture in units (default ht; makeCubes keeps it fixed while layers are added),
//      fill: 'known' (yellow, the default), 'other' (purple: a second solid) or 'plain' (see-through: the three
//      hidden edges are dashed),
//      floor: true shades the base (with fill 'plain'),
//      water: a depth; the prism is filled to that depth in blue (with fill 'plain'),
//      floors: n draws lines that cut the height into n equal floors,
//      labs: { l, w, h: edge labels, written outside the solid beside the front bottom edge, the right-hand bottom
//              edge and the front left edge; top: above the picture; name: above the picture in bold (Box A);
//              face: on the top face; base: on the base; water: beside the depth of the water, with a measuring
//              line; floorH: beside the bottom floor, with a measuring line.
//              A label that starts with ? is blue (still to find). },
//      pad: [top, right, bottom, left] room for labels in pixels (worked out from the labels if left out),
//      s: scale on the page, say: the description }
const DX = 0.4, DY = 0.3;
const textW = t => String(t).length * 8.5;
function solidBox(o) {
  const labs = o.labs || {}, k = o.k, bh = o.bh || o.ht;
  const gap = o.w * DY * k + 6, room = o.lift || o.liftRoom ? (o.ht - 1) * gap : 0;
  const pad = o.pad || [labs.top || labs.name ? 28 : 8,
    Math.max(8, labs.w ? 12 + textW(labs.w) - o.w * DX * k / 2 : 0, labs.water ? 22 + textW(labs.water) : 0),
    labs.l || labs.w ? 26 : 8,
    Math.max(8, labs.h ? 12 + textW(labs.h) : 0, labs.floorH ? 22 + textW(labs.floorH) : 0)];
  return { pad, bh, gap, room, W: pad[3] + (o.l + o.w * DX) * k + pad[1], H: pad[0] + room + (bh + o.w * DY) * k + pad[2] };
}
function solidSvg(o) {
  const { pad, bh, gap, room, W, H } = solidBox(o), k = o.k, l = o.l, w = o.w, ht = o.ht, labs = o.labs || {};
  const n1 = v => v.toFixed(1);
  // a point x along, y back and z up, raised by `up` pixels
  const P = (x, y, z, up) => [pad[3] + (x + y * DX) * k, pad[0] + room + (bh + w * DY - z - y * DY) * k - (up || 0)];
  const poly = (cls, a) => '<polygon class="' + cls + '" points="' + a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const line = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  const txt = (x, y, anchor, t, cls) => '<text class="vr-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const topOf = (z, up) => [P(0, 0, z, up), P(l, 0, z, up), P(l, w, z, up), P(0, w, z, up)];
  const frontOf = (z0, z1, up) => [P(0, 0, z0, up), P(l, 0, z0, up), P(l, 0, z1, up), P(0, 0, z1, up)];
  const sideOf = (z0, z1, up) => [P(l, 0, z0, up), P(l, w, z0, up), P(l, w, z1, up), P(l, 0, z1, up)];
  // the faces of the slab from z0 to z1 that can be seen; the side is a shade darker
  const slab = (cls, z0, z1, up, top, shade) => (top ? poly(cls, topOf(z1, up)) : '') + poly(cls, frontOf(z0, z1, up)) + poly(cls, sideOf(z0, z1, up)) + (shade ? poly('vr-sh', sideOf(z0, z1, up)) : '');
  // a measuring line with a tick at each end, from p to q
  const measure = (p, q) => '<path class="vr-un" d="M' + n1(p[0] - 4) + ' ' + n1(p[1]) + 'h8M' + n1(p[0]) + ' ' + n1(p[1]) + 'L' + n1(q[0]) + ' ' + n1(q[1]) + 'M' + n1(q[0] - 4) + ' ' + n1(q[1]) + 'h8"/>';
  const fill = o.fill || 'known';
  let s = '';
  if (o.cubes) {
    for (let i = 0; i < ht; i++) {
      const up = o.lift ? i * gap : 0, top = o.lift || i === ht - 1;
      s += slab('vr-f ' + fill + (i % 2 ? ' alt' : ''), i, i + 1, up, top, true);
      for (let x = 1; x < l; x++) s += line('vr-cl', P(x, 0, i, up), P(x, 0, i + 1, up)) + (top ? line('vr-cl', P(x, 0, i + 1, up), P(x, w, i + 1, up)) : '');
      for (let y = 1; y < w; y++) s += line('vr-cl', P(l, y, i, up), P(l, y, i + 1, up)) + (top ? line('vr-cl', P(0, y, i + 1, up), P(l, y, i + 1, up)) : '');
    }
  } else if (fill === 'plain') {
    if (o.floor) s += poly('vr-floor', topOf(0));
    if (o.water) s += slab('vr-f q', 0, o.water, 0, true, false);
    s += line('vr-hid', P(0, w, 0), P(l, w, 0)) + line('vr-hid', P(0, w, 0), P(0, 0, 0)) + line('vr-hid', P(0, w, 0), P(0, w, ht));
    s += slab('vr-f plain', 0, ht, 0, true, false);
  } else {
    s += slab('vr-f ' + fill, 0, ht, 0, true, true);
    for (let j = 1; j < (o.floors || 0); j++) { const z = j * ht / o.floors; s += line('vr-cl', P(0, 0, z), P(l, 0, z)) + line('vr-cl', P(l, 0, z), P(l, w, z)); }
  }
  const A = P(0, 0, 0), B = P(l, 0, 0), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if (labs.l) s += txt(mid(A, B)[0], A[1] + 19, 'middle', labs.l);
  if (labs.w) { const m = P(l, w / 2, 0); s += txt(m[0] + 8, m[1] + 15, 'start', labs.w); }
  if (labs.h) { const m = P(0, 0, ht / 2); s += txt(m[0] - 8, m[1] + 5.5, 'end', labs.h); }
  if (labs.floorH) { const p = [A[0] - 9, A[1]], q = [A[0] - 9, P(0, 0, ht / o.floors)[1]]; s += measure(p, q) + txt(p[0] - 9, mid(p, q)[1] + 5.5, 'end', labs.floorH); }
  if (labs.water) { const c = P(l, w, 0), p = [c[0] + 9, c[1]], q = [c[0] + 9, P(l, w, o.water)[1]]; s += measure(p, q) + txt(p[0] + 9, mid(p, q)[1] + 5.5, 'start', labs.water); }
  if (labs.top || labs.name) s += txt(mid(A, P(l, w, 0))[0], pad[0] - 10, 'middle', labs.top || labs.name, labs.name ? 'name' : '');
  if (labs.face) { const m = P(l / 2, w / 2, ht); s += txt(m[0], m[1] + 5.5, 'middle', labs.face); }
  if (labs.base) { const m = P(l / 2, w / 2, 0); s += txt(m[0], m[1] + 5.5, 'middle', labs.base); }
  const say = o.say || (o.cubes ? 'A block of small cubes: ' + l + ' cubes long, ' + w + ' cubes wide and ' + plural(ht, 'layer') + ' high' + (o.lift ? ', with the layers lifted apart' : '') : 'A rectangular prism');
  return '<svg class="vr-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const solidWidth = o => 'width:min(100%,' + (solidBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + solidBox(o).W.toFixed(0);

// A still rectangular prism, to scale, as HTML (for cards, bridges, Why? panels and rows of pictures).
// o is as for solidSvg: three edges labelled with labs: { l, w, h } and no cubes unless o.cubes is set.
const boxPic = o => '<div class="vr-pic" style="' + solidWidth(o) + '">' + solidSvg(o) + '</div>';

// A rectangular prism built from unit cubes on a card, one layer at a time. o is as for solidSvg, and also:
//   add: true gives "Add a layer" and "Take a layer off" buttons (from 1 layer up to o.max) and shows the number of
//        layers under the picture, not the number of cubes;
//   liftBtn: true gives a button that lifts the layers apart and puts them back.
// ctx.touch(true) is called when a layer is added or taken off (pass no ctx if the card has its own answer box).
// layers() is the number of layers now; set(n), lift(yes), update(more) and lock() change the picture.
function makeCubes(host, o, ctx) {
  o = Object.assign({ cubes: true }, o);
  if (o.add) o.bh = o.max;
  if (o.liftBtn) o.liftRoom = true;
  const wrap = h('<div class="vr-cubes"><div class="vr-pic" style="' + solidWidth(o) + '"></div>' +
    (o.add ? '<div class="vr-bar"><button type="button" class="vr-btn" data-d="-1">Take a layer off</button><span class="vr-live" aria-live="polite"></span><button type="button" class="vr-btn" data-d="1">Add a layer</button></div>' : '') +
    (o.liftBtn ? '<button type="button" class="vr-btn vr-lift"></button>' : '') + '</div>');
  const pic = $('.vr-pic', wrap), liftBtn = $('.vr-lift', wrap), steps = [...wrap.querySelectorAll('[data-d]')];
  let locked = false;
  function draw() {
    pic.innerHTML = solidSvg(o);
    if (o.add) {
      $('.vr-live', wrap).textContent = plural(o.ht, 'layer');
      steps.forEach(b => { b.disabled = locked || (+b.dataset.d < 0 ? o.ht <= 1 : o.ht >= o.max); });
    }
    if (liftBtn) { liftBtn.textContent = o.lift ? 'Put the layers back' : 'Lift the layers apart'; liftBtn.hidden = locked; }
  }
  steps.forEach(b => { b.onclick = () => { if (locked) return; o.ht = Math.max(1, Math.min(o.max, o.ht + +b.dataset.d)); draw(); if (ctx) ctx.touch(true); }; });
  if (liftBtn) liftBtn.onclick = () => { o.lift = !o.lift; draw(); };
  draw();
  host.append(wrap);
  return {
    layers: () => o.ht,
    set(n) { o.ht = n; draw(); },
    lift(yes) { o.lift = yes; draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, miss(pic): changes the picture after a wrong answer, win,
//      done(pic, p1): changes the picture once the answer is right, fix(pic): puts the picture in its answered state
//      for Show me, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      if (q.miss) q.miss(pic);
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { if (q.fix) q.fix(pic); ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A still picture on a card that can be redrawn: update(more) changes it.
function makeBox(host, o) {
  const box = h('<div class="vr-pic" style="' + solidWidth(o) + '"></div>');
  box.innerHTML = solidSvg(o);
  host.append(box);
  return { update(more2) { o = more(o, more2); box.setAttribute('style', solidWidth(o)); box.innerHTML = solidSvg(o); } };
}

// the pictures, each drawn to scale from its numbers
const C1 = { l: 3, w: 2, ht: 3, k: 32, s: 1.2, liftRoom: true };
const C2 = { l: 5, w: 3, ht: 4, k: 24, s: 1.12, liftBtn: true };
const C3 = { l: 4, w: 2, ht: 1, max: 7, k: 22, s: 1.25, add: true };
const B4 = { l: 3, w: 2, ht: 3, k: 30, cubes: true, labs: { l: '3 cm', w: '2 cm', h: '3 cm' },
  say: 'A block of 1 centimetre cubes, 3 centimetres long, 2 centimetres wide and 3 centimetres high: 3 layers of 6 cubes' };
const B5 = { l: 6, w: 4, ht: 5, k: 24, s: 1.25, labs: { l: '6 cm', w: '4 cm', h: '5 cm' },
  say: 'A box with no cubes drawn. It is 6 centimetres long, 4 centimetres wide and 5 centimetres high' };
const SAME = [['A', 4, 3, 2], ['B', 3, 2, 4], ['C', 6, 2, 2], ['D', 5, 2, 2]].map(b => ({ l: b[1], w: b[2], ht: b[3], k: 15, pad: [28, 40, 26, 46],
  labs: { name: 'Box ' + b[0], l: b[1] + ' cm', w: b[2] + ' cm', h: b[3] + ' cm' },
  say: 'Box ' + b[0] + ': ' + b[1] + ' centimetres long, ' + b[2] + ' centimetres wide and ' + b[3] + ' centimetres high' }));
const B7 = { l: 8, w: 5, ht: 2, k: 20, s: 1.25, labs: { l: '8 cm', w: '5 cm', h: '2 cm' },
  say: 'A box 8 centimetres long, 5 centimetres wide and 2 centimetres high' };
const B8 = { l: 6, w: 4, ht: 3, k: 30, s: 1.2, fill: 'plain', floor: true, labs: { base: '24 m²', h: '3 m' },
  say: 'A room drawn as a see-through box. Its floor is shaded and labelled 24 square metres, and its height is 3 metres. Its length and width are not labelled' };
const B9 = { l: 6, w: 4, ht: 5, k: 22, fill: 'plain', floor: true, labs: { l: '6 cm', w: '4 cm', h: '5 cm', base: '24 cm²' },
  say: 'A see-through box 6 centimetres long, 4 centimetres wide and 5 centimetres high. Its base is shaded and labelled 24 square centimetres' };
const B10 = { l: 20, w: 10, ht: 12, k: 9, s: 1.25, floors: 4, labs: { face: '200 m²', floorH: '3 m' },
  say: 'A building with 4 floors. The area of each floor is 200 square metres, and one floor is marked as 3 metres high' };
const B11 = { l: 7, w: 4, ht: 5, k: 22, s: 1.25, labs: { top: 'Volume 140 cm³', l: '7 cm', w: '4 cm', h: '?' },
  say: 'A box with a volume of 140 cubic centimetres. It is 7 centimetres long and 4 centimetres wide, and its height is marked with a question mark' };
const B12 = { l: 5, w: 5, ht: 5, k: 23, s: 1.25, labs: { l: '5 cm' }, say: 'A cube. One edge is labelled 5 centimetres' };
const B13 = [{ l: 7, w: 2, ht: 3, k: 15, s: 1.2, labs: { l: '7 cm', w: '2 cm', h: '3 cm' }, say: 'A yellow box 7 centimetres long, 2 centimetres wide and 3 centimetres high' },
  { l: 7, w: 2, ht: 6, k: 15, s: 1.2, fill: 'other', labs: { l: '7 cm', w: '2 cm', h: '6 cm' }, say: 'A purple box 7 centimetres long, 2 centimetres wide and 6 centimetres high' }];
const B14 = { l: 30, w: 20, ht: 25, k: 6, s: 1.2, fill: 'plain', water: 15, labs: { l: '30 cm', w: '20 cm', h: '25 cm', water: '15 cm' },
  say: 'A fish tank 30 centimetres long, 20 centimetres wide and 25 centimetres high. The water in it, shown in blue, is 15 centimetres deep' };
const B15 = { l: 5, w: 3, ht: 2, k: 21, s: 1.15, cubes: true, labs: { l: '5 cm', w: '3 cm', h: '2 cm' },
  say: 'A box built from 1 centimetre cubes: 5 centimetres long, 3 centimetres wide and 2 centimetres high' };
const row = pics => '<div class="vr-row">' + pics.join('') + '</div>';

const cards = [

/* 1 */ {
  prompt: 'This block is made of small cubes, stacked with no gaps. How many cubes make the block?',
  sub: 'Packing a truck, filling a shipping container, stacking boxes on a pallet: each comes down to how many cubes fit in a space.',
  why: () => whyBox(boxPic(more(C1, { cubes: true, lift: true, k: 26, s: 1 })), 9, [
    'Lift the layers apart and each one shows all its cubes: 2 rows of 3, so 6 cubes in a layer.',
    '3 layers of 6: ' + mx('3 × 6 = 18') + ' cubes. Only 14 of them can be seen when the layers are together.'
  ]),
  build: typed({
    draw: stage => makeCubes(stage, C1),
    label: 'Number of cubes =', ans: 18,
    miss: pic => pic.lift(true),
    fb: v => v === 14 ? 'That is the number of cubes you can see. The layers have lifted apart: are there cubes you could not see before?'
      : v === 21 ? 'That counts the square faces you can see. One cube can show two or three faces, and some cubes show none. The layers have lifted apart: count the cubes in each layer.'
      : v === 15 ? 'That counts the square faces on two sides of the block. Faces are not cubes: one cube can show more than one face, and some show none. The layers have lifted apart: count the cubes in each layer.'
      : v === 6 ? 'That is one layer. The layers have lifted apart: how many layers are there?'
      : v === 8 ? '8 is ' + mx('3 + 2 + 3') + '. Adding the edges does not count the cubes. The layers have lifted apart: count the cubes in one layer.' : '',
    hint: 'The layers have lifted apart. Count the cubes in one layer, then count the layers.',
    win: '18 cubes: 3 layers of 6. Four cubes at the back, in the two lower layers, cannot be seen until the layers are lifted apart.',
    done: pic => pic.lift(true),
    fix: pic => pic.lift(true)
  })
},

/* 2 */ {
  prompt: 'Here is a larger block. How many cubes are in its bottom layer?',
  sub: 'You can lift the layers apart to look.',
  why: () => whyBox(boxPic({ l: 5, w: 3, ht: 1, k: 24, cubes: true }), 10, [
    'The bottom layer has 5 cubes along the front, and 3 rows like that going back.',
    '3 rows of 5: ' + mx('3 × 5 = 15') + ' cubes.'
  ]),
  build: typed({
    draw: stage => makeCubes(stage, C2),
    label: 'Cubes in the bottom layer =', ans: 15,
    fb: v => v === 8 ? '8 is ' + mx('5 + 3') + '. The layer is made of rows of cubes. How many cubes are in one row, and how many rows go back?'
      : v === 5 ? 'That is one row of the layer. How many rows go back?'
      : v === 20 ? 'That is the front face of the block: 5 across and 4 up. The bottom layer lies flat: count across and back.'
      : v === 12 ? 'That is not the bottom layer. 12 is the right-hand side of the block, 3 back and 4 up, and it is also ' + mx('5 + 3 + 4') + '. The bottom layer lies flat: count across and back.'
      : v === 60 ? 'That is more than one layer holds. This part asks for the bottom layer only.' : '',
    hint: 'Lift the layers apart. Count the cubes along the front of one layer, then count the rows going back.',
    win: '15 cubes: 3 rows of 5.',
    recap: 'The bottom layer holds 15 cubes: 3 rows of 5.'
  }),
  then: {
    prompt: 'Every layer is the same as the bottom one. How many cubes are in the whole block?',
    why: () => whyBox(boxPic({ l: 5, w: 3, ht: 4, k: 17, cubes: true, lift: true }), 9, [
      'Each layer holds 15 cubes and there are 4 layers: ' + mx('4 × 15 = 60') + ' cubes.',
      'With the layers together, only 36 of them can be seen. The other 24 are behind or underneath.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Cubes in the block =', ans: 60,
      fb: v => v === 19 ? '19 is ' + mx('15 + 4') + '. That adds the number of layers to one layer. Every layer holds 15 cubes.'
        : v === 15 ? 'That is one layer. How many layers are there?'
        : v === 36 ? 'That is the number of cubes you can see. Cubes in the middle and at the back are hidden. Use the layers.'
        : v === 47 ? 'That counts the square faces you can see. Count cubes, one layer at a time.'
        : v === 12 ? 'That is not a count of the cubes. 12 is ' + mx('5 + 3 + 4') + ', and it is also the squares on the right-hand side of the block. Use the layers.' : '',
      hint: 'Each layer holds 15 cubes. Count the layers.',
      win: mx('4 × 15 = 60') + ' cubes: 4 layers of 15. With the layers together, only 36 of them can be seen.',
      done: pic => pic.lock()
    })
  }
},

/* 3 */ {
  prompt: 'The bottom layer of this block holds 8 cubes. Add layers until the block holds 40 cubes.',
  sub: 'The picture tells you the number of layers. The number of cubes is for you to work out.',
  why: () => whyBox(boxPic({ l: 4, w: 2, ht: 5, k: 20, cubes: true }), 8, [
    'Each layer holds ' + mx('4 × 2 = 8') + ' cubes.',
    mx('40 ÷ 8 = 5') + ', so 5 layers make 40 cubes: ' + mx('5 × 8 = 40') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCubes(stage, C3, ctx);
    return {
      check() {
        const n = pic.layers();
        if (n === 5) return true;
        return 'Each layer holds 8 cubes, so ' + plural(n, 'layer') + (n === 1 ? ' holds ' : ' hold ') + mx(n + ' × 8 = ' + n * 8) + ' cubes. ' + (n < 5 ? 'That is fewer than 40.' : 'That is more than 40.');
      },
      win: () => '5 layers: ' + mx('5 × 8 = 40') + ' cubes.',
      won() { pic.lock(); },
      solve() { pic.set(5); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Volume</b> is the number of cubes that fill a space.',
  sub: 'A cube with edges of 1 cm has a volume of 1 cubic centimetre, written 1 cm³. Volume = cubes in one layer × number of layers.',
  show(stage) { stage.append(h('<div class="vr-col">' + boxPic(B4) + '<p class="vr-eq">6 cubes in a layer × 3 layers = ' + mx('18 cm³') + '</p></div>')); }
},

/* 5 */ {
  prompt: 'This box is a rectangular prism. No cubes are drawn this time. What is its volume?',
  sub: 'Picture the 1 cm cubes that would fill it.',
  why: () => whyBox(boxPic(more(B5, { cubes: true, k: 20 })), 13, [
    'The bottom layer has 4 rows of 6 cubes: ' + mx('6 × 4 = 24') + ' cubes. The box is 5 cm high, so there are 5 layers.',
    mx('24 × 5 = 120') + ', so the volume is ' + mx('6 × 4 × 5 = 120 cm³') + '.'
  ]),
  build: typed({
    draw: stage => makeBox(stage, B5),
    label: 'Volume =', post: 'cm³', ans: 120,
    fb: v => v === 15 ? '15 is ' + mx('6 + 4 + 5') + '. Adding the edges gives a length, not a count of cubes. How many cubes fit in the bottom layer, and how many layers are there?'
      : v === 24 ? 'That is ' + mx('6 × 4') + ', the cubes in the bottom layer. How many layers high is the box?'
      : v === 30 ? 'That is ' + mx('6 × 5') + ', the cubes standing against the front face. How many slices like that go back?'
      : v === 20 ? 'That is ' + mx('4 × 5') + ', the cubes standing against one end. How many slices like that fit along the length?'
      : v === 29 ? 'That is ' + mx('6 × 4 + 5') + '. The height is not 5 more cubes: it is the number of layers.' : '',
    hint: 'How many 1 cm cubes fit along the front, and how many rows go back? That is one layer. Then count the layers.',
    win: mx('6 × 4 × 5 = 120 cm³') + ': 24 cubes in a layer, and 5 layers.',
    done: pic => pic.update({ cubes: true })
  })
},

/* 6 */ {
  prompt: 'Which of boxes B, C and D have the same volume as box A? Choose every one that does.',
  why: () => whyBox(row([boxPic(more(SAME[0], { cubes: true })), boxPic(more(SAME[2], { cubes: true }))]), 20, [
    'A: ' + mx('4 × 3 × 2 = 24 cm³') + '. B: ' + mx('3 × 2 × 4 = 24 cm³') + ', the same three edges in another order. C: ' + mx('6 × 2 × 2 = 24 cm³') + '.',
    'D: ' + mx('5 × 2 × 2 = 20 cm³') + '. Its edges add to 9 cm, as box A’s do, but volume multiplies the edges.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="vr-four">' + SAME.map(boxPic).join('') + '</div>'));
    const ch = makeChoices(ctl, ['Box B', 'Box C', 'Box D'], ctx, true);
    ch.wrap.classList.add('vr-three');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(1)) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'Box D’s edges add to 9 cm, and so do box A’s. But volume multiplies the three edges. What is ' + mx('5 × 2 × 2') + '?'; }
        if (s.includes(0)) return 'There is one more. Its edges are not the same as box A’s: multiply the three edges of each box.';
        return 'There is one more. Does turning a box onto another face change the space it fills?';
      },
      win: () => 'B and C. Box B is box A stood on its end, and ' + mx('6 × 2 × 2') + ' is also 24 cm³. Box D holds only ' + mx('5 × 2 × 2 = 20 cm³') + '.',
      won() { [0, 1].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* 7 */ {
  prompt: 'The edges of this box are measured in centimetres. Which unit is its volume measured in?',
  why: () => whyBox(boxPic(more(B7, { cubes: true, k: 16 })), 13, [
    'The box is filled with cubes that are 1 cm long, 1 cm wide and 1 cm high. Each one is 1 cm³.',
    'Three lengths are multiplied: ' + mx('8 cm × 5 cm × 2 cm = 80 cm³') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(boxPic(B7)));
    const ch = makeChoices(ctl, ['cm', 'cm²', 'cm³'].map(mx), ctx);
    ch.wrap.classList.add('vr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'cm measures a length, such as one edge. Volume counts the cubes that fill the box. How many lengths are multiplied to find it?';
        return 'cm² measures an area, such as one face: two lengths multiplied. How many lengths are multiplied for a volume?';
      },
      win: () => 'cm³. Three lengths are multiplied, ' + mx('cm × cm × cm') + ', and the box is filled with cubes of 1 cm³: ' + mx('8 × 5 × 2 = 80 cm³') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  prompt: 'A room has a floor area of 24 m² and is 3 m high. Its length and width are not given. Which calculation gives the volume of the room?',
  why: () => whyBox(boxPic(more(B8, { k: 24, s: 1 })), 13, [
    'The floor area is already length × width. It is also the number of 1 m cubes that cover the floor in one layer.',
    'Only the height is left to multiply by: volume = floor area × height.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeBox(stage, B8);
    const ch = makeChoices(ctl, ['floor area × height', 'floor area + height', 'floor area × height × height'], ctx);
    ch.wrap.classList.add('vr-three');
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'An area and a length cannot be added. Think of layers: one layer of 1 m cubes covers the floor. How do you count the cubes in all the layers?';
        return 'The floor area is already length × width. What is still missing from length × width × height?';
      },
      win: () => 'Floor area × height. The floor area is already length × width, so only the height is left to multiply by.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); },
      recap: () => 'Volume of the room = floor area × height.'
    };
  },
  then: {
    prompt: 'What is the volume of the room?',
    why: () => whyBox(boxPic(more(B8, { k: 24, s: 1 })), 13, [
      'One layer of 1 m cubes covers the floor: 24 cubes. The room is 3 m high, so 3 layers fill it.',
      mx('24 × 3 = 72 m³') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Volume =', post: 'm³', ans: 72,
      fb: v => v === 27 ? '27 is ' + mx('24 + 3') + '. One layer of 1 m cubes covers the floor. How many layers reach the ceiling?'
        : v === 216 ? 'That multiplies by the height twice. The floor area already holds the length and the width.'
        : v === 24 ? 'That is the floor area, which is also one layer of 1 m cubes. How many layers reach the ceiling?' : '',
      hint: 'One layer of 1 m cubes covers the floor: 24 cubes. The room is 3 m high.',
      win: mx('24 × 3 = 72 m³') + ': 24 cubes in each layer, and 3 layers.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Volume of a rectangular prism = length × width × height = <b>area of the base × height</b>.',
  sub: 'Length × width is the area of the base. It is also the number of cubes in one layer, and the height is the number of layers.',
  show(stage) { stage.append(h('<div class="vr-col">' + boxPic(B9) + '<p class="vr-eq">' + mx('6 × 4 × 5 = 24 × 5 = 120 cm³') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'An office building has 4 floors. Each floor has an area of 200 m² and is 3 m high. What is the volume of the building?',
  why: () => whyBox(boxPic(more(B10, { s: 1 })), 16, [
    'One floor: area of the base × height = ' + mx('200 × 3 = 600 m³') + '.',
    '4 floors: ' + mx('600 × 4 = 2400 m³') + '. The building is ' + mx('4 × 3 = 12 m') + ' high, and ' + mx('200 × 12') + ' gives 2400 as well.'
  ]),
  build: typed({
    draw: stage => makeBox(stage, B10),
    label: 'Volume =', post: 'm³', ans: 2400,
    fb: v => v === 800 ? 'That is ' + mx('200 × 4') + ', the floor area of all 4 floors, in m². A volume needs a height as well: how high is each floor?'
      : v === 600 ? 'That is the volume of one floor. How many floors are there?'
      : v === 207 ? '207 is ' + mx('200 + 4 + 3') + '. Volume is the area of the base × the height.'
      : v === 12 ? 'That is the height of the whole building, in metres. Multiply the area of the base by that height.' : '',
    hint: 'Find the volume of one floor first: area of the base × height. Then count the floors.',
    win: mx('200 × 3 = 600 m³') + ' for one floor, and ' + mx('600 × 4 = 2400 m³') + ' for 4 floors.'
  })
},

/* 11 */ {
  prompt: 'This box has a volume of 140 cm³. It is 7 cm long and 4 cm wide. How high is it?',
  why: () => whyBox(boxPic(more(B11, { k: 18, labs: more(B11.labs, { h: '5 cm' }) })), 14, [
    'Area of the base × height = volume. The base is ' + mx('7 × 4 = 28 cm²') + ', so ' + mx('28 × height = 140') + '.',
    'The height is ' + mx('140 ÷ 28 = 5 cm') + '. Check: ' + mx('7 × 4 × 5 = 140') + '.'
  ]),
  build: typed({
    draw: stage => makeBox(stage, B11),
    label: 'Height =', post: 'cm', ans: 5,
    fb: v => v === 20 ? 'That is ' + mx('140 ÷ 7') + '. The 4 cm width has not been used yet.'
      : v === 35 ? 'That is ' + mx('140 ÷ 4') + '. The 7 cm length has not been used yet.'
      : v === 28 ? 'That is the area of the base, ' + mx('7 × 4') + '. How many layers of 28 make 140?'
      : v === 112 ? '112 is ' + mx('140 − 28') + '. The base and the height are multiplied to make the volume, so undo a multiplication.'
      : v === 129 ? '129 is ' + mx('140 − 7 − 4') + '. The three edges are multiplied to make the volume, so undo a multiplication.' : '',
    hint: 'Area of the base × height = volume. The base is ' + mx('7 × 4') + '. Which number times that makes 140?',
    win: 'The base is ' + mx('7 × 4 = 28 cm²') + ', and ' + mx('140 ÷ 28 = 5 cm') + '. Check: ' + mx('7 × 4 × 5 = 140') + '.',
    done: pic => pic.update({ labs: more(B11.labs, { h: '5 cm' }) })
  })
},

/* 12 */ {
  prompt: 'A cube has edges of 5 cm. What is its volume?',
  why: () => whyBox(boxPic(more(B12, { cubes: true, k: 18, s: 1, labs: { l: '5 cm', w: '5 cm', h: '5 cm' } })), 12, [
    'Every edge of a cube is the same length, so the length, the width and the height are all 5 cm.',
    'One layer holds ' + mx('5 × 5 = 25') + ' cubes and there are 5 layers: ' + mx('5 × 5 × 5 = 125 cm³') + '.'
  ]),
  build: typed({
    draw: stage => makeBox(stage, B12),
    label: 'Volume =', post: 'cm³', ans: 125,
    fb: v => v === 15 ? '15 is ' + mx('3 × 5') + ', or ' + mx('5 + 5 + 5') + '. That adds the three edges. Volume multiplies them.'
      : v === 25 ? 'That is ' + mx('5 × 5') + ', the area of one face. It is also the number of cubes in one layer. How many layers are there?'
      : v === 75 ? 'That is ' + mx('25 × 3') + '. A layer does hold 25 cubes. How many layers fit in a cube that is 5 cm high?'
      : v === 150 ? 'That is the area of all six faces. Volume counts the cubes inside: one layer, then the number of layers.' : '',
    hint: 'A cube’s length, width and height are all the same. Find the cubes in one layer, then count the layers.',
    win: mx('5 × 5 × 5 = 125 cm³') + ': 25 cubes in a layer, and 5 layers.',
    done: pic => pic.update({ cubes: true })
  })
},

/* 13 */ {
  prompt: 'The purple box has the same base as the yellow box and is twice as high. How does its volume compare with the yellow box’s?',
  why: () => whyBox(row([boxPic(more(B13[0], { cubes: true, k: 11 })), boxPic(more(B13[1], { cubes: true, k: 11 }))]), 20, [
    'Both boxes hold ' + mx('7 × 2 = 14') + ' cubes in a layer. The yellow box has 3 layers: ' + mx('14 × 3 = 42 cm³') + '.',
    'The purple box has 6 layers, twice as many: ' + mx('14 × 6 = 84 cm³') + ', and ' + mx('84 = 2 × 42') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(row(B13.map(boxPic))));
    const ch = makeChoices(ctl, ['It is 2 cm³ more', 'It is twice as large', 'It is 8 times as large'], ctx);
    ch.wrap.classList.add('vr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The purple box has more than 2 extra cubes. Each layer holds ' + mx('7 × 2') + ' cubes. How many layers does each box have?';
        return 'The volume would be 8 times as large if all three edges were doubled. Here the base is the same, and only the height is doubled.';
      },
      win: () => 'It is twice as large. A layer still holds 14 cubes, and there are twice as many layers: 42 cm³ becomes 84 cm³.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'A fish tank is 30 cm long, 20 cm wide and 25 cm high. The water in it is 15 cm deep. What is the volume of the water?',
  why: () => whyBox(boxPic(more(B14, { s: 1 })), 17, [
    'The water is a rectangular prism too. It has the tank’s base, ' + mx('30 × 20 = 600 cm²') + ', and its own height, 15 cm.',
    mx('600 × 15 = 9000 cm³') + '. The 25 cm height of the tank is not used: ' + mx('30 × 20 × 25 = 15,000 cm³') + ' would be a full tank.'
  ]),
  build: typed({
    draw: stage => makeBox(stage, B14),
    label: 'Volume of the water =', post: 'cm³', ans: 9000,
    fb: v => v === 15000 ? 'That is the volume of the whole tank. The water does not reach the top. How high is the water itself?'
      : v === 6000 ? 'That is the empty space above the water. How deep is the water itself?'
      : v === 600 ? 'That is the area of the base, ' + mx('30 × 20') + '. How deep is the water that stands on it?'
      : v === 65 || v === 75 ? 'That adds three lengths. Volume is the area of the base × the height.'
      : v === 900 || v === 90000 ? 'Check the zeros. ' + mx('30 × 20') + ' is 600, and that is multiplied by the depth of the water.' : '',
    hint: 'The water is a rectangular prism too. It has the tank’s base. What is its height?',
    win: mx('30 × 20 × 15 = 9000 cm³') + '. The water has the tank’s base and its own height, 15 cm. The 25 cm height of the tank is not needed.'
  })
},

/* 15 */ {
  prompt: 'Three students find the volume of this box, which is built from 1 cm cubes. Agree or disagree with each one.',
  why: () => whyBox(boxPic(more(B15, { lift: true, labs: {} })), 10, [
    'One layer holds ' + mx('5 × 3 = 15') + ' cubes and there are 2 layers: ' + mx('5 × 3 × 2 = 30 cm³') + '.',
    'With the layers together, only 22 cubes can be seen. The other 8 are in the bottom layer. Adding the edges, ' + mx('5 + 3 + 2 = 10') + ', gives a length.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(boxPic(B15)));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + mx('5 + 3 + 2 = 10') + ', so the volume is 10 cm³.”', agree: false,
        hint: 'What does adding three lengths give? Is it a count of cubes?', why: 'Adding the three edges gives a length. Volume multiplies them.' },
      { who: who[1], say: '“' + mx('5 × 3 × 2 = 30') + ', so the volume is 30 cm³.”', agree: true,
        hint: 'Ben found the cubes in one layer, then multiplied by the number of layers. Is that the rule?', why: '15 cubes in a layer, and 2 layers: 30 cm³.' },
      { who: who[2], say: '“I counted every cube I can see in the drawing. There are 22, so the volume is 22 cm³.”', agree: false,
        hint: 'Can every cube in the box be seen in this drawing?', why: '8 cubes in the bottom layer cannot be seen in the drawing.' }
    ], ctx);
    $('.claims', ctl).classList.add('vr-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right: ' + mx('5 × 3 × 2 = 30 cm³') + '. Ava added lengths, and Cam missed the 8 cubes that are hidden in the drawing.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Layers of cubes'], [4, 'Length × width × height'], [9, 'Using it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The volume of a rectangular prism is the number of unit cubes that fill it.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + solidSvg(Object.assign({ k: 9, pad: [3, 3, 3, 3], say: '' }, o)) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ l: 3, w: 2, ht: 2, cubes: true, lift: true, k: 7 }) + '<span>Volume counts the unit cubes that fill a solid, including the ones you cannot see.</span></li>' +
    '<li>' + art({ l: 3, w: 2, ht: 3, cubes: true }) + '<span>Cubes in one layer × number of layers.</span></li>' +
    '<li>' + art({ l: 4, w: 2, ht: 3, fill: 'plain', floor: true }) + '<span>Volume = length × width × height = area of the base × height.</span></li>' +
    '<li>' + art({ l: 3, w: 3, ht: 3 }) + '<span>Volume is measured in cubic units: cm³, m³.</span></li></ul>'));
}
