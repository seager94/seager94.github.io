// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['scale', 'ratio'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const n1 = v => (+v).toFixed(1);
// The number in a typed answer, or NaN. A unit in letters after it, spaces and commas are ignored, so 400,000 and
// 400000 cm are both read as 400000.
const readNum = s => { s = String(s).trim().replace(/[\s,]/g, '').replace(/[a-z²\/]+$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };
const same = (v, x) => Math.abs(v - x) < 1e-9;
const near = (v, x) => Math.abs(v - x) < 0.006;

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

// A typed number. pre: text before the box ('1 :'), post: the unit after it. value() is the number typed (readNum),
// or NaN. strip: a pattern taken off what was typed before it is read (a scale typed in full, 1:40, in a box that
// already has "1 :" in front of it).
function makeAnswer(host, label, ctx, pre, post, strip) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="sm-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(strip ? inp.value.trim().replace(strip, '') : inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sm-wy"><div class="sm-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sm-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- the double number line (from rates) ---------- */
// Two scales drawn one under the other and kept in step: centimetres on the plan along the top and the real length
// along the bottom. A mark is one place on both scales, joined by a dashed line. Both scales start at 0 and are
// drawn to scale.
// o: { units: [top, bottom]: a short label at the left-hand end of each scale ('plan (cm)', 'real (m)'),
//      max: the value at the right-hand end of the top scale,
//      marks: [{ at: the value on the top scale, top: its label (at, if not given), bot: the label on the bottom
//                scale ('' for none) }]: a label that starts with ? is an amount still to find (blue),
//      say: the description }
// dblPic(o) is a still line for a card, a bridge or a Why? panel.
const DBL = { W: 350, H: 102, L: 90, R: 326, y1: 32, y2: 72 };
const dblX = (o, at) => DBL.L + at / o.max * (DBL.R - DBL.L);
function dblSvg(o) {
  const g = DBL, x0 = dblX(o, 0), x1 = dblX(o, o.max);
  const ln = (cls, xa, ya, xb, yb) => '<line class="' + cls + '" x1="' + n1(xa) + '" y1="' + ya + '" x2="' + n1(xb) + '" y2="' + yb + '"/>';
  let s = ln('sm-ln', x0, g.y1, x1, g.y1) + ln('sm-ln', x0, g.y2, x1, g.y2) +
    '<text class="sm-u" x="' + (g.L - 14) + '" y="' + (g.y1 + 5) + '" text-anchor="end">' + o.units[0] + '</text><text class="sm-u" x="' + (g.L - 14) + '" y="' + (g.y2 + 5) + '" text-anchor="end">' + o.units[1] + '</text>';
  let dots = '';
  o.marks.forEach(m => {
    const x = dblX(o, m.at), top = String(m.top == null ? m.at : m.top), bot = m.bot == null ? '' : String(m.bot);
    s += ln('sm-tie', x, g.y1, x, g.y2) + ln('sm-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('sm-tk', x, g.y2 - 6, x, g.y2 + 6);
    if (top[0] === '?') dots += '<circle class="sm-dot q" cx="' + n1(x) + '" cy="' + g.y1 + '" r="4.5"/>';
    if (bot && m.at) dots += '<circle class="sm-dot' + (bot[0] === '?' ? ' q' : '') + '" cx="' + n1(x) + '" cy="' + g.y2 + '" r="4.5"/>';
    s += '<text class="sm-t' + (top[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + top + '</text>';
    if (bot) s += '<text class="sm-t' + (bot[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y2 + 23) + '" text-anchor="middle">' + bot + '</text>';
  });
  return '<svg class="sm-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A double number line') + '">' + s + dots + '</svg>';
}
const dblPic = o => '<div class="sm-dbl">' + dblSvg(o) + '</div>';

/* ---------- a map or plan on a centimetre grid (new in this lesson) ---------- */
// A made-up map or floor plan drawn on a grid of 1 cm squares, to scale from its numbers. Each grid square stands
// for 1 cm on the page. All positions are in centimetres from the top left-hand corner of the grid.
// o: { cols, rows: the size of the grid in centimetres, cell: the pixels for 1 cm (40 where places are tapped),
//      shapes: [{ x, y, w, h, name: a word written in the middle, two: true for a second shape (purple), rx }]:
//              yellow rectangles (rooms on a plan),
//      route: [[x, y], ...]: a path drawn through these points,
//      labels: [{ x, y, text, anchor, name: true for a place name, q: true for blue }]: length labels and names,
//      places: [{ x, y, name, below: true to write the name under the dot, anchor }]: the places a student can tap,
//      bar: { cm, text }: a scale bar under the grid, cm centimetres long, with 0 at one end and text ('4 km') at
//           the other,
//      read: false to leave the number of centimetres off the ruler's read-out, so that the student counts the
//            ruler's marks,
//      say: the description }
// mapSvg(o) is the picture and mapPic(o) a still one for a card, a bridge or a Why? panel.
// makeMap(host, o, ctx) puts the map on a card with a ruler: the student taps two places (or moves to one with Tab
// and presses Enter or Space) and a blue ruler with a mark every centimetre is laid between them, with the distance
// on the page written under the map. sel() is the two places chosen (their numbers in o.places); has(a, b) is true
// when the ruler lies between places a and b; dist(a, b) is the distance between two places in centimetres;
// set([a, b]) lays the ruler; showRead(true) writes the number of centimetres in the read-out; lock() ends tapping.
const MAP_PAD = 14;
const mapGeom = o => { const c = o.cell || 40; return { c, W: o.cols * c + 2 * MAP_PAD, H: o.rows * c + 2 * MAP_PAD + (o.bar ? 46 : 0), X: x => MAP_PAD + x * c, Y: y => MAP_PAD + y * c }; };
const mapDist = (o, a, b) => Math.hypot(o.places[a].x - o.places[b].x, o.places[a].y - o.places[b].y);
const cmText = d => same(d, Math.round(d)) ? Math.round(d) + ' cm' : 'about ' + n1(d) + ' cm';
// the ruler between two places: a line with a mark at every centimetre
function rulerSvg(o, a, b) {
  const g = mapGeom(o), p = o.places[a], q = o.places[b], d = mapDist(o, a, b), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d;
  let s = '<line class="sm-rline" x1="' + n1(g.X(p.x)) + '" y1="' + n1(g.Y(p.y)) + '" x2="' + n1(g.X(q.x)) + '" y2="' + n1(g.Y(q.y)) + '"/>';
  for (let k = 0; k <= d + 1e-9; k++) {
    const x = g.X(p.x + ux * k), y = g.Y(p.y + uy * k);
    s += '<line class="sm-rtick" x1="' + n1(x - uy * 8) + '" y1="' + n1(y + ux * 8) + '" x2="' + n1(x + uy * 8) + '" y2="' + n1(y - ux * 8) + '"/>';
  }
  return s;
}
function mapSvg(o, ruler) {
  const g = mapGeom(o), gw = o.cols * g.c, gh = o.rows * g.c;
  const txt = (l, cls) => '<text class="sm-lab' + cls + '" x="' + n1(g.X(l.x)) + '" y="' + n1(g.Y(l.y) + 5) + '" text-anchor="' + (l.anchor || 'middle') + '">' + (l.text || l.name) + '</text>';
  let s = '<rect class="sm-bg" x="' + MAP_PAD + '" y="' + MAP_PAD + '" width="' + gw + '" height="' + gh + '"/>';
  for (let i = 0; i <= o.cols; i++) s += '<line class="sm-g" x1="' + g.X(i) + '" y1="' + MAP_PAD + '" x2="' + g.X(i) + '" y2="' + (MAP_PAD + gh) + '"/>';
  for (let j = 0; j <= o.rows; j++) s += '<line class="sm-g" x1="' + MAP_PAD + '" y1="' + g.Y(j) + '" x2="' + (MAP_PAD + gw) + '" y2="' + g.Y(j) + '"/>';
  (o.shapes || []).forEach(r => {
    s += '<rect class="sm-room' + (r.two ? ' two' : '') + '" x="' + n1(g.X(r.x)) + '" y="' + n1(g.Y(r.y)) + '" width="' + n1(r.w * g.c) + '" height="' + n1(r.h * g.c) + '"' + (r.rx ? ' rx="' + r.rx + '"' : '') + '/>';
    if (r.name) s += txt({ x: r.x + r.w / 2, y: r.y + r.h / 2, text: r.name }, ' name in');
  });
  if (o.route) {
    s += '<polyline class="sm-route" points="' + o.route.map(p => n1(g.X(p[0])) + ',' + n1(g.Y(p[1]))).join(' ') + '"/>';
    o.route.forEach(p => { s += '<circle class="sm-pdot" cx="' + n1(g.X(p[0])) + '" cy="' + n1(g.Y(p[1])) + '" r="6"/>'; });
  }
  if (o.bar) {
    const y = MAP_PAD + gh + 16, xa = MAP_PAD + 12, xb = xa + o.bar.cm * g.c;
    s += '<line class="sm-bar" x1="' + xa + '" y1="' + y + '" x2="' + xb + '" y2="' + y + '"/><line class="sm-bar" x1="' + xa + '" y1="' + (y - 6) + '" x2="' + xa + '" y2="' + (y + 6) + '"/><line class="sm-bar" x1="' + xb + '" y1="' + (y - 6) + '" x2="' + xb + '" y2="' + (y + 6) + '"/>' +
      '<text class="sm-lab in" x="' + xa + '" y="' + (y + 25) + '" text-anchor="middle">0</text><text class="sm-lab in" x="' + xb + '" y="' + (y + 25) + '" text-anchor="middle">' + o.bar.text + '</text>';
  }
  s += '<g class="sm-rul">' + (ruler ? rulerSvg(o, ruler[0], ruler[1]) : '') + '</g>';
  (o.labels || []).forEach(l => { s += txt(l, (l.name ? ' name' : '') + (l.q ? ' q' : '')); });
  (o.places || []).forEach((p, i) => {
    const on = ruler && ruler.includes(i);
    s += '<g class="sm-pl' + (on ? ' on' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!on + '" aria-label="' + p.name + '"><circle class="sm-hit" cx="' + n1(g.X(p.x)) + '" cy="' + n1(g.Y(p.y)) + '" r="17"/>' +
      '<circle class="sm-pdot" cx="' + n1(g.X(p.x)) + '" cy="' + n1(g.Y(p.y)) + '" r="6.5"/>' + txt({ x: p.x, y: p.y + (p.below ? 0.5 : -0.5) + (p.below ? 0.05 : -0.1), text: p.name, anchor: p.anchor }, ' name') + '</g>';
  });
  return '<svg class="sm-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="' + (o.places ? 'group' : 'img') + '" aria-label="' + (o.say || 'A map on a centimetre grid') + '">' + s + '</svg>';
}
const mapWidth = o => (mapGeom(o).W / 16).toFixed(2) + 'rem';
const mapPic = (o, ruler, note) => '<div class="sm-map" style="--sm-mw:' + mapWidth(o) + '">' + mapSvg(o, ruler) + (note ? '<p class="sm-key">' + note + '</p>' : '') + '</div>';
function makeMap(host, o, ctx) {
  const box = h('<div class="sm-map live" style="--sm-mw:' + mapWidth(o) + '"><div class="sm-mapsvg">' + mapSvg(o) + '</div><p class="sm-read" aria-live="polite"></p></div>');
  const rul = $('.sm-rul', box), out = $('.sm-read', box), pls = [...box.querySelectorAll('.sm-pl')];
  let sel = [], read = o.read !== false, locked = false;
  const nm = i => o.places[i].name;
  function paint() {
    pls.forEach((p, i) => { p.classList.toggle('on', sel.includes(i)); p.setAttribute('aria-pressed', sel.includes(i)); });
    rul.innerHTML = sel.length === 2 ? rulerSvg(o, sel[0], sel[1]) : '';
    out.innerHTML = sel.length === 2 ? nm(sel[0]) + ' to ' + nm(sel[1]) + ': ' + (read ? '<b>' + cmText(mapDist(o, sel[0], sel[1])) + '</b> on the map.' : 'the ruler has a mark every 1 cm.')
      : sel.length === 1 ? nm(sel[0]) + ' is chosen. Tap a second place.' : 'Tap two places to lay a ruler between them.';
  }
  function tap(i) {
    if (locked) return;
    sel = sel.includes(i) ? sel.filter(k => k !== i) : sel.length === 2 ? [i] : sel.concat(i);
    paint();
  }
  pls.forEach((p, i) => {
    p.addEventListener('click', () => tap(i));
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tap(i); } });
  });
  paint();
  host.append(box);
  return {
    sel: () => sel.slice(),
    has: (a, b) => sel.length === 2 && sel.includes(a) && sel.includes(b),
    dist: (a, b) => mapDist(o, a, b),
    set(pair) { sel = pair.slice(); paint(); },
    showRead(on) { read = on; paint(); },
    lock() { locked = true; pls.forEach(p => { p.classList.add('off'); p.removeAttribute('tabindex'); }); }
  };
}

/* ---------- other pictures ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="sm-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table written across the page: rows is [[name, [cell, ...]], ...]. A cell that starts with ? is the one to find (blue).
const tblPic = rows => '<div class="sm-tb"><table class="sm-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => String(v)[0] === '?' ? '<td class="ask">' + v + '</td>' : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';

/* ---------- cards ---------- */
// A card with a box under the picture, or part 2 of a two-part card (the picture stays).
// q: { draw(stage): draws the picture and returns it, label, pre, post, strip, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, nan: feedback for an answer that is not one number, win, done(pic): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = p1 ? p1.pic : q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.pre, q.post, q.strip);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return q.nan || NUM; }
      if (same(v, q.ans)) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A one-choice card. q: { draw(stage), items, right: the number of the right choice, fb: feedback for each choice, win, cls }
const chosen = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); },
    solve() { ch.set([q.right]); }
  };
};

// the pictures, each drawn to scale from its numbers
// 1: a hall 5 cm by 3 cm on the plan, where 1 cm stands for 2 m
const HALL = { cols: 7, rows: 5, cell: 32, shapes: [{ x: 1, y: 1, w: 5, h: 3, name: 'Hall' }], labels: [{ x: 3.5, y: 4.5, text: '5 cm' }],
  say: 'A floor plan on a grid of 1 centimetre squares. The hall is a rectangle 5 centimetres long' };
const HALL_LINE = { units: ['plan (cm)', 'real (m)'], max: 5, marks: [{ at: 0, bot: '0' }, { at: 1, bot: '2' }, { at: 2, bot: '4' }, { at: 3, bot: '6' }, { at: 4, bot: '8' }, { at: 5, bot: '10' }],
  say: 'A double number line. Centimetres on the plan run from 0 to 5 along the top and metres in real life run from 0 to 10 along the bottom. Each centimetre is level with 2 more metres' };
// 2: a carport 7 cm long on a 1 : 100 plan
const PORT = { cols: 9, rows: 5, cell: 32, shapes: [{ x: 1, y: 1, w: 7, h: 3, name: 'Carport' }], labels: [{ x: 4.5, y: 4.5, text: '7 cm' }],
  say: 'A plan on a grid of 1 centimetre squares. The carport is a rectangle 7 centimetres long' };
const PORT_LINE = m => ({ units: ['plan (cm)', m ? 'real (m)' : 'real (cm)'], max: 7, marks: [{ at: 0, bot: '0' }, { at: 1, bot: m ? '1' : '100' }, { at: 2 }, { at: 3 }, { at: 4 }, { at: 5 }, { at: 6 }, { at: 7, bot: m ? '7' : '700' }],
  say: 'A double number line. Centimetres on the plan run from 0 to 7 along the top. 1 centimetre is level with ' + (m ? '1 metre' : '100 centimetres') + ' in real life and 7 centimetres with ' + (m ? '7 metres' : '700 centimetres') });
// 3: a 1 : 50 plan
const FIFTY = { units: ['plan (cm)', 'real (cm)'], max: 4, marks: [{ at: 0, bot: '0' }, { at: 1, bot: '50' }, { at: 2, bot: '100' }, { at: 3, bot: '150' }, { at: 4, bot: '200' }],
  say: 'A double number line. Centimetres on the plan run from 0 to 4 along the top and centimetres in real life run from 0 to 200 along the bottom. Each centimetre on the plan is level with 50 more centimetres in real life' };
// 5: a 3 m wall on a 1 : 20 plan
const WALL = v => ({ units: ['plan (cm)', 'real'], max: 15, marks: [{ at: 0 }, { at: 1, bot: '20 cm' }, { at: 15, top: v, bot: '3 m' }],
  say: 'A double number line. Centimetres on the plan run along the top and the real length runs along the bottom. 1 centimetre on the plan is level with 20 centimetres in real life. The plan length level with 3 metres is ' + (v === '?' ? 'marked with a question mark' : v + ' centimetres') });
// 6: 8 cm on a 1 : 50,000 map
const TOWN_TBL = v => tblPic([['On the map', ['1 cm', '8 cm']], ['In real life', ['50,000 cm', v]]]);
// 7 and 8: four towns on a map where 1 cm stands for 4 km
const A = 0, C = 1, D = 2, E = 3;
const TOWNS = r => ({ cols: 8, rows: 5, cell: 40, read: r, bar: { cm: 1, text: '4 km' },
  places: [{ x: 1, y: 4, name: 'Ashby', below: true }, { x: 7, y: 4, name: 'Corran', below: true }, { x: 5, y: 1, name: 'Dunmore' }, { x: 1, y: 1, name: 'Ellery' }],
  say: 'A made-up map on a grid of 1 centimetre squares, with four towns to tap: Ashby, Corran, Dunmore and Ellery. A scale bar 1 centimetre long is marked 0 and 4 kilometres' });
// 10: a door 5 cm high and 2 cm wide on a plan
const DOOR = { cols: 5, rows: 5, cell: 30, shapes: [{ x: 1, y: 0, w: 2, h: 5, name: 'Door' }], labels: [{ x: 3.95, y: 2.5, text: '5 cm' }],
  say: 'A drawing of a door on a grid of 1 centimetre squares. The door is 5 centimetres high' };
// 11: a 1 : 18 model of a car 4.5 m long
const CAR_TBL = v => tblPic([['Model', ['1 cm', v]], ['Real car', ['18 cm', '4.5 m']]]);
// 12: an ant 5 mm long drawn 8 cm long
const ANT = { cols: 9, rows: 3, cell: 32, shapes: [{ x: 0.5, y: 0.35, w: 0.5, h: 0.3, rx: 4 }, { x: 0.5, y: 1.2, w: 8, h: 0.7, two: true, rx: 8 }],
  labels: [{ x: 1.3, y: 0.5, text: 'real ant: 5 mm', anchor: 'start' }, { x: 4.5, y: 2.4, text: 'drawing: 8 cm' }],
  say: 'Two bars on a grid of 1 centimetre squares. The real ant is a bar 5 millimetres long and the drawing is a bar 8 centimetres long' };
const ANT_TBL = v => tblPic([['Drawing', ['8 cm', '80 mm', v]], ['Real ant', ['5 mm', '5 mm', '1']]]);
// 13: a classroom 8 m by 7 m at three scales
const ROOM_TBL = tblPic([['Scale', ['1 : 5', '1 : 50', '1 : 5000']], ['8 m wall on the plan', ['160 cm', '16 cm', '0.16 cm']], ['7 m wall on the plan', ['140 cm', '14 cm', '0.14 cm']]]);
// 14: a walk of 9 cm, 4 cm and 7 cm on a 1 : 25,000 map
const WALK = { cols: 11, rows: 6, cell: 30, route: [[1, 5], [10, 5], [10, 1], [3, 1]],
  labels: [{ x: 1, y: 5.55, text: 'Car park', name: true }, { x: 10, y: 5.55, text: 'Lookout', name: true }, { x: 10, y: 0.4, text: 'Falls', name: true }, { x: 3, y: 0.4, text: 'Camp', name: true },
    { x: 5.5, y: 4.5, text: '9 cm' }, { x: 9.6, y: 3, text: '4 cm', anchor: 'end' }, { x: 6.5, y: 1.55, text: '7 cm' }],
  say: 'A walking route on a grid of 1 centimetre squares. From the car park to the lookout is 9 centimetres, from the lookout to the falls is 4 centimetres and from the falls to the camp is 7 centimetres' };
// 15: a 1 : 200 plan
const TWOHUN = { units: ['plan (cm)', 'real (cm)'], max: 3, marks: [{ at: 0, bot: '0' }, { at: 1, bot: '200' }, { at: 2, bot: '400' }, { at: 3, bot: '600' }],
  say: 'A double number line. Centimetres on the plan run from 0 to 3 along the top and centimetres in real life run from 0 to 600 along the bottom. Each centimetre on the plan is level with 200 more centimetres in real life' };

// feedback for a town-to-town answer that fits a pair other than the one asked for
const otherPair = (map, a, b, ask) => {
  const names = ['Ashby', 'Corran', 'Dunmore', 'Ellery'], s = map.sel();
  if (s.length === 2 && !map.has(a, b)) return 'Your ruler runs from ' + names[s[0]] + ' to ' + names[s[1]] + '. ' + ask;
  return '';
};

const cards = [

/* 1 */ {
  prompt: 'This is the floor plan of a community hall. Every 1 cm on the plan stands for 2 m in the real hall. The hall is 5 cm long on the plan. How long is the real hall?',
  sub: 'Builders and map makers draw big things small. The scale tells you how to get the real sizes back.',
  why: () => whyBox(dblPic(HALL_LINE), 19, [
    'Each centimetre on the plan stands for 2 m, and the hall is 5 of them long: ' + mx('5 × 2 = 10') + ' m.',
    'Every centimetre counts, so the scale multiplies. Adding, ' + mx('5 + 2 = 7') + ', treats the 2 m as one extra length, but each of the 5 centimetres stands for 2 m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(HALL, null, '1 cm on the plan stands for 2 m')),
    label: 'Real length =', post: 'm', ans: 10,
    fb: v => v === 5 ? '5 is the length on the plan, in centimetres. Each of those centimetres stands for 2 m of real hall.'
      : v === 7 ? '7 is ' + mx('5 + 2') + '. Adding treats the 2 m as one extra length. Every one of the 5 centimetres stands for 2 m.'
      : v === 2.5 ? '2.5 is ' + mx('5 ÷ 2') + '. The real hall is bigger than its plan: each centimetre stands for 2 m.'
      : v === 6 ? '6 m is how wide the real hall is: the plan is 3 cm wide. The question asks how long it is, and the plan is 5 cm long.'
      : v === 3 ? '3 cm is how wide the hall is on the plan. Use its length, 5 cm, and the scale.'
      : v === 1000 ? 'That is the length in centimetres. The box asks for metres.'
      : v === 2 ? '2 m is what 1 cm on the plan stands for. The hall is 5 cm long on the plan.' : '',
    hint: 'Every 1 cm on the plan stands for 2 m. The hall is 5 of those centimetres long.',
    win: mx('5 × 2 = 10') + ', so the real hall is 10 m long.'
  })
},

/* 2 */ {
  prompt: 'A plan of a carport is drawn at a scale of 1 : 100. The carport is 7 cm long on the plan. How long is the real carport, in centimetres?',
  why: () => whyBox(dblPic(PORT_LINE(false)), 19, [
    '1 : 100 means 1 cm on the plan stands for 100 cm in real life. The carport is 7 cm on the plan: ' + mx('7 × 100 = 700') + ' cm.',
    'The scale multiplies every length on the plan by 100. ' + mx('100 + 7 = 107') + ' cm would be barely longer than 1 m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(PORT, null, 'Scale ' + mx('1 : 100'))),
    label: 'Real length =', post: 'cm', ans: 700,
    fb: v => v === 107 ? '107 is ' + mx('100 + 7') + '. A scale does not add. Each of the 7 centimetres on the plan stands for 100 cm.'
      : v === 7 ? '7 cm is the length on the plan. At 1 : 100 the real carport is 100 times as long.'
      : near(v, 0.07) ? 'That is ' + mx('7 ÷ 100') + '. The real carport is bigger than its plan, not smaller.'
      : v === 70 ? '70 is ' + mx('7 × 10') + '. The scale is 1 : 100, so 1 cm on the plan stands for 100 cm.'
      : v === 7000 ? 'Check the multiplying: each of the 7 centimetres on the plan stands for 100 cm.'
      : v === 100 ? '100 cm is what 1 cm on the plan stands for. The carport is 7 cm long on the plan.' : '',
    hint: '1 : 100 means 1 cm on the plan stands for 100 cm in real life. The carport is 7 cm long on the plan.',
    win: mx('7 × 100 = 700') + ', so the real carport is 700 cm long.',
    recap: 'At 1 : 100, 7 cm on the plan stands for 700 cm in real life.'
  }),
  then: {
    prompt: 'A builder works in metres. What is 700 cm in metres?',
    why: () => whyBox(dblPic(PORT_LINE(true)), 19, [
      '100 cm make 1 m, so ' + mx('700 ÷ 100 = 7') + ' m.',
      'On a 1 : 100 plan, 1 cm stands for 100 cm, which is 1 m. So each centimetre on the plan is 1 m in real life.'
    ]),
    build: typed({
      label: 'Real length =', post: 'm', ans: 7,
      fb: v => v === 70 ? '70 is ' + mx('700 ÷ 10') + '. How many centimetres make 1 m? It is more than 10.'
        : v === 700 ? '700 is the number of centimetres. A metre is longer than a centimetre, so the number of metres is smaller.'
        : v === 7000 || v === 70000 ? 'That multiplies. A metre is longer than a centimetre, so there are fewer metres than centimetres.'
        : near(v, 0.7) ? '0.7 is ' + mx('700 ÷ 1000') + '. 1000 m make 1 km, but how many centimetres make 1 m?' : '',
      hint: '100 cm make 1 m. How many lots of 100 cm are there in 700 cm?',
      win: mx('700 ÷ 100 = 7') + ', so the carport is 7 m long. On a 1 : 100 plan, each centimetre stands for 1 m.'
    })
  }
},

/* 3 */ {
  prompt: 'A house plan has a scale of 1 : 50. What does that mean?',
  why: () => whyBox(dblPic(FIFTY), 19, [
    'Both numbers in a scale are in the same unit: 1 cm on the plan stands for 50 cm in real life, 2 cm for 100 cm, and so on.',
    '50 m is 5000 cm, so “1 cm stands for 50 m” would be a scale of 1 : 5000.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['The plan is 50 cm wide', '1 cm on the plan stands for 50 m in real life', '1 cm on the plan stands for 50 cm in real life'], right: 2,
    fb: ['A scale does not give the size of the paper. It compares a length on the plan with the same length in real life.',
      'Both numbers in a scale are in the same unit. If the 1 is a centimetre, what unit does the 50 have?', ''],
    win: '1 : 50 means 1 cm on the plan stands for 50 cm in real life. Both numbers are in the same unit.'
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>scale</b> of 1 : n means every real length is <b>n times</b> the length on the plan, in the same units.',
  sub: 'At 1 : 100, 7 cm on the plan stands for 7 × 100 = 700 cm. A scale multiplies. It never adds.',
  show(stage) { stage.append(h(dblPic(PORT_LINE(false)))); }
},

/* 5 */ {
  prompt: 'A real wall is 3 m long. How long is it on a plan drawn at a scale of 1 : 20?',
  why: () => whyBox(dblPic(WALL('15')), 19, [
    'Put the wall in centimetres first: 3 m is 300 cm. Every 20 cm of wall is 1 cm on the plan, so ' + mx('300 ÷ 20 = 15') + ' cm.',
    'Check by going back: ' + mx('15 × 20 = 300') + ' cm. Plan to real multiplies, so real to plan divides.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(WALL('?'))),
    label: 'Length on the plan =', post: 'cm', ans: 15,
    fb: v => v === 60 ? '60 is ' + mx('3 × 20') + '. The plan is smaller than the wall, and the 3 is in metres. Change 3 m to centimetres, then go from real to plan.'
      : near(v, 0.15) ? '0.15 is ' + mx('3 ÷ 20') + ', with the wall still in metres. The box asks for centimetres, so change 3 m to centimetres first.'
      : v === 6000 ? '6000 is ' + mx('300 × 20') + '. That would make the plan longer than the wall. From real to plan, the length gets smaller.'
      : v === 280 || v === 320 ? 'A scale does not add or subtract. Every 20 cm of wall is drawn as 1 cm on the plan.'
      : v === 300 ? '300 cm is the real wall. On the plan, every 20 cm of wall is drawn as 1 cm.'
      : v === 150 || v === 1.5 ? 'The box asks for centimetres. Check the units at each step: 100 cm make 1 m, so how many centimetres is 3 m?'
      : v === 3 ? '3 m is the real wall. At 1 : 20 every length on the plan is the real length divided by 20.' : '',
    hint: '3 m is 300 cm. Every 20 cm of real wall is 1 cm on the plan. How many 20s are there in 300?',
    win: mx('300 ÷ 20 = 15') + ', so the wall is 15 cm long on the plan.',
    done: pic => pic.update(dblPic(WALL('15')))
  })
},

/* 6 */ {
  prompt: 'A map has a scale of 1 : 50,000. Two towns are 8 cm apart on the map. How far apart are they in real life, in kilometres?',
  sub: '100 cm = 1 m and 1000 m = 1 km.',
  why: () => whyBox(TOWN_TBL('4 km'), 17, [
    'Use the scale first: ' + mx('8 × 50,000 = 400,000') + ' cm in real life.',
    'Then change the units. 100,000 cm make 1 km, so ' + mx('400,000 ÷ 100,000 = 4') + ' km.'
  ]),
  build: typed({
    draw: stage => makePic(stage, TOWN_TBL('? km')),
    label: 'Real distance =', post: 'km', ans: 4,
    fb: v => v === 400000 ? '400,000 is the real distance in centimetres. The box asks for kilometres: how many centimetres make 1 km?'
      : v === 4000 ? '4000 is the real distance in metres. 1000 m make 1 km.'
      : v === 8 ? '8 km would be right if each centimetre on the map stood for 1 km. On this map each centimetre stands for 50,000 cm. Is that 1 km?'
      : v === 50008 ? 'A scale does not add. Each of the 8 centimetres on the map stands for 50,000 cm.'
      : v === 16 ? '50,000 cm is less than 1 km, not 2 km. Find the real distance in centimetres, then change it to kilometres.'
      : v === 40 || v === 400 || near(v, 0.4) ? 'The real distance is 400,000 cm. Check the change of units: 100 cm make 1 m and 1000 m make 1 km.' : '',
    hint: 'Multiply first: ' + mx('8 × 50,000') + ' gives the real distance in centimetres. Then change it to kilometres: 100 cm make 1 m and 1000 m make 1 km.',
    win: mx('8 × 50,000 = 400,000') + ' cm, and 400,000 cm is 4 km.',
    done: pic => pic.update(TOWN_TBL('4 km'))
  })
},

/* 7 */ {
  prompt: 'This made-up map has a scale bar: 1 cm on the map stands for 4 km. Tap Ashby and Corran to measure between them. How far apart are they in real life?',
  why: () => whyBox(mapPic(TOWNS(true), [A, C]), 19, [
    'The ruler shows 6 cm from Ashby to Corran. The scale bar is 1 cm long and stands for 4 km.',
    'Six lots of the scale bar fit along the ruler: ' + mx('6 × 4 = 24') + ' km.'
  ]),
  build(stage, ctl, ctx) {
    const map = makeMap(stage, TOWNS(true), ctx);
    const ans = makeAnswer(ctl, 'Ashby to Corran =', ctx, '', 'km');
    return {
      map,
      check() {
        const v = ans.value();
        if (isNaN(v)) { ans.mark('bad'); return NUM; }
        if (v === 24) return true;
        ans.mark('bad');
        return otherPair(map, A, C, 'The question asks about Ashby and Corran: tap those two.')
          || (v === 6 ? '6 cm is the distance on the map. Each of those centimetres stands for 4 km.'
          : v === 10 ? '10 is ' + mx('6 + 4') + '. A scale does not add: every centimetre along the ruler stands for 4 km.'
          : v === 1.5 ? '1.5 is ' + mx('6 ÷ 4') + '. The real distance is much bigger than the map distance: each centimetre stands for 4 km.'
          : v === 4 ? '4 km is what 1 cm on the map stands for. How many centimetres is it from Ashby to Corran?'
          : !map.has(A, C) ? 'Tap Ashby and Corran to lay the ruler between them. Each centimetre it shows stands for 4 km.'
          : 'The ruler gives the centimetres on the map. The scale bar shows that each of them stands for 4 km.');
      },
      win: () => 'Ashby to Corran is 6 cm on the map, and ' + mx('6 × 4 = 24') + ' km.',
      won() { ans.mark('good'); ans.lock(); map.set([A, C]); map.lock(); },
      solve() { map.set([A, C]); ans.set('24'); }
    };
  }
},

/* 8 */ {
  prompt: 'On the same map, tap Ashby and Dunmore. The ruler has a mark every 1 cm. How far apart are they on the map?',
  why: () => whyBox(mapPic(TOWNS(true), [A, D]), 19, [
    'The ruler goes straight from Ashby to Dunmore. There are 5 gaps between its marks, so the distance is 5 cm.',
    'Counting squares, 4 across and 3 up, gives 7 cm: the length of a path round the corner, which is longer than the straight line.'
  ]),
  build(stage, ctl, ctx) {
    const map = makeMap(stage, TOWNS(false), ctx);
    const ans = makeAnswer(ctl, 'Ashby to Dunmore on the map =', ctx, '', 'cm');
    return {
      map,
      check() {
        const v = ans.value();
        if (isNaN(v)) { ans.mark('bad'); return NUM; }
        if (v === 5) return true;
        ans.mark('bad');
        return otherPair(map, A, D, 'The question asks about Ashby and Dunmore: tap those two.')
          || (v === 7 ? '7 counts squares: 4 across and 3 up. That path goes round a corner. Measure the straight line: count the gaps between the marks on the ruler.'
          : v === 6 ? 'There are 6 marks on the ruler, and the first one is at 0 cm. Count the gaps between the marks.'
          : v === 4 || v === 3 ? 'That is how far Dunmore is from Ashby in one direction only. Measure along the ruler, straight from town to town.'
          : v === 20 ? 'This box asks for the distance on the map, in centimetres. Count the gaps between the marks on the ruler.'
          : !map.has(A, D) ? 'Tap Ashby and Dunmore to lay the ruler between them, then count the gaps between its marks.'
          : 'Each gap between two marks on the ruler is 1 cm. Count the gaps from Ashby to Dunmore.');
      },
      win: () => 'There are 5 gaps of 1 cm along the ruler, so Ashby to Dunmore is 5 cm on the map.',
      won() { ans.mark('good'); ans.lock(); map.set([A, D]); map.showRead(true); map.lock(); },
      solve() { map.set([A, D]); ans.set('5'); },
      recap: () => 'Ashby to Dunmore is 5 cm on the map.'
    };
  },
  then: {
    prompt: 'How far is it from Ashby to Dunmore in real life?',
    why: () => whyBox(mapPic(TOWNS(true), [A, D]), 19, [
      'Each centimetre on the map stands for 4 km, and the ruler shows 5 cm: ' + mx('5 × 4 = 20') + ' km.',
      'The same scale works in every direction on a map, so a sloping distance is measured and multiplied in the same way.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'Ashby to Dunmore =', ctx, '', 'km');
      return {
        map: p1.map,
        check() {
          const v = ans.value();
          if (isNaN(v)) { ans.mark('bad'); return NUM; }
          if (v === 20) return true;
          ans.mark('bad');
          return v === 9 ? '9 is ' + mx('5 + 4') + '. A scale does not add: every one of the 5 centimetres stands for 4 km.'
            : v === 5 ? '5 cm is the distance on the map. Each of those centimetres stands for 4 km.'
            : v === 28 ? '28 is ' + mx('7 × 4') + ', the distance going 4 squares across and 3 up. The straight line is 5 cm on the map.'
            : v === 1.25 ? '1.25 is ' + mx('5 ÷ 4') + '. The real distance is much bigger than the map distance: each centimetre stands for 4 km.'
            : v === 24 ? '24 km is from Ashby to Corran, which is 6 cm on the map. Ashby to Dunmore is 5 cm.'
            : 'The scale bar shows that 1 cm on the map stands for 4 km. Ashby to Dunmore is 5 cm on the map.';
        },
        win: () => mx('5 × 4 = 20') + ', so Ashby and Dunmore are 20 km apart.',
        won() { ans.mark('good'); ans.lock(); },
        solve() { ans.set('20'); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Multiply by the scale first, then change the units.</b>',
  sub: '100 cm = 1 m, and 100,000 cm = 1 km.',
  show(stage) { stage.append(h('<div class="sm-col">' + TOWN_TBL('4 km') + '<p class="sm-note">' + mx('8 cm × 50,000 = 400,000 cm') + ', then ' + mx('400,000 cm ÷ 100,000 = 4 km') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'A real door is 2 m high. On a plan it is drawn 5 cm high. What is the scale of the plan? Type it as a ratio, 1 : n.',
  why: () => whyBox(tblPic([['On the plan', ['5 cm', '1 cm']], ['In real life', ['200 cm', '40 cm']]]), 15, [
    'A scale compares the two lengths in the same unit: 5 cm on the plan to 200 cm in real life, which is ' + mx('5 : 200') + '.',
    'Divide both numbers by 5 to make the plan’s number 1: ' + mx('5 : 200 = 1 : 40') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(DOOR, null, 'The real door is 2 m high')),
    label: 'Scale =', pre: '1 :', ans: 40, strip: /^1\s*:\s*/, nan: 'Type one number, using digits only: the n in 1 : n.',
    fb: v => v === 2.5 ? '2.5 is ' + mx('5 ÷ 2') + ', which mixes centimetres with metres. Write both heights in centimetres first.'
      : near(v, 0.4) ? '0.4 is ' + mx('2 ÷ 5') + ', with one height in metres and the other in centimetres. Write both heights in centimetres first.'
      : v === 10 || v === 1000 ? 'Multiplying the two heights does not compare them. How many centimetres of real door does each 1 cm of the drawing stand for?'
      : v === 200 ? '200 cm is the height of the real door. That is what 5 cm on the plan stands for. What does 1 cm stand for?'
      : v === 4 ? 'Check the door in centimetres: 100 cm make 1 m, so how many centimetres is 2 m?'
      : v === 400 ? 'Check the door in centimetres: 100 cm make 1 m, so how many centimetres is 2 m?'
      : v === 195 || v === 205 ? 'A scale does not add or subtract. How many times as high as the drawing is the real door?' : '',
    hint: 'Write both heights in centimetres: 5 cm on the plan and 200 cm in real life. Then ask what 1 cm on the plan stands for.',
    win: mx('5 : 200 = 1 : 40') + ', so the scale is 1 : 40. Each centimetre on the plan stands for 40 cm.'
  })
},

/* 11 */ {
  prompt: 'A model car is built at a scale of 1 : 18. The real car is 4.5 m long. How long is the model?',
  why: () => whyBox(CAR_TBL('25 cm'), 15, [
    'Put the real car in centimetres first: 4.5 m is 450 cm.',
    'Every length on the model is the real length divided by 18: ' + mx('450 ÷ 18 = 25') + ' cm. Check: ' + mx('25 × 18 = 450') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, CAR_TBL('? cm')),
    label: 'Length of the model =', post: 'cm', ans: 25,
    fb: v => v === 81 ? '81 is ' + mx('4.5 × 18') + '. The model is smaller than the real car, so going from real to model makes the length smaller.'
      : v === 0.25 ? '0.25 is ' + mx('4.5 ÷ 18') + ', the length of the model in metres. The box asks for centimetres.'
      : v === 8100 ? '8100 is ' + mx('450 × 18') + '. The model is smaller than the real car, so going from real to model makes the length smaller.'
      : v === 432 || v === 468 ? 'A scale does not add or subtract. The real car is 18 times as long as the model.'
      : v === 450 ? '450 cm is the real car. The model’s length is the real length divided by 18.'
      : v === 2.5 || v === 250 ? 'The box asks for centimetres. Check the units at each step: 100 cm make 1 m, so how many centimetres is 4.5 m?' : '',
    hint: '4.5 m is 450 cm. The real car is 18 times as long as the model.',
    win: mx('450 ÷ 18 = 25') + ', so the model is 25 cm long.',
    done: pic => pic.update(CAR_TBL('25 cm'))
  })
},

/* 12 */ {
  prompt: 'A real ant is 5 mm long. A drawing of it in a textbook is 8 cm long. The drawing is bigger than the ant, so its scale is written n : 1. What is the magnification?',
  why: () => whyBox(ANT_TBL('16'), 17, [
    'Put both lengths in the same unit: the drawing is 8 cm, which is 80 mm, and the ant is 5 mm.',
    mx('80 ÷ 5 = 16') + ', so the drawing is 16 times as long as the ant: a magnification of 16 : 1.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(ANT)),
    label: 'Magnification =', post: mx(': 1'), ans: 16, strip: /\s*:\s*1$/, nan: 'Type one number, using digits only: the n in n : 1.',
    fb: v => v === 1.6 ? '1.6 is ' + mx('8 ÷ 5') + ', which mixes centimetres with millimetres. Write both lengths in millimetres first.'
      : v === 40 || v === 400 ? 'Multiplying the two lengths does not compare them. How many times as long as the ant is the drawing?'
      : near(v, 0.06) || v === 0.625 ? 'That divides the ant by the drawing. The drawing is the bigger one, so divide its length by the ant’s.'
      : v === 80 ? '80 mm is the length of the drawing. How many times as long as the 5 mm ant is that?'
      : v === 13 || v === 3 || v === 75 || v === 85 ? 'A scale does not add or subtract. How many times as long as the ant is the drawing?'
      : v === 160 ? 'Check the drawing in millimetres: 10 mm make 1 cm, so how many millimetres is 8 cm?' : '',
    hint: '8 cm is 80 mm. How many times as long as the 5 mm ant is the drawing?',
    win: mx('80 ÷ 5 = 16') + ', so the magnification is 16 : 1. The drawing is 16 times as long as the ant.'
  })
},

/* 13 */ {
  prompt: 'A classroom is 8 m long and 7 m wide. Which scale suits a plan of it on one sheet of paper about 30 cm long and 21 cm wide?',
  why: () => whyBox(ROOM_TBL, 22, [
    'At 1 : 50 the room is ' + mx('800 ÷ 50 = 16') + ' cm by ' + mx('700 ÷ 50 = 14') + ' cm. It fits on the sheet and is big enough to show desks and doors.',
    'At 1 : 5 the plan is 160 cm long, far bigger than the sheet. At 1 : 5000 it is under 2 mm long.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: [mx('1 : 5'), mx('1 : 50'), mx('1 : 5000')], right: 1, cls: 'sm-three-c',
    fb: ['At 1 : 5 the 8 m wall would be ' + mx('800 ÷ 5 = 160') + ' cm long on the plan. Would that fit on a sheet 30 cm long?', '',
      'At 1 : 5000 the 8 m wall would be ' + mx('800 ÷ 5000 = 0.16') + ' cm long on the plan, which is under 2 mm. Could you show the desks?'],
    win: 'At 1 : 50 the room is 16 cm by 14 cm on the plan: it fits on the sheet, with room for detail.'
  })
},

/* 14 */ {
  prompt: 'A walking map has a scale of 1 : 25,000. A walk has three legs that measure 9 cm, 4 cm and 7 cm on the map. How long is the walk in real life, in kilometres?',
  why: () => whyBox(mapPic(WALK), 19, [
    'On the map the walk is ' + mx('9 + 4 + 7 = 20') + ' cm. In real life that is ' + mx('20 × 25,000 = 500,000') + ' cm.',
    '100,000 cm make 1 km, so ' + mx('500,000 ÷ 100,000 = 5') + ' km. Use the scale first, then change the units.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(WALK)),
    label: 'Length of the walk =', post: 'km', ans: 5,
    fb: v => v === 20 ? '20 cm is the length of the walk on the map. Now use the scale: each centimetre stands for 25,000 cm.'
      : v === 500000 ? '500,000 is the real length in centimetres. The box asks for kilometres: how many centimetres make 1 km?'
      : v === 5000 ? '5000 is the real length in metres. 1000 m make 1 km.'
      : v === 2.25 || v === 1 || v === 1.75 ? 'That is one leg of the walk. Add the three legs first, then use the scale.'
      : v === 50 || near(v, 0.5) || v === 500 ? 'The real length is 500,000 cm. Check the change of units: 100 cm make 1 m and 1000 m make 1 km.'
      : v === 25020 ? 'A scale does not add. Each of the 20 centimetres on the map stands for 25,000 cm.'
      : v === 80 || v === 8 || near(v, 0.8) ? 'The walk is 20 cm on the map. Each of those centimetres stands for 25,000 cm: multiply by the scale, then change the units.' : '',
    hint: 'Add the three legs to get the length on the map. Multiply by 25,000 for the real length in centimetres, then change it to kilometres.',
    win: mx('20 × 25,000 = 500,000') + ' cm, which is 5 km.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(dblPic(TWOHUN), 19, [
    'At 1 : 200 every centimetre on the plan stands for 200 cm, so 3 cm stands for ' + mx('3 × 200 = 600') + ' cm, not 203 cm.',
    'At 1 : 100, ' + mx('5 × 100 = 500') + ' cm, which is 5 m. A 5 m wall is 10 cm long at 1 : 50 and only 1 cm long at 1 : 500.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Mia', 'Leo', 'Zoe'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“On a 1 : 200 plan, a 3 cm line stands for 203 cm.”', agree: false,
        hint: 'What does 1 cm stand for on this plan? Then what do 2 cm stand for?', why: 'Each centimetre stands for 200 cm, so 3 cm stands for ' + mx('3 × 200 = 600') + ' cm. Mia added the scale number.' },
      { who: who[1], say: '“On a 1 : 100 plan, 5 cm stands for 5 m.”', agree: true,
        hint: 'How many centimetres does 5 cm stand for at 1 : 100? Change that to metres.', why: mx('5 × 100 = 500') + ' cm, and 500 cm is 5 m. On a 1 : 100 plan each centimetre stands for 1 m.' },
      { who: who[2], say: '“A 1 : 50 plan of a room shows more detail than a 1 : 500 plan of the same room.”', agree: true,
        hint: 'How long is a 5 m wall on each plan?', why: 'A 5 m wall is ' + mx('500 ÷ 50 = 10') + ' cm long at 1 : 50 and ' + mx('500 ÷ 500 = 1') + ' cm long at 1 : 500. The bigger drawing has room for more detail.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Leo and Zoe are right. Mia added the scale number, but a scale multiplies.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Plans'], [4, 'Maps'], [9, 'Finding and choosing a scale']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A scale compares a length on the page with the same length in real life.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('1 : n') + '<span>Real lengths are n times the lengths on the plan, in the same units.</span></li>' +
    '<li>' + art('× or ÷') + '<span>Plan to real: multiply. Real to plan: divide.</span></li>' +
    '<li>' + art('cm → km') + '<span>Change the units after using the scale.</span></li>' +
    '<li>' + art('5 : 200') + '<span>Scale = plan length : real length, in the same units.</span></li></ul>'));
}
