/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ct-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ct-dur">' +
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
const whyBox = (pic, width, lines) => '<div class="ct-wy"><div class="ct-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ct-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  let s = '<line class="ct-ax" x1="' + g.L + '" y1="' + g.ay + '" x2="' + g.R + '" y2="' + g.ay + '"/>';
  for (let H = o.lo; H <= o.hi; H++) {
    const x = n1(X(H * 60));
    s += '<line class="ct-tk" x1="' + x + '" y1="' + (g.ay - 6) + '" x2="' + x + '" y2="' + (g.ay + 6) + '"/>';
    if ((H - o.lo) % step === 0) s += '<text class="ct-hl" x="' + x + '" y="' + (g.ay + 24) + '" text-anchor="middle">' + (o.h24 ? pad(H % 24) + ':00' : hr12(H)) + '</text>';
  }
  const xs = X(o.start), xe = o.end == null ? null : X(o.end);
  const flag = t => {
    const x = X(t), txt = fmt(t), w = tlW(txt) + 4, cx = Math.max(w / 2 + 1, Math.min(g.W - w / 2 - 1, x));
    return '<line class="ct-pole" x1="' + n1(x) + '" y1="22" x2="' + n1(x) + '" y2="' + g.ay + '"/><text class="ct-flag" x="' + n1(cx) + '" y="15" text-anchor="middle">' + txt + '</text>';
  };
  s += flag(o.start) + (xe == null ? '' : flag(o.end));
  // the jumps: an arc with an arrowhead, and its label in the first of two rows where it fits
  const rowEnd = [-99, -99];
  let t = o.start;
  jumps.forEach((j, k) => {
    const xa = X(t), xb = X(t + j.min), w = xb - xa, hg = Math.min(32, 12 + w * 0.3), xm = (xa + xb) / 2, cls = j.blue ? ' q' : '';
    s += '<path class="ct-j' + cls + '" d="M' + n1(xa) + ' ' + g.ay + ' Q' + n1(xm) + ' ' + n1(g.ay - 2 * hg) + ' ' + n1(xb) + ' ' + g.ay + '"/>';
    const ux = xb - xm, uy = 2 * hg, ul = Math.hypot(ux, uy), ax = ux / ul, ay = uy / ul, bx = xb - ax * 8, by = g.ay - ay * 8;
    s += '<path class="ct-ah' + cls + '" d="M' + n1(xb) + ' ' + g.ay + ' L' + n1(bx - ay * 4) + ' ' + n1(by + ax * 4) + ' L' + n1(bx + ay * 4) + ' ' + n1(by - ax * 4) + 'Z"/>';
    const lab = j.lab != null ? j.lab : dur(j.min);
    // a short jump in the middle of the line has no room for a label above it: the sum under the line still lists it
    if (lab && (w >= 12 || k === 0 || t + j.min === o.end)) {
      const lw = tlW(lab);
      let x0 = xm - lw / 2;
      if (x0 < xs + 5) x0 = xs + 5;
      if (xe != null && x0 + lw > xe - 5 && xe - 5 - lw >= xs + 5) x0 = xe - 5 - lw;
      x0 = Math.max(2, Math.min(g.W - 2 - lw, x0));
      const r = rowEnd[0] + 6 <= x0 ? 0 : rowEnd[1] + 6 <= x0 ? 1 : -1;
      if (r >= 0) { rowEnd[r] = x0 + lw; s += '<text class="ct-jl' + cls + '" x="' + n1(x0 + lw / 2) + '" y="' + (r ? 38 : 56) + '" text-anchor="middle">' + lab + '</text>'; }
    }
    t += j.min;
  });
  s += '<circle class="ct-dot" cx="' + n1(xs) + '" cy="' + g.ay + '" r="5.5"/>' + (xe == null ? '' : '<circle class="ct-dot" cx="' + n1(xe) + '" cy="' + g.ay + '" r="5.5"/>');
  if (head != null && head !== o.start && head !== o.end) s += '<circle class="ct-dot q" cx="' + n1(X(head)) + '" cy="' + g.ay + '" r="6.5"/>';
  return '<svg class="ct-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A time line') + '">' + s + '</svg>';
}
// two or more jumps as a sum: 20 min + 2 h + 25 min, with the total at the end if total is true
const tlSum = (jumps, total) => jumps.length < 2 ? '' : jumps.map(j => j.lab === '?' ? '<b class="ct-q">?</b>' : dur(j.min)).join(' + ') + (total ? ' = <b>' + dur(jumps.reduce((a, j) => a + j.min, 0)) + '</b>' : '');
const tlPic = o => '<div class="ct-tl">' + tlSvg(o, o.jumps || []) + '<p class="ct-sum">' + tlSum(o.jumps || [], o.total) + '</p></div>';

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
  const col = (k, name) => '<span class="ct-tcol"><button type="button" class="ct-pm" data-k="' + k + '" data-d="1" aria-label="' + name + ' up">+</button>' +
    '<input id="' + (k === 'h' ? 'ans' : 'ans2') + '" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="2" aria-label="' + name + '">' +
    '<button type="button" class="ct-pm" data-k="' + k + '" data-d="-1" aria-label="' + name + ' down">−</button></span>';
  const row = h('<div class="answer ct-time">' + (o.label ? '<label for="ans">' + o.label + '</label>' : '') + '<span class="ct-tbox">' + col('h', 'Hours') + '<span class="ct-colon m" aria-hidden="true">:</span>' + col('m', 'Minutes') +
    (is12 ? '<button type="button" class="ct-ap" aria-label="am or pm">am</button>' : '') + '</span>' + (o.other ? '<p class="ct-other" aria-live="polite"></p>' : '') + '</div>');
  const hI = $('#ans', row), mI = $('#ans2', row), ap = $('.ct-ap', row), out = $('.ct-other', row);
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
    const b = e.target.closest('.ct-pm');
    if (b) {
      const isH = b.dataset.k === 'h', inp = isH ? hI : mI, d = +b.dataset.d, v = readInt(inp.value);
      if (isH) { const lo = is12 ? 1 : 0, n = is12 ? 12 : 24, first = is12 ? 12 : 0; inp.value = v === null || isNaN(v) ? (is12 ? first : pad(first)) : (is12 ? String : pad)(((v - lo + d) % n + n) % n + lo); }
      else inp.value = v === null || isNaN(v) ? '00' : pad(((Math.round(v / o.step) * o.step + d * o.step) % 60 + 60) % 60);
      paint();
    } else if (e.target.closest('.ct-ap')) { pm = !pm; paint(); }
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
  const box = h('<div class="ct-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}

// A list down the page: rows is [[name, value], ...]. A value that starts with ? is the one to find (blue).
const listPic = rows => '<div class="ct-tb"><table class="ct-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + (String(r[1])[0] === '?' ? '<td class="ask">' : '<td>') + r[1] + '</td></tr>').join('') + '</table></div>';
// The same hours in 12-hour time (along the top) and 24-hour time (along the bottom), joined mark for mark.
// o: { lo, hi: the first and last hour (more than 24 for hours after midnight), bot: { hour: label } for the bottom
//      scale, where '?' is a time to find (blue) and a missing hour has no label, say }
const DAY = { W: 350, H: 102, L: 100, R: 322, y1: 34, y2: 70 };
function daySvg(o) {
  const g = DAY, X = H => g.L + (H - o.lo) / (o.hi - o.lo) * (g.R - g.L);
  const ln = (cls, xa, ya, xb, yb) => '<line class="' + cls + '" x1="' + n1(xa) + '" y1="' + ya + '" x2="' + n1(xb) + '" y2="' + yb + '"/>';
  let s = ln('ct-ax', g.L, g.y1, g.R, g.y1) + ln('ct-ax', g.L, g.y2, g.R, g.y2) +
    '<text class="ct-u" x="' + (g.L - 30) + '" y="' + (g.y1 + 5) + '" text-anchor="end">12-hour</text><text class="ct-u" x="' + (g.L - 30) + '" y="' + (g.y2 + 5) + '" text-anchor="end">24-hour</text>';
  for (let H = o.lo; H <= o.hi; H++) {
    const x = X(H), bot = o.bot[H] || '';
    s += ln('ct-tie', x, g.y1, x, g.y2) + ln('ct-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('ct-tk', x, g.y2 - 6, x, g.y2 + 6) +
      '<text class="ct-hl" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + hr12(H) + '</text>';
    if (bot) s += '<text class="ct-hl' + (bot === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y2 + 24) + '" text-anchor="middle">' + bot + '</text>';
  }
  return '<svg class="ct-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + o.say + '">' + s + '</svg>';
}
const dayPic = o => '<div class="ct-day">' + daySvg(o) + '</div>';
const allHours = (lo, hi) => { const b = {}; for (let H = lo; H <= hi; H++) b[H] = pad(H % 24) + ':00'; return b; };
// A number of hours as a row of boxes, one for each hour, drawn to scale. The last box is part of an hour.
// o: { whole: the whole hours, frac: the part of the last hour that is filled, cuts: the number of equal parts the
//      last hour is cut into (0 for none), cap: a caption, say }
function hoursPic(o) {
  const n = o.whole + 1, cw = Math.min(46, 308 / n), ch = 38, W = n * cw + 4;
  let s = '';
  for (let i = 0; i < o.whole; i++) s += '<rect class="ct-hr on" x="' + n1(2 + i * cw) + '" y="2" width="' + n1(cw) + '" height="' + ch + '"/><text class="ct-hl" x="' + n1(2 + (i + 0.5) * cw) + '" y="' + (ch / 2 + 8) + '" text-anchor="middle">1 h</text>';
  const x0 = 2 + o.whole * cw;
  s += '<rect class="ct-hr on" x="' + n1(x0) + '" y="2" width="' + n1(cw * o.frac) + '" height="' + ch + '"/><rect class="ct-hr" x="' + n1(x0) + '" y="2" width="' + n1(cw) + '" height="' + ch + '"/>';
  for (let k = 1; k < (o.cuts || 0); k++) s += '<line class="ct-cut" x1="' + n1(x0 + k * cw / o.cuts) + '" y1="2" x2="' + n1(x0 + k * cw / o.cuts) + '" y2="' + (ch + 2) + '"/>';
  return '<div class="ct-col"><svg class="ct-svg" style="max-width:' + (W / 16).toFixed(2) + 'rem" viewBox="0 0 ' + n1(W) + ' ' + (ch + 4) + '" role="img" aria-label="' + o.say + '">' + s + '</svg>' + (o.cap ? '<p class="ct-note">' + o.cap + '</p>' : '') + '</div>';
}

/* ---------- the strip of time zones (from time-zones) ---------- */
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
//      note: a line of text under the strip, say: the description, said: the description once every clock is shown }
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
  let s = '<line class="ct-ax" x1="' + g.L + '" y1="' + ay + '" x2="' + g.R + '" y2="' + ay + '"/>';
  const every = pph >= 34 ? 1 : pph >= 20 ? 2 : 4;
  for (let k = o.lo; k <= o.hi; k++) {
    const x = n1(X(k));
    s += '<line class="ct-tk" x1="' + x + '" y1="' + (ay - 6) + '" x2="' + x + '" y2="' + (ay + 6) + '"/>';
    if (k % every === 0) s += '<text class="ct-hl" x="' + x + '" y="' + (ay + 24) + '" text-anchor="middle">' + (k > 0 ? '+' + k : k < 0 ? '−' + (-k) : '0') + '</text>';
    if (pph >= 60 && k < o.hi) s += '<line class="ct-tk half" x1="' + n1(X(k + 0.5)) + '" y1="' + (ay - 4) + '" x2="' + n1(X(k + 0.5)) + '" y2="' + (ay + 4) + '"/>';
  }
  s += '<text class="ct-u" x="' + (g.W / 2) + '" y="' + (ay + 43) + '" text-anchor="middle">hours ahead of UTC (+) or behind it (−)</text>';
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
    s += '<line class="ct-lead" x1="' + n1(q.cx) + '" y1="' + (2 + ch) + '" x2="' + n1(q.x) + '" y2="' + ay + '"/>' +
      '<rect class="ct-ck' + c + '" x="' + n1(x0) + '" y="2" width="' + g.cw + '" height="' + ch + '" rx="9"/>' +
      '<text class="ct-nm" x="' + n1(q.cx) + '" y="23" text-anchor="middle">' + p.name + '</text>' +
      '<text class="ct-of" x="' + n1(q.cx) + '" y="42" text-anchor="middle">' + offText(p.off) + '</text>';
    if (timed) s += '<text class="ct-tm' + c + '" x="' + n1(q.cx) + '" y="62" text-anchor="middle">' + time + '</text>';
    if (timed && o.days && dayName && !(time === '?' && dayName === '?')) s += '<text class="ct-dy' + c + '" x="' + n1(q.cx) + '" y="81" text-anchor="middle">' + dayName + '</text>';
    s += '<circle class="ct-dot' + c + '" cx="' + n1(q.x) + '" cy="' + ay + '" r="5.5"/>';
  });
  return '<svg class="ct-svg" viewBox="0 0 ' + g.W + ' ' + H + '" role="img" aria-label="' + (o.say || 'A strip of time zones') + '">' + s + '</svg>';
}
const zonePic = o => '<div class="ct-zn">' + zoneSvg(o) + (o.note ? '<p class="ct-note">' + o.note + '</p>' : '') + '</div>';
function makeZones(host, o, ctx) {
  o = Object.assign({}, o);
  const box = h('<div class="ct-zn"><div class="ct-hold"></div><p class="ct-note"></p></div>');
  const hold = $('.ct-hold', box), note = $('.ct-note', box);
  let mine = null;
  function paint() { hold.innerHTML = zoneSvg(o, mine); note.innerHTML = o.note || ''; note.hidden = !o.note; }
  paint();
  host.append(box);
  return {
    put(i, v, d) { mine = { i, v, d }; paint(); },
    update(more) { Object.assign(o, more); mine = null; paint(); },
    reveal() { o.places = o.places.map(p => Object.assign({}, p, { hide: false, follow: false })); if (o.said) o.say = o.said; mine = null; paint(); }
  };
}

/* ---------- cards ---------- */
// A card with one typed number under the picture.
// q: { draw(stage): draws the picture and returns it, label, post, ans, fb(v), hint, win, done(pic) }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, '', q.post);
  return {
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
  };
};
// A card answered with a clock time.
// q: { draw(stage), place: the number of the place on a strip of time zones whose clock shows the time as it is
//      typed (leave out where there is no strip), mode: '12' or '24', label, ans: the time in minutes after midnight,
//      raw(H, M): feedback for one pair of typed numbers, tried first (so it can answer 25:25, which is not a time),
//      fb: { minutes after midnight: feedback for that wrong time }, hint, win, done(pic) }
const M60 = 'The minutes on a clock stop at 59. An hour has 60 minutes, so regroup in sixties, not in hundreds.';
const RANGE = mode => mode === '12' ? 'A 12-hour time has hours from 1 to 12 and minutes from 00 to 59.' : 'A 24-hour time has hours from 00 to 23 and minutes from 00 to 59.';
const AMPM = 'The numbers are right. Check whether it is am or pm: the button beside the boxes changes it.';
const timeCard = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null, mode = q.mode || '24';
  const tm = makeTime(ctl, { label: q.label, mode, change: v => { if (q.place != null) pic.put(q.place, v); } }, ctx);
  return {
    pic,
    check() {
      const [H, M] = tm.raw(), v = tm.value();
      if (isNaN(H) || isNaN(M)) { tm.mark('bad'); return TWO; }
      if (v === q.ans) return true;
      tm.mark('bad');
      const own = q.raw && q.raw(H, M);
      if (own) return own;
      return M > 59 ? M60 : isNaN(v) ? RANGE(mode) : mode === '12' && Math.abs(v - q.ans) === 720 ? AMPM : (q.fb && q.fb[v]) || q.hint;
    },
    win: () => q.win,
    won() { tm.mark('good'); tm.lock(); if (q.done) q.done(pic); },
    solve() { const H = Math.floor(q.ans / 60), M = q.ans % 60; if (mode === '12') tm.set(H % 12 || 12, M, H >= 12); else tm.set(H, M); }
  };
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

// the lessons the questions come from
const TD = 'time-and-duration', TZ = 'time-zones';

// the places (offsets in minutes: the fixed facts of the time-zones lesson)
const at = (H, M) => H * 60 + M;
const PL = (name, off, more) => Object.assign({ name, off }, more);
const PERTH = 480, ADEL = 570, TOKYO = 540, SYD = 600, LON = 0, TOR = -300;
// a strip with every clock showing its time; said is its description then, where the strip has one
const shown = o => Object.assign({}, o, { say: o.said || o.say, places: o.places.map(p => Object.assign({}, p, { hide: false })) });

// the pictures, each drawn to scale from its numbers (times in minutes after midnight)
// 1: a bushwalk from 13:40 to 17:05
const WALK = jumps => ({ lo: 13, hi: 18, h24: true, start: at(13, 40), end: at(17, 5), jumps: jumps ? [{ min: 20 }, { min: 180 }, { min: 5 }] : [], total: !!jumps,
  say: 'A time line from 13:00 to 18:00 with a mark at every hour. The walk starts at 13:40 and finishes at 17:05' + (jumps ? '. Three jumps join them: 20 minutes to 14:00, 3 hours to 17:00 and 5 minutes to 17:05' : '') });
// 2: Adelaide and Perth
const Z2 = { lo: 7, hi: 11, h24: true, places: [PL('Perth', PERTH, { hide: true }), PL('Adelaide', ADEL)], from: 1, time: at(16, 20),
  say: 'A line of UTC offsets from +7 to +11. Perth is at +8 and Adelaide at +9:30. The clock in Adelaide shows 16:20 and the clock in Perth shows a question mark',
  said: 'A line of UTC offsets from +7 to +11. Perth is at +8 and Adelaide at +9:30. The clock in Adelaide shows 16:20 and the clock in Perth shows 14:50' };
// 3: the evening hours in 12-hour and 24-hour time
const EVENING = { lo: 18, hi: 22, bot: allHours(18, 22), say: 'Two scales joined mark for mark. The top one runs from 6 pm to 10 pm. The bottom one runs from 18:00 to 22:00, so 21:00 is under 9 pm' };
// 4: Sydney and London
const Z4 = { lo: 0, hi: 10, days: true, places: [PL('London', LON, { hide: true }), PL('Sydney', SYD)], from: 1, time: 3 * 1440 + at(7, 0),
  say: 'A line of UTC offsets from 0 to +10. London is at 0 and Sydney at +10. The clock in Sydney shows 7:00 am on Tuesday and the clock in London shows a question mark',
  said: 'A line of UTC offsets from 0 to +10. London is at 0 and Sydney at +10. The clock in Sydney shows 7:00 am on Tuesday and the clock in London shows 9:00 pm on Monday' };
// 5: a night bus that leaves at 21:40 and takes 3 hours 45 minutes
const BUS = { lo: 21, hi: 26, h24: true, start: at(21, 40), end: at(25, 25), jumps: [{ min: 20 }, { min: 120 }, { min: 85 }], total: true,
  say: 'A time line from 21:00 through midnight, 00:00, to 02:00. From 21:40 there are three jumps: 20 minutes to 22:00, 2 hours to 00:00 and 1 hour 25 minutes to 01:25' };
// 6: Perth to Sydney
const F6 = v => listPic([['Leaves Perth (UTC+8)', '10:50'], ['Lands in Sydney (UTC+10)', '17:05'], ['Flight time', v]]);
const T6 = { lo: 10, hi: 16, h24: true, start: at(10, 50), end: at(15, 5), jumps: [{ min: 10 }, { min: 240 }, { min: 5 }], total: true,
  say: 'A time line in Perth time from 10:00 to 16:00. From 10:50 there are three jumps: 10 minutes to 11:00, 4 hours to 15:00 and 5 minutes to 15:05' };
// 7: 2.75 hours
const H275 = cuts => hoursPic({ whole: 2, frac: 0.75, cuts: cuts ? 4 : 0, cap: cuts ? 'Each quarter of an hour is 15 minutes.' : '2.75 hours',
  say: 'Three boxes, each one hour wide. Two are filled and the third is three quarters filled' + (cuts ? ', shown as 3 of its 4 equal parts' : '') });
// 8: Toronto and Tokyo
const Z8 = { lo: -8, hi: 12, places: [PL('Toronto', TOR), PL('Tokyo', TOKYO)], say: 'A line of UTC offsets from −8 to +12. Toronto is at −5, to the left of zero, and Tokyo is at +9, to the right of it' };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Time',
  sub: 'There are 8 questions, mixed from the two lessons on time: 24-hour time, durations and time zones. Read what each one asks for. After two tries, the check shows the answer and moves on.'
},

/* 1: a duration across an hour */ {
  from: TD,
  prompt: 'A bushwalk starts at 13:40 and finishes at 17:05 on the same day. How long does the walk take?',
  why: () => whyBox(tlPic(WALK(true)), 21, [
    'Jump to the next hour first: 20 minutes to 14:00. Then 3 whole hours to 17:00, then 5 minutes to 17:05.',
    mx('20 min + 3 h + 5 min') + ' is 3 hours 25 minutes. Taking away as decimals, ' + mx('17.05 − 13.40 = 3.65') + ', treats an hour as 100 minutes.'
  ]),
  build: durCard({
    draw: stage => makePic(stage, tlPic(WALK(false))),
    label: 'The walk takes', ans: [3, 25],
    fb: (H, M) => H === 3 && M === 65 ? '3.65 comes from taking 13.40 away from 17.05 as decimals. A time is not a decimal: an hour has 60 minutes, not 100. Build the time in jumps along the line.'
      : H === 4 && M === 35 ? 'That takes the hours and the minutes away separately. 4 hours after 13:40 is already 17:40, after the walk has finished. Jump to 14:00 first.'
      : H === 4 && (M === 25 || M === 5) ? 'From 13 to 17 looks like 4 hours, but 4 hours after 13:40 is 17:40, after the walk has finished. Jump to 14:00 first, then count whole hours.'
      : H === 3 && M === 5 ? 'That leaves out the jump from 13:40 to 14:00.'
      : H === 3 && M === 20 ? 'That stops at 17:00. The walk finishes a few minutes after that.'
      : H === 3 && M === 45 ? 'That adds 40 minutes for the start. At 13:40 there are 40 minutes gone from the hour: how many are left before 14:00?' : '',
    hint: 'Jump from 13:40 to the next hour, 14:00. Then count the whole hours to 17:00, and add the minutes left.',
    win: 'From 13:40 it is 20 minutes to 14:00, then 3 hours to 17:00, then 5 minutes more: 3 hours 25 minutes.',
    done: pic => pic.update(tlPic(WALK(true)))
  })
},

/* 2: a time in another Australian city */ {
  from: TZ,
  prompt: 'It is 16:20 in Adelaide (UTC+9:30). What time is it in Perth (UTC+8)?',
  why: () => whyBox(zonePic(shown(Z2)), 21, [
    'The gap is the difference between the offsets: 9 hours 30 minutes less 8 hours is 1 hour 30 minutes. Perth has the smaller offset, so it is behind.',
    'Go back 1 hour from 16:20 to 15:20, then 30 minutes more. The first 20 minutes reach 15:00 and the other 10 reach 14:50.'
  ]),
  build: timeCard({
    draw: stage => makeZones(stage, Z2), place: 0, mode: '24', label: 'Perth time =', ans: at(14, 50),
    fb: { [at(17, 50)]: 'That moves the clock forward. Perth has the smaller offset, so it is behind Adelaide: its clock shows an earlier time.',
      [at(15, 20)]: 'That goes back 1 hour. The gap between UTC+9:30 and UTC+8 is more than 1 hour.',
      [at(15, 50)]: 'That goes back 30 minutes. The gap between UTC+9:30 and UTC+8 is more than that.',
      [at(14, 20)]: 'That goes back 2 hours. How far apart are UTC+9:30 and UTC+8?',
      [at(15, 10)]: 'Check the minutes. 30 minutes before 20 past the hour is in the hour before.',
      [at(8, 20)]: 'That goes back 8 hours, the whole of Perth’s offset. Both offsets are counted from UTC, so the gap between the cities is the difference between them.',
      [at(6, 50)]: '06:50 is the time at UTC, which is 9 hours 30 minutes behind Adelaide. Perth is ahead of UTC: the gap between the cities is the difference between the two offsets.' },
    hint: 'Perth has the smaller offset, so it is behind Adelaide. Find the difference between UTC+9:30 and UTC+8, then go back that far from 16:20.',
    win: 'Perth is 1 hour 30 minutes behind Adelaide. 1 hour before 16:20 is 15:20, and 30 minutes before that is 14:50.',
    done: pic => pic.reveal()
  })
},

/* 3: 12-hour time to 24-hour time */ {
  from: TD,
  prompt: 'A basketball game starts at 9:35&nbsp;pm. What is that in 24-hour time?',
  why: () => whyBox(dayPic(EVENING), 21, [
    '24-hour time keeps counting after 12:00 at midday: 6 pm is 18:00, 7 pm is 19:00, 8 pm is 20:00 and 9 pm is 21:00.',
    'So from 1 pm on, add 12 to the hour, ' + mx('9 + 12 = 21') + ', and keep the minutes: 21:35.'
  ]),
  build: timeCard({
    draw: stage => { stage.hidden = true; return null; }, mode: '24', label: '9:35 pm =', ans: at(21, 35),
    raw: (H, M) => H > 23 || M > 59 ? ''
      : M !== 35 ? 'Only the hour changes. The minutes past the hour are the same in 12-hour and 24-hour time.'
      : H === 9 ? '09:35 is in the morning. In the evening the hours have counted on past 12.'
      : H === 19 ? '19 is ' + mx('9 + 10') + '. The hours count on from 12:00 at midday, not from 10.'
      : H === 20 || H === 22 ? 'Close. Count on from 12:00 at midday: 1 pm is 13:00. Keep counting to 9 pm.' : '',
    hint: 'Midday is 12:00. Count the hours on from there: 1 pm is 13:00.',
    win: '9 pm is 9 hours after midday, and ' + mx('12 + 9 = 21') + ', so 9:35 pm is 21:35.'
  })
},

/* 4: the time and the day in another country */ {
  from: TZ,
  prompt: 'In standard time, Sydney is UTC+10 and London is UTC+0. It is 7:00&nbsp;am on Tuesday in Sydney. What are the time and the day in London?',
  why: () => whyBox(zonePic(shown(Z4)), 21, [
    'London has the smaller offset, so it is 10 hours behind Sydney: count back. 7 hours back from 7:00 am is midnight, the very start of Tuesday.',
    'The other 3 hours go back into Monday: 9:00 pm on Monday. When a clock goes back past midnight, the day goes back too.'
  ]),
  build: chosen({
    draw: stage => makeZones(stage, Z4),
    items: ['5:00 pm on Monday', '9:00 pm on Monday', '5:00 pm on Tuesday', '9:00 pm on Tuesday'], right: 1, cls: 'ct-two-c',
    fb: ['5:00 pm comes from moving the clock forward 10 hours. London has the smaller offset, so it is behind Sydney: count back from 7:00 am.', '',
      'That moves the clock forward 10 hours. London has the smaller offset, so it is behind Sydney: its clock shows an earlier time.',
      'Count back 10 hours from 7:00 am on Tuesday. After 7 hours you are at midnight, the very start of Tuesday. Where do the other 3 hours take you?'],
    win: 'London is 10 hours behind Sydney. Going back 7 hours reaches midnight at the start of Tuesday, and 3 more hours back is 9:00 pm on Monday.',
    done: pic => pic.reveal()
  })
},

/* 5: a finish time after midnight */ {
  from: TD,
  prompt: 'A night bus leaves at 21:40. The trip takes 3 hours 45 minutes. At what time does the bus arrive? Answer in 24-hour time.',
  why: () => whyBox(tlPic(BUS), 21, [
    'From 21:40, 20 minutes reach 22:00 and 2 hours reach midnight, which is 00:00. That leaves 1 hour 25 minutes of the trip, so the bus arrives at 01:25.',
    'Adding the parts separately gives 24 hours and ' + mx('40 + 45 = 85') + ' minutes. 85 minutes is 1 hour 25 minutes, and a new day starts at 24 hours, so that is 01:25 too.'
  ]),
  build: timeCard({
    draw: stage => { stage.hidden = true; return null; }, mode: '24', label: 'The bus arrives at', ans: at(1, 25),
    raw: (H, M) => H === 24 && M === 85 ? '24:85 is not a time: the minutes stop at 59 and the hours stop at 23. Regroup 60 of the 85 minutes into 1 more hour. What happens to the hours at midnight?'
      : H === 25 && M === 25 ? 'The minutes are right. But the hours in 24-hour time stop at 23: at midnight a new day starts, and the count of hours starts again.'
      : H === 24 && M === 25 ? 'The hours in 24-hour time stop at 23, and 40 and 45 make 85 minutes, which is more than an hour. Where did that extra hour go?' : '',
    fb: { [at(0, 25)]: 'The minutes are right: 40 and 45 make 85 minutes, which is more than an hour. Where did that extra hour go?',
      [at(2, 25)]: 'Check the hours: 3 hours after 21:40 is 00:40. Then add the 45 minutes.',
      [at(0, 40)]: '00:40 is 3 hours after the bus leaves. The trip takes 45 minutes more.',
      [at(22, 25)]: '22:25 is 45 minutes after the bus leaves. The trip takes 3 hours as well.',
      [at(13, 25)]: 'In 24-hour time, 13:25 is in the afternoon. The bus arrives after midnight, early in the morning.',
      [at(17, 55)]: 'That takes the trip time away from 21:40. The bus arrives after it leaves, so count on.' },
    hint: 'Jump from 21:40 to the next hour first. Then count on the rest of the 3 hours 45 minutes. Midnight is 00:00, and the hours start again from there.',
    win: 'From 21:40, 20 minutes reach 22:00 and 2 hours reach midnight. The other 1 hour 25 minutes make it 01:25.'
  })
},

/* 6: a flight between two time zones */ {
  from: TZ,
  prompt: 'A flight leaves Perth (UTC+8) at 10:50 and lands in Sydney (UTC+10) at 17:05 local time on the same day. What is the duration of the flight?',
  why: () => whyBox(tlPic(T6), 21, [
    'Sydney is 2 hours ahead of Perth, so 17:05 in Sydney is 15:05 on a Perth clock.',
    'From 10:50: 10 minutes to 11:00, 4 hours to 15:00 and 5 minutes to 15:05. That is 4 hours 15 minutes, 2 hours less than the two clock times suggest.'
  ]),
  build: durCard({
    draw: stage => makePic(stage, F6('?')),
    label: 'Flight time =', ans: [4, 15],
    fb: (H, M) => H === 6 && M === 15 ? '6 hours 15 minutes is the gap between the two clock times. But the two clocks are in different time zones. Put both times in the same zone first.'
      : H === 8 && M === 15 ? 'Sydney is ahead of Perth, so 17:05 in Sydney is an earlier time on a Perth clock, not a later one.'
      : H === 4 && M === 55 ? 'An hour has 60 minutes, so do not take the times away as decimals. From 10:50, jump to the next hour, then count on.'
      : H === 5 && M === 45 ? 'That takes the hours and the minutes away separately. From 10:50, jump to the next hour first, then count on.'
      : M === 55 && (H === 6 || H === 8) ? 'An hour has 60 minutes, so do not take the times away as decimals. Put both times in the same zone, then jump to the next hour and count on.'
      : M === 45 && (H === 7 || H === 9) ? 'That takes the hours and the minutes away separately. Put both times in the same zone, then jump from 10:50 to the next hour and count on.'
      : H === 2 && M === 0 ? '2 hours is the gap between the two time zones. Use it to put both times on the same clock, then find how long the flight takes.'
      : H === 5 && M === 15 ? 'Check the hours. Jump from 10:50 to 11:00 first, then count the whole hours from there.' : '',
    hint: 'Sydney is 2 hours ahead of Perth. Write the landing time as a Perth time, then find how long it is from 10:50.',
    win: '17:05 in Sydney is 15:05 in Perth. From 10:50 to 15:05 is 4 hours 15 minutes.',
    done: pic => pic.update(F6('4 h 15 min'))
  })
},

/* 7: a decimal number of hours */ {
  from: TD,
  prompt: 'A movie runs for 2.75 hours. How long is that in hours and minutes?',
  why: () => whyBox(H275(true), 12, [
    'The 2 is two whole hours. The .75 is three quarters of an hour, and ' + mx('0.75 × 60 = 45') + ' minutes.',
    '2 hours 75 minutes reads the .75 as 75 minutes. The point marks a fraction of an hour, not a number of minutes.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, H275(false)),
    items: ['2 hours 45 minutes', '2 hours 75 minutes', '275 minutes'], right: 0, cls: 'ct-three-c',
    fb: ['', 'The .75 means 75 hundredths of an hour, which is three quarters of an hour. Is three quarters of 60 minutes 75 minutes?',
      '275 minutes would be right if an hour had 100 minutes. An hour has 60 minutes, so 2.75 hours is 2 lots of 60 minutes and three quarters of 60 more.'],
    win: '0.75 of an hour is three quarters of 60 minutes, which is 45 minutes. So 2.75 hours is 2 hours 45 minutes.',
    done: pic => pic.update(H275(true))
  })
},

/* 8: offsets on both sides of zero */ {
  from: TZ,
  prompt: 'In standard time, Tokyo is UTC+9 and Toronto is UTC−5. How many hours apart are their clocks?',
  why: () => whyBox(zonePic(Z8), 21, [
    'Toronto is 5 hours behind UTC and Tokyo is 9 hours ahead of it, so they are on opposite sides of zero.',
    'The gap is ' + mx('9 − (−5) = 14') + ' hours. Tokyo has the larger offset, so Tokyo is 14 hours ahead of Toronto.'
  ]),
  build: typed({
    draw: stage => makeZones(stage, Z8),
    label: 'Gap =', post: 'hours', ans: 14,
    fb: v => v === 4 ? '4 is ' + mx('9 − 5') + '. But Toronto is 5 hours behind UTC, on the other side of zero from Tokyo. Count along the line from −5 up to +9.'
      : v === 9 ? '9 hours is the gap from UTC to Tokyo. Toronto is further away, on the other side of zero.'
      : v === 5 ? '5 hours is the gap from Toronto to UTC. Tokyo is further away, on the other side of zero.'
      : v === 45 ? 'Multiplying the offsets does not give the gap. Count the hours along the line from −5 up to +9.' : '',
    hint: 'On the line, count the hours from −5 up to 0, and then from 0 up to +9.',
    win: 'From −5 up to 0 is 5 hours and from 0 up to +9 is 9 hours: ' + mx('5 + 9 = 14') + ' hours.'
  })
}
];

const SECTIONS = [[0, 'Level Check']];
