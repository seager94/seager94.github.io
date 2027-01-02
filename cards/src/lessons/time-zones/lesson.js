// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['time zone', 'UTC', '24-hour time', 'duration'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const n1 = v => (+v).toFixed(1);
// The number in a typed answer, or NaN. A unit in letters after it, spaces and commas are ignored.
const readNum = s => { s = String(s).trim().replace(/[\s,]/g, '').replace(/[a-z]+$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };
const same = (v, x) => Math.abs(v - x) < 1e-9;
// A whole number typed in a box of a time or a duration: '' is read as empty (null), anything but digits as NaN.
const readInt = s => { s = String(s).trim(); return s === '' ? null : /^\d+$/.test(s) ? +s : NaN; };

/* ---------- times ---------- */
// A time is a number of minutes after midnight. A time on the next day is 1440 or more, so that a line can run
// through midnight. A duration is a number of minutes.
const pad = n => String(n).padStart(2, '0');
const day = t => ((t % 1440) + 1440) % 1440;
const t24 = t => pad(Math.floor(day(t) / 60)) + ':' + pad(day(t) % 60);                                    // 16:10
const t12 = t => (Math.floor(day(t) / 60) % 12 || 12) + ':' + pad(day(t) % 60) + ' ' + (day(t) < 720 ? 'am' : 'pm');   // 4:10 pm
const hr12 = H => ((H % 12) || 12) + ' ' + (((H % 24) + 24) % 24 < 12 ? 'am' : 'pm');                       // 4 pm
const dur = m => (m >= 60 ? Math.floor(m / 60) + ' h' : '') + (m >= 60 && m % 60 ? ' ' : '') + (m % 60 || m < 60 ? (m % 60) + ' min' : '');   // 2 h 45 min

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

// A typed number with its unit after the box. value() is the number typed (readNum), or NaN.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="tz-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';
const TWO = 'Type whole numbers, using digits only: the hours in the first box and the minutes in the second.';

// A duration typed in two boxes: hours, then minutes. vals() is [hours, minutes]; an empty box beside a filled one
// is read as 0, and a box holding anything but digits as NaN.
function makeDur(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="tz-dur">' +
    '<input id="ans" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="hours"><span>h</span>' +
    '<input id="ans2" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="minutes"><span>min</span></span></div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.some(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => inps.map(x => { const v = readInt(x.value); return v === null ? 0 : v; }),
    mark: c => inps.forEach(x => { x.classList.remove('bad', 'good'); if (c) x.classList.add(c); }),
    set: a => inps.forEach((x, i) => { x.value = a[i]; }),
    lock: () => inps.forEach(x => { x.disabled = true; })
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="tz-wy"><div class="tz-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="tz-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- the time line (from time-and-duration; the still picture only) ---------- */
// A line of time with a mark at every hour, drawn to scale. The start and the finish are yellow dots with their
// times on flags, and a duration is shown as jumps: arcs with their lengths above them, written as a sum underneath.
// o: { lo, hi: the hours at the ends of the line, h24, start, end: minutes after midnight, jumps: [{ min, blue, lab }],
//      total: true to write the total at the end of the sum, say }
const TL = { W: 350, H: 128, L: 24, R: 326, ay: 96 };
const tlW = s => s.length * 7.6 + 2;   // the width of a label on the line, near enough to keep labels apart
function tlSvg(o, jumps, head) {
  const g = TL, span = (o.hi - o.lo) * 60, X = t => g.L + (t - o.lo * 60) / span * (g.R - g.L), ph = (g.R - g.L) / (o.hi - o.lo);
  const fmt = t => o.h24 ? t24(t) : t12(t), step = ph >= 50 ? 1 : ph >= 25 ? 2 : 3;
  let s = '<line class="tz-ax" x1="' + g.L + '" y1="' + g.ay + '" x2="' + g.R + '" y2="' + g.ay + '"/>';
  for (let H = o.lo; H <= o.hi; H++) {
    const x = n1(X(H * 60));
    s += '<line class="tz-tk" x1="' + x + '" y1="' + (g.ay - 6) + '" x2="' + x + '" y2="' + (g.ay + 6) + '"/>';
    if ((H - o.lo) % step === 0) s += '<text class="tz-hl" x="' + x + '" y="' + (g.ay + 24) + '" text-anchor="middle">' + (o.h24 ? pad(H % 24) + ':00' : hr12(H)) + '</text>';
  }
  const xs = X(o.start), xe = o.end == null ? null : X(o.end);
  const flag = t => {
    const x = X(t), txt = fmt(t), w = tlW(txt) + 4, cx = Math.max(w / 2 + 1, Math.min(g.W - w / 2 - 1, x));
    return '<line class="tz-pole" x1="' + n1(x) + '" y1="22" x2="' + n1(x) + '" y2="' + g.ay + '"/><text class="tz-flag" x="' + n1(cx) + '" y="15" text-anchor="middle">' + txt + '</text>';
  };
  s += flag(o.start) + (xe == null ? '' : flag(o.end));
  // the jumps: an arc with an arrowhead, and its label in the first of two rows where it fits
  const rowEnd = [-99, -99];
  let t = o.start;
  jumps.forEach((j, k) => {
    const xa = X(t), xb = X(t + j.min), w = xb - xa, hg = Math.min(32, 12 + w * 0.3), xm = (xa + xb) / 2, cls = j.blue ? ' q' : '';
    s += '<path class="tz-j' + cls + '" d="M' + n1(xa) + ' ' + g.ay + ' Q' + n1(xm) + ' ' + n1(g.ay - 2 * hg) + ' ' + n1(xb) + ' ' + g.ay + '"/>';
    const ux = xb - xm, uy = 2 * hg, ul = Math.hypot(ux, uy), ax = ux / ul, ay = uy / ul, bx = xb - ax * 8, by = g.ay - ay * 8;
    s += '<path class="tz-ah' + cls + '" d="M' + n1(xb) + ' ' + g.ay + ' L' + n1(bx - ay * 4) + ' ' + n1(by + ax * 4) + ' L' + n1(bx + ay * 4) + ' ' + n1(by - ax * 4) + 'Z"/>';
    const lab = j.lab != null ? j.lab : dur(j.min);
    // a short jump in the middle of the line has no room for a label above it: the sum under the line still lists it
    if (lab && (w >= 12 || k === 0 || t + j.min === o.end)) {
      const lw = tlW(lab);
      let x0 = xm - lw / 2;
      if (x0 < xs + 5) x0 = xs + 5;
      if (xe != null && x0 + lw > xe - 5 && xe - 5 - lw >= xs + 5) x0 = xe - 5 - lw;
      x0 = Math.max(2, Math.min(g.W - 2 - lw, x0));
      const r = rowEnd[0] + 6 <= x0 ? 0 : rowEnd[1] + 6 <= x0 ? 1 : -1;
      if (r >= 0) { rowEnd[r] = x0 + lw; s += '<text class="tz-jl' + cls + '" x="' + n1(x0 + lw / 2) + '" y="' + (r ? 38 : 56) + '" text-anchor="middle">' + lab + '</text>'; }
    }
    t += j.min;
  });
  s += '<circle class="tz-dot" cx="' + n1(xs) + '" cy="' + g.ay + '" r="5.5"/>' + (xe == null ? '' : '<circle class="tz-dot" cx="' + n1(xe) + '" cy="' + g.ay + '" r="5.5"/>');
  if (head != null && head !== o.start && head !== o.end) s += '<circle class="tz-dot q" cx="' + n1(X(head)) + '" cy="' + g.ay + '" r="6.5"/>';
  return '<svg class="tz-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A time line') + '">' + s + '</svg>';
}
// two or more jumps as a sum: 20 min + 2 h + 25 min, with the total at the end if total is true
const tlSum = (jumps, total) => jumps.length < 2 ? '' : jumps.map(j => j.lab === '?' ? '<b class="tz-q">?</b>' : dur(j.min)).join(' + ') + (total ? ' = <b>' + dur(jumps.reduce((a, j) => a + j.min, 0)) + '</b>' : '');
const tlPic = o => '<div class="tz-tl">' + tlSvg(o, o.jumps || []) + '<p class="tz-sum">' + tlSum(o.jumps || [], o.total) + '</p></div>';

/* ---------- the time entry (from time-and-duration) ---------- */
// A time in two boxes, hours and minutes, with a plus and a minus button above and below each box. The student can
// type in a box or press the buttons. The hours and the minutes are separate, as on an alarm clock: the minutes go
// round from 55 to 00 without changing the hour, so the entry never does the regrouping for the student.
// o: { label: text before the boxes,
//      mode: '24' for a 24-hour entry (hours 00 to 23) or '12' for a 12-hour entry (hours 1 to 12 and an am/pm button),
//      h, m: the time in the boxes at the start (leave out for empty boxes), pm: true to start at pm in a 12-hour entry,
//      step: the minutes for one press (5),
//      change(v): called whenever the entry changes, with value(),
//      other: true to write the same time in the other form under the boxes (12-hour under a 24-hour entry, 24-hour
//             under a 12-hour one); leave it out to hide that form }
// raw() is [hours, minutes] as typed (null for an empty box, NaN for anything but digits); value() is the time in
// minutes after midnight, or NaN if the boxes do not hold a time; set(h, m, pm) fills the boxes; mark(c); lock().
function makeTime(host, o, ctx) {
  o = Object.assign({ mode: '24', step: 5, other: false, label: '' }, o);
  const is12 = o.mode === '12';
  const col = (k, name) => '<span class="tz-tcol"><button type="button" class="tz-pm" data-k="' + k + '" data-d="1" aria-label="' + name + ' up">+</button>' +
    '<input id="' + (k === 'h' ? 'ans' : 'ans2') + '" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="2" aria-label="' + name + '">' +
    '<button type="button" class="tz-pm" data-k="' + k + '" data-d="-1" aria-label="' + name + ' down">−</button></span>';
  const row = h('<div class="answer tz-time">' + (o.label ? '<label for="ans">' + o.label + '</label>' : '') + '<span class="tz-tbox">' + col('h', 'Hours') + '<span class="tz-colon m" aria-hidden="true">:</span>' + col('m', 'Minutes') +
    (is12 ? '<button type="button" class="tz-ap" aria-label="am or pm">am</button>' : '') + '</span>' + (o.other ? '<p class="tz-other" aria-live="polite"></p>' : '') + '</div>');
  const hI = $('#ans', row), mI = $('#ans2', row), ap = $('.tz-ap', row), out = $('.tz-other', row);
  let pm = !!o.pm, locked = false;
  const raw = () => [readInt(hI.value), readInt(mI.value)];
  function value() {
    const [H, M] = raw();
    if (H === null || M === null || isNaN(H) || isNaN(M) || M > 59) return NaN;
    if (is12) return H < 1 || H > 12 ? NaN : (H % 12 + (pm ? 12 : 0)) * 60 + M;
    return H > 23 ? NaN : H * 60 + M;
  }
  function paint() {
    [hI, mI].forEach(x => x.classList.remove('bad', 'good'));
    if (ap) ap.textContent = pm ? 'pm' : 'am';
    if (out) { const v = value(); out.innerHTML = isNaN(v) ? '' : is12 ? 'In 24-hour time: <b>' + t24(v) + '</b>' : 'In 12-hour time: <b>' + t12(v) + '</b>'; }
    ctx.touch(hI.value.trim() !== '' && mI.value.trim() !== '');
    if (o.change) o.change(value());
  }
  row.addEventListener('click', e => {
    if (locked) return;
    const b = e.target.closest('.tz-pm');
    if (b) {
      const isH = b.dataset.k === 'h', inp = isH ? hI : mI, d = +b.dataset.d, v = readInt(inp.value);
      if (isH) { const lo = is12 ? 1 : 0, n = is12 ? 12 : 24, first = is12 ? 12 : 0; inp.value = v === null || isNaN(v) ? (is12 ? first : pad(first)) : (is12 ? String : pad)(((v - lo + d) % n + n) % n + lo); }
      else inp.value = v === null || isNaN(v) ? '00' : pad(((Math.round(v / o.step) * o.step + d * o.step) % 60 + 60) % 60);
      paint();
    } else if (e.target.closest('.tz-ap')) { pm = !pm; paint(); }
  });
  [hI, mI].forEach(inp => {
    inp.addEventListener('input', paint);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  function set(H, M, p) { hI.value = is12 ? String(H) : pad(H); mI.value = pad(M); if (p != null) pm = !!p; }
  if (o.h != null) { ctx.touch(true); set(o.h, o.m || 0, o.pm); if (ap) ap.textContent = pm ? 'pm' : 'am'; if (out) { const v = value(); out.innerHTML = isNaN(v) ? '' : is12 ? 'In 24-hour time: <b>' + t24(v) + '</b>' : 'In 12-hour time: <b>' + t12(v) + '</b>'; } }
  return {
    raw, value,
    set(H, M, p) { set(H, M, p); paint(); },
    mark: c => [hI, mI].forEach(x => { x.classList.remove('bad', 'good'); if (c) x.classList.add(c); }),
    lock() { locked = true; [hI, mI].forEach(x => { x.disabled = true; }); row.querySelectorAll('button').forEach(b => { b.disabled = true; }); }
  };
}

/* ---------- other pictures ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="tz-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table with a heading over each column: head is the headings and rows the rows.
const gridPic = (head, rows) => '<div class="tz-tb"><table class="tz-tbl"><tr>' + head.map(t => '<th>' + t + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';

// A list down the page: rows is [[name, value], ...]. A value that starts with ? is the one to find (blue).
const listPic = rows => '<div class="tz-tb"><table class="tz-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + (String(r[1])[0] === '?' ? '<td class="ask">' : '<td>') + r[1] + '</td></tr>').join('') + '</table></div>';

/* ---------- the strip of time zones (new in this lesson) ---------- */
// Named places set out along a line of UTC offsets, drawn to scale (a half-hour zone sits halfway between two
// hours). Each place is a dot on the line joined to a clock above it: its name, its offset (UTC+9:30) and, if the
// strip has a time, the time there and the day. All the clocks show the same moment. A clock still to find shows
// a blue ?.
// o: { lo, hi: the offsets, in hours, at the two ends of the line (−8 and 12 for the whole strip; a card can show
//              a shorter piece),
//      places: [{ name, off: the offset in minutes (570 for UTC+9:30), hide: true for a clock still to find,
//                 follow: true for a hidden clock that shows the time that goes with the student's entry }],
//      from: the number of the place whose time is given, time: that time in minutes after midnight (leave out
//            for a strip with no times). With days on, time is counted from the start of the first day in DAYS,
//            so 9:00 am on Monday is 2 × 1440 + 540,
//      days: true to write the day under each time, h24: true for 24-hour time,
//      note: a line of text under the strip, say: the description }
// zoneSvg(o, mine) is the picture and zonePic(o) a still strip for a card, a bridge or a Why? panel.
// makeZones(host, o, ctx) puts the strip on a card. put(i, v, dayName) writes the student's own time in the clock
// of place i, in blue (v in minutes after midnight, NaN for none; timeCard joins a makeTime entry to it, so the
// clock shows the time as it is typed), and every clock marked follow then shows the time that goes with it.
// update(more) changes o and redraws; reveal() shows every hidden clock.
const DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday'];
const ZN = { W: 350, L: 22, R: 328, cw: 100 };
const offText = m => 'UTC' + (m < 0 ? '−' : '+') + Math.floor(Math.abs(m) / 60) + (Math.abs(m) % 60 ? ':' + pad(Math.abs(m) % 60) : '');
function zoneSvg(o, mine) {
  const g = ZN, X = H => g.L + (H - o.lo) / (o.hi - o.lo) * (g.R - g.L), pph = (g.R - g.L) / (o.hi - o.lo);
  const fmt = t => o.h24 ? t24(t) : t12(t), timed = o.time != null;
  const rows = 2 + (timed ? 1 : 0) + (timed && o.days ? 1 : 0), ch = 8 + 19 * rows, ay = ch + 34, H = ay + 48;
  let s = '<line class="tz-ax" x1="' + g.L + '" y1="' + ay + '" x2="' + g.R + '" y2="' + ay + '"/>';
  const every = pph >= 34 ? 1 : pph >= 20 ? 2 : 4;
  for (let k = o.lo; k <= o.hi; k++) {
    const x = n1(X(k));
    s += '<line class="tz-tk" x1="' + x + '" y1="' + (ay - 6) + '" x2="' + x + '" y2="' + (ay + 6) + '"/>';
    if (k % every === 0) s += '<text class="tz-hl" x="' + x + '" y="' + (ay + 24) + '" text-anchor="middle">' + (k > 0 ? '+' + k : k < 0 ? '−' + (-k) : '0') + '</text>';
    if (pph >= 60 && k < o.hi) s += '<line class="tz-tk half" x1="' + n1(X(k + 0.5)) + '" y1="' + (ay - 4) + '" x2="' + n1(X(k + 0.5)) + '" y2="' + (ay + 4) + '"/>';
  }
  s += '<text class="tz-u" x="' + (g.W / 2) + '" y="' + (ay + 43) + '" text-anchor="middle">hours ahead of UTC (+) or behind it (−)</text>';
  // the clocks, in the order of their offsets, each as near to its dot as the others allow
  const ps = o.places.map((p, i) => ({ p, i, x: X(p.off / 60) })).sort((a, b) => a.p.off - b.p.off);
  ps.forEach((q, k) => { q.cx = Math.max(q.x, k ? ps[k - 1].cx + g.cw + 8 : g.cw / 2 + 1); });
  for (let k = ps.length - 1; k >= 0; k--) ps[k].cx = Math.min(ps[k].cx, k < ps.length - 1 ? ps[k + 1].cx - g.cw - 8 : g.W - g.cw / 2 - 1);
  const base = timed ? o.time - o.places[o.from].off : 0;
  ps.forEach(q => {
    const p = q.p, own = mine && mine.i === q.i, led = mine && p.follow && !isNaN(mine.v);
    let time = '', dayName = '', blue = !!p.hide;
    if (own) { time = isNaN(mine.v) ? '?' : fmt(mine.v); dayName = mine.d || '?'; blue = true; }
    else if (led) { const t = mine.v - o.places[mine.i].off + p.off; time = fmt(t); dayName = ''; }
    else if (p.hide) { time = '?'; dayName = '?'; }
    else if (timed) { const t = base + p.off; time = fmt(t); dayName = DAYS[Math.floor(t / 1440)] || ''; }
    const x0 = q.cx - g.cw / 2, c = blue ? ' q' : '';
    s += '<line class="tz-lead" x1="' + n1(q.cx) + '" y1="' + (2 + ch) + '" x2="' + n1(q.x) + '" y2="' + ay + '"/>' +
      '<rect class="tz-ck' + c + '" x="' + n1(x0) + '" y="2" width="' + g.cw + '" height="' + ch + '" rx="9"/>' +
      '<text class="tz-nm" x="' + n1(q.cx) + '" y="23" text-anchor="middle">' + p.name + '</text>' +
      '<text class="tz-of" x="' + n1(q.cx) + '" y="42" text-anchor="middle">' + offText(p.off) + '</text>';
    if (timed) s += '<text class="tz-tm' + c + '" x="' + n1(q.cx) + '" y="62" text-anchor="middle">' + time + '</text>';
    if (timed && o.days && dayName && !(time === '?' && dayName === '?')) s += '<text class="tz-dy' + c + '" x="' + n1(q.cx) + '" y="81" text-anchor="middle">' + dayName + '</text>';
    s += '<circle class="tz-dot' + c + '" cx="' + n1(q.x) + '" cy="' + ay + '" r="5.5"/>';
  });
  return '<svg class="tz-svg" viewBox="0 0 ' + g.W + ' ' + H + '" role="img" aria-label="' + (o.say || 'A strip of time zones') + '">' + s + '</svg>';
}
const zonePic = o => '<div class="tz-zn">' + zoneSvg(o) + (o.note ? '<p class="tz-note">' + o.note + '</p>' : '') + '</div>';
function makeZones(host, o, ctx) {
  o = Object.assign({}, o);
  const box = h('<div class="tz-zn"><div class="tz-hold"></div><p class="tz-note"></p></div>');
  const hold = $('.tz-hold', box), note = $('.tz-note', box);
  let mine = null;
  function paint() { hold.innerHTML = zoneSvg(o, mine); note.innerHTML = o.note || ''; note.hidden = !o.note; }
  paint();
  host.append(box);
  return {
    put(i, v, d) { mine = { i, v, d }; paint(); },
    update(more) { Object.assign(o, more); mine = null; paint(); },
    reveal() { o.places = o.places.map(p => Object.assign({}, p, { hide: false, follow: false })); mine = null; paint(); }
  };
}

/* ---------- cards ---------- */
// A card with one typed number under the picture.
// q: { draw(stage): draws the picture and returns it, label, post, ans, fb(v), hint, win, done(pic), recap }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, '', q.post);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return NUM; }
      if (same(v, q.ans)) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card answered with a clock time, or part 2 of a two-part card (the picture stays).
// q: { draw(stage), begin(pic): runs when the card opens, place: the number of the place on the strip whose clock
//      shows the time as it is typed, mode: '12' or '24', label, ans: the time in minutes after midnight,
//      fb: { minutes after midnight: feedback for that wrong time }, hint, win, done(pic), recap }
const M60 = 'The minutes on a clock stop at 59. An hour has 60 minutes, so regroup in sixties, not in hundreds.';
const RANGE = mode => mode === '12' ? 'A 12-hour time has hours from 1 to 12 and minutes from 00 to 59.' : 'A 24-hour time has hours from 00 to 23 and minutes from 00 to 59.';
const AMPM = 'The numbers are right. Check whether it is am or pm: the button beside the boxes changes it.';
const timeCard = q => (stage, ctl, ctx, p1) => {
  const pic = p1 ? p1.pic : q.draw ? q.draw(stage) : null, mode = q.mode || '24';
  if (q.begin) q.begin(pic);
  const tm = makeTime(ctl, { label: q.label, mode, change: v => { if (q.place != null) pic.put(q.place, v); } }, ctx);
  return Object.assign({
    pic,
    check() {
      const [H, M] = tm.raw(), v = tm.value();
      if (isNaN(H) || isNaN(M)) { tm.mark('bad'); return TWO; }
      if (v === q.ans) return true;
      tm.mark('bad');
      return M > 59 ? M60 : isNaN(v) ? RANGE(mode) : mode === '12' && Math.abs(v - q.ans) === 720 ? AMPM : q.fb[v] || q.hint;
    },
    win: () => q.win,
    won() { tm.mark('good'); tm.lock(); if (q.done) q.done(pic); },
    solve() { const H = Math.floor(q.ans / 60), M = q.ans % 60; if (mode === '12') tm.set(H % 12 || 12, M, H >= 12); else tm.set(H, M); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card answered with a duration in two boxes.
// q: { draw(stage), label, ans: [hours, minutes], fb(h, m): feedback for one wrong answer, hint, win, done(pic) }
const durCard = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ans = makeDur(ctl, q.label, ctx), want = q.ans[0] * 60 + q.ans[1];
  return {
    pic,
    check() {
      const [H, M] = ans.vals();
      if (isNaN(H) || isNaN(M)) { ans.mark('bad'); return TWO; }
      if (H === q.ans[0] && M === q.ans[1]) return true;
      ans.mark('bad');
      const own = q.fb && q.fb(H, M);
      if (own) return own;
      if (M >= 60 && H * 60 + M === want) return 'That is the right amount of time, but the minutes part of a duration is a number under 60. Regroup: every 60 minutes makes 1 more hour.';
      if (M >= 60) return 'The minutes part of a duration is a number under 60. ' + q.hint;
      return q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(q.ans); }
  };
};
// A one-choice card. q: { draw(stage), items, right: the number of the right choice, fb: feedback for each choice, win, cls, done(pic) }
const chosen = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.right]); }
  };
};

// the places (offsets in minutes: the brief's fixed facts, standard time unless a card says otherwise)
const at = (H, M) => H * 60 + M;
const PL = (name, off, more) => Object.assign({ name, off }, more);
const PERTH = 480, ADEL = 570, TOKYO = 540, SYD = 600, BRIS = 600, SING = 480, AUCK = 720, LON = 0, TOR = -300;
const shown = o => Object.assign({}, o, { places: o.places.map(p => Object.assign({}, p, { hide: false })) });
// 1: Adelaide and Perth
const Z1 = { lo: 7, hi: 11, places: [PL('Perth', PERTH, { hide: true }), PL('Adelaide', ADEL)], from: 1, time: at(19, 15),
  say: 'A line of UTC offsets from +7 to +11. Perth is at +8 and Adelaide at +9:30. The clock in Adelaide shows 7:15 pm and the clock in Perth shows a question mark' };
// 2: Adelaide and Sydney
const Z2 = { lo: 8, hi: 11, places: [PL('Adelaide', ADEL), PL('Sydney', SYD, { hide: true })], from: 0, time: at(8, 40),
  say: 'A line of UTC offsets from +8 to +11. Adelaide is at +9:30 and Sydney at +10. The clock in Adelaide shows 8:40 am and the clock in Sydney shows a question mark' };
// 3: Tokyo and Adelaide
const Z3 = { lo: 8, hi: 11, h24: true, places: [PL('Tokyo', TOKYO), PL('Adelaide', ADEL)],
  say: 'A line of UTC offsets from +8 to +11. Tokyo is at +9 and Adelaide at +9:30, halfway to +10' };
const Z3B = Object.assign({}, Z3, { places: [PL('Tokyo', TOKYO, { hide: true }), PL('Adelaide', ADEL)], from: 1, time: at(14, 10),
  say: 'A line of UTC offsets from +8 to +11. Tokyo is at +9 and Adelaide at +9:30. The clock in Adelaide shows 14:10 and the clock in Tokyo shows a question mark' });
// the first bridge, 6, 7 and 15: the whole strip
const WORLD = { lo: -8, hi: 12, places: [PL('Toronto', TOR), PL('London', LON), PL('Sydney', SYD)],
  say: 'A line of UTC offsets from −8 to +12. Toronto is at −5, London at 0 and Sydney at +10' };
const Z6 = { lo: -8, hi: 12, places: [PL('Toronto', TOR), PL('Sydney', SYD)], say: 'A line of UTC offsets from −8 to +12. Toronto is at −5, to the left of zero, and Sydney is at +10, to the right of it' };
const Z7 = { lo: -8, hi: 12, days: true, places: [PL('Toronto', TOR, { hide: true }), PL('Sydney', SYD)], from: 1, time: 2 * 1440 + at(9, 0),
  say: 'A line of UTC offsets from −8 to +12. Toronto is at −5 and Sydney at +10. The clock in Sydney shows 9:00 am on Monday and the clock in Toronto shows a question mark' };
const Z15 = { lo: -8, hi: 12, days: true, places: [PL('Toronto', TOR), PL('Sydney', SYD)], from: 1, time: 2 * 1440 + at(12, 0),
  say: 'A line of UTC offsets from −8 to +12. The clock in Sydney, at +10, shows 12:00 pm on Monday and the clock in Toronto, at −5, shows 9:00 pm on Sunday' };
// 5 and 14: London and Adelaide
const Z5 = { lo: 0, hi: 10, places: [PL('London', LON, { hide: true }), PL('Adelaide', ADEL)], from: 1, time: at(20, 15),
  say: 'A line of UTC offsets from 0 to +10. London is at 0 and Adelaide at +9:30. The clock in Adelaide shows 8:15 pm and the clock in London shows a question mark' };
const Z14 = { lo: 0, hi: 10, days: true, places: [PL('London', LON), PL('Adelaide', ADEL, { hide: true })], from: 0, time: at(19, 30),
  say: 'A line of UTC offsets from 0 to +10. London is at 0 and Adelaide at +9:30. The clock in London shows 7:30 pm on Saturday and the clock in Adelaide shows a question mark' };
// 8: Brisbane and Adelaide, in January and in July
const Z8 = jan => ({ lo: 9, hi: 11, h24: true, places: [PL('Brisbane', BRIS), PL('Adelaide', jan ? ADEL + 60 : ADEL, { hide: true })], from: 0, time: at(11, 45), note: jan ? 'January: daylight saving in Adelaide' : 'July: no daylight saving',
  say: 'A line of UTC offsets from +9 to +11, in ' + (jan ? 'January' : 'July') + '. Brisbane is at +10 and Adelaide at ' + (jan ? '+10:30' : '+9:30') + '. The clock in Brisbane shows 11:45 and the clock in Adelaide shows a question mark' });
// 10: Perth and Auckland
const Z10 = { lo: 7, hi: 13, h24: true, places: [PL('Perth', PERTH), PL('Auckland', AUCK)], say: 'A line of UTC offsets from +7 to +13. Perth is at +8 and Auckland at +12' };
const Z10B = Object.assign({}, Z10, { from: 0, time: at(10, 0), say: Z10.say + '. The clock in Perth shows 10:00 and the clock in Auckland shows 14:00' });
// 11: Adelaide to Singapore, 12: Sydney to Tokyo, 13: Adelaide to Tokyo through Singapore
const F11 = v => listPic([['Leaves Adelaide (UTC+9:30)', '10:05'], ['Flight time', '7 h 15 min'], ['Lands in Singapore (UTC+8)', v]]);
const T11 = { lo: 10, hi: 18, h24: true, start: at(10, 5), end: at(17, 20), jumps: [{ min: 420 }, { min: 15 }], total: true,
  say: 'A time line in Adelaide time from 10:00 to 18:00. From 10:05 there are two jumps: 7 hours to 17:05 and 15 minutes to 17:20' };
const F12 = v => listPic([['Leaves Sydney (UTC+10)', '09:40'], ['Lands in Tokyo (UTC+9)', '18:25'], ['Flight time', v]]);
const T12 = { lo: 9, hi: 20, h24: true, start: at(9, 40), end: at(19, 25), jumps: [{ min: 20 }, { min: 540 }, { min: 25 }], total: true,
  say: 'A time line in Sydney time from 09:00 to 20:00. From 09:40 there are three jumps: 20 minutes to 10:00, 9 hours to 19:00 and 25 minutes to 19:25' };
const cell = (place, off, t) => '<span class="tz-pl">' + place + ' (' + off + ')</span>' + t;
const F13 = gridPic(['', 'Leaves', 'Lands'], [['Leg 1', cell('Adelaide', 'UTC+9:30', '07:30'), cell('Singapore', 'UTC+8', '13:20')], ['Leg 2', cell('Singapore', 'UTC+8', '15:05'), cell('Tokyo', 'UTC+9', '22:50')]]);
const T13 = { lo: 7, hi: 24, h24: true, start: at(7, 30), end: at(23, 20), jumps: [{ min: 30 }, { min: 900 }, { min: 20 }], total: true,
  say: 'A time line in Adelaide time from 07:00 to midnight. From 07:30 there are three jumps: 30 minutes to 08:00, 15 hours to 23:00 and 20 minutes to 23:20' };

const cards = [

/* 1 */ {
  prompt: 'It is 7:15 pm on a July evening in Adelaide. Perth is 1 hour 30 minutes behind Adelaide. What time is it in Perth?',
  sub: 'A call to a cousin interstate, a live final, a flight: each one needs the time somewhere else.',
  why: () => whyBox(zonePic(shown(Z1)), 21, [
    'Behind means an earlier time on the clock. Go back 1 hour to 6:15 pm, then 30 minutes more to 5:45 pm.',
    'Adelaide is 9 hours 30 minutes ahead of a world reference time and Perth is 8 hours ahead of it. The gap between them is 1 hour 30 minutes.'
  ]),
  build: timeCard({
    draw: stage => makeZones(stage, Z1), place: 0, mode: '12', label: 'Perth time =', ans: at(17, 45),
    fb: { [at(20, 45)]: 'That moves the clock forward. Perth is behind Adelaide, so its clock shows an earlier time.',
      [at(18, 15)]: 'That goes back 1 hour. Perth is 1 hour 30 minutes behind, so go back the 30 minutes as well.',
      [at(18, 45)]: 'That goes back 30 minutes. Perth is 1 hour 30 minutes behind, so go back the hour as well.',
      [at(17, 15)]: 'That goes back 2 hours. Perth is 1 hour 30 minutes behind, not 2 hours.' },
    hint: 'Go back 1 hour from 7:15 pm, then 30 minutes more. Going back 30 minutes from a quarter past takes you into the hour before.',
    win: '1 hour before 7:15 pm is 6:15 pm, and 30 minutes before that is 5:45 pm.',
    done: pic => pic.reveal()
  })
},

/* 2 */ {
  prompt: 'It is 8:40 am in Adelaide. Sydney is 30 minutes ahead of Adelaide. What time is it in Sydney?',
  why: () => whyBox(zonePic(shown(Z2)), 21, [
    'Ahead means a later time on the clock. From 8:40 am, 20 minutes reach 9:00 am and the other 10 minutes make 9:10 am.',
    'Adding 40 minutes and 30 minutes gives 70 minutes, which is 1 hour 10 minutes. That is why the hour changes from 8 to 9.'
  ]),
  build: timeCard({
    draw: stage => makeZones(stage, Z2), place: 1, mode: '12', label: 'Sydney time =', ans: at(9, 10),
    fb: { [at(8, 10)]: 'That moves the clock back. Sydney is ahead of Adelaide, so its clock shows a later time.',
      [at(9, 40)]: 'That moves the clock on a whole hour. Sydney is only 30 minutes ahead of Adelaide.',
      [at(9, 0)]: 'That is 20 minutes on from 8:40 am. Sydney is 30 minutes ahead.' },
    hint: 'Count on 30 minutes from 8:40 am. The first 20 minutes reach 9:00 am. How many minutes are left?',
    win: 'From 8:40 am, 20 minutes reach 9:00 am and 10 more make 9:10 am.',
    done: pic => pic.reveal()
  })
},

/* 3 */ {
  prompt: 'Every time zone has an offset: how far its clocks are ahead of, or behind, a world reference time called UTC. Adelaide is UTC+9:30 and Tokyo is UTC+9. How many minutes apart are their clocks?',
  why: () => whyBox(zonePic(Z3), 21, [
    'UTC+9:30 means 9 hours 30 minutes ahead of UTC. UTC+9 means 9 hours ahead of UTC.',
    'The difference between the two offsets is 30 minutes, so the two clocks are 30 minutes apart.'
  ]),
  build: typed({
    draw: stage => makeZones(stage, Z3),
    label: 'Gap =', post: 'minutes', ans: 30,
    fb: v => v === 60 ? '60 minutes is a whole hour. Look at the two offsets: 9 hours 30 minutes, and 9 hours.'
      : same(v, 0.5) ? '0.5 of an hour is right. The box asks for minutes.'
      : same(v, 0.3) ? 'The :30 in UTC+9:30 is a number of minutes, not a decimal. Give the gap in minutes.'
      : v === 1 ? 'The two offsets are less than a whole hour apart: 9 hours 30 minutes, and 9 hours.' : '',
    hint: 'UTC+9:30 means 9 hours 30 minutes ahead of UTC. UTC+9 means 9 hours ahead. How far apart are they?',
    win: 'Adelaide is 9 hours 30 minutes ahead of UTC and Tokyo is 9 hours ahead, so their clocks are 30 minutes apart.',
    recap: 'Adelaide (UTC+9:30) and Tokyo (UTC+9) are 30 minutes apart.'
  }),
  then: {
    prompt: 'It is 14:10 in Adelaide, in 24-hour time. What time is it in Tokyo?',
    why: () => whyBox(zonePic(shown(Z3B)), 21, [
      'Tokyo has the smaller offset, so it is behind Adelaide: its clock shows an earlier time.',
      'Go back 30 minutes from 14:10. The first 10 minutes take you back to 14:00 and the other 20 take you to 13:40.'
    ]),
    build: timeCard({
      begin: pic => pic.update(Z3B), place: 0, mode: '24', label: 'Tokyo time =', ans: at(13, 40),
      fb: { [at(14, 40)]: 'That moves the clock forward. Compare the offsets: is Tokyo, at UTC+9, ahead of Adelaide or behind it?',
        [at(13, 10)]: 'That goes back a whole hour. The gap between UTC+9:30 and UTC+9 is 30 minutes.',
        [at(14, 0)]: 'That goes back 10 minutes. The gap is 30 minutes, so keep going.' },
      hint: 'Tokyo has the smaller offset, so it is behind Adelaide. Go back 30 minutes from 14:10: the first 10 minutes take you to 14:00.',
      win: 'Tokyo is 30 minutes behind Adelaide. From 14:10, go back 10 minutes to 14:00 and 20 more to 13:40.',
      done: pic => pic.reveal()
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>time zone</b> is written as hours ahead of or behind <b>UTC</b>.',
  sub: 'A place with a larger offset is <b>ahead</b>: its clock shows a later time. In standard time, Sydney (UTC+10) is 10 hours ahead of London (UTC+0) and Toronto (UTC−5) is 5 hours behind London.',
  show(stage) { stage.append(h(zonePic(WORLD))); }
},

/* 5 */ {
  prompt: 'It is 8:15 pm in Adelaide (UTC+9:30). What time is it in London (UTC+0)?',
  why: () => whyBox(zonePic(shown(Z5)), 21, [
    'London has the smaller offset, so it is behind Adelaide. The gap is 9 hours 30 minutes.',
    'Go back 9 hours from 8:15 pm to 11:15 am, then 30 minutes more to 10:45 am. It is still the same day in London.'
  ]),
  build: timeCard({
    draw: stage => makeZones(stage, Z5), place: 0, mode: '12', label: 'London time =', ans: at(10, 45),
    fb: { [at(5, 45)]: 'That moves the clock forward 9 hours 30 minutes. London has the smaller offset, so it is behind Adelaide.',
      [at(11, 15)]: 'That goes back 9 hours. The gap is 9 hours 30 minutes, so go back 30 minutes more.',
      [at(10, 15)]: 'That goes back 10 hours. The gap is 9 hours 30 minutes.',
      [at(11, 45)]: 'Check the minutes. 30 minutes before a quarter past the hour is in the hour before.' },
    hint: 'London is 9 hours 30 minutes behind Adelaide. Go back 9 hours from 8:15 pm first, then 30 minutes more.',
    win: '9 hours before 8:15 pm is 11:15 am, and 30 minutes before that is 10:45 am.',
    done: pic => pic.reveal()
  })
},

/* 6 */ {
  prompt: 'In standard time, Sydney is UTC+10 and Toronto is UTC−5. How many hours apart are their clocks?',
  why: () => whyBox(zonePic(Z6), 21, [
    'Toronto is 5 hours behind UTC and Sydney is 10 hours ahead of it, so they are on opposite sides of zero.',
    'The gap is ' + mx('10 − (−5) = 15') + ' hours. Sydney has the larger offset, so Sydney is 15 hours ahead of Toronto.'
  ]),
  build: typed({
    draw: stage => makeZones(stage, Z6),
    label: 'Gap =', post: 'hours', ans: 15,
    fb: v => v === 5 ? '5 is ' + mx('10 − 5') + '. But Toronto is 5 hours behind UTC, on the other side of zero from Sydney. Count along the line from −5 up to +10.'
      : v === 10 ? '10 hours is the gap from UTC to Sydney. Toronto is another 5 hours away, on the other side of zero.'
      : v === 50 ? 'Multiplying the offsets does not give the gap. Count the hours along the line from −5 up to +10.' : '',
    hint: 'On the line, count the hours from −5 up to 0, and then from 0 up to +10.',
    win: 'From −5 up to 0 is 5 hours and from 0 up to +10 is 10 hours: ' + mx('5 + 10 = 15') + ' hours.'
  })
},

/* 7 */ {
  prompt: 'In standard time, Sydney is 15 hours ahead of Toronto. It is 9:00 am on Monday in Sydney. What are the time and the day in Toronto?',
  why: () => whyBox(zonePic(shown(Z7)), 21, [
    'Toronto is behind, so count back 15 hours. 9 hours back from 9:00 am is midnight, the very start of Monday.',
    'The other 6 hours go back into Sunday: 6:00 pm on Sunday. When a clock goes back past midnight, the day goes back too.'
  ]),
  build: chosen({
    draw: stage => makeZones(stage, Z7),
    items: ['6:00 pm on Sunday', '6:00 pm on Monday', '6:00 pm on Tuesday'], right: 0, cls: 'tz-three-c',
    fb: ['', 'Count back 15 hours from 9:00 am on Monday. After 9 hours you are at midnight, the very start of Monday. Where do the other 6 hours take you?',
      'Toronto is behind Sydney, so it cannot already be a later day there. Tuesday comes after Monday.'],
    win: 'Going back 9 hours reaches midnight at the start of Monday. 6 more hours back is 6:00 pm on Sunday.',
    done: pic => pic.reveal()
  })
},

/* 8 */ {
  prompt: 'In January, Adelaide uses daylight saving and is UTC+10:30. Brisbane has no daylight saving and stays at UTC+10. It is 11:45 in Brisbane. What time is it in Adelaide?',
  why: () => whyBox(zonePic(shown(Z8(true))), 21, [
    'With daylight saving, Adelaide’s clocks go forward 1 hour, from UTC+9:30 to UTC+10:30. That puts Adelaide 30 minutes ahead of Brisbane.',
    'From 11:45, 15 minutes reach 12:00 and the other 15 make 12:15.'
  ]),
  build: timeCard({
    draw: stage => makeZones(stage, Z8(true)), place: 1, mode: '24', label: 'Adelaide time =', ans: at(12, 15),
    fb: { [at(11, 15)]: 'In January Adelaide is at UTC+10:30, which is a larger offset than Brisbane’s UTC+10. Which city is ahead?',
      [at(12, 45)]: 'That moves the clock on a whole hour. The gap between UTC+10:30 and UTC+10 is 30 minutes.',
      [at(12, 0)]: 'That is 15 minutes on from 11:45. The gap is 30 minutes.' },
    hint: 'Adelaide has the larger offset in January, so it is 30 minutes ahead of Brisbane. Count on 30 minutes from 11:45.',
    win: 'In January Adelaide is 30 minutes ahead of Brisbane. From 11:45, 15 minutes reach 12:00 and 15 more make 12:15.',
    done: pic => pic.reveal(),
    recap: 'In January, 11:45 in Brisbane is 12:15 in Adelaide.'
  }),
  then: {
    prompt: 'In July, Adelaide is back at UTC+9:30. It is 11:45 in Brisbane again. What time is it in Adelaide now?',
    why: () => whyBox(zonePic(shown(Z8(false))), 21, [
      'Without daylight saving, Adelaide is at UTC+9:30, which is 30 minutes behind Brisbane at UTC+10.',
      'So the same Brisbane time, 11:45, is 12:15 in Adelaide in January and 11:15 in July.'
    ]),
    build: timeCard({
      begin: pic => pic.update(Z8(false)), place: 1, mode: '24', label: 'Adelaide time =', ans: at(11, 15),
      fb: { [at(12, 15)]: 'That was the time in January, when Adelaide was at UTC+10:30. In July it is at UTC+9:30, a smaller offset than Brisbane’s.',
        [at(10, 45)]: 'That goes back a whole hour. The gap between UTC+9:30 and UTC+10 is 30 minutes.' },
      hint: 'In July Adelaide has the smaller offset, so it is behind Brisbane. How far apart are UTC+9:30 and UTC+10?',
      win: 'In July Adelaide is 30 minutes behind Brisbane, so it is 11:15 in Adelaide.',
      done: pic => pic.reveal()
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Find the <b>difference between the two UTC offsets</b>. Move the clock <b>forward</b> for a place that is ahead and <b>back</b> for a place that is behind.',
  sub: 'Then <b>check the day</b>: going past midnight changes it.',
  show(stage) { stage.append(h(zonePic(shown(Z7)))); }
},

/* 10 */ {
  prompt: 'Ava in Perth (UTC+8) plans a video call with her aunt in Auckland (UTC+12). Which Perth time puts the start of the call between 08:00 and 20:00 in both cities?',
  why: () => whyBox(zonePic(Z10B), 21, [
    'Auckland is ' + mx('12 − 8 = 4') + ' hours ahead of Perth. 10:00 in Perth is 14:00 in Auckland, which suits both.',
    '18:00 in Perth is 22:00 in Auckland, which is too late. 06:00 and 21:00 are outside the hours in Perth itself.'
  ]),
  build: chosen({
    draw: stage => makeZones(stage, Z10),
    items: ['06:00', '10:00', '18:00', '21:00'], right: 1, cls: 'tz-four-c',
    fb: ['06:00 in Perth is before 08:00, so it is too early for Ava.', '',
      'Auckland has the larger offset, so it is 4 hours ahead of Perth. What time is it in Auckland when it is 18:00 in Perth?',
      '21:00 in Perth is after 20:00, so it is too late for Ava.'],
    win: 'Auckland is 4 hours ahead of Perth, so 10:00 in Perth is 14:00 in Auckland. Both are between 08:00 and 20:00.',
    done: pic => pic.update(Z10B)
  })
},

/* 11 */ {
  prompt: 'A flight leaves Adelaide (UTC+9:30) at 10:05 and takes 7 hours 15 minutes to reach Singapore (UTC+8). What is the local time in Singapore when it lands?',
  why: () => whyBox(tlPic(T11), 21, [
    'On an Adelaide clock: 7 hours after 10:05 is 17:05, and 15 minutes more is 17:20.',
    'Singapore is 1 hour 30 minutes behind Adelaide, because UTC+8 is 1 hour 30 minutes less than UTC+9:30. Going back 1 hour from 17:20 gives 16:20, and 30 minutes more gives 15:50.'
  ]),
  build: timeCard({
    draw: stage => makePic(stage, F11('?')), mode: '24', label: 'Lands at', ans: at(15, 50),
    fb: { [at(17, 20)]: '17:20 is the time in Adelaide when the plane lands. Singapore’s clocks show a different time: compare the two offsets.',
      [at(18, 50)]: 'That moves the clock forward 1 hour 30 minutes. Singapore has the smaller offset, so it is behind Adelaide.',
      [at(16, 20)]: 'That goes back 1 hour from the landing time in Adelaide. The gap between UTC+9:30 and UTC+8 is more than 1 hour.',
      [at(16, 50)]: 'That goes back 30 minutes from the landing time in Adelaide. The gap between UTC+9:30 and UTC+8 is more than that.',
      [at(8, 35)]: '08:35 is the time in Singapore when the plane takes off. The flight itself is still to come.',
      [at(16, 10)]: 'Check the minutes. 30 minutes before 20 past the hour is in the hour before.' },
    hint: 'First find the landing time on an Adelaide clock: 10:05 plus 7 hours 15 minutes. Then change it to Singapore time by finding the difference between the two offsets.',
    win: 'In Adelaide time the plane lands at 17:20. Singapore is 1 hour 30 minutes behind, so it lands at 15:50 local time.',
    done: pic => pic.update(F11('15:50'))
  })
},

/* 12 */ {
  prompt: 'A flight leaves Sydney (UTC+10) at 09:40 and lands in Tokyo (UTC+9) at 18:25 local time on the same day. What is the duration of the flight?',
  why: () => whyBox(tlPic(T12), 21, [
    'Tokyo is 1 hour behind Sydney, so 18:25 in Tokyo is 19:25 on a Sydney clock.',
    'From 09:40: 20 minutes to 10:00, 9 hours to 19:00 and 25 minutes to 19:25. That is 9 hours 45 minutes, an hour more than the two clock times suggest.'
  ]),
  build: durCard({
    draw: stage => makePic(stage, F12('?')),
    label: 'Flight time =', ans: [9, 45],
    fb: (H, M) => H === 8 && M === 45 ? '8 hours 45 minutes is the gap between the two clock times. But the two clocks are in different time zones. Put both times in the same zone first.'
      : H === 7 && M === 45 ? 'Tokyo is behind Sydney, so 18:25 in Tokyo is a later time on a Sydney clock, not an earlier one.'
      : (H === 8 || H === 9) && M === 85 ? 'An hour has 60 minutes, so do not take the times away as decimals. Jump to the next hour, then count on.' : '',
    hint: 'Tokyo is 1 hour behind Sydney. Write the landing time as a Sydney time, then find how long it is from 09:40.',
    win: '18:25 in Tokyo is 19:25 in Sydney. From 09:40 to 19:25 is 9 hours 45 minutes.',
    done: pic => pic.update(F12('9 h 45 min'))
  })
},

/* 13 */ {
  prompt: 'Zoe flies from Adelaide to Tokyo with a stop in Singapore. All the times are local times. What is her total travel time, from leaving Adelaide to landing in Tokyo?',
  why: () => whyBox(tlPic(T13), 21, [
    'Tokyo (UTC+9) is 30 minutes behind Adelaide (UTC+9:30), so 22:50 in Tokyo is 23:20 on an Adelaide clock.',
    'From 07:30 to 23:20 is 15 hours 50 minutes. Leg by leg it is the same: 7 h 20 min, a wait of 1 h 45 min, then 6 h 45 min.'
  ]),
  build: durCard({
    draw: stage => makePic(stage, F13),
    label: 'Total travel time =', ans: [15, 50],
    fb: (H, M) => H === 15 && M === 20 ? '15 hours 20 minutes is the gap between the clock times 07:30 and 22:50. Those two clocks are in different time zones: compare UTC+9:30 with UTC+9.'
      : H === 14 && M === 50 ? 'Tokyo is behind Adelaide, so 22:50 in Tokyo is a later time on an Adelaide clock, not an earlier one.'
      : H === 14 && M === 5 ? 'That adds the two flights and leaves out the wait in Singapore, from 13:20 to 15:05.'
      : H === 13 && M === 35 ? 'That adds the clock-time gaps for the two legs. Each leg crosses time zones, and the wait in Singapore counts as well.' : '',
    hint: 'Only the start and the end matter. Write the landing time in Tokyo as an Adelaide time, then find how long it is from 07:30.',
    win: '22:50 in Tokyo is 23:20 in Adelaide. From 07:30 to 23:20 is 15 hours 50 minutes.'
  })
},

/* 14 */ {
  prompt: 'A football match kicks off at 7:30 pm on Saturday in London (UTC+0). What are the time and the day in Adelaide (UTC+9:30)?',
  why: () => whyBox(zonePic(shown(Z14)), 21, [
    'Adelaide is 9 hours 30 minutes ahead, so move the clock forward. 4 hours 30 minutes take you from 7:30 pm to midnight.',
    'The other 5 hours go into the next day: 5:00 am on Sunday. Going forward past midnight moves the day on.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeZones(stage, Z14), names = ['Friday', 'Saturday', 'Sunday'], want = at(5, 0);
    let dayPick = null, timeReady = false, val = NaN, locked = false;
    const show = () => { pic.put(1, val, dayPick === null ? null : names[dayPick]); ctx.touch(timeReady && dayPick !== null); };
    const tm = makeTime(ctl, { label: 'Adelaide time =', mode: '12', change: v => { val = v; show(); } }, { touch: r => { timeReady = r; }, submit: () => ctx.submit() });
    const days = h('<div class="tz-days" role="group" aria-label="Day in Adelaide">' + names.map((n, i) => '<button type="button" class="tz-day" aria-pressed="false" data-i="' + i + '">' + n + '</button>').join('') + '</div>');
    const btns = [...days.children];
    const paint = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', i === dayPick); b.classList.remove('bad', 'good'); });
    days.addEventListener('click', e => { const b = e.target.closest('.tz-day'); if (!b || locked) return; dayPick = +b.dataset.i; paint(); show(); });
    ctl.append(days);
    return {
      check() {
        const [H, M] = tm.raw(), v = tm.value();
        if (isNaN(H) || isNaN(M)) { tm.mark('bad'); return TWO; }
        if (dayPick === null) return 'Choose the day as well.';
        if (v === want && dayPick === 2) return true;
        if (v === want) { btns[dayPick].classList.add('bad'); return dayPick === 1 ? 'The time is right. Going forward 9 hours 30 minutes from 7:30 pm takes the clock past midnight. What happens to the day?' : 'The time is right. But Adelaide is ahead of London, so its day cannot be earlier than London’s.'; }
        tm.mark('bad');
        return M > 59 ? M60 : isNaN(v) ? RANGE('12') : v === at(17, 0) ? AMPM
          : v === at(10, 0) ? 'That goes back 9 hours 30 minutes. Adelaide has the larger offset, so it is ahead of London: move the clock forward.'
          : v === at(4, 30) ? 'That goes forward 9 hours. The gap is 9 hours 30 minutes.'
          : v === at(5, 30) ? 'That goes forward 10 hours. The gap is 9 hours 30 minutes.'
          : 'Adelaide is 9 hours 30 minutes ahead of London. From 7:30 pm, 4 hours 30 minutes reach midnight. How much of the gap is left?';
      },
      win: () => 'From 7:30 pm on Saturday, 4 hours 30 minutes reach midnight. The other 5 hours make it 5:00 am on Sunday.',
      won() { locked = true; tm.mark('good'); tm.lock(); btns.forEach(b => { b.disabled = true; }); btns[2].classList.add('good'); pic.reveal(); },
      solve() { dayPick = 2; paint(); tm.set(5, 0, false); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  sub: 'The offsets are for standard time.',
  why: () => whyBox(zonePic(Z15), 21, [
    'Perth is behind Adelaide, so a Perth time is the Adelaide time less the difference. Sydney is 15 hours ahead of Toronto, so midday on Monday in Sydney is 9:00 pm on Sunday in Toronto.',
    'A flight that leaves Sydney at 09:40 and lands in Tokyo at 18:25 local time takes 9 hours 45 minutes, not 8 hours 45 minutes, because Tokyo’s clocks are 1 hour behind.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Leo', 'Mia', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Perth is behind Adelaide, so add the difference to an Adelaide time to get the Perth time.”', agree: false,
        hint: 'Behind means the clock shows an earlier time. Does adding give an earlier time?', why: 'Perth is behind, so its clock shows an earlier time: take the difference away from the Adelaide time.' },
      { who: who[1], say: '“When it is midday on Monday in Sydney (UTC+10), it is Sunday evening in Toronto (UTC−5).”', agree: true,
        hint: 'The two offsets are 15 hours apart. Count back 15 hours from midday on Monday.', why: '12 hours back from midday is midnight at the start of Monday, and 3 more hours back is 9:00 pm on Sunday.' },
      { who: who[2], say: '“A flight’s duration is its arrival clock time minus its departure clock time, whatever the time zones.”', agree: false,
        hint: 'Think of a flight that lands in a city whose clocks are an hour behind.', why: 'The two clocks can be in different time zones. Put both times in the same zone first, then find the duration.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Mia is right. Leo moved the clock the wrong way, and Cam forgot that the two clocks can be in different time zones.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Ahead and behind'], [4, 'Bigger gaps'], [9, 'Planning across zones']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The same moment has a different clock time in each time zone.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('UTC') + '<span>A time zone is written as hours ahead of or behind UTC.</span></li>' +
    '<li>' + art('10 − 8') + '<span>The difference between two places is the difference between their offsets.</span></li>' +
    '<li>' + art('+ or −') + '<span>Ahead: a later clock. Behind: an earlier clock. Then check the day.</span></li>' +
    '<li>' + art('1 zone') + '<span>For a flight, put both times in the same zone before finding the duration.</span></li></ul>'));
}
