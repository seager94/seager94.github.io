/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "24 − 18 = 6" -> maths markup. Single lower-case letters become variables.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v">' + t + '</i>' : t).join(' ') + '</span>';
}
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

/* ---------- drag engine (pointer events: mouse, touch, pen) ---------- */
function dropAt(x, y, accept) {
  for (const n of document.elementsFromPoint(x, y)) {
    const t = n.closest ? n.closest('[data-drop]') : null;
    if (t && accept.includes(t.getAttribute('data-drop'))) return t;
  }
  return null;
}
function draggable(node, opt) {
  node.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (node.disabled) return;
    const sx = e.clientX, sy = e.clientY;
    let g = null, hot = null;
    const move = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
        if (opt.ghost) g = h('<div>' + opt.ghost() + '</div>');
        else { g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px'; }
        g.classList.add('drag-ghost');
        document.body.append(g);
        node.classList.add('dragging');
      }
      g.style.left = ev.clientX + 'px';
      g.style.top = ev.clientY + 'px';
      const t = dropAt(ev.clientX, ev.clientY, opt.accept);
      if (t !== hot) { if (hot) hot.classList.remove('drop-hot'); hot = t; if (hot) hot.classList.add('drop-hot'); }
    };
    const end = ev => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', end);
      node.removeEventListener('pointercancel', end);
      if (!g) return;                       // it was a tap: the click handler deals with it
      g.remove();
      node.classList.remove('dragging');
      if (hot) hot.classList.remove('drop-hot');
      const stop = c => { c.stopImmediatePropagation(); c.preventDefault(); };
      node.addEventListener('click', stop, true);
      setTimeout(() => node.removeEventListener('click', stop, true), 60);
      if (ev.type === 'pointerup' && hot) opt.onDrop(hot, ev);
    };
    try { node.setPointerCapture(e.pointerId); } catch (_) {}
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  });
}

/* ---------- components ---------- */
function makeChoices(host, items, ctx, multi, cls) {
  const wrap = h('<div class="choices' + (cls ? ' ' + cls : '') + '" role="group"></div>');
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

// A sentence with one or more whole-number boxes. parts: a string is text, null is a box.
function makeAnswer(host, parts, ctx) {
  if (typeof parts === 'string') parts = [parts, null];
  let n = 0;
  const row = h('<div class="answer">' + parts.map((p, k) => p == null
    ? '<input id="ans' + (n++) + '" type="text" inputmode="numeric" autocomplete="off" maxlength="5">'
    : parts[k + 1] === null ? '<label for="ans' + n + '">' + p + '</label>' : '<span>' + p + '</span>').join('') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = inp => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; };
  return {
    value: () => num(inps[0]),
    values: () => inps.map(num),
    mark: (c, i) => (i == null ? inps : [inps[i]]).forEach(x => x.classList.add(c)),
    set: v => [].concat(v).forEach((x, i) => { inps[i].value = x; }),
    lock: () => inps.forEach(x => { x.disabled = true; })
  };
}

// Line graph with labelled axes. Values are in real units and every data point sits on a gridline crossing.
// o: { x: { min, max, step, every, fmt, unit, title }, y: { max, step, every, title },
//      lines: [{ pts: [[x, y], ...], two: bool, name: { t, at: [x, y], dx, dy, a } }], tap: bool, small: bool }
// The first line is the one being studied (blue); a second line is purple. With tap: true, each section of the
// first line (the piece between two neighbouring points) can be chosen by tapping it, or with Tab and Enter.
const GL = 46, GT = 28, GW = 360, GH = 180, GB = GT + GH, GVW = GL + GW + 22, GVH = GB + 42;
const fmtH = t => t === 12 ? 'noon' : t < 12 ? t + ' am' : (t - 12) + ' pm';
function gScale(o) {
  const x0 = o.x.min || 0;
  return { X: v => GL + (v - x0) / (o.x.max - x0) * GW, Y: v => GB - v / o.y.max * GH };
}
function makeGraph(host, o, onPick) {
  const { X, Y } = gScale(o), x0 = o.x.min || 0, fx = o.x.fmt || String;
  const nx = Math.round((o.x.max - x0) / o.x.step), ny = Math.round(o.y.max / o.y.step);
  const ex = o.x.every || 1, ey = o.y.every || 1;
  const main = o.lines[0].pts;
  const span = i => fx(main[i][0]) + ' to ' + fx(main[i + 1][0]) + (o.x.unit ? ' ' + o.x.unit : '');
  let s = '<rect class="sg-bg" x="' + GL + '" y="' + GT + '" width="' + GW + '" height="' + GH + '"/>';
  for (let k = 0; k <= nx; k++) {
    const v = x0 + k * o.x.step;
    if (k) s += '<line class="sg-l" x1="' + X(v) + '" y1="' + GT + '" x2="' + X(v) + '" y2="' + GB + '"/>';
    if (k % ex === 0) s += '<text class="sg-n" x="' + X(v) + '" y="' + (GB + 17) + '" text-anchor="middle">' + fx(v) + '</text>';
  }
  for (let k = 0; k <= ny; k++) {
    const v = k * o.y.step;
    if (k) s += '<line class="sg-l" x1="' + GL + '" y1="' + Y(v) + '" x2="' + (GL + GW) + '" y2="' + Y(v) + '"/>';
    if (k % ey === 0) s += '<text class="sg-n" x="' + (GL - 7) + '" y="' + (Y(v) + 4.5) + '" text-anchor="end">' + v + '</text>';
  }
  s += '<path class="sg-ax" d="M' + GL + ' ' + (GT - 6) + 'V' + GB + 'H' + (GL + GW + 6) + '"/>' +
    '<text class="sg-t" x="4" y="' + (GT - 13) + '">' + o.y.title + '</text>' +
    '<text class="sg-t" x="' + (GL + GW / 2) + '" y="' + (GB + 36) + '" text-anchor="middle">' + o.x.title + '</text>';
  for (let i = 0; i < main.length - 1; i++) {
    const xy = 'x1="' + X(main[i][0]) + '" y1="' + Y(main[i][1]) + '" x2="' + X(main[i + 1][0]) + '" y2="' + Y(main[i + 1][1]) + '"';
    s += '<g class="sg-sec" data-i="' + i + '"><line class="sg-halo" ' + xy + '/><line class="sg-hit" ' + xy + '/></g>';
  }
  o.lines.forEach(ln => {
    const two = ln.two ? ' two' : '';
    s += '<polyline class="sg-line' + two + '" points="' + ln.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>' +
      ln.pts.map(p => '<circle class="sg-dot' + two + '" r="4" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>').join('');
    if (ln.name) s += '<text class="sg-name' + two + '" x="' + (X(ln.name.at[0]) + ln.name.dx) + '" y="' + (Y(ln.name.at[1]) + ln.name.dy) + '" text-anchor="' + ln.name.a + '">' + ln.name.t + '</text>';
  });
  const alt = 'Line graph of ' + o.y.title + ' against ' + o.x.title + '. ' + o.lines.map(ln => (ln.name ? ln.name.t + ': ' : '') + ln.pts.map(p => fx(p[0]) + ', ' + p[1]).join('; ')).join('. ');
  const wrap = h('<div class="sg-wrap"><svg class="sg' + (o.small ? ' s' : '') + '" viewBox="0 0 ' + GVW + ' ' + GVH + '" role="' + (o.tap ? 'group' : 'img') + '" aria-label="' + alt.replace(/"/g, '') + '">' + s + '<g class="sg-top"></g></svg></div>');
  const svg = $('svg', wrap), top = $('.sg-top', wrap), secs = [...wrap.querySelectorAll('.sg-sec')];
  let sel = null, locked = !o.tap, read = null;
  if (o.tap) {
    read = h('<div class="readout sg-read"></div>');
    wrap.append(read);
    secs.forEach((g, i) => { g.classList.add('tap'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-pressed', 'false'); g.setAttribute('aria-label', 'Section from ' + span(i)); });
    svg.addEventListener('click', e => { const g = e.target.closest('.sg-sec'); if (g) pick(+g.getAttribute('data-i')); });
    svg.addEventListener('keydown', e => {
      const g = e.target.closest('.sg-sec');
      if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation();          // Enter chooses the section; it must not also press Check
      pick(+g.getAttribute('data-i'));
    });
  }
  function paint() {
    secs.forEach((g, i) => { g.classList.remove('bad', 'good'); g.classList.toggle('on', i === sel); if (o.tap) g.setAttribute('aria-pressed', i === sel); });
    if (read) read.innerHTML = sel == null ? 'Tap a section of the line' : 'Your section: <b>' + span(sel) + '</b>';
  }
  function pick(i) { if (locked) return; sel = i; paint(); if (onPick) onPick(i); }
  paint();
  host.append(wrap);
  return {
    sel: () => sel,
    set(i) { sel = i; paint(); },
    mark(i, c) { secs[i].classList.add(c); },
    // Highlight a section whether or not the graph can be tapped.
    hi(i, c) { secs[i].classList.remove('on', 'bad', 'good'); secs[i].classList.add(c); },
    lock() { locked = true; if (read) read.hidden = true; secs.forEach(g => { g.classList.remove('tap'); g.removeAttribute('tabindex'); }); },
    // Draw extra SVG (guides, value labels) on top of the graph.
    add(str) { top.insertAdjacentHTML('beforeend', str); }
  };
}
// Extras drawn on a graph. All take the graph's options and positions in the graph's own units.
// Dashed guide from the bottom axis up to a point and across to the left axis, with a ring on the point.
function gGuide(o, x, y) {
  const { X, Y } = gScale(o);
  return '<path class="sg-gd" d="M' + X(x) + ' ' + GB + 'V' + Y(y) + 'H' + GL + '"/>' + gRing(o, x, y);
}
function gRing(o, x, y) { const { X, Y } = gScale(o); return '<circle class="sg-ring" r="7.5" cx="' + X(x) + '" cy="' + Y(y) + '"/>'; }
// Dashed line straight down from a point to the bottom axis.
function gDrop(o, x, y) { const { X, Y } = gScale(o); return '<path class="sg-gd" d="M' + X(x) + ' ' + Y(y) + 'V' + GB + '"/>'; }
// A label beside the point (x, y), moved dx, dy SVG units. a: start, middle or end. k: true for a value read off the graph.
function gTag(o, x, y, text, dx, dy, a, k) {
  const { X, Y } = gScale(o), tx = X(x) + dx, ty = Y(y) + dy, w = text.length * 7.4 + 12;
  const rx = a === 'start' ? tx - 6 : a === 'end' ? tx - w + 6 : tx - w / 2;
  return '<g class="sg-tag' + (k ? ' k' : '') + '"><rect x="' + rx + '" y="' + (ty - 14.5) + '" width="' + w + '" height="20" rx="6"/><text x="' + tx + '" y="' + ty + '" text-anchor="' + a + '">' + text + '</text></g>';
}
// The graph as a still picture. extra: SVG drawn on top. hi: sections to tint green.
function stillGraph(o, extra, hi) {
  const d = document.createElement('div');
  const g = makeGraph(d, Object.assign({}, o, { tap: false, small: false }));
  (hi || []).forEach(i => g.hi(i, 'good'));
  if (extra) g.add(extra);
  return $('svg', d).outerHTML;
}
// A small sketch graph with no numbers: only the shape. pts use 0 to 10 both ways. tags: [x, y, text, anchor].
function miniGraph(pts, ytitle, alt, tags) {
  const X = v => 16 + v * 13.6, Y = v => 88 - v * 6.6;
  return '<svg class="sg-mini" viewBox="0 0 160 110" role="img" aria-label="' + alt + '"><path class="sg-ax" d="M16 16V88H156"/>' +
    '<polyline class="sg-line" points="' + pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>' +
    '<text class="sg-mt" x="4" y="10">' + ytitle + '</text><text class="sg-mt" x="86" y="104" text-anchor="middle">Time</text>' +
    (tags || []).map(t => '<text class="sg-mk" x="' + X(t[0]) + '" y="' + Y(t[1]) + '" text-anchor="' + t[3] + '">' + t[2] + '</text>').join('') + '</svg>';
}

// Chips sorted into named boxes, one chip per box. Drag a chip, or tap a chip and then a box.
function makeOrder(binHost, trayHost, names, items, ctx) {
  const place = items.map(() => 'tray'), drops = names.map((_, k) => 's' + k).concat('tray');
  let sel = null, locked = false;
  const bins = h('<div class="bins three">' + names.map((n, k) => '<div class="bin" data-drop="s' + k + '" tabindex="0" role="button" aria-label="' + n + ' box"><span class="bin-t">' + n + '</span><div class="bin-c"></div></div>').join('') + '</div>');
  const tray = h('<div class="chips sg-chips" data-drop="tray"></div>');
  binHost.append(bins); trayHost.append(tray);
  const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop=' + w + '] .bin-c', bins);
  const chips = items.map((t, i) => {
    const c = h('<button type="button" class="chip">' + t + '</button>');
    c.onclick = e => {
      e.stopPropagation();
      if (locked) return;
      if (sel != null && sel !== i && place[i] !== 'tray') return move(sel, place[i]);   // tapping a filled box swaps its chip out
      sel = sel === i ? null : i; draw();
    };
    draggable(c, { accept: drops, onDrop: t2 => move(i, t2.getAttribute('data-drop')) });
    return c;
  });
  function move(i, where) {
    if (locked) return;
    if (where !== 'tray') place.forEach((p, j) => { if (p === where && j !== i) place[j] = 'tray'; });
    place[i] = where; sel = null;
    chips.forEach(c => c.classList.remove('bad'));
    draw(); ctx.touch(place.every(p => p !== 'tray'));
  }
  function draw() {
    chips.forEach((c, i) => { const host = hostOf(place[i]); if (c.parentNode !== host) host.append(c); c.classList.toggle('sel', sel === i); });
  }
  bins.querySelectorAll('.bin').forEach(b => {
    b.addEventListener('click', () => { if (sel != null) move(sel, b.getAttribute('data-drop')); });
    b.addEventListener('keydown', e => {
      if (e.target !== b || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation();
      if (sel != null) move(sel, b.getAttribute('data-drop'));
    });
  });
  tray.addEventListener('click', () => { if (sel != null) move(sel, 'tray'); });
  draw();
  return {
    // The item in each box, in box order (-1 for an empty box).
    order: () => names.map((_, k) => place.indexOf('s' + k)),
    set(arr) { arr.forEach((i, k) => { place[i] = 's' + k; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); },
    mark(i, c) { chips[i].classList.add(c); },
    lock() { locked = true; tray.hidden = true; chips.forEach(c => { c.classList.remove('sel', 'bad'); c.classList.add('good'); }); bins.querySelectorAll('.bin').forEach(b => b.removeAttribute('tabindex')); }
  };
}

/* ---------- still pictures for Why? panels and bridges ---------- */
// A picture beside two lines of working.
const wy = (pic, lines) => '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- the graphs ---------- */
const MIN = 'Time (minutes)';
// Jas's phone battery, 8 am to 8 pm.
const BAT = { x: { min: 8, max: 20, step: 1, every: 2, fmt: fmtH, title: 'Time of day' }, y: { max: 100, step: 10, every: 2, title: 'Battery (%)' },
  lines: [{ pts: [[8, 100], [10, 90], [12, 70], [14, 40], [16, 20], [17, 10], [18, 60], [20, 100]] }] };
// A bath: filled, left full, emptied.
const BATH = { x: { max: 24, step: 2, unit: 'minutes', title: MIN }, y: { max: 40, step: 5, every: 2, title: 'Depth of water (cm)' },
  lines: [{ pts: [[0, 0], [8, 30], [18, 30], [24, 0]] }] };
// Two walkers.
const WALK = { x: { max: 10, step: 1, title: MIN }, y: { max: 600, step: 100, title: 'Distance walked (m)' },
  lines: [{ pts: [[0, 0], [5, 400]], name: { t: 'Ava', at: [5, 400], dx: 10, dy: 5, a: 'start' } },
          { pts: [[0, 0], [10, 600]], two: true, name: { t: 'Ben', at: [8, 480], dx: -8, dy: -9, a: 'end' } }] };
// Kai's walk to school.
const SCH = { x: { max: 20, step: 2, unit: 'minutes', title: MIN }, y: { max: 1000, step: 100, every: 2, title: 'Distance from home (m)' },
  lines: [{ pts: [[0, 0], [6, 400], [10, 400], [14, 800], [20, 1000]] }] };
// Lily's savings.
const SAVE = { x: { max: 8, step: 1, title: 'Time (weeks)' }, y: { max: 50, step: 10, title: 'Savings ($)' },
  lines: [{ pts: [[0, 0], [4, 40], [6, 40], [7, 10], [8, 10]] }] };
// Temperature through a day, 6 am to 6 pm.
const TEMP = { x: { min: 6, max: 18, step: 1, every: 3, fmt: fmtH, title: 'Time of day' }, y: { max: 30, step: 3, title: 'Temperature (°C)' },
  lines: [{ pts: [[6, 9], [9, 12], [12, 21], [15, 27], [18, 18]] }] };
// A cyclist's speed.
const BIKE = { x: { max: 10, step: 1, title: MIN }, y: { max: 30, step: 5, title: 'Speed (km/h)' },
  lines: [{ pts: [[0, 0], [4, 25], [6, 25], [10, 0]] }] };
// Amira's bike ride.
const RIDE = { x: { max: 60, step: 5, title: MIN }, y: { max: 4, step: 1, title: 'Distance from home (km)' },
  lines: [{ pts: [[0, 0], [15, 3], [40, 3], [60, 0]] }] };
// A bus.
const BUS = { x: { max: 10, step: 1, title: MIN }, y: { max: 60, step: 10, title: 'Speed (km/h)' },
  lines: [{ pts: [[0, 40], [4, 40], [6, 0], [10, 0]] }] };
// Noah's walk to the park and back.
const PARK = { x: { max: 30, step: 5, title: MIN }, y: { max: 800, step: 200, title: 'Distance from home (m)' },
  lines: [{ pts: [[0, 0], [10, 600], [25, 600], [30, 0]] }] };

const HILL = [[0, 0], [4, 8], [6, 8], [10, 0]];
const DIGITS = 'Type a whole number, using digits only.';

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'This graph shows the battery level of Jas’s phone through one day. What was the battery level at 2 pm?',
  sub: 'Read a graph like this and you can tell whether a phone will last the trip home.',
  why: () => wy(stillGraph(BAT, gGuide(BAT, 14, 40) + gTag(BAT, 14, 40, '40%', 12, -8, 'start', true)), [
    'Start at 2 pm on the time axis and go straight up until you meet the line.',
    'From that point, go straight across to the battery axis. It reads 40, so the battery was at 40%.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, BAT);
    const ans = makeAnswer(ctl, ['Battery level at 2 pm:', null, '%'], ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 40) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 2 || v === 14) return 'That is the time. Find 2 pm on the time axis, go straight up to the line, then read across to the battery axis.';
        const hit = BAT.lines[0].pts.find(p => p[1] === v);
        if (hit) return 'The battery does reach ' + v + '%, but at a different time of day. Find 2 pm on the time axis and go straight up to the line.';   // no time named: card 2 asks for one
        if (v > 20 && v < 70) return 'Go up from 2 pm to the line, then straight across to the battery axis. The point sits exactly on a gridline, and each gridline is 10%.';
        return 'Find 2 pm on the time axis. Go straight up to the line, then straight across to the battery axis.';
      },
      win: () => '40%. Go up from 2 pm to the line, then across to the battery axis. Every point on the line pairs a time with a battery level.',
      won() { ans.mark('good'); ans.lock(); g.add(gGuide(BAT, 14, 40)); },
      solve() { ans.set(40); }
    };
  }
},

/* 2 */ {
  prompt: 'Same phone, same day. At what time did the battery first reach 20%?',
  why: () => wy(stillGraph(BAT, gGuide(BAT, 16, 20) + gTag(BAT, 16, 20, '4 pm', 10, -10, 'start', true)), [
    'This time, start on the battery axis. Go straight across from 20% until you first meet the line.',
    'From that point, go straight down to the time axis. It reads 4 pm.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, BAT);
    const ans = makeAnswer(ctl, ['It first reached 20% at', null, 'pm'], ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 16) return 'That looks like 24-hour time. Write it as a pm time.';
        if (v === 20) return '20 is the battery level, which the question already gives you. Go across from 20% to the line, then down to the time axis.';
        if (v === 5) return 'At 5 pm the battery is at its lowest, 10%. Start at 20 on the battery axis and go across until you first meet the line.';
        if (v === 2) return 'At 2 pm the battery is at 40%. Start at 20 on the battery axis and go across to the line.';
        if (v === 3) return 'At 3 pm the line is halfway between two gridlines, at 30%. Find where the line crosses 20%.';
        if (v === 6) return 'By 6 pm the phone has been charged back up to 60%. Go across from 20% until you first meet the line.';
        return 'Start at 20 on the battery axis. Go straight across until you first meet the line, then straight down to the time axis.';
      },
      win: () => '4 pm. Go across from 20% to the line, then down to the time axis. The line crosses 20% again just after 5 pm, while the phone charges, so “first” matters.',
      won() { ans.mark('good'); ans.lock(); g.add(gGuide(BAT, 16, 20)); },
      solve() { ans.set(4); }
    };
  }
},

/* 3 */ {
  prompt: 'Dad ran a bath, turned off the tap and had a soak, then pulled the plug. Tap the section that shows the soak, with the tap off.',
  why: () => wy(stillGraph(BATH, gTag(BATH, 13, 30, 'stays at 30 cm', 0, -10, 'middle', true), [1]), [
    'With the tap off and the plug in, no water goes in or out, so the depth cannot change.',
    'A depth that stays the same gives a flat line: 30 cm at 8 minutes and still 30 cm at 18 minutes.'
  ]),
  then: {
    prompt: 'Then Dad pulled the plug. How many minutes did the bath take to empty?',
    why: () => wy(stillGraph(BATH, gDrop(BATH, 18, 30) + gTag(BATH, 21, 15, '18 to 24 min', -22, 4, 'end', true), [2]), [
      'Emptying is the falling section. It starts at 18 minutes and ends at 24 minutes.',
      mx('24 − 18 = 6') + ', so the bath took 6 minutes to empty. The 24 on its own is only the moment it finished.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, ['The bath took', null, 'minutes to empty'], ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 6) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 24) return '24 minutes is the moment the bath was empty: a single point. Emptying is a whole section of the line. When did it start?';
          if (v === 18) return '18 minutes is the moment the plug was pulled. When was the bath empty? The time taken is the gap between the two.';
          if (v === 30) return '30 is the depth in centimetres when the plug was pulled. The question asks for a time, so read along the bottom axis.';
          if (v === 10) return '10 minutes is how long the flat section lasts. Emptying is the falling section.';
          if (v === 8) return '8 minutes is how long the bath took to fill. Emptying is the falling section.';
          if (v === 42) return 'You added the two times. Find how far apart they are instead.';
          return 'Find the falling section. Read the time where it starts and the time where it ends, then find the difference.';
        },
        win: () => '6 minutes. The falling section runs from 18 to 24 minutes, and 24 − 18 = 6. A “how long” question needs both ends of a section.',
        won() { ans.mark('good'); ans.lock(); p1.g.hi(2, 'good'); p1.g.add(gDrop(BATH, 18, 30) + gTag(BATH, 21, 15, '18 to 24 min', -22, 4, 'end', true)); },
        solve() { ans.set(6); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, Object.assign({}, BATH, { tap: true }), () => ctx.touch(true));
    return {
      check() {
        const s = g.sel();
        if (s === 1) return true;
        g.mark(s, 'bad');
        if (s === 0) return 'In that section the line climbs from 0 cm to 30 cm, so the bath is getting deeper. Would the water rise with the tap off?';
        return 'In that section the line falls from 30 cm to 0 cm, so water is leaving the bath. During the soak, no water goes in or out.';
      },
      win: () => 'From 8 to 18 minutes the line is flat: the depth stays at 30 cm. No water going in and none going out means no change.',
      won() { g.mark(1, 'good'); g.lock(); },
      solve() { g.set(1); },
      g,
      recap: () => 'The flat section, from 8 to 18 minutes, is the soak: the depth stays at 30 cm.'
    };
  }
},

/* 4 */ {
  prompt: 'Ava and Ben start walking at the same moment. Who walks faster?',
  why: () => wy(stillGraph(WALK, gDrop(WALK, 5, 400) + gTag(WALK, 5, 400, '400 m', -10, -4, 'end', true) + gTag(WALK, 5, 300, '300 m', 10, 17, 'start', true)), [
    'Compare the walkers at the same time. At 5 minutes Ava has walked 400 m and Ben has walked 300 m.',
    'Ava covers more distance each minute, so her line is steeper. Ben’s line ends higher only because he walks for twice as long.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, WALK);
    const ch = makeChoices(ctl, ['Ava', 'Ben', 'They walk at the same speed'], ctx);
    const why = [
      '',
      'Ben’s line ends higher because he walks for longer: 10 minutes. Compare the two at the same moment. How far has each walked after 5 minutes?',
      'Both lines start at 0, then they spread apart. After 5 minutes, have Ava and Ben walked the same distance?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ava. After 5 minutes she has walked 400 m and Ben only 300 m. More distance in the same time is faster, and it makes her line steeper.',
      won() { ch.mark(0, 'good'); ch.lock(); g.add(gDrop(WALK, 5, 400) + gTag(WALK, 5, 400, '400 m', -10, -4, 'end', true) + gTag(WALK, 5, 300, '300 m', 10, 17, 'start', true)); },
      solve() { ch.set([0]); }
    };
  }
},

/* 5 (bridge) */ {
  bridge: true,
  prompt: 'A <b>flat</b> section means no change. A <b>steeper</b> section means faster change.',
  sub: 'A rising section means the amount is going up. A falling section means it is going down.',
  show(stage) {
    stage.append(h('<div class="sg-wrap">' + stillGraph(BATH,
      gTag(BATH, 4, 15, 'rising', 10, 16, 'start') + gTag(BATH, 13, 30, 'flat: no change', 0, -10, 'middle') + gTag(BATH, 21, 15, 'steeper: faster change', -24, -2, 'end')) + '</div>'));
  }
},

/* 6 */ {
  prompt: 'Kai walks to school and stops at the shop on the way. Tap the section that shows Kai in the shop.',
  why: () => wy(stillGraph(SCH, gTag(SCH, 10, 400, 'stays at 400 m', -2, -10, 'end', true), [1]), [
    'While Kai is in the shop he gets no further from home, so his distance from home stays at 400 m.',
    'A distance that stays the same is a flat section: from 6 to 10 minutes. The steepest section, from 10 to 14 minutes, is where he walks fastest.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, Object.assign({}, SCH, { tap: true }), () => ctx.touch(true));
    const why = [
      'From 0 to 6 minutes the line rises, so Kai is getting further from home. In the shop, his distance from home does not change.',
      '',
      'That is the steepest section, where Kai’s distance from home changes fastest. In the shop, it does not change at all.',
      'That section rises gently: Kai is still moving, only more slowly. In the shop, his distance from home does not change.'
    ];
    return {
      check() { const s = g.sel(); if (s === 1) return true; g.mark(s, 'bad'); return why[s]; },
      win: () => 'From 6 to 10 minutes the line is flat at 400 m. Kai’s distance from home is not changing, so he is not walking: 4 minutes in the shop.',
      won() { g.mark(1, 'good'); g.lock(); },
      solve() { g.set(1); }
    };
  }
},

/* 7 */ {
  prompt: 'Mia fills a watering can at the tap, carries it across the yard, then pours it onto the garden. Which graph shows the water in the can?',
  why: () => wy(miniGraph([[0, 0], [3, 8], [7, 8], [10, 0]], 'Water in the can', 'Graph C with its sections labelled', [[2.2, 3, 'fills', 'start'], [5, 9, 'carried', 'middle'], [7.8, 3, 'poured', 'end']]), [
    'Take the story one part at a time. Filling makes the amount rise, carrying leaves it unchanged, and pouring makes it fall.',
    'So the line rises, runs flat, then falls. Graph A has no flat section, and graph B starts with a full can.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const y = 'Water in the can';
    const ch = makeChoices(ctl, [
      '<b>A</b>' + miniGraph([[0, 0], [5, 8], [10, 0]], y, 'Graph A: the line rises, then falls straight away'),
      '<b>B</b>' + miniGraph([[0, 8], [3, 0], [7, 0], [10, 8]], y, 'Graph B: the line starts high, falls, runs flat along the bottom, then rises'),
      '<b>C</b>' + miniGraph([[0, 0], [3, 8], [7, 8], [10, 0]], y, 'Graph C: the line rises, runs flat, then falls')
    ], ctx, false, 'sg-three');
    const why = [
      'In graph A the water starts to fall the moment the can is full. Which part of the story is missing? Think about the walk across the yard.',
      'Graph B starts high, so the can would begin full and be emptied first. Mia’s can starts empty.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Graph C. Rising: the can fills. Flat: the amount stays the same while Mia carries it. Falling: she pours it out.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  prompt: 'This graph shows Lily’s savings over 8 weeks. Which story fits the graph?',
  why: () => wy(stillGraph(SAVE, gTag(SAVE, 2, 20, '+$10 a week', 10, 13, 'start', true) + gTag(SAVE, 5, 40, 'no change', 0, -10, 'middle') + gTag(SAVE, 6.5, 25, '−$30', 18, 4, 'start', true)), [
    'The line rises from $0 to $40 over 4 weeks, so Lily saves $10 a week. Then it is flat for 2 weeks: her savings do not change.',
    'Between weeks 6 and 7 the line falls steeply from $40 to $10. She spends $30 in one week, and $10 is left.'
  ]),
  build(stage, ctl, ctx) {
    makeGraph(stage, Object.assign({}, SAVE, { small: true }));
    const ch = makeChoices(ctl, [
      'She saves each week, then spends a little each week, then buys a game.',
      'She saves each week, saves nothing for two weeks, then buys a game.',
      'She walks up a hill, along the top, then down a steep slope.',
      'She saves each week, then spends all of her savings at once.'
    ], ctx);
    const why = [
      'Spending a little each week would make the savings fall slowly. Look at weeks 4 to 6: is the line falling there?',
      '',
      'The shape looks like a hill, but check the axes. The height of the line is dollars saved, not height above the ground.',
      'Two things do not fit. From week 4 to week 6 nothing changes, and after the drop the line sits at $10, not $0.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Rising for 4 weeks: saving $10 a week. Flat for 2 weeks: no change. A steep fall from $40 to $10: $30 spent in one week.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9 */ {
  prompt: 'This graph shows the temperature through one day. What was the highest temperature, and when did it happen?',
  why: () => wy(stillGraph(TEMP, gGuide(TEMP, 15, 27) + gTag(TEMP, 15, 27, '27 °C at 3 pm', 0, -14, 'middle', true)), [
    'The highest temperature is at the highest point on the line.',
    'From that point, go across to the temperature axis for 27 °C and down to the time axis for 3 pm.'
  ]),
  then: {
    prompt: 'How many degrees did the temperature rise between 9 am and noon?',
    why: () => wy(stillGraph(TEMP, gTag(TEMP, 9, 12, '12 °C', 9, 18, 'start', true) + gTag(TEMP, 12, 21, '21 °C', -13, -10, 'end', true), [1]), [
      'A rise is a change across a section, so read both ends: 12 °C at 9 am and 21 °C at noon.',
      mx('21 − 12 = 9') + ', so the temperature rose 9 degrees. The 21 on its own is only where the section ends.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.g.hi(1, 'on');
      const ans = makeAnswer(ctl, ['Rise from 9 am to noon:', null, 'degrees'], ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 9) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 21) return '21 °C is the temperature at noon: one point on the line. A rise is the change across the whole section. What was the temperature at 9 am?';
          if (v === 12) return '12 °C is the temperature at 9 am, where the section starts. Where does it end? The rise is the gap between the two.';
          if (v === 3) return '3 is the number of hours from 9 am to noon. The question asks how far the temperature went up in that time.';
          if (v === 33) return 'You added the two temperatures. A rise is how much higher the second one is than the first.';
          if (v === 6) return 'A rise of 6 degrees happens from noon to 3 pm. Read the two ends of the section from 9 am to noon.';
          if (v === 18) return '18 degrees is the rise from 6 am all the way to 3 pm. Read the temperatures at 9 am and at noon only.';
          return 'Read the temperature at 9 am and the temperature at noon. How much higher is the second one? Each gridline is 3 degrees.';
        },
        win: () => '9 degrees. It was 12 °C at 9 am and 21 °C at noon, and 21 − 12 = 9. A change needs two readings, one at each end of the section.',
        won() { ans.mark('good'); ans.lock(); p1.g.hi(1, 'good'); p1.g.add(gTag(TEMP, 9, 12, '12 °C', 9, 18, 'start', true) + gTag(TEMP, 12, 21, '21 °C', -13, -10, 'end', true)); },
        solve() { ans.set(9); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, TEMP);
    const ans = makeAnswer(ctl, ['Highest temperature:', null, '°C at', null, 'pm'], ctx);
    return {
      check() {
        const [t, w] = ans.values();
        if (t === 27 && w === 3) return true;
        if (isNaN(t) || isNaN(w)) { ans.mark('bad'); return 'Type a whole number in each box, using digits only.'; }
        if (t === 3 && w === 27) { ans.mark('bad'); return 'Your two numbers are in the wrong boxes. The temperature goes in the first box and the time in the second.'; }
        if (t !== 27) {
          ans.mark('bad', 0);
          if (t === 30) return '30 is the top of the temperature axis, but the line never gets that high. Find the highest point on the line itself.';
          if (t === 18) return '18 °C is where the line ends, at 6 pm. The highest temperature is at the highest point on the line.';
          if (t === 21) return '21 °C is the temperature at noon. Is the line still climbing after noon?';
          return 'Find the highest point on the line, then read straight across to the temperature axis. Each gridline is 3 degrees.';
        }
        ans.mark('bad', 1);
        if (w === 15) return 'The temperature is right. The time looks like 24-hour time: write it as a pm time.';
        if (w === 12) return 'The temperature is right. At noon the line is still climbing, so go straight down from the highest point to the time axis.';
        if (w === 6) return 'The temperature is right. But 6 pm is the end of the graph, when it has cooled to 18 °C. Go straight down from the highest point.';
        return 'The temperature is right. Now go straight down from the highest point to the time axis.';
      },
      win: () => '27 °C at 3 pm. The highest point on the line gives both answers: across for the temperature, down for the time.',
      won() { ans.mark('good'); ans.lock(); g.add(gGuide(TEMP, 15, 27)); },
      solve() { ans.set([27, 3]); },
      g,
      recap: () => 'The highest point on the line: 27 °C at 3 pm.'
    };
  }
},

/* 10 */ {
  prompt: 'This graph shows a cyclist’s speed. Zara says, “The line goes up and then down, so she rode up a hill and down the other side.” Is Zara right?',
  why: () => wy(stillGraph(BIKE, gTag(BIKE, 2, 12.5, 'speeding up', 16, 6, 'start') + gTag(BIKE, 5, 25, 'steady: 25 km/h', 0, -10, 'middle', true) + gTag(BIKE, 8, 12.5, 'slowing down', -10, 26, 'end')), [
    'The height of the line is her speed, not her height above the ground. Higher on this graph means faster.',
    'She speeds up for 4 minutes, holds 25 km/h for 2 minutes, then slows down to 0 km/h. The road could be perfectly flat.'
  ]),
  build(stage, ctl, ctx) {
    makeGraph(stage, Object.assign({}, BIKE, { small: true }));
    const ch = makeChoices(ctl, [
      'Yes. The line climbs, then drops, just like a hill.',
      'No. She rode away from home, then came back.',
      'No. She sped up, held a steady speed, then slowed to a stop.',
      'No. She rode down a hill first, then up one.'
    ], ctx);
    const why = [
      'The line has the shape of a hill, but read the label on the left axis. What is the height of the line measuring?',
      'That would fit if the left axis measured distance from home. Read its label again: what is it measuring?',
      '',
      'Neither axis measures height above the ground, so this graph cannot show hills at all. What does the left axis measure?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'The left axis is speed. Rising: speeding up to 25 km/h. Flat: a steady speed. Falling: slowing to 0. The graph is not a picture of the road.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 11 */ {
  prompt: 'This graph shows Amira’s distance from home on a bike ride. Where is she at 60 minutes?',
  why: () => wy(stillGraph(RIDE, gRing(RIDE, 60, 0) + gTag(RIDE, 50, 0, '0 km', 0, -8, 'middle', true)), [
    'At 60 minutes the line touches the bottom axis, where the distance from home is 0 km.',
    'Zero distance from home means she is at home. A falling line here means getting closer to home, not riding downhill.'
  ]),
  then: {
    prompt: 'For part of the ride Amira stayed in one place, 3 km from home. How many minutes did she stay there?',
    why: () => wy(stillGraph(RIDE, gDrop(RIDE, 15, 3) + gDrop(RIDE, 40, 3) + gTag(RIDE, 27.5, 3, '15 to 40 min', 0, 24, 'middle', true), [1]), [
      'Staying in one place is the flat section. It starts at 15 minutes and ends at 40 minutes.',
      mx('40 − 15 = 25') + ', so she stayed for 25 minutes. The 40 on its own is only the moment she left.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, ['She stayed for', null, 'minutes'], ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 25) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 40) return '40 minutes is the moment she left: a single point. The stay is the whole flat section. When did she arrive?';
          if (v === 15) return '15 minutes is the moment she arrived. When did she leave? The stay is the gap between the two times.';
          if (v === 3) return '3 is her distance from home in kilometres. Read the times at the two ends of the flat section.';
          if (v === 20) return '20 minutes is how long the ride home took. The stay is the flat section.';
          if (v === 60) return '60 minutes is the whole trip. The stay is only the flat section.';
          if (v === 55) return 'You added the two times. Find how far apart they are instead.';
          return 'Read the time where the flat section starts and the time where it ends, then find the difference. Each gridline is 5 minutes.';
        },
        win: () => '25 minutes. The flat section runs from 15 to 40 minutes, and 40 − 15 = 25.',
        won() { ans.mark('good'); ans.lock(); p1.g.hi(1, 'good'); p1.g.add(gDrop(RIDE, 15, 3) + gDrop(RIDE, 40, 3) + gTag(RIDE, 27.5, 3, '15 to 40 min', 0, 24, 'middle', true)); },
        solve() { ans.set(25); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, Object.assign({}, RIDE, { small: true }));
    const ch = makeChoices(ctl, ['At the bottom of a hill', 'At home', 'At the furthest point of her ride', 'A long way from home, after 60 minutes of riding'], ctx);
    const why = [
      'The falling line is not the ground sloping down. The height of the line is her distance from home. What is that distance at 60 minutes?',
      '',
      'She is furthest from home between 15 and 40 minutes, at 3 km. Read the height of the line at 60 minutes instead.',
      'The time keeps growing, but the line shows her distance from home. Read the height of the line at 60 minutes.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'At 60 minutes the line is at 0 km. No distance from home means she is home. The falling section is her ride back.',
      won() { ch.mark(1, 'good'); ch.lock(); g.add(gRing(RIDE, 60, 0)); },
      solve() { ch.set([1]); },
      g,
      recap: () => 'At 60 minutes Amira is 0 km from home: she is back home.'
    };
  }
},

/* 12 (bridge) */ {
  bridge: true,
  prompt: 'A graph is not a picture of the journey. The height of the line shows the amount on the <b>vertical axis</b>, so read the axis labels first.',
  sub: 'The same shape can tell two different stories.',
  show(stage) {
    stage.append(h('<div class="sg-duo">' +
      '<figure>' + miniGraph(HILL, 'Speed', 'A hill-shaped line on a speed graph') + '<figcaption>Speeds up, then slows down</figcaption></figure>' +
      '<figure>' + miniGraph(HILL, 'Distance from home', 'The same hill-shaped line on a distance from home graph') + '<figcaption>Goes away, then comes back</figcaption></figure></div>'));
  }
},

/* 13 */ {
  prompt: 'This graph shows the speed of a bus. Put the three events in the order the graph shows them.',
  sub: 'Drag each event into a box, or tap an event and then a box.',
  why: () => wy(stillGraph(BUS, gTag(BUS, 2, 40, 'steady: 40 km/h', 0, -10, 'middle', true) + gTag(BUS, 5, 20, 'slowing', 20, 4, 'start') + gTag(BUS, 8, 0, 'stopped: 0 km/h', 0, -10, 'middle', true)), [
    'A flat section means the speed is not changing. From 0 to 4 minutes it stays at 40 km/h, so the bus is driving steadily.',
    'Then the line falls to 0 km/h as the bus slows down. From 6 to 10 minutes the speed stays at 0 km/h: the bus is waiting.'
  ]),
  build(stage, ctl, ctx) {
    makeGraph(stage, Object.assign({}, BUS, { small: true }));
    const od = makeOrder(stage, ctl, ['First', 'Next', 'Last'], ['The bus waits at a stop', 'The bus slows down', 'The bus drives at a steady speed'], ctx);
    const want = [2, 1, 0];
    return {
      check() {
        const o = od.order();
        if (o.every((v, k) => v === want[k])) return true;
        o.forEach((v, k) => { if (v !== want[k]) od.mark(v, 'bad'); });
        if (o[0] === 0) return 'The first section is flat, but read its height: the speed stays at 40 km/h. Would a waiting bus be doing 40 km/h?';
        if (o[0] === 1) return 'At the start the line is level, so the speed is not changing yet. Slowing down is where the line falls.';
        return 'The first box is right. Next, the line falls from 40 km/h to 0 km/h. What is the bus doing while its speed drops?';
      },
      win: () => 'Flat at 40 km/h: a steady speed. Falling: slowing down. Flat at 0 km/h: waiting. On a speed graph, only a speed of 0 means stopped.',
      won() { od.lock(); },
      solve() { od.set(want); }
    };
  }
},

/* 14 */ {
  prompt: 'Noah walks to the park and back. Three students read the graph. Agree or disagree with each one.',
  why: () => wy(stillGraph(PARK, gTag(PARK, 5, 300, 'out: 10 min', 10, 13, 'start', true) + gTag(PARK, 17.5, 600, 'at the park: 15 min', 0, -10, 'middle', true) + gTag(PARK, 27.5, 300, 'home: 5 min', -18, 6, 'end', true)), [
    'The left axis is distance from home, so up means further away and down means closer. No hill is needed.',
    'Each part of the story is a section with two ends: out from 0 to 10 minutes, at the park from 10 to 25, and home from 25 to 30, which takes ' + mx('30 − 25 = 5') + ' minutes.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const side = h('<div class="sg-side"><div class="sg-side-g"></div></div>');     // graph beside the three readings
    ctl.append(side);
    makeGraph(side.firstElementChild, Object.assign({}, PARK, { small: true }));
    const claims = [
      { who: 'Leo', say: '“The line goes up, then down, so Noah climbed a hill.”', agree: false, hint: 'What does the left axis measure?', why: 'The line shows distance from home, not height.' },
      { who: 'Priya', say: '“Flat means Noah stayed 600 m from home, at the park.”', agree: true, hint: 'What changes during a flat section?', why: 'Flat means no change: 600 m for 15 minutes.' },
      { who: 'Tom', say: '“The line reaches 0 at 30 minutes, so the walk home took 30 minutes.”', agree: false, hint: 'When did the walk home start?', why: 'The walk home is a section: 25 to 30 minutes.' }
    ];
    const pick = claims.map(() => null);
    let locked = false;
    const list = h('<div class="claims sg-claims"></div>');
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
    const explain = (i, cls, txt) => { rows[i].row.classList.add(cls); const w = $('.why', rows[i].row); if (w) w.remove(); rows[i].row.append(h('<p class="why">' + (txt || claims[i].why) + '</p>')); };
    side.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => claims[i].who)) + '. The notes under them give hints.';
      },
      win: () => 'Read the axes, then read whole sections: Noah walks 600 m in 10 minutes, stays for 15, and walks home in 5.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good'); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Reading a graph'], [2, 'Flat and steep'], [5, 'Stories and shapes'], [8, 'Change over a section'], [9, 'Not a picture'], [12, 'Order of events'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A graph tells a story, one section at a time.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = inner => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/>' + inner + '</svg>';
  const ln = d => '<path d="' + d + '" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  const dash = d => '<path d="' + d + '" fill="none" stroke="#2B2D2F" stroke-width="1.5" stroke-dasharray="2.5 2.5"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + art(ln('M6 30L34 8') + dash('M20 36V19H4')) + '</span><span>To read a point, go up from the bottom axis to the line, then across. To find a time, go across first, then down.</span></li>' +
    '<li><span class="art">' + art(ln('M6 32L14 12H26L36 26')) + '</span><span>A flat section means no change. A steeper section means faster change.</span></li>' +
    '<li><span class="art">' + art(ln('M6 30L16 24L28 10L36 8') + dash('M16 36V24M28 36V10')) + '</span><span>A change, or a “how long”, needs both ends of a section: from 12 °C to 21 °C is a rise of 9 degrees.</span></li>' +
    '<li><span class="art">' + art(ln('M6 34L16 12H24L34 34')) + '</span><span>A graph is not a picture. The height of the line is the amount on the vertical axis, so read the axis labels first.</span></li></ul>'));
}
