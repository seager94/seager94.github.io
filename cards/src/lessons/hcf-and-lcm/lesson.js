// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['HCF', 'LCM', 'common factor', 'multiple', 'prime factors'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"5b": [3, 2, 0, 1]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const times = a => a.join(' × ');
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const lcm = (a, b) => a / gcd(a, b) * b;
// The prime factors of n in order: primeFactors(12) is [2, 2, 3].
const primeFactors = n => { const out = []; for (let d = 2; n > 1; d++) while (n % d === 0) { out.push(d); n /= d; } return out; };
// The prime factors two numbers share (sh), and what is left over in each (ra, rb).
function splitShared(a, b) {
  const sh = [], ra = [], rb = primeFactors(b);
  primeFactors(a).forEach(p => { const j = rb.indexOf(p); if (j >= 0) { rb.splice(j, 1); sh.push(p); } else ra.push(p); });
  return { sh, ra, rb };
}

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

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    has: () => inp.value.trim() !== '',
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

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

// Whole-number boxes inside a line of text or maths: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer hl-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Answer');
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
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';

// One choice per row: use it to sort items into groups. rows: [{ lab, ans, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="hl-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="hl-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]] + (wrong.length > 1 ? ' Then check the other highlighted rows the same way.' : '');
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="hl-wy"><div class="hl-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="hl-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- paired prime tiles ---------- */
// Two rows of prime tiles, one row for each number: yellow for the first number, purple for the second.
// A tile in the top row paired with an equal tile in the bottom row sits in the Shared column, the two joined by a blue ring.
// A tile is { row: 0 or 1, p: the prime, mate: the tile it is paired with, or null }.
const tilesOf = (a, b) => primeFactors(a).map(p => ({ row: 0, p, mate: null })).concat(primeFactors(b).map(p => ({ row: 1, p, mate: null })));
// Pair every tile that has an equal tile in the other row.
function pairAll(tiles) {
  tiles.forEach(t => { t.mate = null; });
  tiles.filter(t => t.row === 0).forEach(t => {
    const m = tiles.find(x => x.row === 1 && x.p === t.p && !x.mate);
    if (m) { t.mate = m; m.mate = t; }
  });
  return tiles;
}
// o: { live: true makes tiles and pairs buttons, sel: the chosen tile, once: true fades the second tile of each pair (used once in the LCM),
//      cap: a line of working under the tiles, note: a line for messages while pairing }
function shareHTML(tiles, nums, o) {
  const cls = ['a', 'b'];
  const tile = (t, extra) => {
    const i = tiles.indexOf(t), c = 'hl-t ' + cls[t.row] + (extra || '');
    if (!o.live) return '<span class="' + c + '">' + t.p + '</span>';
    return '<button type="button" class="' + c + (o.sel === t ? ' sel' : '') + '" data-i="' + i + '" aria-pressed="' + (o.sel === t || !!t.mate) + '" aria-label="' + t.p + ', a prime factor of ' + nums[t.row] + (t.mate ? ', paired with the other ' + t.p + ' in ' + nums[t.row] + '. Tap to undo' : '') + '">' + t.p + '</button>';
  };
  const pairs = tiles.filter(t => t.row === 0 && t.mate && t.mate.row === 1).sort((x, y) => x.p - y.p);
  const rest = r => tiles.filter(t => t.row === r && !(t.mate && t.mate.row !== r));
  const mid = pairs.map(t => {
    const inner = '<span class="hl-t a">' + t.p + '</span><span class="hl-t b' + (o.once ? ' off' : '') + '">' + t.p + '</span>';
    return o.live ? '<button type="button" class="hl-pair" data-i="' + tiles.indexOf(t) + '" data-j="' + tiles.indexOf(t.mate) + '" aria-label="A pair of ' + t.p + 's, one from each number. Tap to undo">' + inner + '</button>'
                  : '<span class="hl-pair">' + inner + '</span>';
  }).join('');
  const say = 'Prime tiles. ' + [0, 1].map(r => nums[r] + ': ' + tiles.filter(t => t.row === r).map(t => t.p).join(', ')).join('. ') + '. ' +
    (pairs.length ? 'Paired: ' + pairs.map(t => t.p).join(', ') + '.' : 'No tiles are paired.');
  return '<div class="hl-share' + (o.once ? ' once' : '') + '"' + (o.live ? ' role="group"' : ' role="img"') + ' aria-label="' + say + '">' +
    '<div class="hl-grid"><span class="hl-hd s">Shared</span><span class="hl-hd r">' + (o.live || o.open ? 'Not paired' : 'Left over') + '</span>' +
    [0, 1].map(r => '<span class="hl-nm r' + r + '">' + nums[r] + ' =</span>').join('') +
    '<div class="hl-mid' + (pairs.length ? '' : ' none') + '">' + mid + '</div>' +
    [0, 1].map(r => '<div class="hl-rest r' + r + '">' + rest(r).map(t => tile(t, t.mate ? ' self' : '')).join('') + '</div>').join('') + '</div>' +
    (o.live ? '<p class="hl-note" aria-live="polite">' + (o.note || '') + '</p>' : '') +
    (o.cap ? '<p class="hl-cap">' + o.cap + '</p>' : '') + '</div>';
}
// The working under a finished picture.
function capH(a, b) { const s = splitShared(a, b).sh; return s.length ? 'HCF ' + mx('= ' + times(s) + (s.length > 1 ? ' = ' + gcd(a, b) : '')) : 'No tile is shared, so the HCF is 1.'; }
function capL(a, b) { const s = splitShared(a, b); return 'LCM ' + mx('= ' + times(s.sh.concat(s.ra, s.rb)) + ' = ' + lcm(a, b)); }
// A still picture. o: { open: true leaves every tile unpaired, once, cap }
const sharePic = (a, b, o) => { o = o || {}; const t = tilesOf(a, b); if (!o.open) pairAll(t); return shareHTML(t, [a, b], o); };
// The tiles on a card. The student taps a tile, then an equal tile in the other row; a tap on a pair undoes it.
function makeShare(host, o, ctx) {
  const tiles = tilesOf(o.a, o.b), nums = [o.a, o.b], want = splitShared(o.a, o.b).sh;
  const view = { live: true, sel: null, note: '' };
  const box = h('<div class="hl-sharebox"></div>');
  function draw(focus) {
    box.innerHTML = shareHTML(tiles, nums, view);
    if (focus != null) { const el = box.querySelector('[data-i="' + focus + '"], [data-j="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(t, key) {
    if (!view.live) return;
    view.note = '';
    box.classList.remove('bad');
    let changed = false;
    if (t.mate) { t.mate.mate = null; t.mate = null; view.sel = null; changed = true; }
    else if (!view.sel) view.sel = t;
    else if (view.sel === t) view.sel = null;
    else if (view.sel.p === t.p) { t.mate = view.sel; view.sel.mate = t; view.sel = null; changed = true; }
    else if (view.sel.row === t.row) view.sel = t;
    else { view.note = view.sel.p + ' and ' + t.p + ' are different primes, so they do not make a pair.'; view.sel = null; }
    draw(key ? tiles.indexOf(t) : null);
    if (changed) ctx.touch(tiles.some(x => x.mate));
  }
  box.addEventListener('click', e => {
    const el = e.target.closest('[data-i]');
    if (el) tap(tiles[+el.dataset.i], e.detail === 0);
  });
  draw();
  host.append(box);
  const cross = () => tiles.filter(t => t.row === 0 && t.mate && t.mate.row === 1).map(t => t.p).sort((x, y) => x - y);
  return {
    box,
    pairs: cross,
    // tiles paired with another tile of the same number
    selfs: () => tiles.filter(t => t.mate && t.mate.row === t.row),
    done: () => cross().join() === want.join(),
    solve() { pairAll(tiles); view.sel = null; view.note = ''; box.classList.remove('bad'); draw(); },
    lock(more) { Object.assign(view, { live: false, sel: null, note: '' }, more); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
  };
}

/* ---------- multiples on a line ---------- */
// The multiples of a above a line (yellow) and the multiples of b below it (purple), from 0 to max.
// o: { zero: true marks 0 for both, hit: [numbers ringed in green], la, lb: the names of the two rows }
function multPic(a, b, max, o) {
  o = o || {};
  const W = 420, x = k => 16 + k * 388 / max, f = n => n.toFixed(1);
  let s = '<line class="hl-ax" x1="10" y1="62" x2="' + (W - 10) + '" y2="62"/>';
  for (let k = 0; k <= max; k++) if (max <= 24 || k % a === 0 || k % b === 0) s += '<line class="hl-tk" x1="' + f(x(k)) + '" y1="57" x2="' + f(x(k)) + '" y2="67"/>';
  (o.hit || []).forEach(k => { s += '<rect class="hl-hit" x="' + f(x(k) - 13) + '" y="7" width="26" height="110" rx="11"/>'; });
  const from = o.zero ? 0 : 1;
  for (let k = from * a; k <= max; k += a) s += '<circle class="hl-da" cx="' + f(x(k)) + '" cy="42" r="6"/><text x="' + f(x(k)) + '" y="27" text-anchor="middle">' + k + '</text>';
  for (let k = from * b; k <= max; k += b) s += '<circle class="hl-db" cx="' + f(x(k)) + '" cy="82" r="6"/><text x="' + f(x(k)) + '" y="107" text-anchor="middle">' + k + '</text>';
  const list = n => { const out = []; for (let k = from * n; k <= max; k += n) out.push(k); return out.join(', '); };
  return '<div class="hl-mult"><svg class="hl-svg" viewBox="0 0 ' + W + ' 122" role="img" aria-label="A number line from 0 to ' + max + '. ' + (o.la || 'Multiples of ' + a) + ': ' + list(a) + '. ' + (o.lb || 'Multiples of ' + b) + ': ' + list(b) + '.' +
    ((o.hit || []).length ? ' Ringed: ' + o.hit.join(', ') + '.' : '') + '">' + s + '</svg>' +
    '<p class="hl-key"><span><i class="a"></i>' + (o.la || 'Multiples of ' + a) + '</span><span><i class="b"></i>' + (o.lb || 'Multiples of ' + b) + '</span></p></div>';
}
const BUS = { zero: true, la: 'Bus A, every 4 minutes', lb: 'Bus B, every 6 minutes' };

/* ---------- ribbons and tiles ---------- */
// Two ribbons, 12 cm and 18 cm, marked in centimetres. cut: the length of each piece, once it is known.
function ribbonPic(cut) {
  const u = 17, x0 = 8, bar = (len, y, c) => {
    let s = '<rect class="hl-rb ' + c + '" x="' + x0 + '" y="' + y + '" width="' + len * u + '" height="24" rx="3"/>';
    for (let k = 1; k < len; k++) s += '<line class="hl-rt' + (cut && k % cut === 0 ? ' cut' : '') + '" x1="' + (x0 + k * u) + '" y1="' + (cut && k % cut === 0 ? y - 3 : y + 15) + '" x2="' + (x0 + k * u) + '" y2="' + (cut && k % cut === 0 ? y + 27 : y + 24) + '"/>';
    if (cut) for (let k = 0; k < len; k += cut) s += '<text x="' + (x0 + (k + cut / 2) * u) + '" y="' + (y + 17) + '" text-anchor="middle">' + cut + '</text>';
    return s + '<text class="hl-rl" x="' + (x0 + len * u + 8) + '" y="' + (y + 17) + '">' + len + ' cm</text>';
  };
  return '<div class="hl-ribbon"><svg class="hl-svg" viewBox="0 0 372 76" role="img" aria-label="Two ribbons, one 12 centimetres long and one 18 centimetres long' +
    (cut ? ', each cut into pieces ' + cut + ' centimetres long: ' + 12 / cut + ' pieces and ' + 18 / cut + ' pieces' : '') + '.">' + bar(12, 6, 'a') + bar(18, 46, 'b') + '</svg></div>';
}
// A 40 cm by 60 cm space. tile: the side of the square tiles, once it is known.
function floorPic(tile) {
  const u = 3.5, x0 = 52, y0 = 8, w = 60 * u, ht = 40 * u;
  let s = '<rect class="hl-fl" x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + ht + '"/>';
  if (tile) {
    for (let k = tile; k < 60; k += tile) s += '<line class="hl-fg" x1="' + (x0 + k * u) + '" y1="' + y0 + '" x2="' + (x0 + k * u) + '" y2="' + (y0 + ht) + '"/>';
    for (let k = tile; k < 40; k += tile) s += '<line class="hl-fg" x1="' + x0 + '" y1="' + (y0 + k * u) + '" x2="' + (x0 + w) + '" y2="' + (y0 + k * u) + '"/>';
    s += '<text x="' + (x0 + tile * u / 2) + '" y="' + (y0 + tile * u / 2 + 5) + '" text-anchor="middle">' + tile + ' by ' + tile + '</text>';
  }
  s += '<text x="' + (x0 + w / 2) + '" y="' + (y0 + ht + 19) + '" text-anchor="middle">60 cm</text><text x="' + (x0 - 8) + '" y="' + (y0 + ht / 2 + 5) + '" text-anchor="end">40 cm</text>';
  return '<div class="hl-floor"><svg class="hl-svg" viewBox="0 0 270 174" role="img" aria-label="A rectangle 60 centimetres wide and 40 centimetres high' +
    (tile ? ', covered by square tiles of side ' + tile + ' centimetres: ' + 60 / tile + ' across and ' + 40 / tile + ' down' : '') + '.">' + s + '</svg></div>';
}

/* ---------- feedback for a wrong HCF or LCM ---------- */
function hcfFb(v, a, b) {
  const lo = Math.min(a, b);
  const big = ' A common factor divides into both numbers, so it cannot be bigger than ' + lo + '.';
  if (v === 0) return 'Nothing can be divided by 0, so 0 is never a factor. Multiply the prime factors that the two numbers share.';
  if (v === lcm(a, b) || v === a * b) return v + (v === a * b ? ' is ' + mx(a + ' × ' + b) + ', which is a common multiple of ' + a + ' and ' + b : ' is a common multiple of ' + a + ' and ' + b) + ': both divide into ' + commaNum(v) + '.' + big;
  if (v > lo) return v + ' is bigger than ' + lo + '.' + big;
  const da = a % v === 0, db = b % v === 0;
  if (da && db) return v + ' is a common factor of ' + a + ' and ' + b + ', but it is not the highest. Multiply every prime factor that the two numbers share.';
  if (da || db) { const y = da ? a : b, n = da ? b : a; return v + ' divides into ' + y + ' (' + mx(y + ' ÷ ' + v + ' = ' + y / v) + '), but not into ' + n + '. A common factor has to divide into both.'; }
  return v + ' does not divide into ' + a + ' or into ' + b + '. ' + (gcd(a, b) > 1 ? 'Multiply the prime factors that the two numbers share.' : 'A common factor has to divide into both.');
}
function lcmFb(v, a, b) {
  const g = gcd(a, b), l = lcm(a, b), hi = Math.max(a, b);
  const small = ' Both numbers divide into a common multiple, so it cannot be smaller than ' + hi + '.';
  if (v === 0) return 'Both numbers divide into 0, but 0 is not counted. Look for the lowest number above 0 that both divide into.';
  if (v === g) return v + (g > 1 ? ' is the highest common factor of ' + a + ' and ' + b + ': it divides into both.' : ' divides into both numbers.') + small;
  if (v === a * b && v !== l) return mx(a + ' × ' + b + ' = ' + commaNum(v)) + ' is a common multiple, but it is not the lowest. ' + a + ' and ' + b + ' share a factor of ' + g + ', and ' + mx(a + ' × ' + b) + ' uses it twice. Use the shared prime factors once.';
  if (v === a + b) return v + ' is ' + mx(a + ' + ' + b) + '. A common multiple is in the ' + a + ' times table and in the ' + b + ' times table.';
  if (v < hi) return v + ' is smaller than ' + hi + '.' + small;
  const ma = v % a === 0, mb = v % b === 0;
  if (ma && mb) return commaNum(v) + ' is a common multiple of ' + a + ' and ' + b + ', but there is a lower one. Use each shared prime factor once.';
  if (ma || mb) { const y = ma ? a : b, n = ma ? b : a; return v + ' is a multiple of ' + y + ' (' + mx(y + ' × ' + v / y + ' = ' + v) + '), but ' + n + ' does not divide into it. A common multiple is a multiple of both.'; }
  return v + ' is not a multiple of ' + a + ' or of ' + b + '. Use every prime factor of both numbers, with each shared one used once.';
}
const commaNum = n => n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ',') : String(n);
const HL = 'HCF', LL = 'LCM';
// A card that shows the two rows of tiles (the student may pair them) and asks for one number.
// o: { a, b, kind: 'hcf' or 'lcm', label, extra(v): feedback for a planned wrong answer, win }
function tilesCard(o) {
  return function (stage, ctl, ctx) {
    let ans = null;
    const sh = makeShare(stage, { a: o.a, b: o.b }, { touch: () => ctx.touch(!!ans && ans.has()), submit: ctx.submit });
    ans = makeAnswer(ctl, o.label, ctx);
    const want = o.kind === 'hcf' ? gcd(o.a, o.b) : lcm(o.a, o.b);
    return {
      check() {
        const v = ans.value();
        if (v === want) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        return (o.extra && o.extra(v)) || (o.kind === 'hcf' ? hcfFb(v, o.a, o.b) : lcmFb(v, o.a, o.b));
      },
      win: o.win,
      won() { ans.mark('good'); ans.lock(); sh.solve(); sh.lock(o.kind === 'hcf' ? { cap: capH(o.a, o.b) } : { once: true, cap: capL(o.a, o.b) }); },
      solve() { ans.set(want); }
    };
  };
}

/* ---------- cards ---------- */
const DIVS = [1, 2, 3, 4, 6, 9];

const cards = [

/* 1 */ {
  prompt: 'Two ribbons are 12 cm and 18 cm long. Which of these numbers divide into both 12 and 18 with nothing left over? Choose every one.',
  sub: 'To cut both ribbons into pieces of one length with none wasted, the length has to divide into both.',
  why: () => whyBox(ribbonPic(), 17, [
    mx('12 = 1 × 12 = 2 × 6 = 3 × 4') + ' and ' + mx('18 = 1 × 18 = 2 × 9 = 3 × 6') + '.',
    '1, 2, 3 and 6 are in both lists. 4 divides into 12 only, and 9 divides into 18 only.'
  ]),
  then: {
    prompt: '1, 2, 3 and 6 are the common factors of 12 and 18. What is the longest piece, in whole centimetres, that cuts both ribbons with nothing left over?',
    why: () => whyBox(ribbonPic(6), 17, [
      'The piece length has to be a common factor: 1, 2, 3 or 6. The longest is 6 cm.',
      mx('12 ÷ 6 = 2') + ' pieces and ' + mx('18 ÷ 6 = 3') + ' pieces, with nothing left over.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeAnswer(ctl, 'Longest piece, in cm', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 6) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 1 || v === 2 || v === 3) return 'Pieces of ' + v + ' cm do work for both ribbons, but a longer piece works too. Look through the other common factors.';
          if (v === 4) return '4 cm cuts the 12 cm ribbon into 3 pieces, but ' + mx('18 ÷ 4') + ' leaves 2 cm over. The length has to divide into both.';
          if (v === 9) return '9 cm cuts the 18 cm ribbon into 2 pieces, but ' + mx('12 ÷ 9') + ' leaves 3 cm over. The length has to divide into both.';
          if (v === 36) return '36 is a number that 12 and 18 both divide into: a common multiple. A piece cut from a ribbon cannot be longer than the ribbon. Choose from the common factors.';
          if (v === 216) return '216 is ' + mx('12 × 18') + '. A piece cut from a ribbon cannot be longer than the ribbon. Choose from the common factors.';
          if (v > 12) return 'A piece cannot be longer than the shorter ribbon, which is 12 cm. Choose from the common factors.';
          if (v === 12) return 'A 12 cm piece is the whole short ribbon, but the 18 cm ribbon would have 6 cm left over. Choose from the common factors.';
          if (v === 0) return 'A piece cannot be 0 cm long. Choose from the common factors.';
          return v + ' does not divide into both 12 and 18. The length has to be one of the common factors.';
        },
        win: () => '6 cm: 2 pieces from the short ribbon and 3 from the long one. 6 is the highest common factor of 12 and 18.',
        won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(ribbonPic(6))); },
        solve() { ans.set(6); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(ribbonPic()));
    const ch = makeChoices(ctl, DIVS.map(String), ctx, true);
    ch.wrap.classList.add('hl-six');
    const at = n => DIVS.indexOf(n);
    return {
      check() {
        const s = ch.sel(), has = n => s.includes(at(n));
        if (s.length === 4 && has(1) && has(2) && has(3) && has(6)) return true;
        if (has(4)) { ch.mark(at(4), 'bad'); return '4 divides into 12, because ' + mx('4 × 3 = 12') + '. Now try ' + mx('18 ÷ 4') + ': is anything left over?' + (has(9) ? ' Then check 9 the same way.' : ''); }
        if (has(9)) { ch.mark(at(9), 'bad'); return '9 divides into 18, because ' + mx('9 × 2 = 18') + '. Now try ' + mx('12 ÷ 9') + ': is anything left over?'; }
        if (!has(1) && has(2) && has(3) && has(6)) return 'Every number you chose divides into both, but one is missing. Check each number you left out, even one that seems too small to matter.';
        return 'Every number you chose divides into both, but at least one is missing. For each number you left out, divide 12 by it and then 18 by it.';
      },
      win: () => '1, 2, 3 and 6 each divide into both 12 and 18.',
      won() { [1, 2, 3, 6].forEach(n => ch.mark(at(n), 'good')); ch.lock(); },
      solve() { ch.set([1, 2, 3, 6].map(at)); },
      recap: () => '1, 2, 3 and 6 divide into both 12 and 18.'
    };
  }
},

/* 2 */ {
  prompt: 'The tiles show the prime factors of 12 and of 18. Pair each tile in the top row with an equal tile in the bottom row, until no more pairs can be made.',
  sub: 'Tap a tile, then tap an equal tile in the other row. Tap a pair to undo it.',
  why: () => whyBox(sharePic(12, 18, { cap: capH(12, 18) }), 15, [
    '12 and 18 each have a 2 and a 3, so ' + mx('2 × 3 = 6') + ' divides into both.',
    'The other 2 is only in 12 and the other 3 is only in 18, so no bigger number divides into both.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShare(stage, { a: 12, b: 18 }, ctx);
    return {
      check() {
        const self = sh.selfs();
        if (self.length) {
          sh.mark('bad');
          const n = self[0].row ? 18 : 12, m = self[0].row ? 12 : 18;
          return 'You paired two ' + self[0].p + 's that both belong to ' + n + '. A shared factor has to be in both numbers, and ' + m + ' has only one ' + self[0].p + '. Undo that pair, then pair a tile from 12 with an equal tile from 18.';
        }
        if (sh.done()) return true;
        sh.mark('bad');
        return 'You have paired the ' + sh.pairs().join('s and the ') + 's. Look at the tiles not yet paired: is there still a tile in the top row with an equal tile in the bottom row?';
      },
      win: () => '12 and 18 share one 2 and one 3, and ' + mx('2 × 3 = 6') + ': the longest ribbon piece on the last card.',
      won() { sh.mark('good'); sh.lock({ cap: 'Shared: ' + mx('2 × 3 = 6') }); },
      solve() { sh.solve(); }
    };
  }
},

/* 3 */ {
  prompt: 'Find the highest common factor (HCF) of 20 and 30. Pair the tiles if it helps.',
  why: () => whyBox(sharePic(20, 30, { cap: capH(20, 30) }), 15, [
    '20 and 30 share a 2 and a 5, so the HCF is ' + mx('2 × 5 = 10') + '.',
    '5 is a common factor too, but it leaves out the shared 2. 60 is a number both divide into, which is a multiple, not a factor.'
  ]),
  build: tilesCard({
    a: 20, b: 30, kind: 'hcf', label: 'HCF of 20 and 30',
    extra(v) {
      if (v === 5 || v === 2) return v + ' is a common factor of 20 and 30, but it is not the highest. The two numbers share another prime factor as well as the ' + v + '. Multiply all the shared ones.';
      if (v === 4) return '4 is ' + mx('2 × 2') + '. It divides into 20, but 30 has only one 2 in its tiles, so the second 2 is not shared.';
      return '';
    },
    win: () => '10. 20 and 30 share a 2 and a 5, and ' + mx('2 × 5 = 10') + '.'
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>highest common factor (HCF)</b> of two numbers is the product of the prime factors they share: ' + mx('2 × 3 = 6') + ' for 12 and 18.',
  sub: 'A <b>common factor</b> divides into both numbers, and the HCF is the biggest one. It is also called the greatest common divisor.',
  show(stage) { stage.append(h(sharePic(12, 18, { cap: capH(12, 18) }))); }
},

/* 5 */ {
  prompt: 'Bus A leaves every 4 minutes and bus B leaves every 6 minutes. Both leave at 9:00. After how many minutes do they next leave together?',
  sub: 'The line shows the multiples of 4 and the multiples of 6, in minutes after 9:00.',
  why: () => whyBox(multPic(4, 6, 24, Object.assign({ hit: [12] }, BUS)), 20, [
    'Bus A leaves after 4, 8, 12, 16, 20 and 24 minutes. Bus B leaves after 6, 12, 18 and 24 minutes.',
    '12 and 24 are in both lists, and 12 comes first. ' + mx('4 × 6 = 24') + ' also works, but it is not the next time.'
  ]),
  then: {
    prompt: 'What time is that?',
    why: () => whyBox(multPic(4, 6, 24, Object.assign({ hit: [12] }, BUS)), 20, [
      '12 minutes after 9:00 is 9:12. Since 9:00, bus A has left 3 more times and bus B has left 2 more times.',
      '12 is the lowest number that is a multiple of 4 and a multiple of 6.'
    ]),
    build(stage, ctl, ctx) {
      const ch = makeChoices(ctl, ['9:12', '9:24', '9:10', '9:02'], ctx);
      ch.wrap.classList.add('hl-four');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 0) return true;
          ch.mark(s, 'bad');
          if (s === 1) return '9:24 is 24 minutes after 9:00. Both buses do leave then, but they leave together earlier than that. Use the number of minutes you found.';
          if (s === 2) return '9:10 is 10 minutes after 9:00, and 10 is ' + mx('4 + 6') + '. Neither bus leaves then. Add the number of minutes you found to 9:00.';
          return '9:02 is 2 minutes after 9:00. Bus A does not leave again until 9:04. Add the number of minutes you found to 9:00.';
        },
        win: () => '9:12, which is 12 minutes after 9:00. 12 is the lowest common multiple of 4 and 6.',
        won() { ch.mark(0, 'good'); ch.lock(); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(multPic(4, 6, 24, BUS)));
    const ans = makeAnswer(ctl, 'Minutes after 9:00', ctx);
    const both = ' Look along the line for a number that is marked in both rows.';
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 24) return 'Both buses do leave after 24 minutes, and 24 is ' + mx('4 × 6') + '. But they leave together before that. Look along the line for an earlier number that is marked in both rows.';
        if (v === 2) return '2 divides into 4 and into 6: it is a common factor. But bus A does not leave again until 4 minutes have passed.' + both;
        if (v === 0) return '0 minutes is 9:00 itself. The question asks for the next time after that.' + both;
        if (v === 10) return '10 is ' + mx('4 + 6') + ', but 10 is not a multiple of 4 or of 6, so neither bus leaves then.' + both;
        if (v > 24) return v + ' minutes is past the end of the line, and the buses leave together before that.' + both;
        if (v % 4 === 0) return 'Bus A leaves after ' + v + ' minutes, because ' + mx('4 × ' + v / 4 + ' = ' + v) + '. Bus B does not: ' + v + ' is not a multiple of 6.' + both;
        if (v % 6 === 0) return 'Bus B leaves after ' + v + ' minutes, because ' + mx('6 × ' + v / 6 + ' = ' + v) + '. Bus A does not: ' + v + ' is not a multiple of 4.' + both;
        return 'Neither bus leaves after ' + v + ' minutes: ' + v + ' is not a multiple of 4 or of 6.' + both;
      },
      win: () => '12 minutes. 12 is the first number after 0 in both rows: ' + mx('4 × 3') + ' and ' + mx('6 × 2') + '.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(multPic(4, 6, 24, Object.assign({ hit: [12] }, BUS)))); },
      solve() { ans.set(12); },
      recap: () => 'The buses next leave together 12 minutes after 9:00.'
    };
  }
},

/* 6 */ {
  prompt: 'The lowest common multiple (LCM) of 4 and 6 must contain every tile of 4 and every tile of 6. The shared 2 does both jobs, so it is used once. Work out the LCM.',
  why: () => whyBox(sharePic(4, 6, { once: true, cap: capL(4, 6) }), 14, [
    '12 contains ' + mx('2 × 2') + ', so 4 divides into it, and it contains ' + mx('2 × 3') + ', so 6 divides into it.',
    'Using the shared 2 twice gives ' + mx('2 × 2 × 2 × 3 = 24') + ', a common multiple that is not the lowest.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(sharePic(4, 6, { once: true })));
    const bl = makeBlanks(ctl, '<span>LCM ' + mx('= 2 × 2 × 3 =') + ' {}</span>', ctx, ['The LCM of 4 and 6']);
    const three = ' Multiply the three solid tiles.';
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 12) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 24) return '24 is ' + mx('2 × 2 × 2 × 3') + ', which is ' + mx('4 × 6') + '. That uses the shared 2 twice. Leave out the faded tile.';
        if (v === 7) return '7 is ' + mx('2 + 2 + 3') + '. Prime factors are multiplied, not added.' + three;
        if (v === 6) return '6 is ' + mx('2 × 3') + ', which leaves out one of the 2s that 4 needs.' + three;
        if (v === 4) return '4 is ' + mx('2 × 2') + ', which leaves out the 3 that 6 needs.' + three;
        if (v === 2) return '2 is the shared tile alone, which is the HCF. The LCM also needs the tiles that are left over.' + three;
        return 'Work from left to right: ' + mx('2 × 2') + ', then multiply the result by 3.';
      },
      win: () => mx('2 × 2 × 3 = 12') + ', the number of minutes the two buses took to leave together again.',
      won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(sharePic(4, 6, { once: true, cap: capL(4, 6) }))); },
      solve() { bl.set([12]); }
    };
  }
},

/* 7 */ {
  prompt: 'Find the LCM of 12 and 18. Pair the tiles if it helps.',
  why: () => whyBox(sharePic(12, 18, { once: true, cap: capL(12, 18) }), 15, [
    'Shared: a 2 and a 3, each used once. Left over: a 2 from 12 and a 3 from 18.',
    mx('2 × 3 × 2 × 3 = 36') + '. ' + mx('12 × 18 = 216') + ' uses the shared 2 and 3 twice, so it is 6 times too big.'
  ]),
  build: tilesCard({
    a: 12, b: 18, kind: 'lcm', label: 'LCM of 12 and 18',
    win: () => '36. The shared 2 and 3 once, times the 2 and the 3 left over: ' + mx('2 × 3 × 2 × 3 = 36') + '.'
  })
},

/* 8 */ {
  prompt: 'Leo says the LCM of 6 and 8 is 48, because ' + mx('6 × 8 = 48') + '. What is the lowest common multiple of 6 and 8?',
  why: () => whyBox(sharePic(6, 8, { once: true, cap: capL(6, 8) }), 15, [
    '6 and 8 share a 2. Used once, with the 3 and the two 2s left over, it gives ' + mx('2 × 3 × 2 × 2 = 24') + '.',
    mx('6 × 8 = 48') + ' is a common multiple, but it uses the shared 2 twice, so it is double the lowest one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'LCM of 6 and 8', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 24) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 48) return '48 is a common multiple of 6 and 8, but it is not the lowest. ' + mx('6 = 2 × 3') + ' and ' + mx('8 = 2 × 2 × 2') + ' share a 2, and ' + mx('6 × 8') + ' uses it twice. Use the shared 2 once.';
        return lcmFb(v, 6, 8);
      },
      win: () => '24. Leo’s 48 is a common multiple, but 6 and 8 share a 2, so the lowest is ' + mx('2 × 3 × 2 × 2 = 24') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(24); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>lowest common multiple (LCM)</b> uses each shared prime factor once, times everything left over: ' + mx('2 × 3 × 2 × 3 = 36') + ' for 12 and 18.',
  sub: 'A <b>common multiple</b> is a multiple of both numbers. Multiplying the two numbers always gives one, but it is the lowest only when they share no prime factors.',
  show(stage) { stage.append(h(sharePic(12, 18, { once: true, cap: capL(12, 18) }))); }
},

/* 10 */ {
  prompt: mx('24 = 2<sup>3</sup> × 3') + ' and ' + mx('36 = 2<sup>2</sup> × 3<sup>2</sup>') + '. Find the HCF of 24 and 36.',
  why: () => whyBox(sharePic(24, 36, { cap: capH(24, 36) }), 16, [
    '24 has three 2s and 36 has two, so they share two 2s. 24 has one 3 and 36 has two, so they share one 3.',
    'HCF ' + mx('= 2<sup>2</sup> × 3 = 12') + '. For each prime, the HCF takes the smaller index.'
  ]),
  then: {
    prompt: 'Now find the LCM of 24 and 36.',
    why: () => whyBox(sharePic(24, 36, { once: true, cap: capL(24, 36) }), 16, [
      'The shared ' + mx('2 × 2 × 3') + ' once, times the 2 left over from 24 and the 3 left over from 36: ' + mx('12 × 2 × 3 = 72') + '.',
      'LCM ' + mx('= 2<sup>3</sup> × 3<sup>2</sup>') + '. ' + mx('24 × 36 = 864') + ' uses the shared 12 twice, so it is 12 times too big.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeAnswer(ctl, 'LCM of 24 and 36', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 72) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 864) return mx('24 × 36 = 864') + ' is a common multiple, but it is not the lowest. The tiles in the Shared column are in both numbers, and ' + mx('24 × 36') + ' uses them twice. Use them once, then multiply by the tiles left over.';
          if (v === 36) return '36 is a multiple of 36, but 24 does not divide into it. The LCM needs the shared tiles once and every tile left over.';
          return lcmFb(v, 24, 36);
        },
        win: () => '72. The shared 12, times the 2 and the 3 left over: ' + mx('12 × 2 × 3 = 72') + '.',
        won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(sharePic(24, 36, { once: true, cap: capL(24, 36) }))); },
        solve() { ans.set(72); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(sharePic(24, 36, { open: true })));
    const ans = makeAnswer(ctl, 'HCF of 24 and 36', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 6) return '6 is ' + mx('2 × 3') + ', a common factor, but it is not the highest. Count how many 2s are in both numbers.';
        if (v === 4) return '4 is ' + mx('2 × 2') + ', a common factor, but it is not the highest. Both numbers have another prime factor as well.';
        return hcfFb(v, 24, 36);
      },
      win: () => '12. Both numbers have two 2s and one 3: ' + mx('2 × 2 × 3 = 12') + '.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(sharePic(24, 36, { cap: capH(24, 36) }))); },
      solve() { ans.set(12); },
      recap: () => 'The HCF of 24 and 36 is ' + mx('2 × 2 × 3 = 12') + '.'
    };
  }
},

/* 11 */ {
  prompt: 'Does each problem need the HCF or the LCM?',
  why: () => whyBox(multPic(8, 12, 24, { hit: [24], la: 'One light, every 8 seconds', lb: 'The other light, every 12 seconds' }), 19, [
    'Sharing into equal groups, or fitting equal tiles: the answer divides into both numbers, so it is a common factor. The biggest is the HCF.',
    'Flashes that line up, or packs that match: both numbers divide into the answer, so it is a common multiple. The smallest is the LCM.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: '24 apples and 36 oranges go into identical bags, with none left over. What is the greatest number of bags?', ans: 0,
        why: [null, 'Look again at the apples and oranges. The number of bags has to divide into 24 and into 36, so it cannot be more than 24. Is that a factor or a multiple?'] },
      { lab: 'One light flashes every 8 seconds and another every 12 seconds. They flash together now. When do they next flash together?', ans: 1,
        why: ['Look again at the lights. The answer is a number of seconds in the 8 times table and in the 12 times table, so it is at least 12. Is that a factor or a multiple?', null] },
      { lab: 'What is the largest square tile that fits a 40 cm by 60 cm space exactly?', ans: 0,
        why: [null, 'Look again at the square tile. Its side has to divide into 40 and into 60, so it cannot be longer than 40 cm. Is that a factor or a multiple?'] },
      { lab: 'Sausages come in packs of 10 and rolls in packs of 8. What is the smallest number of sausages that equals a number of rolls?', ans: 1,
        why: ['Look again at the sausages and rolls. The number bought is a whole number of 10s and a whole number of 8s, so it is at least 10. Is that a factor or a multiple?', null] }
    ], [HL, LL], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Splitting both numbers into equal parts needs the HCF. Finding where two repeating counts meet needs the LCM.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 12 */ {
  prompt: 'Sausages come in packs of 10 and rolls in packs of 8. You buy whole packs, and want exactly one roll for each sausage. What is the smallest number of sausages you can buy?',
  why: () => whyBox(multPic(10, 8, 80, { hit: [40, 80], la: 'Sausages, in packs of 10', lb: 'Rolls, in packs of 8' }), 20, [
    mx('10 = 2 × 5') + ' and ' + mx('8 = 2 × 2 × 2') + ' share a 2, so the LCM is ' + mx('2 × 5 × 2 × 2 = 40') + '.',
    '4 packs of sausages and 5 packs of rolls make 40 of each. ' + mx('10 × 8 = 80') + ' also matches, but it is double what is needed.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Number of sausages', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 40) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 80) return '80 sausages and 80 rolls do match: 8 packs of 10 and 10 packs of 8. But a smaller number matches too, because 10 and 8 share a factor of 2 and ' + mx('10 × 8') + ' uses it twice.';
        if (v === 2) return '2 is the HCF of 10 and 8. Sausages come in 10s, so you cannot buy 2. The answer is a multiple of 10 and a multiple of 8.';
        if (v === 18) return '18 is ' + mx('10 + 8') + ', one pack of each. That gives 10 sausages and only 8 rolls. The answer is a multiple of 10 and a multiple of 8.';
        if (v === 4 || v === 5) return v + ' is a number of packs. The question asks for the number of sausages, which is a multiple of 10 and a multiple of 8.';
        return lcmFb(v, 10, 8);
      },
      win: () => '40 sausages: 4 packs of 10, and 5 packs of 8 rolls. 40 is the LCM of 10 and 8.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(40); }
    };
  }
},

/* 13 */ {
  prompt: 'A space is 40 cm by 60 cm. What is the side length, in whole centimetres, of the largest square tile that covers it exactly with no tile cut?',
  why: () => whyBox(floorPic(20), 13, [
    'The side has to divide into 40 and into 60. ' + mx('40 = 2 × 2 × 2 × 5') + ' and ' + mx('60 = 2 × 2 × 3 × 5') + ' share ' + mx('2 × 2 × 5 = 20') + '.',
    'With 20 cm tiles, 3 fit across and 2 fit down. 10 cm tiles fit as well, but they are not the largest.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(floorPic()));
    const ans = makeAnswer(ctl, 'Side of the tile, in cm', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 20) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10 || v === 5 || v === 4 || v === 2 || v === 1) return v + ' cm tiles do fit exactly, but a larger square tile fits too. ' + v + ' is a common factor of 40 and 60, not the highest one.';
        if (v === 120) return '120 is the LCM of 40 and 60. A 120 cm tile is far bigger than the space. The side of the tile has to divide into 40 and into 60.';
        if (v === 40) return 'A 40 cm tile fits down the space, but ' + mx('60 ÷ 40') + ' is not a whole number, so a tile would have to be cut.';
        if (v === 60) return 'A 60 cm tile is taller than the 40 cm space. The side of the tile has to divide into 40 and into 60.';
        return hcfFb(v, 40, 60);
      },
      win: () => '20 cm, the HCF of 40 and 60. 3 tiles fit across and 2 fit down.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(floorPic(20))); },
      solve() { ans.set(20); }
    };
  }
},

/* 14 */ {
  prompt: 'Find the HCF of 8 and 15.',
  why: () => whyBox(sharePic(8, 15, { open: true }), 15, [
    mx('8 = 2 × 2 × 2') + ' and ' + mx('15 = 3 × 5') + ' have no prime factor in common, so no tile can be paired.',
    '1 divides into every whole number, so 8 and 15 still have one common factor. The HCF is 1.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(sharePic(8, 15, { open: true })));
    const ans = makeAnswer(ctl, 'HCF of 8 and 15', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 1) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 0) return 'No prime tile is shared, but the HCF is not 0: nothing can be divided by 0. Which number divides into every whole number?';
        return hcfFb(v, 8, 15);
      },
      win: () => '1. 8 and 15 share no prime factors, but 1 divides into every number.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(sharePic(8, 15, { open: true, cap: capH(8, 15) }))); },
      solve() { ans.set(1); }
    };
  }
},

/* 15 */ {
  prompt: mx('40 = 2<sup>3</sup> × 5') + ' and ' + mx('50 = 2 × 5<sup>2</sup>') + '. Find the HCF and the LCM of 40 and 50.',
  why: () => whyBox(sharePic(40, 50, { once: true, cap: capH(40, 50) + '<br>' + capL(40, 50) }), 16, [
    '40 and 50 share one 2 and one 5, so the HCF is ' + mx('2 × 5 = 10') + '.',
    'The LCM is the shared 10, times the two 2s left over from 40 and the 5 left over from 50: ' + mx('10 × 4 × 5 = 200') + '. ' + mx('40 × 50 = 2000') + ' is 10 times too big.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>HCF ' + mx('=') + ' {}</span><span>LCM ' + mx('=') + ' {}</span>', ctx, ['The HCF of 40 and 50', 'The LCM of 40 and 50']);
    return {
      check() {
        const v = bl.vals(), bad = [];
        if (v[0] !== 10) bad.push(0);
        if (v[1] !== 200) bad.push(1);
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 200 && v[1] === 10) return 'Those two numbers are in the wrong boxes. The HCF divides into 40 and 50, so it is the smaller one. Both numbers divide into the LCM, so it is the larger one.';
        if (bad[0] === 0) {
          const more = bad.length > 1 ? ' Then check the LCM.' : '';
          if (v[0] === 2 || v[0] === 5) return v[0] + ' is a common factor of 40 and 50, but it is not the highest. The two numbers share another prime factor as well as the ' + v[0] + '.' + more;
          return hcfFb(v[0], 40, 50) + more;
        }
        if (v[1] === 2000) return mx('40 × 50 = 2000') + ' is a common multiple, but it is not the lowest. The prime factors in your HCF are in both numbers, and ' + mx('40 × 50') + ' uses them twice. Use them once.';
        if (v[1] === 100) return '100 is a multiple of 50, but 40 does not divide into it: 40 has three 2s and ' + mx('100 = 2 × 2 × 5 × 5') + ' has only two.';
        return lcmFb(v[1], 40, 50);
      },
      win: () => 'HCF ' + mx('= 2 × 5 = 10') + ' and LCM ' + mx('= 2<sup>3</sup> × 5<sup>2</sup> = 200') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([10, 200]); }
    };
  }
},

/* 16 */ {
  prompt: '“What is the HCF of 8 and 12?” Agree or disagree with each student.',
  why: () => whyBox(sharePic(8, 12, { cap: capH(8, 12) }), 15, [
    '8 and 12 share two 2s, so the HCF is ' + mx('2 × 2 = 4') + '. Ben is right.',
    'Cam’s 2 is a common factor, but not the highest. Ava’s 24 is the lowest common multiple: 8 and 12 divide into it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“24. Both go into 24.”', agree: false,
        hint: 'Both do go into 24. Does that make 24 a factor of 8 and 12, or a multiple of them?', why: '24 is the lowest common multiple of 8 and 12. A factor of 8 cannot be bigger than 8.' },
      { who: who[1], say: '“4. ' + mx('8 = 2 × 2 × 2') + ' and ' + mx('12 = 2 × 2 × 3') + ' share ' + mx('2 × 2') + '.”', agree: true,
        hint: 'Check Ben’s prime factors. Is ' + mx('2 × 2') + ' in both numbers, and is anything else shared?', why: '8 and 12 share two 2s and nothing else, so the HCF is ' + mx('2 × 2 = 4') + '.' },
      { who: who[2], say: '“2, because 2 goes into both.”', agree: false,
        hint: '2 does go into both. Is it the highest number that does?', why: '2 is a common factor, but 4 divides into both as well, and 4 is higher.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben is right: the HCF of 8 and 12 is ' + mx('2 × 2 = 4') + '. Ava gave a common multiple, and Cam gave a common factor that is not the highest.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Common factors'], [4, 'Common multiples'], [9, 'Both']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Compare the prime factors of two numbers to find their HCF and their LCM.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('6') + '<span>A common factor divides into both numbers. The HCF is the biggest one: 6 for 12 and 18.</span></li>' +
    '<li>' + art('36') + '<span>A common multiple is in both times tables. The LCM is the smallest one: 36 for 12 and 18.</span></li>' +
    '<li>' + art('2 × 3') + '<span>HCF: multiply the prime factors the two numbers share.</span></li>' +
    '<li>' + art('2 × 3 × 2 × 3') + '<span>LCM: the shared prime factors once, times the rest. ' + mx('12 × 18 = 216') + ' would use them twice.</span></li></ul>'));
}
