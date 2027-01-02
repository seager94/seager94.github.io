// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['24-hour time', 'duration'];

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
const durWords = m => (m >= 60 ? plural(Math.floor(m / 60), 'hour') : '') + (m >= 60 && m % 60 ? ' ' : '') + (m % 60 || m < 60 ? plural(m % 60, 'minute') : '');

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="td-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="td-dur">' +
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
const whyBox = (pic, width, lines) => '<div class="td-wy"><div class="td-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="td-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- the time line (new in this lesson) ---------- */
// A line of time with a mark at every hour, drawn to scale. The start and the finish are yellow dots, each with its
// time on a flag above it. A duration is built along the line in jumps: an arc from one time to a later one, with
// its length written above it. The jumps are written as a sum under the line.
// o: { lo, hi: the hours at the two ends of the line (hi is more than 24 on a line that runs through midnight:
//              22 and 31 for 22:00 to 07:00 the next day),
//      h24: true to write times in 24-hour time (16:10), otherwise in 12-hour time (4:10 pm),
//      start, end: the start and the finish, in minutes after midnight (end can be left out),
//      jumps: [{ min: the length of the jump in minutes, blue: true for a jump still to find or the student's own
//                (yellow otherwise), lab: what to write above it in place of its length ('?', or '' for nothing) }]:
//              the jumps already on the line, each starting where the one before it ends, the first at the start,
//      build: true to give the student buttons that add jumps,
//      total: true to write the total at the end of the sum,
//      say: the description }
// tlSvg(o, jumps, head) is the picture (head: where the student's jumps have reached) and tlPic(o) a still line for
// a card, a bridge or a Why? panel.
// makeTimeLine(host, o, ctx) puts the line on a card. With build on (or after build() is called) it has buttons for
// + 1 hour, + 10 min and + 5 min, and Undo. Each press is a jump from where the last one landed; presses of the
// same kind that follow one another join into one jump, so 10 min, 10 min, 1 hour, 1 hour, 5 min is drawn as
// 20 min + 2 h + 5 min. A jump that would pass the finish is refused. The total is not shown while the student is
// building. head() is the time the jumps have reached, at() that time in words, reached() whether it is the
// finish, count() the number of presses; set([60, 60, 5]) puts presses on the line; update(more) changes o and
// redraws; lock(total) ends the building and, with total true, writes the total at the end of the sum.
const TL = { W: 350, H: 128, L: 24, R: 326, ay: 96 };
const tlW = s => s.length * 7.6 + 2;   // the width of a label on the line, near enough to keep labels apart
function tlSvg(o, jumps, head) {
  const g = TL, span = (o.hi - o.lo) * 60, X = t => g.L + (t - o.lo * 60) / span * (g.R - g.L), ph = (g.R - g.L) / (o.hi - o.lo);
  const fmt = t => o.h24 ? t24(t) : t12(t), step = ph >= 50 ? 1 : ph >= 25 ? 2 : 3;
  let s = '<line class="td-ax" x1="' + g.L + '" y1="' + g.ay + '" x2="' + g.R + '" y2="' + g.ay + '"/>';
  for (let H = o.lo; H <= o.hi; H++) {
    const x = n1(X(H * 60));
    s += '<line class="td-tk" x1="' + x + '" y1="' + (g.ay - 6) + '" x2="' + x + '" y2="' + (g.ay + 6) + '"/>';
    if ((H - o.lo) % step === 0) s += '<text class="td-hl" x="' + x + '" y="' + (g.ay + 24) + '" text-anchor="middle">' + (o.h24 ? pad(H % 24) + ':00' : hr12(H)) + '</text>';
  }
  const xs = X(o.start), xe = o.end == null ? null : X(o.end);
  const flag = t => {
    const x = X(t), txt = fmt(t), w = tlW(txt) + 4, cx = Math.max(w / 2 + 1, Math.min(g.W - w / 2 - 1, x));
    return '<line class="td-pole" x1="' + n1(x) + '" y1="22" x2="' + n1(x) + '" y2="' + g.ay + '"/><text class="td-flag" x="' + n1(cx) + '" y="15" text-anchor="middle">' + txt + '</text>';
  };
  s += flag(o.start) + (xe == null ? '' : flag(o.end));
  // the jumps: an arc with an arrowhead, and its label in the first of two rows where it fits
  const rowEnd = [-99, -99];
  let t = o.start;
  jumps.forEach((j, k) => {
    const xa = X(t), xb = X(t + j.min), w = xb - xa, hg = Math.min(32, 12 + w * 0.3), xm = (xa + xb) / 2, cls = j.blue ? ' q' : '';
    s += '<path class="td-j' + cls + '" d="M' + n1(xa) + ' ' + g.ay + ' Q' + n1(xm) + ' ' + n1(g.ay - 2 * hg) + ' ' + n1(xb) + ' ' + g.ay + '"/>';
    const ux = xb - xm, uy = 2 * hg, ul = Math.hypot(ux, uy), ax = ux / ul, ay = uy / ul, bx = xb - ax * 8, by = g.ay - ay * 8;
    s += '<path class="td-ah' + cls + '" d="M' + n1(xb) + ' ' + g.ay + ' L' + n1(bx - ay * 4) + ' ' + n1(by + ax * 4) + ' L' + n1(bx + ay * 4) + ' ' + n1(by - ax * 4) + 'Z"/>';
    const lab = j.lab != null ? j.lab : dur(j.min);
    // a short jump in the middle of the line has no room for a label above it: the sum under the line still lists it
    if (lab && (w >= 12 || k === 0 || t + j.min === o.end)) {
      const lw = tlW(lab);
      let x0 = xm - lw / 2;
      if (x0 < xs + 5) x0 = xs + 5;
      if (xe != null && x0 + lw > xe - 5 && xe - 5 - lw >= xs + 5) x0 = xe - 5 - lw;
      x0 = Math.max(2, Math.min(g.W - 2 - lw, x0));
      const r = rowEnd[0] + 6 <= x0 ? 0 : rowEnd[1] + 6 <= x0 ? 1 : -1;
      if (r >= 0) { rowEnd[r] = x0 + lw; s += '<text class="td-jl' + cls + '" x="' + n1(x0 + lw / 2) + '" y="' + (r ? 38 : 56) + '" text-anchor="middle">' + lab + '</text>'; }
    }
    t += j.min;
  });
  s += '<circle class="td-dot" cx="' + n1(xs) + '" cy="' + g.ay + '" r="5.5"/>' + (xe == null ? '' : '<circle class="td-dot" cx="' + n1(xe) + '" cy="' + g.ay + '" r="5.5"/>');
  if (head != null && head !== o.start && head !== o.end) s += '<circle class="td-dot q" cx="' + n1(X(head)) + '" cy="' + g.ay + '" r="6.5"/>';
  return '<svg class="td-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A time line') + '">' + s + '</svg>';
}
// two or more jumps as a sum: 20 min + 2 h + 25 min, with the total at the end if total is true
const tlSum = (jumps, total) => jumps.length < 2 ? '' : jumps.map(j => j.lab === '?' ? '<b class="td-q">?</b>' : dur(j.min)).join(' + ') + (total ? ' = <b>' + dur(jumps.reduce((a, j) => a + j.min, 0)) + '</b>' : '');
const tlPic = o => '<div class="td-tl">' + tlSvg(o, o.jumps || []) + '<p class="td-sum">' + tlSum(o.jumps || [], o.total) + '</p></div>';
function makeTimeLine(host, o, ctx) {
  o = Object.assign({ jumps: [], build: false, total: false }, o);
  const box = h('<div class="td-tl"><div class="td-hold"></div><p class="td-sum"></p><div class="td-jbs" role="group" aria-label="Add a jump" hidden>' +
    '<button type="button" class="td-jb" data-v="60">+ 1 hour</button><button type="button" class="td-jb" data-v="10">+ 10 min</button><button type="button" class="td-jb" data-v="5">+ 5 min</button>' +
    '<button type="button" class="td-jb undo" data-v="0">Undo</button></div><p class="td-read" aria-live="polite" hidden></p></div>');
  const hold = $('.td-hold', box), sum = $('.td-sum', box), bar = $('.td-jbs', box), read = $('.td-read', box);
  const fmt = t => o.h24 ? t24(t) : t12(t);
  let presses = [], building = false, locked = false, note = '';
  const base = () => o.start + o.jumps.reduce((a, j) => a + j.min, 0);
  const head = () => base() + presses.reduce((a, v) => a + v, 0);
  // presses of the same kind that follow one another are one jump
  const own = () => {
    const out = [];
    presses.forEach(v => { const k = v >= 60 ? 'h' : 'm', last = out[out.length - 1]; if (last && last.k === k) last.min += v; else out.push({ min: v, blue: true, k }); });
    return out;
  };
  function paint() {
    const all = o.jumps.concat(own());
    hold.innerHTML = tlSvg(o, all, building ? head() : null);
    sum.innerHTML = tlSum(all, o.total);
    bar.hidden = read.hidden = !building || locked;
    $('.undo', bar).disabled = !presses.length;
    read.innerHTML = note || (!presses.length ? 'Add jumps from <b>' + fmt(base()) + '</b> until you reach <b>' + fmt(o.end) + '</b>.'
      : 'Your jumps reach <b>' + fmt(head()) + '</b>.' + (head() === o.end ? ' That is the finish. Now add the jumps.' : ''));
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('.td-jb');
    if (!b || locked) return;
    const v = +b.dataset.v;
    note = '';
    if (!v) presses.pop();
    else if (head() + v > o.end) note = 'A jump of ' + durWords(v) + ' from <b>' + fmt(head()) + '</b> would pass <b>' + fmt(o.end) + '</b>.';
    else presses.push(v);
    paint();
  });
  if (o.build) building = true;
  paint();
  host.append(box);
  return {
    head, count: () => presses.length,
    at: () => fmt(head()),
    reached: () => head() === o.end,
    build() { building = true; paint(); },
    set(list) { presses = list.slice(); note = ''; paint(); },
    update(more) { Object.assign(o, more); paint(); },
    lock(total) { locked = true; if (total) o.total = true; paint(); }
  };
}

/* ---------- the time entry (new in this lesson) ---------- */
// A time in two boxes, hours and minutes, with a plus and a minus button above and below each box. The student can
// type in a box or press the buttons. The hours and the minutes are separate, as on an alarm clock: the minutes go
// round from 55 to 00 without changing the hour, so the entry never does the regrouping for the student.
// o: { label: text before the boxes,
//      mode: '24' for a 24-hour entry (hours 00 to 23) or '12' for a 12-hour entry (hours 1 to 12 and an am/pm button),
//      h, m: the time in the boxes at the start (leave out for empty boxes), pm: true to start at pm in a 12-hour entry,
//      step: the minutes for one press (5),
//      other: true to write the same time in the other form under the boxes (12-hour under a 24-hour entry, 24-hour
//             under a 12-hour one); leave it out to hide that form }
// raw() is [hours, minutes] as typed (null for an empty box, NaN for anything but digits); value() is the time in
// minutes after midnight, or NaN if the boxes do not hold a time; set(h, m, pm) fills the boxes; mark(c); lock().
function makeTime(host, o, ctx) {
  o = Object.assign({ mode: '24', step: 5, other: false, label: '' }, o);
  const is12 = o.mode === '12';
  const col = (k, name) => '<span class="td-tcol"><button type="button" class="td-pm" data-k="' + k + '" data-d="1" aria-label="' + name + ' up">+</button>' +
    '<input id="' + (k === 'h' ? 'ans' : 'ans2') + '" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="2" aria-label="' + name + '">' +
    '<button type="button" class="td-pm" data-k="' + k + '" data-d="-1" aria-label="' + name + ' down">−</button></span>';
  const row = h('<div class="answer td-time">' + (o.label ? '<label for="ans">' + o.label + '</label>' : '') + '<span class="td-tbox">' + col('h', 'Hours') + '<span class="td-colon m" aria-hidden="true">:</span>' + col('m', 'Minutes') +
    (is12 ? '<button type="button" class="td-ap" aria-label="am or pm">am</button>' : '') + '</span>' + (o.other ? '<p class="td-other" aria-live="polite"></p>' : '') + '</div>');
  const hI = $('#ans', row), mI = $('#ans2', row), ap = $('.td-ap', row), out = $('.td-other', row);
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
  }
  row.addEventListener('click', e => {
    if (locked) return;
    const b = e.target.closest('.td-pm');
    if (b) {
      const isH = b.dataset.k === 'h', inp = isH ? hI : mI, d = +b.dataset.d, v = readInt(inp.value);
      if (isH) { const lo = is12 ? 1 : 0, n = is12 ? 12 : 24, first = is12 ? 12 : 0; inp.value = v === null || isNaN(v) ? (is12 ? first : pad(first)) : (is12 ? String : pad)(((v - lo + d) % n + n) % n + lo); }
      else inp.value = v === null || isNaN(v) ? '00' : pad(((Math.round(v / o.step) * o.step + d * o.step) % 60 + 60) % 60);
      paint();
    } else if (e.target.closest('.td-ap')) { pm = !pm; paint(); }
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
  const box = h('<div class="td-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// The same hours in 12-hour time (along the top) and 24-hour time (along the bottom), joined mark for mark.
// o: { lo, hi: the first and last hour (more than 24 for hours after midnight), bot: { hour: label } for the bottom
//      scale, where '?' is a time to find (blue) and a missing hour has no label, say }
const DAY = { W: 350, H: 102, L: 100, R: 322, y1: 34, y2: 70 };
function daySvg(o) {
  const g = DAY, X = H => g.L + (H - o.lo) / (o.hi - o.lo) * (g.R - g.L);
  const ln = (cls, xa, ya, xb, yb) => '<line class="' + cls + '" x1="' + n1(xa) + '" y1="' + ya + '" x2="' + n1(xb) + '" y2="' + yb + '"/>';
  let s = ln('td-ax', g.L, g.y1, g.R, g.y1) + ln('td-ax', g.L, g.y2, g.R, g.y2) +
    '<text class="td-u" x="' + (g.L - 30) + '" y="' + (g.y1 + 5) + '" text-anchor="end">12-hour</text><text class="td-u" x="' + (g.L - 30) + '" y="' + (g.y2 + 5) + '" text-anchor="end">24-hour</text>';
  for (let H = o.lo; H <= o.hi; H++) {
    const x = X(H), bot = o.bot[H] || '';
    s += ln('td-tie', x, g.y1, x, g.y2) + ln('td-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('td-tk', x, g.y2 - 6, x, g.y2 + 6) +
      '<text class="td-hl" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + hr12(H) + '</text>';
    if (bot) s += '<text class="td-hl' + (bot === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y2 + 24) + '" text-anchor="middle">' + bot + '</text>';
  }
  return '<svg class="td-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + o.say + '">' + s + '</svg>';
}
const dayPic = o => '<div class="td-day">' + daySvg(o) + '</div>';
const allHours = (lo, hi) => { const b = {}; for (let H = lo; H <= hi; H++) b[H] = pad(H % 24) + ':00'; return b; };
// A number of hours as a row of boxes, one for each hour, drawn to scale. The last box is part of an hour.
// o: { whole: the whole hours, frac: the part of the last hour that is filled, cuts: the number of equal parts the
//      last hour is cut into (0 for none), cap: a caption, say }
function hoursPic(o) {
  const n = o.whole + 1, cw = Math.min(46, 308 / n), ch = 38, W = n * cw + 4;
  let s = '';
  for (let i = 0; i < o.whole; i++) s += '<rect class="td-hr on" x="' + n1(2 + i * cw) + '" y="2" width="' + n1(cw) + '" height="' + ch + '"/><text class="td-hl" x="' + n1(2 + (i + 0.5) * cw) + '" y="' + (ch / 2 + 8) + '" text-anchor="middle">1 h</text>';
  const x0 = 2 + o.whole * cw;
  s += '<rect class="td-hr on" x="' + n1(x0) + '" y="2" width="' + n1(cw * o.frac) + '" height="' + ch + '"/><rect class="td-hr" x="' + n1(x0) + '" y="2" width="' + n1(cw) + '" height="' + ch + '"/>';
  for (let k = 1; k < (o.cuts || 0); k++) s += '<line class="td-cut" x1="' + n1(x0 + k * cw / o.cuts) + '" y1="2" x2="' + n1(x0 + k * cw / o.cuts) + '" y2="' + (ch + 2) + '"/>';
  return '<div class="td-col"><svg class="td-svg" style="max-width:' + (W / 16).toFixed(2) + 'rem" viewBox="0 0 ' + n1(W) + ' ' + (ch + 4) + '" role="img" aria-label="' + o.say + '">' + s + '</svg>' + (o.cap ? '<p class="td-note">' + o.cap + '</p>' : '') + '</div>';
}
// The parts of a trip as a strip of time: each part is as wide as its time, with the time written under it.
function legsPic(mins, say) {
  const W = 350, tot = mins.reduce((a, b) => a + b, 0), sc = (W - 4 - 6 * (mins.length - 1)) / tot;
  let s = '', x = 2;
  mins.forEach(m => { const w = m * sc; s += '<rect class="td-hr on" x="' + n1(x) + '" y="2" width="' + n1(w) + '" height="26" rx="4"/><text class="td-hl" x="' + n1(x + w / 2) + '" y="50" text-anchor="middle">' + dur(m) + '</text>'; x += w + 6; });
  return '<div class="td-tl"><svg class="td-svg" viewBox="0 0 ' + W + ' 58" role="img" aria-label="' + say + '">' + s + '</svg></div>';
}
// A table with a heading over each column: head is the headings and rows the rows.
const gridPic = (head, rows) => '<div class="td-tb"><table class="td-tbl"><tr>' + head.map(t => '<th>' + t + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';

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
// A card answered with a duration in two boxes, or part 2 of a two-part card (the picture stays).
// q: { draw(stage), begin(pic): runs when the card opens, label, ans: [hours, minutes], fb(h, m, pic): feedback
//      for one wrong answer, hint(pic): feedback for any other, win, done(pic), show(pic): puts the picture in its
//      answered state for Show me, recap }
const durCard = q => (stage, ctl, ctx, p1) => {
  const pic = p1 ? p1.pic : q.draw ? q.draw(stage) : null;
  if (q.begin) q.begin(pic);
  const ans = makeDur(ctl, q.label, ctx), want = q.ans[0] * 60 + q.ans[1];
  return Object.assign({
    pic,
    check() {
      const [H, M] = ans.vals();
      if (isNaN(H) || isNaN(M)) { ans.mark('bad'); return TWO; }
      if (H === q.ans[0] && M === q.ans[1]) return true;
      ans.mark('bad');
      const own = q.fb && q.fb(H, M, pic);
      if (own) return own;
      if (M >= 60 && H * 60 + M === want) return 'That is the right amount of time, but the minutes part of a duration is a number under 60. Regroup: every 60 minutes makes 1 more hour.';
      if (M >= 60) return 'The minutes part of a duration is a number under 60. ' + q.hint(pic);
      return q.hint(pic);
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { if (q.show) q.show(pic); ans.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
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
// what to say about a line the student is building, when the typed answer fits no planned mistake
const lineHint = (pic, end) => pic.reached() ? 'Your jumps reach ' + end + '. Add them up: the whole hours first, then the minutes.'
  : pic.count() ? 'Your jumps reach ' + pic.at() + ', not ' + end + ' yet. Keep jumping, then add all the jumps.'
  : 'Use the buttons to jump along the line until you reach ' + end + ', then add all the jumps.';

// the pictures, each drawn to scale from its numbers (times in minutes after midnight)
const at = (H, M) => H * 60 + M;
// 1: a bus from 7:45 am to 10:20 am
const BUS = (jumps) => ({ lo: 7, hi: 11, start: at(7, 45), end: at(10, 20), jumps: jumps ? [{ min: 15 }, { min: 120 }, { min: 20 }] : [], total: !!jumps,
  say: 'A time line from 7 am to 11 am with a mark at every hour. The bus leaves at 7:45 am and arrives at 10:20 am' + (jumps ? '. Three jumps join them: 15 minutes to 8 am, 2 hours to 10 am and 20 minutes to 10:20 am' : '') });
// 2: a ferry from 1:40 pm to 4:25 pm
const FERRY = { lo: 13, hi: 17, start: at(13, 40), end: at(16, 25),
  say: 'A time line from 1 pm to 5 pm with a mark at every hour. The ferry leaves at 1:40 pm and arrives at 4:25 pm. Jumps are drawn from the start towards the finish' };
// 3 to 6 and the first bridge: hours in 12-hour and 24-hour time
const PM4 = full => ({ lo: 12, hi: 16, bot: full ? allHours(12, 16) : { 12: '12:00', 16: '?' },
  say: 'Two scales joined mark for mark. The top one runs from 12 pm to 4 pm in 12-hour time. The bottom one is in 24-hour time: 12:00 is under 12 pm and ' + (full ? '13:00, 14:00, 15:00 and 16:00 follow' : 'a question mark is under 4 pm') });
const MIDDAY = { lo: 10, hi: 14, bot: allHours(10, 14), say: 'Two scales joined mark for mark. The top one runs from 10 am to 2 pm. The bottom one runs from 10:00 to 14:00: 12:00 is under 12 pm, 13:00 under 1 pm and 14:00 under 2 pm' };
const EVENING = { lo: 17, hi: 20, bot: allHours(17, 20), say: 'Two scales joined mark for mark. The top one runs from 5 pm to 8 pm. The bottom one runs from 17:00 to 20:00, so 19:00 is under 7 pm' };
const MIDNIGHT = { lo: 22, hi: 25, bot: allHours(22, 25), say: 'Two scales joined mark for mark. The top one runs 10 pm, 11 pm, 12 am, 1 am. The bottom one runs 22:00, 23:00, 00:00, 01:00, so 00:00 is under 12 am' };
// 7 and the second bridge: an excursion from 09:50 to 14:15
const TRIP = { lo: 9, hi: 15, h24: true, start: at(9, 50), end: at(14, 15),
  say: 'A time line from 09:00 to 15:00 with a mark at every hour. The excursion leaves at 09:50 and gets back at 14:15' };
const TRIP_DONE = Object.assign({}, TRIP, { jumps: [{ min: 10 }, { min: 240 }, { min: 15 }], total: true, say: TRIP.say + '. Three jumps join them: 10 minutes to 10:00, 4 hours to 14:00 and 15 minutes to 14:15' });
// 8: a night shift from 22:15 to 06:10 the next morning
const SHIFT = { lo: 22, hi: 31, h24: true, start: at(22, 15), end: at(30, 10),
  say: 'A time line from 22:00 through midnight, 00:00, to 07:00 the next morning, with a mark at every hour. The shift starts at 22:15 and finishes at 06:10' };
// 10: a film from 14:35 that runs for 2 hours 50 minutes
const FILM = { lo: 14, hi: 18, h24: true, start: at(14, 35), end: at(17, 25), jumps: [{ min: 25 }, { min: 120 }, { min: 25 }],
  say: 'A time line from 14:00 to 18:00. From 14:35 there are three jumps: 25 minutes to 15:00, 2 hours to 17:00 and 25 minutes to 17:25' };
// 11: 1.5 hours, and 13: 6 hours 45 minutes
const HALF = cuts => hoursPic({ whole: 1, frac: 0.5, cuts: cuts ? 2 : 0, cap: cuts ? '1 hour is 60 minutes. Half an hour is 30 minutes.' : '1.5 hours',
  say: 'Two boxes, each one hour wide. The first is filled and the second is half filled' });
const SIX45 = cuts => hoursPic({ whole: 6, frac: 0.75, cuts: cuts ? 4 : 0, cap: cuts ? 'Each quarter of an hour is 15 minutes.' : '6 hours 45 minutes',
  say: 'Seven boxes, each one hour wide. Six are filled and the seventh is three quarters filled' + (cuts ? ', shown as 3 of its 4 equal parts' : '') });
// 12: four made-up trains, each taking 47 minutes
const TRAINS = gridPic(['Train', 'Departs', 'Arrives'], [['A', '15:50', '16:37'], ['B', '16:20', '17:07'], ['C', '16:35', '17:22'], ['D', '16:50', '17:37']]);
// 14: three legs of a drive
const LEGS = legsPic([100, 155, 110], 'A strip of time in three parts, each as wide as its time: 1 hour 40 minutes, 2 hours 35 minutes and 1 hour 50 minutes');
// 15: 9:45 am to 11:20 am
const CLAIM = { lo: 9, hi: 12, start: at(9, 45), end: at(11, 20), jumps: [{ min: 15 }, { min: 60 }, { min: 20 }], total: true,
  say: 'A time line from 9 am to 12 pm. From 9:45 am there are three jumps: 15 minutes to 10 am, 1 hour to 11 am and 20 minutes to 11:20 am' };

const cards = [

/* 1 */ {
  prompt: 'A bus leaves at 7:45 am and arrives at 10:20 am. How long is the trip?',
  sub: 'You need this every time you read a timetable or work out how long a shift is.',
  why: () => whyBox(tlPic(BUS(true)), 21, [
    'Jump to the next hour first: 15 minutes to 8:00 am. Then 2 whole hours to 10:00 am, then 20 minutes to 10:20 am.',
    mx('15 min + 2 h + 20 min') + ' is 2 hours 35 minutes. Taking away as decimals, ' + mx('10.20 − 7.45 = 2.75') + ', treats an hour as 100 minutes.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, tlPic(BUS(false))),
    items: ['2 hours 35 minutes', '2 hours 75 minutes', '3 hours 35 minutes'], right: 0, cls: 'td-three-c',
    fb: ['', '2.75 comes from taking 7.45 away from 10.20 as decimals. A time is not a decimal: an hour has 60 minutes, not 100. Can the minutes part of a trip be 75?',
      'From 7 to 10 is 3 hours, but the bus left at 7:45, not at 7:00. Three whole hours after 7:45 am is 10:45 am.'],
    win: 'From 7:45 am it is 15 minutes to 8:00 am, then 2 hours to 10:00 am, then 20 minutes more: 2 hours 35 minutes.',
    done: pic => pic.update(tlPic(BUS(true)))
  })
},

/* 2 */ {
  prompt: 'A ferry leaves at 1:40 pm and arrives at 4:25 pm. Start with the first jump. How many minutes is it from 1:40 pm to 2:00 pm?',
  why: () => whyBox(tlPic(Object.assign({}, FERRY, { jumps: [{ min: 20 }] })), 21, [
    'An hour has 60 minutes. At 1:40 pm, 40 of them have gone, so ' + mx('60 − 40 = 20') + ' minutes are left before 2:00 pm.',
    'Jumping to the next hour first makes the rest easier: from 2:00 pm you can count in whole hours.'
  ]),
  build: typed({
    draw: stage => makeTimeLine(stage, Object.assign({}, FERRY, { jumps: [{ min: 20, blue: true, lab: '?' }] })),
    label: 'First jump =', post: 'minutes', ans: 20,
    fb: v => v === 40 ? '40 is the number of minutes past 1 o’clock. The jump starts there and goes up to 2:00 pm, and an hour has 60 minutes.'
      : v === 60 ? '60 minutes is a whole hour, from 1:00 pm to 2:00 pm. The ferry leaves at 1:40 pm.'
      : v === 25 ? '25 minutes is the last part of the trip, from 4:00 pm to 4:25 pm. This jump goes from 1:40 pm to 2:00 pm.' : '',
    hint: 'An hour has 60 minutes, and 40 of them have gone by 1:40 pm. How many are left before 2:00 pm?',
    win: mx('60 − 40 = 20') + ', so it is 20 minutes from 1:40 pm to 2:00 pm.',
    done: pic => pic.update({ jumps: [{ min: 20 }] }),
    recap: 'From 1:40 pm it is 20 minutes to 2:00 pm.'
  }),
  then: {
    prompt: 'Now add jumps until you reach 4:25 pm. What is the duration of the whole trip?',
    why: () => whyBox(tlPic(Object.assign({}, FERRY, { jumps: [{ min: 20 }, { min: 120 }, { min: 25 }], total: true })), 21, [
      'Three jumps: 20 minutes to 2:00 pm, 2 hours to 4:00 pm and 25 minutes to 4:25 pm.',
      mx('20 min + 25 min = 45 min') + ', so the trip takes 2 hours 45 minutes. Taking away as decimals, ' + mx('4.25 − 1.40 = 2.85') + ', is wrong because an hour has 60 minutes, not 100.'
    ]),
    build: durCard({
      begin: pic => pic.build(),
      label: 'Whole trip =', ans: [2, 45],
      fb: (H, M) => H === 2 && M === 85 ? '2.85 comes from taking 1.40 away from 4.25 as decimals. An hour has 60 minutes, not 100. Add the jumps on the line.'
        : H === 3 && M === 45 ? 'From 1 to 4 looks like 3 hours, but the first 20 minutes only take you to 2:00 pm. Count the whole hours from 2:00 pm.'
        : H === 3 && M === 25 ? '3 hours after 1:40 pm is 4:40 pm, which is after the ferry arrives. Count the whole hours from 2:00 pm, where the first jump lands.'
        : H === 3 && M === 15 ? 'That takes the hours and the minutes away separately. 3 hours after 1:40 pm is already 4:40 pm, after the ferry arrives. Use the jumps on the line.'
        : H === 2 && M === 25 ? 'That leaves out the first jump, the 20 minutes from 1:40 pm to 2:00 pm.' : '',
      hint: pic => lineHint(pic, '4:25 pm'),
      win: mx('20 min + 2 h + 25 min') + ' is 2 hours 45 minutes.',
      show: pic => pic.set([60, 60, 10, 10, 5]),
      done: pic => { if (!pic.reached()) pic.set([60, 60, 10, 10, 5]); pic.lock(true); }
    })
  }
},

/* 3 */ {
  prompt: 'Football training starts at 4:10 pm. What is that in 24-hour time?',
  why: () => whyBox(dayPic(PM4(true)), 21, [
    '24-hour time keeps counting after 12:00 at midday: 1 pm is 13:00, 2 pm is 14:00, 3 pm is 15:00 and 4 pm is 16:00.',
    'So from 1 pm on, add 12 to the hour, ' + mx('4 + 12 = 16') + ', and keep the minutes: 16:10.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, dayPic(PM4(false)));
    const tm = makeTime(ctl, { label: '4:10 pm =' }, ctx);
    return {
      check() {
        const [H, M] = tm.raw();
        if (isNaN(H) || isNaN(M)) { tm.mark('bad'); return TWO; }
        if (H === 16 && M === 10) return true;
        tm.mark('bad');
        return H > 23 || M > 59 ? 'A 24-hour time has hours from 00 to 23 and minutes from 00 to 59.'
          : M !== 10 ? 'Only the hour changes. The minutes past the hour are the same in 12-hour and 24-hour time.'
          : H === 4 ? '04:10 is ten past four in the morning. In the afternoon the hours have counted on past 12.'
          : H === 14 ? '14 is ' + mx('4 + 10') + '. The hours count on from 12:00 at midday, not from 10.'
          : H === 15 || H === 17 ? 'Close. Count on from 12:00 at midday: 1 pm is 13:00. Keep counting to 4 pm.'
          : 'Midday is 12:00. Count the hours on from there: 1 pm is 13:00.';
      },
      win: () => '4 pm is 4 hours after midday, and ' + mx('12 + 4 = 16') + ', so 4:10 pm is 16:10.',
      won() { tm.mark('good'); tm.lock(); pic.update(dayPic(PM4(true))); },
      solve() { tm.set(16, 10); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>24-hour time</b> counts on past midday: from 1 pm, <b>add 12</b> to the hour.',
  sub: '00:00 is midnight and 12:00 is midday. There is no am or pm, so 16:10 can only mean ten past four in the afternoon.',
  show(stage) { stage.append(h(dayPic(MIDDAY))); }
},

/* 5 */ {
  prompt: 'A concert starts at 19:25. What is that in 12-hour time?',
  why: () => whyBox(dayPic(EVENING), 21, [
    '19:25 is after 12:00, so it is a pm time. Take 12 away from the hour: ' + mx('19 − 12 = 7') + '.',
    'The minutes do not change, so 19:25 is 7:25 pm. In 24-hour time, 9:25 pm is 21:25.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['7:25 am', '7:25 pm', '9:25 pm'], right: 1, cls: 'td-three-c',
    fb: ['7:25 am is 07:25. The hour here is 19, which is more than 12, so this time is after midday.', '',
      'Dropping the 1 from 19 does not undo the 24-hour clock. The hours counted on from 12 at midday: how many hours past 12 is 19?'],
    win: mx('19 − 12 = 7') + ', so 19:25 is 7:25 pm.'
  })
},

/* 6 */ {
  prompt: 'It is half past twelve at night, 30 minutes after midnight. What is that in 24-hour time?',
  why: () => whyBox(dayPic(MIDNIGHT), 21, [
    'The last minute of a day is 23:59. Then a new day starts at 00:00, which is midnight, or 12 am.',
    'Half an hour later it is 00:30. In 24-hour time, 12:30 is always half an hour after midday.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['24:30', '12:30', '00:30'], right: 2, cls: 'td-three-c',
    fb: ['The hours in 24-hour time stop at 23. At midnight a new day starts, and the count of hours starts again.',
      '12:30 is half past twelve in the middle of the day. With no am or pm, it cannot also mean half past twelve at night.', ''],
    win: 'Midnight is 00:00, the start of a new day, so 30 minutes later it is 00:30.'
  })
},

/* 7 */ {
  prompt: 'A school excursion leaves at 09:50 and gets back at 14:15 on the same day. What is its duration?',
  sub: 'Build it in jumps on the line, then add the jumps.',
  why: () => whyBox(tlPic(TRIP_DONE), 21, [
    'Jump 10 minutes to 10:00, then 4 whole hours to 14:00, then 15 minutes to 14:15.',
    mx('10 min + 4 h + 15 min') + ' is 4 hours 25 minutes. As decimals, ' + mx('14.15 − 9.50 = 4.65') + ', which is wrong because an hour has 60 minutes, not 100.'
  ]),
  build: durCard({
    draw: stage => makeTimeLine(stage, Object.assign({}, TRIP, { build: true })),
    label: 'Duration =', ans: [4, 25],
    fb: (H, M) => H === 4 && M === 65 ? '4.65 comes from taking 9.50 away from 14.15 as decimals. An hour has 60 minutes, not 100, so build the time in jumps.'
      : H === 5 && M === 35 ? 'That takes the hours and the minutes away separately. 5 hours after 09:50 is already 14:50, after the excursion is back. Jump to 10:00 first.'
      : H === 5 && (M === 25 || M === 15) ? 'From 9 to 14 looks like 5 hours, but 5 hours after 09:50 is 14:50, after the excursion is back. Jump to 10:00 first, then count whole hours.'
      : H === 4 && M === 15 ? 'That leaves out the jump from 09:50 to 10:00.' : '',
    hint: pic => lineHint(pic, '14:15'),
    win: 'One way: ' + mx('10 min + 4 h + 15 min') + ', which is 4 hours 25 minutes.',
    show: pic => pic.set([10, 60, 60, 60, 60, 10, 5]),
    done: pic => { if (!pic.reached()) pic.set([10, 60, 60, 60, 60, 10, 5]); pic.lock(true); }
  })
},

/* 8 */ {
  prompt: 'A nurse starts a night shift at 22:15 and finishes at 06:10 the next morning. How long is it from the start of the shift to midnight?',
  why: () => whyBox(tlPic(Object.assign({}, SHIFT, { jumps: [{ min: 45 }, { min: 60 }], total: true })), 21, [
    '45 minutes takes you from 22:15 to 23:00, and 1 more hour takes you to midnight.',
    'Midnight ends the day, 24 hours after it began. It is written 00:00 because it also starts the next day.'
  ]),
  build: durCard({
    draw: stage => makeTimeLine(stage, Object.assign({}, SHIFT, { jumps: [{ min: 105, blue: true, lab: '?' }] })),
    label: 'Start to midnight =', ans: [1, 45],
    fb: (H, M) => H === 1 && M === 85 ? '1.85 comes from taking 22.15 away from 24.00 as decimals. An hour has 60 minutes, not 100. How many minutes is it from 22:15 to 23:00?'
      : H === 2 && M === 15 ? 'From 22 to 24 is 2 hours, but the shift starts at 22:15, a quarter of an hour later. 2 hours 15 minutes after 22:15 is 00:30.'
      : H === 2 && M === 45 ? '2 hours after 22:15 is already 00:15, which is past midnight. Jump to 23:00 first, then count on to midnight.'
      : H === 0 && M === 45 ? '45 minutes takes you from 22:15 to 23:00. Midnight is one more jump on.' : '',
    hint: () => 'Jump from 22:15 to 23:00 first. Then count on from 23:00 to midnight, which is 00:00.',
    win: 'From 22:15 it is 45 minutes to 23:00 and 1 hour more to midnight: 1 hour 45 minutes.',
    done: pic => pic.update({ jumps: [{ min: 105 }] }),
    recap: 'From 22:15 to midnight is 1 hour 45 minutes.'
  }),
  then: {
    prompt: 'The shift finishes at 06:10. What is the duration of the whole shift?',
    why: () => whyBox(tlPic(Object.assign({}, SHIFT, { jumps: [{ min: 105 }, { min: 370 }], total: true })), 21, [
      'Before midnight: 1 hour 45 minutes. After midnight: 6 hours 10 minutes, because midnight is 00:00.',
      'Add the hours, ' + mx('1 + 6 = 7') + ', and the minutes, ' + mx('45 + 10 = 55') + '. The shift lasts 7 hours 55 minutes. It is less than 8 hours, because 8 hours after 22:15 is 06:15.'
    ]),
    build: durCard({
      begin: pic => pic.update({ jumps: [{ min: 105 }, { min: 370, blue: true, lab: '?' }] }),
      label: 'Whole shift =', ans: [7, 55],
      fb: (H, M) => H === 8 && M === 5 ? 'From 22 to 06 looks like 8 hours, but 8 hours after 22:15 is 06:15, after the shift has finished. Add the time before midnight to the time after it.'
        : H === 7 && M === 95 ? '7.95 comes from working with the times as decimals. An hour has 60 minutes, not 100. Add the 1 hour 45 minutes before midnight to the time after midnight.'
        : H === 16 && M === 5 ? '16 hours 5 minutes is the gap between 06:10 and 22:15 on the same day. This shift runs through midnight, from 22:15 on one day to 06:10 on the next.'
        : H === 6 && M === 10 ? '6 hours 10 minutes is only the part after midnight, from 00:00 to 06:10. Add the 1 hour 45 minutes before midnight.'
        : (H === 8 || H === 6) && M === 55 ? 'The minutes are right. Check the hours: count the whole hours before midnight and the whole hours after it.' : '',
      hint: () => 'From midnight to 06:10 is 6 hours 10 minutes. Add that to the 1 hour 45 minutes before midnight.',
      win: mx('1 h 45 min + 6 h 10 min') + ' is 7 hours 55 minutes.',
      done: pic => { pic.update({ jumps: [{ min: 105 }, { min: 370 }] }); pic.lock(true); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An hour has <b>60 minutes</b>, so time is <b>not base 10</b>. Never take times away as decimals.',
  sub: 'For a <b>duration</b>: jump to the next hour, count the whole hours, then add the minutes left.',
  show(stage) { stage.append(h(tlPic(TRIP_DONE))); }
},

/* 10 */ {
  prompt: 'A film starts at 14:35 and runs for 2 hours 50 minutes. At what time does it finish? Answer in 24-hour time.',
  why: () => whyBox(tlPic(FILM), 21, [
    'Split the 50 minutes into 25 and 25. From 14:35, 25 minutes reach 15:00, 2 hours reach 17:00 and 25 more minutes reach 17:25.',
    'Adding the parts separately gives 16 hours and ' + mx('35 + 50 = 85') + ' minutes. 85 minutes is 1 hour 25 minutes, so that is 17:25 too.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const tm = makeTime(ctl, { label: 'The film finishes at', other: true }, ctx);
    return {
      check() {
        const [H, M] = tm.raw();
        if (isNaN(H) || isNaN(M)) { tm.mark('bad'); return TWO; }
        if (H === 17 && M === 25) return true;
        tm.mark('bad');
        return H === 16 && M === 85 ? '16:85 is not a time: the minutes stop at 59. Regroup 60 of the 85 minutes into 1 more hour.'
          : H > 23 || M > 59 ? 'A 24-hour time has hours from 00 to 23 and minutes from 00 to 59.'
          : H === 16 && M === 25 ? 'The minutes are right: 35 and 50 make 85 minutes, which is more than an hour. Where did that extra hour go?'
          : H === 18 && M === 25 ? 'The minutes are right. Check the hours: 2 hours after 14:35 is 16:35, and the 50 minutes take you past one more hour, not two.'
          : H === 16 && M === 35 ? '16:35 is 2 hours after the start. The film runs for 50 minutes more.'
          : H === 15 && M === 25 ? '15:25 is 50 minutes after the start. The film runs for 2 hours as well.'
          : H === 5 && M === 25 ? 'In 24-hour time, 05:25 is early in the morning. The film finishes in the afternoon, so the hours have counted on past 12.'
          : 'Add the 2 hours first. Then add the 50 minutes in two jumps: up to the next hour, then the minutes left.';
      },
      win: () => 'From 14:35, 25 minutes reach 15:00, then 2 hours reach 17:00, then the last 25 minutes reach 17:25.',
      won() { tm.mark('good'); tm.lock(); },
      solve() { tm.set(17, 25); }
    };
  }
},

/* 11 */ {
  prompt: 'A netball clinic runs for 1.5 hours. How long is that in hours and minutes?',
  why: () => whyBox(HALF(true), 12, [
    'The 1 is one whole hour. The .5 is half an hour, and half of 60 minutes is ' + mx('0.5 × 60 = 30') + ' minutes.',
    '1 hour 50 minutes reads the .5 as 50 minutes. The point marks a fraction of an hour, not a number of minutes.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, HALF(false)),
    items: ['1 hour 50 minutes', '1 hour 30 minutes', '150 minutes'], right: 1, cls: 'td-three-c',
    fb: ['The .5 means 5 tenths of an hour, which is half an hour. Is half of 60 minutes 50 minutes?', '',
      '150 minutes would be right if an hour had 100 minutes. An hour has 60 minutes, so 1.5 hours is 60 minutes and half of 60 more.'],
    win: '0.5 of an hour is half of 60 minutes, which is 30 minutes. So 1.5 hours is 1 hour 30 minutes.',
    done: pic => pic.update(HALF(true))
  })
},

/* 12 */ {
  prompt: 'This made-up timetable shows four afternoon trains. Dee must arrive by 17:30. Which is the latest train she can catch?',
  why: () => whyBox(TRAINS, 15, [
    'Compare each arrival time with 17:30. Trains A, B and C arrive in time, at 16:37, 17:07 and 17:22. Train D arrives at 17:37, which is 7 minutes late.',
    'The latest train that is in time is train C, the 16:35. Each trip takes 47 minutes, so a train must leave by 16:43 to arrive by 17:30.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, TRAINS),
    items: ['Train A, the 15:50', 'Train B, the 16:20', 'Train C, the 16:35', 'Train D, the 16:50'], right: 2, cls: 'td-two-c',
    fb: ['Train A arrives in time, but so does a later train. Check each arrival time against 17:30.',
      'Train B arrives at 17:07, which is in time. Is there a later train that still arrives by 17:30?', '',
      'Train D leaves before 17:30, but Dee has to arrive by then. Look at the Arrives column for train D.'],
    win: 'Train C arrives at 17:22, which is 8 minutes before 17:30. Train D does not arrive until 17:37.'
  })
},

/* 13 */ {
  prompt: 'Cam works a shift of 6 hours 45 minutes. His pay slip shows the shift as a decimal. What is 6 hours 45 minutes as a decimal number of hours?',
  why: () => whyBox(SIX45(true), 21, [
    '45 minutes is 45 of the 60 minutes in an hour: ' + mx('45 ÷ 60 = 0.75') + ', which is three quarters of an hour.',
    'So the shift is 6.75 hours. Paying for 6.45 hours would pay Cam for only 6 hours 27 minutes, because ' + mx('0.45 × 60 = 27') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, SIX45(false)),
    label: 'Shift =', post: 'hours', ans: 6.75,
    fb: v => same(v, 6.45) ? '6.45 writes the 45 minutes straight after the point. But 0.45 of an hour is 45 hundredths of an hour, and 45 minutes is 45 sixtieths. What fraction of an hour is 45 minutes?'
      : same(v, 6.5) ? '6.5 hours is 6 hours 30 minutes. 45 minutes is more than half an hour.'
      : same(v, 0.75) ? '0.75 is the 45 minutes as a part of an hour. Put the 6 whole hours with it.'
      : v === 645 ? 'Put a decimal point after the whole hours. Then work out what fraction of an hour 45 minutes is.'
      : v === 405 ? '405 is the shift in minutes. The pay needs hours: the 6 whole hours, and the 45 minutes as a fraction of an hour.'
      : same(v, 6.7) || same(v, 6.8) ? 'Do not round. 45 out of 60 minutes is an exact fraction of an hour, and its decimal has two places.'
      : same(v, 7.15) || same(v, 7.25) ? 'The shift is less than 7 hours. Keep the 6 whole hours and write the 45 minutes as a fraction of an hour.' : '',
    hint: '45 minutes out of 60 is what fraction of an hour? Write that fraction as a decimal after the 6.',
    win: mx('45 ÷ 60 = 0.75') + ', so 6 hours 45 minutes is 6.75 hours.',
    done: pic => pic.update(SIX45(true))
  })
},

/* 14 */ {
  prompt: 'A drive has three legs: 1 h 40 min, 2 h 35 min and 1 h 50 min. What is the total driving time? Give the minutes as a number under 60.',
  why: () => whyBox(LEGS, 21, [
    'Hours: ' + mx('1 + 2 + 1 = 4') + '. Minutes: ' + mx('40 + 35 + 50 = 125') + '.',
    '125 minutes is 2 hours 5 minutes, because ' + mx('125 − 120 = 5') + '. So the total is ' + mx('4 + 2 = 6') + ' hours and 5 minutes.'
  ]),
  build: durCard({
    draw: stage => makePic(stage, LEGS),
    label: 'Total =', ans: [6, 5],
    fb: (H, M) => H === 4 && M === 125 ? 'That is the right amount of time, but 125 minutes is more than an hour. How many whole hours are there in 125 minutes?'
      : H === 5 && M === 25 ? '5.25 comes from adding 1.40, 2.35 and 1.50 as decimals, which regroups at 100 minutes. An hour has 60 minutes: add the hours and the minutes separately.'
      : H === 5 && M === 5 ? 'The 5 minutes are right. How many whole hours are there in 125 minutes? Add all of them to the hours.'
      : H === 4 && M === 5 ? 'The minutes add to 125, which holds whole hours as well. Add those hours to the 4 hours.'
      : H === 4 && M === 25 ? '25 is 125 with the hundred taken off, but minutes regroup into hours at 60, not at 100. How many whole hours are there in 125 minutes?' : '',
    hint: () => 'Add the hours: 1, 2 and 1. Add the minutes: 40, 35 and 50. Then regroup every 60 minutes into 1 more hour.',
    win: 'The legs add to 4 hours and 125 minutes, and 125 minutes is 2 hours 5 minutes. The total is 6 hours 5 minutes.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(tlPic(CLAIM), 21, [
    'From 9:45 it is 15 minutes to 10:00, 1 hour to 11:00 and 20 minutes to 11:20. That is 1 hour 35 minutes, not 1 hour 75 minutes.',
    mx('17 − 12 = 5') + ', so 17:40 is 5:40 pm. And 0.25 of an hour is ' + mx('0.25 × 60 = 15') + ' minutes, so 2.25 hours is 2 hours 15 minutes.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ben', 'Ava', 'Leo'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“From 9:45 to 11:20 is 1 hour 75 minutes.”', agree: false,
        hint: 'Jump from 9:45 to 10:00 first. How far is it from there to 11:20?', why: '15 minutes to 10:00, then 1 hour 20 minutes more: 1 hour 35 minutes. Ben took the times away as decimals.' },
      { who: who[1], say: '“17:40 is 5:40 pm.”', agree: true,
        hint: 'How many hours past 12:00 at midday is 17:40?', why: mx('17 − 12 = 5') + ', so 17:40 is 5:40 pm.' },
      { who: who[2], say: '“2.25 hours is 2 hours 25 minutes.”', agree: false,
        hint: 'What fraction of an hour is 0.25? How many minutes is that?', why: '0.25 of an hour is a quarter of 60 minutes, which is 15 minutes. 2.25 hours is 2 hours 15 minutes.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ava is right. Ben and Leo both treated an hour as 100 minutes, but an hour has 60.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'How long?'], [4, '24-hour time'], [9, 'Using durations']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Time is counted in sixties, not in tens.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('+ 12') + '<span>24-hour time: from 1 pm, add 12 to the hour. Midnight is 00:00.</span></li>' +
    '<li>' + art('60') + '<span>An hour has 60 minutes, so do not take times away as decimals.</span></li>' +
    '<li>' + art('→ :00') + '<span>For a duration, jump to the next hour, then count on.</span></li>' +
    '<li>' + art('0.5 h') + '<span>0.5 of an hour is 30 minutes, and 0.25 of an hour is 15 minutes.</span></li></ul>'));
}
