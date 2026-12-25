// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['square number', 'square root'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"13": [3, 1, 0, 2], "15": [2, 0, 1, 3]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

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
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer sq-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';
// 7 squared and the square root of 49, set in the maths font.
const sq = n => '<span class="m sq-nw">' + n + '<sup>2</sup></span>';
const rt = n => '<span class="m sq-rt">√<span>' + n + '</span></span>';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sq-wy"><div class="sq-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sq-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- the square of tiles ---------- */
// An n by n square of tiles. Yellow tiles are a known square; blue is what is still to find (a ? on a side, or the new border).
// The tiles are one filled rectangle with grid lines over it, so a 20 by 20 square is still only a few shapes.
// o: { n: tiles along each side, side: the label on the top and left edges (default n; '?' is blue; '' for none),
//      plain: true hides the grid lines (the side cannot be counted), count: text shown in the middle (left out until the card is answered),
//      grow: true adds one row and one column in blue, making an (n + 1) by (n + 1) square; the edge labels then sit over the yellow part,
//      whole: with grow, label the whole new side with this text, parts: true (with grow) labels the new column, the new row and the corner tile }
const SQS = 180, SQX = 38, SQY = 34;
function sqSvg(o) {
  const N = o.n + (o.grow ? 1 : 0), t = SQS / N, a = o.n * t, f = v => (+v.toFixed(2));
  let s = '<rect class="sq-y" x="' + SQX + '" y="' + SQY + '" width="' + f(a) + '" height="' + f(a) + '"/>';
  if (o.grow) {
    s += '<rect class="sq-b" x="' + f(SQX + a) + '" y="' + SQY + '" width="' + f(t) + '" height="' + f(a) + '"/>' +
      '<rect class="sq-b" x="' + SQX + '" y="' + f(SQY + a) + '" width="' + f(a) + '" height="' + f(t) + '"/>' +
      '<rect class="sq-b c" x="' + f(SQX + a) + '" y="' + f(SQY + a) + '" width="' + f(t) + '" height="' + f(t) + '"/>';
  }
  if (!o.plain) {
    let d = '';
    for (let i = 1; i < N; i++) d += 'M' + f(SQX + i * t) + ' ' + SQY + 'v' + SQS + 'M' + SQX + ' ' + f(SQY + i * t) + 'h' + SQS;
    s += '<path class="sq-g" d="' + d + '"/>';
  }
  s += '<rect class="sq-o" x="' + SQX + '" y="' + SQY + '" width="' + SQS + '" height="' + SQS + '"/>';
  if (o.grow) s += '<path class="sq-gl" d="M' + f(SQX + a) + ' ' + SQY + 'v' + f(a) + 'h' + f(-a) + '"/>';
  const lab = o.whole || (o.side == null ? String(o.n) : o.side), span = o.grow && !o.whole ? a : SQS;
  if (lab) {
    const q = lab === '?' ? ' q' : '';
    s += '<path class="sq-br" d="M' + (SQX + 1) + ' ' + (SQY - 5) + 'v-5h' + f(span - 2) + 'v5"/><text class="sq-sl' + q + '" x="' + f(SQX + span / 2) + '" y="' + (SQY - 15) + '" text-anchor="middle">' + lab + '</text>' +
      '<path class="sq-br" d="M' + (SQX - 5) + ' ' + (SQY + 1) + 'h-5v' + f(span - 2) + 'h5"/><text class="sq-sl' + q + '" x="' + (SQX - 15) + '" y="' + f(SQY + span / 2 + 6) + '" text-anchor="end">' + lab + '</text>';
  }
  if (o.grow && o.parts) {
    s += '<text class="sq-pl" x="' + (SQX + SQS + 7) + '" y="' + f(SQY + a / 2 + 5) + '">' + o.n + '</text>' +
      '<text class="sq-pl" x="' + f(SQX + a / 2) + '" y="' + (SQY + SQS + 18) + '" text-anchor="middle">' + o.n + '</text>' +
      '<text class="sq-pl" x="' + (SQX + SQS + 7) + '" y="' + (SQY + SQS + 18) + '">1</text>';
  }
  if (o.count) {
    const cx = SQX + (o.grow ? a : SQS) / 2, cy = SQY + (o.grow ? a : SQS) / 2, w = String(o.count).length * 9.6 + 18;
    s += '<rect class="sq-pill" x="' + f(cx - w / 2) + '" y="' + f(cy - 15) + '" width="' + f(w) + '" height="30" rx="15"/><text class="sq-ct" x="' + f(cx) + '" y="' + f(cy + 6) + '" text-anchor="middle">' + o.count + '</text>';
  }
  const say = o.plain ? 'A square of tiles with no grid lines' + (lab ? ', its sides labelled ' + (lab === '?' ? 'with a question mark' : lab) : '')
    : o.grow ? 'A square with ' + o.n + ' rows of ' + o.n + ' yellow tiles, and one more row and one more column of blue tiles around two of its sides'
    : 'A square with ' + o.n + ' rows of ' + o.n + ' tiles';
  return '<svg class="sq-svg" viewBox="0 0 ' + (SQX + SQS + (o.grow && o.parts ? 30 : 8)) + ' ' + (SQY + SQS + (o.grow && o.parts ? 26 : 6)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const sqPic = o => '<div class="sq-box">' + sqSvg(o) + '</div>';
// The square on a card. set(changes) redraws it.
function makeSquare(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="sq-box"></div>');
  box.innerHTML = sqSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = sqSvg(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

/* ---------- number line of square roots ---------- */
// A still number line of whole numbers, each with its square underneath.
// o: { lo, hi, vals: true shows each square's value (6² = 36); false shows only 6², pt: { v, lab } a blue point for a root still to place }
const RLX = (o, v) => 50 + (v - o.lo) / (o.hi - o.lo) * 380;
function rootSvg(o) {
  const Y = 44;
  let s = '<line class="sq-ax" x1="16" y1="' + Y + '" x2="464" y2="' + Y + '"/><path class="sq-ar" d="M23 ' + (Y - 6) + 'L16 ' + Y + 'L23 ' + (Y + 6) + '"/><path class="sq-ar" d="M457 ' + (Y - 6) + 'L464 ' + Y + 'L457 ' + (Y + 6) + '"/>';
  for (let v = o.lo; v <= o.hi; v++) {
    const x = RLX(o, v).toFixed(1);
    s += '<line class="sq-mk" x1="' + x + '" y1="' + (Y - 8) + '" x2="' + x + '" y2="' + (Y + 8) + '"/><text class="sq-lb" x="' + x + '" y="' + (Y + 28) + '" text-anchor="middle">' + v + '</text>' +
      '<text class="sq-sv" x="' + x + '" y="' + (Y + 50) + '" text-anchor="middle">' + v + '<tspan dy="-5" font-size="10">2</tspan>' + (o.vals ? '<tspan dy="5"> = ' + v * v + '</tspan>' : '') + '</text>';
  }
  if (o.pt) {
    const x = RLX(o, o.pt.v).toFixed(1);
    s += '<circle class="sq-pt" cx="' + x + '" cy="' + Y + '" r="7"/><text class="sq-ptl" x="' + x + '" y="' + (Y - 16) + '" text-anchor="middle">' + o.pt.lab + '</text>';
  }
  return '<svg class="sq-line" viewBox="0 0 480 104" role="img" aria-label="Number line from ' + o.lo + ' to ' + o.hi + ', with the square of each whole number written under it' +
    (o.pt ? ', and a point between ' + Math.floor(o.pt.v) + ' and ' + Math.ceil(o.pt.v) : '') + '">' + s + '</svg>';
}
const rootPic = o => '<div class="sq-linebox">' + rootSvg(o) + '</div>';
function makeRoot(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="sq-linebox"></div>');
  box.innerHTML = rootSvg(o);
  host.append(box);
  return { set(x) { Object.assign(o, x); box.innerHTML = rootSvg(o); } };
}

/* ---------- match ---------- */
// One row for each item, with every option as a button. items: [{ name: html, say: words for a screen reader, want: index of the right option }]
function makeMatch(host, items, opts, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const wrap = h('<div class="sq-match"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="sq-mr"><span class="sq-mn">' + it.name + ' <span class="m">=</span></span>' +
      '<div class="sq-opts" role="group" aria-label="Value of ' + it.say + '">' + opts.map(o => '<button type="button" class="sq-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.sq-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

/* ---------- cards ---------- */
// Marks a side length typed for a square of `tiles` tiles: a side that is too short or too long is told what its own square would hold.
const sideHint = (v, tiles, unit) => v === 1 ? 'A square with 1 tile along each side is a single tile. Try a longer side.' : v * v < tiles
  ? 'A square with ' + v + ' ' + unit + ' along each side has ' + mx(v + ' × ' + v + ' = ' + v * v) + ' ' + unit + ', which is fewer than ' + tiles + '. Try a longer side.'
  : 'A square with ' + v + ' ' + unit + ' along each side has ' + mx(v + ' × ' + v + ' = ' + v * v) + ' ' + unit + ', which is more than ' + tiles + '. Try a shorter side.';
const MATCH_N = [11, 15, 12, 18], MATCH_OPTS = [121, 144, 225, 324], MATCH_WANT = [0, 2, 1, 3];
const L58 = { lo: 5, hi: 8 };
const SQ43 = 6.557, SQ90 = 9.487, SQ30 = 5.477;       // square roots to 3 decimal places, used only to place a point on a line

const cards = [

/* 1 */ {
  prompt: 'A square patio has 5 rows of 5 pavers. How many pavers is that?',
  sub: 'Order too few pavers and the patio cannot be finished.',
  why: () => whyBox(sqPic({ n: 5, count: '25' }), 11, [
    'There are 5 rows, and each row has 5 pavers.',
    mx('5 × 5 = 25') + ' pavers.'
  ]),
  then: {
    prompt: 'One more row and one more column are added, in blue, to make a 6 by 6 square. How many pavers are there now?',
    why: () => whyBox(sqPic({ n: 5, grow: true, count: '25', parts: true }), 12, [
      'The new square has 6 rows of 6: ' + mx('6 × 6 = 36') + ' pavers.',
      'Or start from 25. The blue border adds a column of 5, a row of 5 and 1 corner paver: ' + mx('25 + 5 + 5 + 1 = 36') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pic = p1.pic;
      pic.mark('');
      pic.set({ grow: true, whole: '6', count: '' });
      const ans = makeAnswer(ctl, 'Pavers now:', ctx);
      const six = 'The new patio has 6 rows, with 6 pavers in each row.';
      return {
        check() {
          const v = ans.value();
          if (v === 36) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 27) return '27 adds only 2 pavers to the 25. A new row and a new column are each a whole line of pavers. ' + six;
          if (v === 30) return '30 adds one line of 5 to the 25, or counts 6 rows of 5. There are two blue lines and a corner paver. ' + six;
          if (v === 35) return '35 adds a row of 5 and a column of 5 to the 25. Look at the corner where the blue row and the blue column meet.';
          if (v === 12) return '12 is 6 + 6, or 6 × 2: that is only two rows of 6. ' + six;
          if (v === 11) return '11 is the number of blue pavers. The question asks for all the pavers, yellow and blue.';
          if (v === 25) return '25 is the patio before the blue pavers were added. ' + six;
          return six + ' Multiply.';
        },
        win: () => '36. 6 rows of 6 is ' + mx('6 × 6 = 36') + '.',
        won() { ans.mark('good'); ans.lock(); pic.set({ parts: true }); pic.mark('good'); },
        solve() { ans.set(36); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 5 });
    const ans = makeAnswer(ctl, 'Pavers:', ctx);
    const rows = 'There are 5 rows, with 5 pavers in each row.';
    return {
      pic,
      check() {
        const v = ans.value();
        if (v === 25) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10) return '10 is 5 + 5, or 5 × 2: that is only two rows of 5. ' + rows;
        if (v === 20) return '20 is 4 lots of 5, like counting 5 along each of the four sides. Count rows instead. ' + rows;
        if (v === 16) return '16 is the number of pavers around the edge. The pavers in the middle count as well. ' + rows;
        if (v === 5) return '5 is the number of pavers in one row. There are 5 rows.';
        return rows + ' Multiply.';
      },
      win: () => '25. 5 rows of 5 is ' + mx('5 × 5 = 25') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ count: '25' }); pic.mark('good'); },
      solve() { ans.set(25); },
      recap: () => 'The 5 by 5 patio has ' + mx('5 × 5 = 25') + ' pavers.'
    };
  }
},

/* 2 */ {
  prompt: 'This square has 7 rows of 7 tiles. The number of tiles is written ' + sq(7) + '. What is ' + sq(7) + '?',
  why: () => whyBox(sqPic({ n: 7, count: '49' }), 11, [
    sq(7) + ' means 7 rows of 7: ' + mx('7 × 7 = 49') + '.',
    mx('7 × 2 = 14') + ' would be only two rows of 7.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 7 });
    const ans = makeAnswer(ctl, sq(7) + ' <span class="m">=</span>', ctx);
    const rows = sq(7) + ' is 7 rows of 7.';
    return {
      check() {
        const v = ans.value();
        if (v === 49) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 14) return '14 is 7 × 2, which is two rows of 7. Look at the square: ' + rows;
        if (v === 9) return '9 is 7 + 2. The small 2 is not added to the 7. ' + rows;
        if (v === 72) return 'The small 2 is not a digit of the number. ' + rows;
        if (v === 42 || v === 56) return v + ' is ' + v / 7 + ' rows of 7. Count the rows in the square.';
        if (v === 7) return '7 is one row. ' + rows;
        if (v === 28) return '28 is 4 lots of 7, like counting 7 along each of the four sides. ' + rows;
        return rows + ' Multiply 7 by 7.';
      },
      win: () => '49. ' + sq(7) + ' is 7 rows of 7: ' + mx('7 × 7 = 49') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ count: '49' }); pic.mark('good'); },
      solve() { ans.set(49); }
    };
  }
},

/* 3 */ {
  prompt: 'Which of these numbers of tiles can be arranged to make a square? Choose every one that can.',
  why: () => whyBox('<div class="sq-row">' + sqPic({ n: 4, count: '16' }) + sqPic({ n: 8, count: '64' }) + sqPic({ n: 9, count: '81' }) + '</div>', 21, [
    mx('16 = 4 × 4') + ', ' + mx('64 = 8 × 8') + ' and ' + mx('81 = 9 × 9') + ', so each makes a square.',
    '20 is between ' + mx('4 × 4 = 16') + ' and ' + mx('5 × 5 = 25') + '. 48 is between ' + mx('6 × 6 = 36') + ' and ' + mx('7 × 7 = 49') + '. Neither makes a square.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['16', '64', '81', '20', '48'], ctx, true);
    ch.wrap.classList.add('sq-five');
    const find = 'For each number, look for a whole number that multiplies by itself to make it.';
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 3 && has(0) && has(1) && has(2)) return true;
        if (has(3)) { ch.mark(3, 'bad'); return '20 tiles make 4 rows of 5, but that is not a square. ' + mx('4 × 4 = 16') + ' is too few and ' + mx('5 × 5 = 25') + ' is too many.' + (has(4) ? ' Check 48 the same way.' : ''); }
        if (has(4)) { ch.mark(4, 'bad'); return '48 tiles make 6 rows of 8, but that is not a square. ' + mx('6 × 6 = 36') + ' is too few and ' + mx('7 × 7 = 49') + ' is too many.'; }
        return 'Every number you chose makes a square, but you have left out at least one. ' + find;
      },
      win: () => '16, 64 and 81. ' + mx('4 × 4 = 16') + ', ' + mx('8 × 8 = 64') + ' and ' + mx('9 × 9 = 81') + '.',
      won() { [0, 1, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1, 2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>square number</b> is a number of tiles that makes a square. ' + mx('7<sup>2</sup> = 7 × 7 = 49') + ', read “7 squared”.',
  sub: 'The small 2 does not mean “times 2”. ' + sq(7) + ' is 7 rows of 7, not 2 rows of 7.',
  show(stage) { stage.append(h(sqPic({ n: 7, count: '49' }))); }
},

/* 5 */ {
  prompt: 'A square is made from 81 tiles. How many tiles are along each side?',
  why: () => whyBox(sqPic({ n: 9, count: '81' }), 11, [
    'The side multiplied by itself must make 81, and ' + mx('9 × 9 = 81') + '.',
    'About half of 81 is 40, but that is not the side: a square with 40 tiles along each side would have ' + mx('40 × 40 = 1600') + ' tiles.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 9, plain: true, side: '?', count: '81 tiles' });
    const ans = makeAnswer(ctl, 'Tiles along each side:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 9) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 40 || v === 41) return 'That is about half of 81. Halving makes two equal piles, not a square: ' + v + ' rows of ' + v + ' tiles would be far more than 81. Which number multiplied by itself makes 81?';
        if (v === 20) return '20 is about 81 ÷ 4, which shares the tiles between the four sides. But the tiles fill the whole square: 20 rows of 20 would be 400 tiles. Which number multiplied by itself makes 81?';
        if (v === 81) return '81 is all the tiles. They are arranged in equal rows, with as many rows as there are tiles in a row.';
        if (v === 0) return 'A square with no tiles along a side has no tiles at all. Which number multiplied by itself makes 81?';
        return sideHint(v, 81, 'tiles');
      },
      win: () => '9. ' + mx('9 × 9 = 81') + ', so 81 tiles make 9 rows of 9.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '9', count: '81' }); pic.mark('good'); },
      solve() { ans.set(9); }
    };
  }
},

/* 6 */ {
  prompt: 'The side length of a square made from 144 tiles is written ' + rt(144) + '. What is ' + rt(144) + '?',
  why: () => whyBox(sqPic({ n: 12, count: '144' }), 11, [
    rt(144) + ' is the number that multiplies by itself to make 144: ' + mx('12 × 12 = 144') + '.',
    'Half of 144 is 72, but ' + mx('72 × 72 = 5184') + ', which is far more than 144.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 12, plain: true, side: '?', count: '144 tiles' });
    const ans = makeAnswer(ctl, rt(144) + ' <span class="m">=</span>', ctx);
    const which = 'Look for the number that multiplies by itself to make 144.';
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 72) return 'Half of 144 is 72, but 72 × 72 is far more than 144. The side of the square is not half of its tiles. ' + which;
        if (v === 36) return '36 is 144 ÷ 4, which shares the tiles between the four sides. But the tiles fill the whole square, and 36 × 36 is far more than 144. ' + which;
        if (v === 144) return '144 is all the tiles. ' + which;
        if (v === 288) return '288 is 144 × 2. The side of the square is much smaller than the number of tiles. ' + which;
        if (v === 0) return which;
        return sideHint(v, 144, 'tiles');
      },
      win: () => '12. ' + mx('12 × 12 = 144') + ', so ' + rt(144) + mx(' = 12') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '12', count: '144' }); pic.mark('good'); },
      solve() { ans.set(12); }
    };
  }
},

/* 7 */ {
  prompt: 'What is ' + sq(13) + '?',
  sub: 'The square has 13 rows of 13 tiles.',
  why: () => whyBox(sqPic({ n: 13, count: '169' }), 11, [
    sq(13) + ' is 13 rows of 13. ' + mx('13 × 10 = 130') + ' and ' + mx('13 × 3 = 39') + '.',
    mx('130 + 39 = 169') + ', so ' + mx('13<sup>2</sup> = 169') + '.'
  ]),
  then: {
    prompt: 'The next square number is ' + mx('14<sup>2</sup> = 196') + '. So what is ' + rt(196) + '?',
    why: () => whyBox(sqPic({ n: 14, count: '196' }), 11, [
      '196 tiles make 14 rows of 14, so the side length is 14.',
      rt(196) + mx(' = 14') + ' because ' + mx('14 × 14 = 196') + '. Half of 196 is 98, and 98 × 98 is far more than 196.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pic = p1.pic;
      pic.mark('');
      pic.set({ n: 14, plain: true, side: '?', count: '196 tiles' });
      const ans = makeAnswer(ctl, rt(196) + ' <span class="m">=</span>', ctx);
      const told = 'Which number multiplied by itself makes 196? The question tells you.';
      return {
        check() {
          const v = ans.value();
          if (v === 14) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 98) return '98 is half of 196. The side of a square is not half of its tiles: 98 × 98 is far more than 196. ' + told;
          if (v === 49) return '49 is 196 ÷ 4, which shares the tiles between the four sides. But the tiles fill the whole square. ' + told;
          if (v === 196) return '196 is all the tiles. ' + rt(196) + ' is the number of tiles along one side. ' + told;
          if (v === 13) return '13 is the side of the last square: ' + mx('13 × 13 = 169') + '. This square has 196 tiles.';
          if (v === 28) return '28 is double the side of this square. ' + rt(196) + ' is the side itself: the number that multiplies by itself to make 196.';
          if (v === 392) return '392 is 196 × 2. The side of the square is much smaller than the number of tiles. ' + told;
          return told;
        },
        win: () => '14. ' + mx('14 × 14 = 196') + ', so ' + rt(196) + mx(' = 14') + '.',
        won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '14', count: '196' }); pic.mark('good'); },
        solve() { ans.set(14); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 13 });
    const ans = makeAnswer(ctl, sq(13) + ' <span class="m">=</span>', ctx);
    const split = sq(13) + ' is 13 rows of 13. Work out 13 × 10 and 13 × 3, then add them.';
    return {
      pic,
      check() {
        const v = ans.value();
        if (v === 169) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 26) return '26 is 13 × 2, which is two rows of 13. ' + split;
        if (v === 109) return '109 is 10 × 10 and 3 × 3 added together. That squares the two digits one at a time and leaves out part of the square. ' + split;
        if (v === 19) return '19 is 1 × 1 and 3 × 3 written side by side. Squaring the digits one at a time does not square the number. ' + split;
        if (v === 39) return '39 is 13 × 3, which is only 3 rows of 13. There are 13 rows.';
        if (v === 130) return '130 is 13 × 10, which is only 10 rows of 13. There are 3 more rows.';
        if (v === 156) return '156 is 12 rows of 13. There are 13 rows.';
        if (v === 15) return '15 is 13 + 2. The small 2 is not added to the 13. ' + split;
        return split;
      },
      win: () => '169. ' + mx('13 × 10 = 130') + ', ' + mx('13 × 3 = 39') + ' and ' + mx('130 + 39 = 169') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ count: '169' }); pic.mark('good'); },
      solve() { ans.set(169); },
      recap: () => mx('13<sup>2</sup> = 13 × 13 = 169') + '.'
    };
  }
},

/* 8 */ {
  prompt: 'What is ' + sq(20) + '?',
  why: () => whyBox(sqPic({ n: 20, count: '400' }), 11, [
    sq(20) + ' is 20 rows of 20. ' + mx('2 × 20 = 40') + ', and 20 rows is ten times as many as 2 rows.',
    mx('20 × 20 = 400') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 20 });
    const ans = makeAnswer(ctl, sq(20) + ' <span class="m">=</span>', ctx);
    const rows = sq(20) + ' is 20 rows of 20.';
    return {
      check() {
        const v = ans.value();
        if (v === 400) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 40) return '40 is 20 × 2, which is two rows of 20. ' + rows;
        if (v === 200) return '200 is 20 × 10, which is 10 rows of 20. ' + rows;
        if (v === 4000) return '4000 has one zero too many. Each 20 has one zero: how many zeros should 20 × 20 have?';
        if (v === 22) return '22 is 20 + 2. The small 2 is not added to the 20. ' + rows;
        if (v === 80) return '80 is 4 lots of 20, like counting 20 along each of the four sides. ' + rows;
        return rows + ' Work out 2 rows of 20, then make it ten times as many.';
      },
      win: () => '400. 20 rows of 20 is ' + mx('20 × 20 = 400') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ count: '400' }); pic.mark('good'); },
      solve() { ans.set(400); }
    };
  }
},

/* 9 */ {
  prompt: 'Match each square to its value.',
  why: () => whyBox('<div class="sq-eqs">' + MATCH_N.map(n => '<p>' + mx(n + '<sup>2</sup> = ' + n * n) + '</p>').join('') + '</div>', 8, [
    mx('11 × 11 = 110 + 11 = 121') + ' and ' + mx('12 × 12 = 120 + 24 = 144') + '.',
    mx('15 × 15 = 150 + 75 = 225') + ' and ' + mx('18 × 18 = 180 + 144 = 324') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const mt = makeMatch(ctl, MATCH_N.map((n, i) => ({ name: sq(n), say: n + ' squared', want: MATCH_WANT[i] })), MATCH_OPTS, ctx);
    const how = { 11: 'Work out 11 × 10, then add one more 11.', 15: 'Work out 15 × 10 and 15 × 5, then add them.', 12: 'Work out 12 × 10 and 12 × 2, then add them.', 18: 'Work out 18 × 10 and 18 × 8, then add them.' };
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => mt.bad(i));
        const i = wrong[0], n = MATCH_N[i], p = MATCH_OPTS[mt.picks()[i]];
        return 'Look at ' + sq(n) + '. ' + p + ' is too ' + (p > n * n ? 'big' : 'small') + ' for ' + n + ' rows of ' + n + '. ' + how[n] +
          (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
      },
      win: () => mx('11<sup>2</sup> = 121') + ', ' + mx('15<sup>2</sup> = 225') + ', ' + mx('12<sup>2</sup> = 144') + ' and ' + mx('18<sup>2</sup> = 324') + '.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>square root</b> undoes squaring: ' + rt(81) + mx(' = 9') + ' because ' + mx('9<sup>2</sup> = 81') + '.',
  sub: 'The square number is the number of tiles. Its square root is the side length. A square root is not a half.',
  show(stage) { stage.append(h(sqPic({ n: 9, count: '81' }))); }
},

/* 11 */ {
  prompt: '43 is not a square number, so its square root, ' + rt(43) + ', is not a whole number. Which two square numbers, next to each other on the line, is 43 between?',
  sub: 'The line shows 5, 6, 7 and 8. Under each one is its square, still to be worked out.',
  why: () => whyBox(rootPic(Object.assign({ vals: true }, L58)), 24, [
    mx('6<sup>2</sup> = 36') + ' and ' + mx('7<sup>2</sup> = 49') + '.',
    '43 is more than 36 and less than 49, so it lies between those two square numbers.'
  ]),
  then: {
    prompt: 'So ' + rt(43) + ' is between which two whole numbers that are next to each other?',
    why: () => whyBox(rootPic(Object.assign({ vals: true, pt: { v: SQ43, lab: '√43' } }, L58)), 24, [
      'A square with 43 tiles would have a side longer than 6 (36 tiles) and shorter than 7 (49 tiles).',
      'So ' + rt(43) + ' is between 6 and 7. It is not 21.5: halving does not find a square root.'
    ]),
    build(stage, ctl, ctx, p1) {
      const line = p1.line;
      const bl = makeBlanks(ctl, '<span>' + rt(43) + ' is between</span>{}<span>and</span>{}', ctx, ['The smaller whole number', 'The larger whole number']);
      const use = 'Use the line: 43 is between 36 and 49, so ' + rt(43) + ' is between the square roots of 36 and 49.';
      return {
        check() {
          const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
          if (a === 6 && b === 7) return true;
          bl.mark('bad');
          if (isNaN(a) || isNaN(b)) return WHOLES;
          if (a === 21 && b === 22) return 'Half of 43 is 21.5, which is between 21 and 22. But a square root is not a half: 21 × 21 is 441, far more than 43. ' + use;
          if (a === 36 && b === 49) return '36 and 49 are the square numbers on each side of 43. ' + rt(43) + ' is a side length, so it is between the square roots of 36 and 49.';
          if (a === 42 && b === 44) return '42 and 44 are on each side of 43 itself. ' + rt(43) + ' is much smaller than 43. ' + use;
          if (a === 5 && b === 6) return mx('6 × 6 = 36') + ', which is less than 43. So ' + rt(43) + ' is more than 6.';
          if (a === 7 && b === 8) return mx('7 × 7 = 49') + ', which is more than 43. So ' + rt(43) + ' is less than 7.';
          if (a * a < 43 && b * b > 43) return 'True, but ' + rt(43) + ' can be trapped between two whole numbers that are next to each other. ' + use;
          return use;
        },
        win: () => 'Between 6 and 7. ' + mx('6<sup>2</sup> = 36') + ' and ' + mx('7<sup>2</sup> = 49') + ', and 43 is between 36 and 49.',
        won() { bl.mark('good'); bl.lock(); line.set({ pt: { v: SQ43, lab: '√43' } }); },
        solve() { bl.set([6, 7]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const line = makeRoot(stage, Object.assign({ vals: false }, L58));
    const bl = makeBlanks(ctl, '<span>43 is between</span>{}<span>and</span>{}', ctx, ['The square number below 43', 'The square number above 43']);
    const square = 'Square each number on the line: 5 × 5, 6 × 6, 7 × 7 and 8 × 8. Then find the two results on each side of 43.';
    const isSq = x => Number.isInteger(Math.sqrt(x));
    return {
      line,
      check() {
        const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
        if (a === 36 && b === 49) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return WHOLES;
        if (a === 6 && b === 7) return '6 and 7 are whole numbers on the line. This question asks for their squares.';
        if (a === 42 && b === 44) return '42 and 44 are on each side of 43, but they are not square numbers. ' + square;
        if (a === 21 && b === 22) return 'Half of 43 is 21.5, but 21 and 22 are not square numbers. ' + square;
        if (isSq(a) && isSq(b) && a < 43 && b > 43) return 'Both are square numbers and 43 is between them, but there is a square number closer to 43. ' + square;
        if (isSq(a) && isSq(b)) return 'Both are square numbers, but 43 is not between them. ' + square;
        if (!isSq(a) && !isSq(b)) return 'Neither of those is a square number. ' + square;
        return (isSq(a) ? b : a) + ' is not a square number. ' + square;
      },
      win: () => '36 and 49. ' + mx('6<sup>2</sup> = 36') + ' is less than 43, and ' + mx('7<sup>2</sup> = 49') + ' is more than 43.',
      won() { bl.mark('good'); bl.lock(); line.set({ vals: true }); },
      solve() { bl.set([36, 49]); },
      recap: () => '43 is between ' + mx('6<sup>2</sup> = 36') + ' and ' + mx('7<sup>2</sup> = 49') + '.'
    };
  }
},

/* 12 */ {
  prompt: rt(90) + ' is between which two whole numbers that are next to each other?',
  why: () => whyBox(rootPic({ lo: 8, hi: 11, vals: true, pt: { v: SQ90, lab: '√90' } }), 24, [
    mx('9<sup>2</sup> = 81') + ' and ' + mx('10<sup>2</sup> = 100') + ', and 90 is between 81 and 100.',
    'So ' + rt(90) + ' is between 9 and 10. Half of 90 is 45, but ' + mx('45 × 45 = 2025') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>' + rt(90) + ' is between</span>{}<span>and</span>{}', ctx, ['The smaller whole number', 'The larger whole number']);
    const find = 'Find the two square numbers on each side of 90. Their square roots are the two whole numbers.';
    return {
      check() {
        const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
        if (a === 9 && b === 10) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return WHOLES;
        if (a >= 44 && b <= 46) return 'Half of 90 is 45. But a square root is not a half: 45 × 45 is 2025, far more than 90. ' + find;
        if (a === 81 && b === 100) return '81 and 100 are the square numbers on each side of 90. ' + rt(90) + ' is between their square roots.';
        if (a === 89 && b === 91) return '89 and 91 are on each side of 90 itself. ' + rt(90) + ' is much smaller than 90. ' + find;
        if (a === 8 && b === 9) return mx('9 × 9 = 81') + ', which is less than 90. So ' + rt(90) + ' is more than 9.';
        if (a === b) return 'Type two different whole numbers, one on each side of ' + rt(90) + '. ' + find;
        if (a * a > 90) return mx(a + ' × ' + a + ' = ' + a * a) + ', which is already more than 90. So ' + rt(90) + ' is less than ' + a + '.';
        if (b * b < 90) return mx(b + ' × ' + b + ' = ' + b * b) + ', which is still less than 90. So ' + rt(90) + ' is more than ' + b + '.';
        return 'True, but those two numbers are not next to each other. ' + find;
      },
      win: () => 'Between 9 and 10. ' + mx('9<sup>2</sup> = 81') + ' and ' + mx('10<sup>2</sup> = 100') + ', and 90 is between 81 and 100.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([9, 10]); }
    };
  }
},

/* 13 */ {
  prompt: 'A square garden has an area of 30 m<sup>2</sup>. How long is each side?',
  why: () => whyBox(rootPic({ lo: 4, hi: 7, vals: true, pt: { v: SQ30, lab: '√30' } }), 24, [
    'The area of a square is side × side, so the side is ' + rt(30) + '. ' + mx('5 × 5 = 25') + ' and ' + mx('6 × 6 = 36') + '.',
    '30 is between 25 and 36, so the side is between 5 m and 6 m.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Between 5 m and 6 m', 'Exactly 15 m', 'Between 6 m and 7 m', 'Exactly 7.5 m'], ctx);
    const side = 'The area of a square is side × side. Look for a side that multiplies by itself to make about 30.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '15 is half of 30. But a garden 15 m along each side has an area of ' + mx('15 × 15 = 225') + ' m<sup>2</sup>. ' + side;
        if (s === 2) return mx('6 × 6 = 36') + ', which is already more than 30. So each side is shorter than 6 m.';
        return '7.5 is 30 ÷ 4, which shares the 30 between the four sides. But 30 m<sup>2</sup> is the area inside the garden, not the distance around it. ' + side;
      },
      win: () => 'Between 5 m and 6 m. ' + mx('5 × 5 = 25') + ' and ' + mx('6 × 6 = 36') + ', and 30 is between 25 and 36.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 14 */ {
  prompt: 'The square numbers 1, 4, 9, 16, 25 go up by 3, 5, 7, 9. The blue border turns a 10 by 10 square into an 11 by 11 square. How many tiles are in the blue border?',
  why: () => whyBox(sqPic({ n: 10, grow: true, count: '100', parts: true }), 12, [
    'A column of 10, a row of 10 and 1 corner tile: ' + mx('10 + 10 + 1 = 21') + '. Check: ' + mx('11<sup>2</sup> − 10<sup>2</sup> = 121 − 100 = 21') + '.',
    'Each border is 2 tiles bigger than the one before, so the square numbers go up by the odd numbers 3, 5, 7, 9 and so on.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 10, grow: true });
    const ans = makeAnswer(ctl, 'Blue tiles:', ctx);
    const parts = 'Count the blue column, the blue row and the corner tile, each once.';
    return {
      check() {
        const v = ans.value();
        if (v === 21) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 11) return '11 is one side of the new square: one blue line with the corner tile. The border has two lines. ' + parts;
        if (v === 10) return '10 is one blue line beside the yellow square. The border also has a second line and a corner tile.';
        if (v === 20) return '20 is 10 + 10: the blue column and the blue row. Look at the corner where they meet.';
        if (v === 22) return '22 is 11 + 11, which counts the corner tile twice. ' + parts;
        if (v === 121) return '121 is every tile in the new square. The question asks only for the blue ones.';
        if (v === 100) return '100 is the yellow square. The question asks for the blue tiles around it.';
        if (v === 2 || v === 1) return 'The border is a whole row and a whole column of tiles, not ' + (v === 1 ? 'one tile' : 'two tiles') + '. ' + parts;
        return parts;
      },
      win: () => '21. ' + mx('10 + 10 + 1 = 21') + ', and ' + mx('100 + 21 = 121') + ', which is ' + sq(11) + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ parts: true, count: '100' }); pic.mark('good'); },
      solve() { ans.set(21); }
    };
  }
},

/* 15 */ {
  prompt: 'Square numbers end only in 0, 1, 4, 5, 6 or 9. Which of these cannot be a square number?',
  why: () => whyBox('<div class="sq-ends">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => { const v = String(n * n); return '<span class="m">' + v.slice(0, -1) + '<b>' + v.slice(-1) + '</b></span>'; }).join('') + '</div>', 13, [
    'The squares of 1 to 10 end in 1, 4, 9, 6, 5, 6, 9, 4, 1 and 0. No square number ends in 2, 3, 7 or 8, so 447 cannot be one.',
    'The others are square numbers: ' + mx('23<sup>2</sup> = 529') + ', ' + mx('19<sup>2</sup> = 361') + ' and ' + mx('28<sup>2</sup> = 784') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const nums = [447, 529, 361, 784];
    const ch = makeChoices(ctl, nums.map(String), ctx);
    ch.wrap.classList.add('sq-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return nums[s] + ' ends in ' + nums[s] % 10 + ', and a square number can end in ' + nums[s] % 10 + '. Look for a last digit that is not in the list.';
      },
      win: () => '447. It ends in 7, and no square number ends in 7. The others are ' + mx('23<sup>2</sup> = 529') + ', ' + mx('19<sup>2</sup> = 361') + ' and ' + mx('28<sup>2</sup> = 784') + '.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 16 */ {
  prompt: '“What is ' + sq(9) + '?” Agree or disagree with each student.',
  why: () => whyBox(sqPic({ n: 8, grow: true, count: '64', parts: true }), 12, [
    sq(9) + ' is 9 rows of 9: ' + mx('9 × 9 = 81') + '. Doubling gives ' + mx('9 × 2 = 18') + ', which is only two rows of 9.',
    'Cam grows the 8 by 8 square: the border is ' + mx('8 + 8 + 1 = 17') + ' tiles, the same as 8 + 9, and ' + mx('64 + 17 = 81') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“18, because 9 × 2 = 18.”', agree: false,
        hint: 'Does the small 2 tell you to multiply by 2? Picture the square of tiles.', why: '9 × 2 is two rows of 9. ' + sq(9) + ' is 9 rows of 9.' },
      { who: who[1], say: '“81. It is 9 rows of 9.”', agree: true,
        hint: 'How many rows does a 9 by 9 square have, and how many tiles are in each row?', why: sq(9) + mx(' = 9 × 9 = 81') + '.' },
      { who: who[2], say: '“81. ' + sq(8) + ' is 64, and the border adds 8 + 9 = 17.”', agree: true,
        hint: 'Check Cam’s border: a new column of 8, a new row of 8 and a corner tile. Then add it to 64.', why: 'The border from ' + sq(8) + ' to ' + sq(9) + ' is ' + mx('8 + 8 + 1 = 17') + ' tiles, and ' + mx('64 + 17 = 81') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + mx('9<sup>2</sup> = 81') + '. Ava doubled, but squaring a number means multiplying it by itself.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Square arrays'], [4, 'Square roots'], [10, 'Between two whole numbers'], [13, 'Patterns']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A square number counts the tiles in a square, and its square root is the side length.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('7<sup>2</sup>') + '<span>A square number counts the tiles in a square: ' + mx('7<sup>2</sup> = 7 × 7 = 49') + '. Squaring is not doubling.</span></li>' +
    '<li>' + art(rt(81)) + '<span>The square root is the side length of that square: ' + rt(81) + mx(' = 9') + ' because ' + mx('9 × 9 = 81') + '. It is not a half.</span></li>' +
    '<li>' + art(rt(43)) + '<span>A square root that is not a whole number lies between two whole numbers: ' + rt(43) + ' is between 6 and 7.</span></li>' +
    '<li>' + art('+ 21') + '<span>Each square number is the one before plus the next odd number: ' + mx('100 + 21 = 121') + '.</span></li></ul>'));
}
