// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['numerator', 'denominator', 'simplest form'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="ef-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="ef-nw">' + f + after + '</span>' : f;
};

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
  const row = h('<div class="answer ef-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="ef-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// "a/b = ?/d" or "a/b = c/?" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="ef-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="ef-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The shaded parts go on top (the numerator). The parts in the whole strip go on the bottom (the denominator).';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="ef-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
    '<line x1="' + (x - w) + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/><text x="' + x + '" y="' + (y + 15) + '" text-anchor="middle">' + b + '</text></g>';
}

// Fraction strips stacked in a wall, so equal amounts end at the same place.
// rows: [{ n: equal parts, k: parts shaded from the left, name: label on the left,
//          cuts: c (each part cut into c smaller parts, dashed), groups: g (a thick line every g parts),
//          lab: [a, b] or '?' or '' (the fraction beside the strip; default k over n), tap: true (the student shades it), cap: text under it }]
const SW = 360, RH = 42;
function wallSvg(rows, live) {
  const L = rows.some(r => r.name) ? 50 : 8, R = 50;
  let y = 6, s = '';
  const say = [];
  rows.forEach((r, i) => {
    const c = r.cuts || 1, m = r.n * c, w = SW / m, on = r.k * c;
    if (r.name) s += '<text class="ef-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="ef-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = r.groups ? (j % r.groups === 0 ? 'ef-g' : 'ef-b thin') : (j % c === 0 ? 'ef-b' : 'ef-c');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="ef-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="ef-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (lab === '?') s += '<text class="ef-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="ef-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? r.name + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="ef-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="ef-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.ef-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ef-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ef-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el, true);
  });
  draw();
  host.append(box);
  return {
    k: i => rows[i].k,
    set(i, o) { Object.assign(rows[i], typeof o === 'number' ? { k: o } : o); draw(); },
    setRows(rs) { rows = rs.map(r => Object.assign({}, r)); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// Number line from 0 to 1. The top cut has one fixed point; the student taps a mark of the bottom cut.
// o: { top: { n, at, lab: [a, b] }, n: bottom cut, sel: chosen mark, lab: [a, b] shown under the chosen mark, cls: 'good' or 'bad' }
function nlSvg(o, live) {
  const X = v => 40 + v * 380, y = 62;
  let s = '<line class="ef-ax" x1="40" y1="' + y + '" x2="420" y2="' + y + '"/>';
  for (let k = 0; k <= o.top.n; k++) s += '<line class="ef-tk" x1="' + X(k / o.top.n) + '" y1="' + (y - 16) + '" x2="' + X(k / o.top.n) + '" y2="' + y + '"/>';
  for (let k = 0; k <= o.n; k++) {
    const x = X(k / o.n), on = o.sel === k;
    s += '<g class="ef-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + k + ' of ' + o.n + ', counting from 0"' : '') + '>' +
      (live ? '<rect class="ef-mhit" x="' + (x - 190 / o.n) + '" y="' + (y - 6) + '" width="' + (380 / o.n) + '" height="38"/>' : '') +
      '<line class="ef-tk s" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + 11) + '"/>' +
      '<path class="ef-pin" d="M' + x + ' ' + (y + 6) + 'l9 15h-18z"/></g>';
  }
  s += '<circle class="ef-fx" cx="' + X(o.top.at / o.top.n) + '" cy="' + y + '" r="7"/>' + svgFr(X(o.top.at / o.top.n), 26, o.top.lab[0], o.top.lab[1]);
  s += '<text class="ef-n" x="40" y="' + (y + 36) + '" text-anchor="middle">0</text><text class="ef-n" x="420" y="' + (y + 36) + '" text-anchor="middle">1</text>';
  if (o.lab && o.sel != null) s += svgFr(X(o.sel / o.n), y + 42, o.lab[0], o.lab[1]);
  return '<svg class="ef-nl" viewBox="0 0 460 124" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from 0 to 1, cut into ' + o.n + ' equal steps, with a point at ' + o.top.lab[0] + ' over ' + o.top.lab[1] + '">' + s + '</svg>';
}
const nlPic = o => '<div class="ef-nlbox">' + nlSvg(o, false) + '</div>';
function makeNL(host, o, ctx) {
  o = Object.assign({ sel: null }, o);
  const box = h('<div class="ef-nlbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = nlSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.ef-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(el, key) {
    if (locked) return;
    o.sel = +el.dataset.k; o.cls = '';
    draw(key ? o.sel : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ef-mk'); if (el) pick(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ef-mk');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); pick(el, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(k) { o.sel = k; o.cls = ''; draw(); },
    mark(c) { o.cls = c; draw(); },
    lock(lab) { locked = true; if (lab) o.lab = lab; draw(); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this card's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

/* ---------- cards ---------- */
const MIA = { name: 'Mia', n: 3, k: 2 };

const cards = [

/* 1 */ {
  prompt: 'Two chocolate bars, the same size. Mia eats 2 of her 3 pieces. Shade the pieces Leo must eat to have the same amount.',
  sub: 'Sharing fairly means comparing pieces of different sizes. Tap Leo’s bar to shade it.',
  why: () => whyBox(wallPic([Object.assign({ cuts: 2 }, MIA), { name: 'Leo', n: 6, k: 4 }]), 25, [
    'Cut each of Mia’s pieces in half and you get Leo’s pieces. Her 2 pieces become ' + mx('2 × 2 = 4') + ' pieces.',
    'The whole bar goes from 3 pieces to ' + mx('3 × 2 = 6') + ' pieces. So ' + fr(2, 3) + ' = ' + fr(4, 6) + '.'
  ]),
  then: {
    prompt: 'A third bar is cut into 12 equal pieces. How many of these pieces make the same amount as Mia’s ' + fr(2, 3, '?'),
    why: () => whyBox(wallPic([Object.assign({ cuts: 4 }, MIA), { name: '', n: 12, k: 8 }]), 25, [
      'Twelfths are made by cutting each third into ' + mx('12 ÷ 3 = 4') + ' pieces.',
      '2 thirds is ' + mx('2 × 4 = 8') + ' twelfths, so ' + fr(2, 3) + ' = ' + fr(8, 12) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const wall = p1.wall;
      const third = { name: '', n: 12, k: 0, lab: ['?', 12] };
      wall.setRows([MIA, { name: 'Leo', n: 6, k: 4 }, third]);
      const ans = makeAnswer(ctl, 'Pieces out of 12:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 8) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v > 12) return 'This bar only has 12 pieces.';
          if (v === 12) return 'That is the whole bar. Mia ate 2 of her 3 pieces, not all of them.';
          if (v === 4) return '4 of these pieces is the same as 1 of Mia’s pieces. She ate 2 of hers.';
          if (v === 6) return '6 of 12 pieces is half the bar. Mia ate more than half.';
          if (v === 2) return 'These pieces are much smaller than Mia’s, so it takes more of them, not the same number.';
          return 'Each of Mia’s 3 pieces is cut into 4 to make 12 pieces. How many small pieces are in 2 of hers?';
        },
        win: () => '8 pieces. Each third is 4 twelfths, so ' + fr(2, 3) + ' = ' + fr(8, 12) + '.',
        won() { ans.mark('good'); ans.lock(); wall.setRows([MIA, { name: 'Leo', n: 6, k: 4 }, { name: '', n: 12, k: 8 }]); wall.mark('good'); },
        solve() { ans.set(8); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [MIA, { name: 'Leo', n: 6, k: 0, tap: true }], () => ctx.touch(wall.k(1) > 0));
    return {
      wall,
      check() {
        const k = wall.k(1);
        if (k === 4) return true;
        wall.mark('bad');
        if (k === 2) return 'Leo’s pieces are half the size of Mia’s, so 2 of his is less chocolate than 2 of hers. Compare where the shading ends on each bar.';
        if (k === 3) return '3 of Leo’s 6 pieces is half the bar. Mia ate more than half. Compare where the shading ends on each bar.';
        if (k > 4) return 'That is more chocolate than Mia ate. Compare where the shading ends on each bar.';
        return 'That is less chocolate than Mia ate. Shade more pieces until the shading ends at the same place on both bars.';
      },
      win: () => '4 of Leo’s 6 pieces. ' + fr(2, 3) + ' and ' + fr(4, 6) + ' are the same amount of chocolate.',
      won() { wall.lock(); wall.mark('good'); },
      solve() { wall.set(1, 4); },
      recap: () => 'Mia’s ' + fr(2, 3) + ' of a bar is the same amount as Leo’s ' + fr(4, 6) + '.'
    };
  }
},

/* 2 */ {
  prompt: 'The point shows ' + fr(2, 3) + ' on a number line. Tap the mark where ' + fr(4, 6) + ' goes.',
  sub: 'The small marks under the line cut it into sixths.',
  why: () => whyBox(nlPic({ top: { n: 3, at: 2, lab: [2, 3] }, n: 6, sel: 4, cls: 'good', lab: [4, 6] }), 25, [
    'Counting in thirds, it takes 2 steps to reach this point: ' + fr(2, 3) + '.',
    'Sixths are half as long, so it takes twice as many steps: ' + mx('2 × 2 = 4') + '. Same point, so ' + fr(2, 3) + ' = ' + fr(4, 6) + '.'
  ]),
  build(stage, ctl, ctx) {
    const nl = makeNL(stage, { top: { n: 3, at: 2, lab: [2, 3] }, n: 6 }, ctx);
    const each = 'Each small step is one sixth, and the numerator of ' + fr(4, 6) + ' tells you how many steps to count from 0.';
    return {
      check() {
        const k = nl.sel();
        if (k === 4) return true;
        nl.mark('bad');
        if (k === 2) return 'You counted 2 steps, as if they were thirds. ' + each;
        if (k === 0) return 'That mark is 0. ' + each;
        if (k === 6) return 'That mark is 1, the whole line. ' + each;
        if (k === 3) return 'That mark is halfway, ' + fr(3, 6) + '. ' + each;
        return 'That mark is ' + fr(k, 6) + '. ' + each;
      },
      win: () => fr(4, 6) + ' lands exactly on ' + fr(2, 3) + '. They are the same point on the number line, so they are the same number.',
      won() { nl.mark('good'); nl.lock([4, 6]); },
      solve() { nl.set(4); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Fractions that show the same amount are <b>equivalent fractions</b>. ' + fr(2, 3, ',') + ' ' + fr(4, 6) + ' and ' + fr(8, 12) + ' are equivalent.',
  sub: 'They sit at the same point on the number line. The top number of a fraction is its numerator and the bottom number is its denominator.',
  show(stage) { stage.append(h('<div class="ef-wallbox">' + wallPic([{ n: 3, k: 2 }, { n: 6, k: 4 }, { n: 12, k: 8 }]) + '</div>')); }
},

/* 3 */ {
  prompt: 'The first strip shows ' + fr(3, 4, '.') + ' In the second strip, each part is cut into 3 smaller parts. Write the fraction the second strip shows.',
  why: () => whyBox(wallPic([{ n: 4, k: 3 }, { n: 4, k: 3, cuts: 3, lab: [9, 12] }]), 25, [
    'Shaded parts: ' + mx('3 × 3 = 9') + '. Parts in the whole strip: ' + mx('4 × 3 = 12') + '.',
    'The shaded amount has not changed, so ' + fr(3, 4) + ' = ' + fr(9, 12) + '.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 3 }, { n: 4, k: 3, cuts: 3, lab: '?' }]);
    const bl = makeFrac(ctl, 'Second strip:', ctx);
    return {
      check() {
        return gradeFrac(bl, [9, 12], {
          own(a, b) {
            if (a === 3 && b === 4) return 'That is the fraction before the cuts. Count the small parts in the second strip: how many are shaded, and how many are there altogether?';
            if (a === 9) { return 'The numerator is right: 9 small parts are shaded. For the denominator, count every small part in the strip, shaded or not.'; }
            if (b === 12) { return 'The denominator is right: the strip now has 12 small parts. For the numerator, count the shaded small parts.'; }
          },
          equal: 'That fraction is equal to ' + fr(3, 4) + ', but it is not what this strip shows. Count the small parts in the second strip.',
          hint: 'Count the shaded small parts for the numerator, and all the small parts in the strip for the denominator.'
        });
      },
      win: () => fr(9, 12) + '. Cutting each part into 3 gives 3 times as many shaded parts and 3 times as many parts altogether.',
      won() { bl.mark('good'); bl.lock(); wall.set(1, { lab: [9, 12] }); wall.mark('good'); },
      solve() { bl.set([9, 12]); }
    };
  }
},

/* 4 */ {
  prompt: 'Find the missing numerator so that the two fractions are equivalent.',
  sub: 'The second strip is cut into 15 equal parts.',
  why: () => whyBox(wallPic([{ n: 5, k: 2, cuts: 3 }, { n: 15, k: 6 }]), 25, [
    mx('15 ÷ 5 = 3') + ', so each fifth is cut into 3 parts.',
    '2 fifths become ' + mx('2 × 3 = 6') + ' fifteenths: ' + fr(2, 5) + ' = ' + fr(6, 15) + '.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 5, k: 2 }, { n: 15, k: 0, lab: ['?', 15] }]);
    const bl = makeBlanks(ctl, fixedFr(2, 5) + EQ + missFr(15, 'top'), ctx, ['The missing numerator']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 6) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 12) return '12 is 2 + 10. The denominator went up by 10, but adding the same number to the numerator does not keep the amount the same. What was 5 multiplied by to make 15?';
        if (v === 3) return '3 is the number of small parts in each fifth, because ' + mx('15 ÷ 5 = 3') + '. How many small parts are in 2 fifths?';
        if (v === 10) return '10 is 2 × 5. Look at how the denominator changed: 5 was multiplied by a number to make 15. Multiply the numerator by that same number.';
        if (v === 2) return 'The parts are now smaller, so the same amount needs more than 2 of them.';
        if (v > 15) return 'That is more than the whole strip of 15 parts. ' + fr(2, 5) + ' is less than a whole.';
        return '5 was multiplied by a number to make 15. Multiply the numerator by the same number.';
      },
      win: () => '6. The denominator was multiplied by 3, so the numerator is too: ' + mx('2 × 3 = 6') + '.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 5, k: 2, cuts: 3, lab: [2, 5] }, { n: 15, k: 6 }]); wall.mark('good'); },
      solve() { bl.set([6]); }
    };
  }
},

/* 5 */ {
  prompt: 'Find the missing denominator so that the two fractions are equivalent.',
  sub: 'This time the numerator is given: 15 parts are shaded.',
  why: () => whyBox(wallPic([{ n: 4, k: 3, cuts: 5, lab: [3, 4] }, { n: 20, k: 15 }]), 25, [
    mx('15 ÷ 3 = 5') + ', so each quarter was cut into 5 parts.',
    'The whole strip has ' + mx('4 × 5 = 20') + ' parts: ' + fr(3, 4) + ' = ' + fr(15, 20) + '.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 3 }]);
    const bl = makeBlanks(ctl, fixedFr(3, 4) + EQ + missFr(15, 'bot'), ctx, ['The missing denominator']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 20) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 16) return '16 is 4 + 12. The numerator went up by 12, but adding the same number to the denominator does not keep the amount the same. What was 3 multiplied by to make 15?';
        if (v === 5) return '5 is what the numerator was multiplied by, because ' + mx('3 × 5 = 15') + '. Now do the same to the denominator.';
        if (v === 12) return '12 is 4 × 3. Look at how the numerator changed: 3 was multiplied by a number to make 15. Multiply the denominator by that same number.';
        if (v === 60) return '60 is 4 × 15. The numerator was not multiplied by 15: 3 was multiplied by a smaller number to make 15.';
        if (v <= 15) return 'Only part of the strip is shaded, so the whole strip must have more than 15 parts.';
        return '3 was multiplied by a number to make 15. Multiply the denominator by the same number.';
      },
      win: () => '20. The numerator was multiplied by 5, so the denominator is too: ' + mx('4 × 5 = 20') + '.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 4, k: 3, cuts: 5, lab: [3, 4] }, { n: 20, k: 15 }]); wall.mark('good'); },
      solve() { bl.set([20]); }
    };
  }
},

/* 6 */ {
  prompt: 'Zoe says ' + fr(2, 3) + ' = ' + fr(3, 4, ',') + ' because she added 1 to the numerator and 1 to the denominator. Shade ' + fr(3, 4) + ' on the second strip, then choose.',
  why: () => whyBox(wallPic([{ n: 3, k: 2, cuts: 4, lab: [2, 3] }, { n: 4, k: 3, cuts: 3, lab: [3, 4] }]), 25, [
    'In twelfths, ' + fr(2, 3) + ' = ' + fr(8, 12) + ' and ' + fr(3, 4) + ' = ' + fr(9, 12) + '. So ' + fr(3, 4) + ' is ' + fr(1, 12) + ' more.',
    'Adding 1 to the numerator and the denominator does not cut every part into equal pieces, so the amount changes.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const wall = makeWall(stage, [{ n: 3, k: 2 }, { n: 4, k: 0, tap: true }], () => ctx.touch(ch.sel().length > 0));
    ch = makeChoices(ctl, ['They are equal', fr(3, 4) + ' is more than ' + fr(2, 3), fr(3, 4) + ' is less than ' + fr(2, 3)], ctx);
    ch.wrap.classList.add('ef-three');
    return {
      check() {
        if (wall.k(1) !== 3) { wall.mark('bad'); return 'First shade ' + fr(3, 4) + ' on the second strip. Its denominator is 4 and the strip has 4 equal parts, so the numerator tells you how many to shade.'; }
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Look at where the shading ends on each strip. If the fractions were equal, the two ends would line up.';
        return 'Look at where the shading ends on each strip. Which one reaches further along?';
      },
      win: () => fr(3, 4) + ' is more. Adding the same number to the numerator and the denominator changes the amount. Multiplying both by the same number keeps it the same.',
      won() { ch.mark(1, 'good'); ch.lock(); wall.lock(); },
      solve() { wall.set(1, 3); ch.set([1]); }
    };
  }
},

/* 7 */ {
  prompt: 'Choose every fraction that is equivalent to ' + fr(3, 5, '.'),
  why: () => whyBox(wallPic([{ n: 5, k: 3 }, { n: 10, k: 6 }, { n: 15, k: 9 }]), 25, [
    fr(6, 10) + ': ' + mx('3 × 2 = 6') + ' and ' + mx('5 × 2 = 10') + '. ' + fr(9, 15) + ': ' + mx('3 × 3 = 9') + ' and ' + mx('5 × 3 = 15') + '.',
    fr(4, 6) + ' adds 1 to each number. ' + fr(6, 15) + ' multiplies the numerator by 2 and the denominator by 3. Neither keeps the amount the same.'
  ]),
  build(stage, ctl, ctx) {
    makeWall(stage, [{ n: 5, k: 3 }]);
    const ch = makeChoices(ctl, [fr(6, 10), fr(4, 6), fr(9, 15), fr(6, 15)], ctx, true);
    ch.wrap.classList.add('ef-four');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(2)) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return fr(4, 6) + ' adds 1 to the numerator and 1 to the denominator. Adding changes the amount.'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'In ' + fr(6, 15) + ' the numerator was multiplied by 2 but the denominator by 3. Both must be multiplied by the same number.'; }
        return 'There is another one. For each fraction, ask whether 3 and 5 were multiplied by the same number.';
      },
      win: () => fr(6, 10) + ' and ' + fr(9, 15) + '. In each one, the numerator and the denominator were multiplied by the same number.',
      won() { ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To make an equivalent fraction, <b>multiply the numerator and the denominator by the same number</b>. Every part is cut into that many smaller parts.',
  sub: 'Adding the same number to both does not work: ' + fr(3, 4) + ' is more than ' + fr(2, 3, '.'),
  show(stage) { stage.append(h('<div class="ef-wallbox">' + wallPic([{ n: 4, k: 3 }, { n: 4, k: 3, cuts: 3, lab: [9, 12] }]) + '</div>')); }
},

/* 8 */ {
  prompt: 'This strip shows ' + fr(8, 12, '.') + ' The thick lines join its parts into groups of 4. Write the fraction that the big parts show.',
  why: () => whyBox(wallPic([{ n: 12, k: 8, groups: 4 }, { n: 3, k: 2 }]), 25, [
    'Shaded: 8 small parts make ' + mx('8 ÷ 4 = 2') + ' big parts. Whole strip: ' + mx('12 ÷ 4 = 3') + ' big parts.',
    'The shaded amount has not changed, so ' + fr(8, 12) + ' = ' + fr(2, 3) + '.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 12, k: 8, groups: 4 }]);
    const bl = makeFrac(ctl, 'Big parts:', ctx);
    return {
      check() {
        return gradeFrac(bl, [2, 3], {
          own(a, b) {
            if (a === 8 && b === 12) return 'That is the fraction in small parts. Count the big parts between the thick lines: how many are shaded, and how many are there altogether?';
            if (a === 4 && b === 6) return 'That is equal to ' + fr(8, 12) + ', but it uses groups of 2. The thick lines here make groups of 4: count those big parts.';
            if (a === 2) return 'The numerator is right: 2 big parts are shaded. For the denominator, count all the big parts in the strip.';
            if (b === 3) return 'The denominator is right: there are 3 big parts. For the numerator, count the shaded big parts.';
          },
          equal: 'That is equal to ' + fr(8, 12) + ', but it is not what the big parts show. Count the big parts between the thick lines.',
          hint: 'Each big part is 4 small parts joined together. Count the shaded big parts, then all the big parts.'
        });
      },
      win: () => fr(2, 3) + '. Joining the parts in groups of 4 divides the numerator and the denominator by 4: ' + mx('8 ÷ 4 = 2') + ' and ' + mx('12 ÷ 4 = 3') + '.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 12, k: 8, groups: 4 }, { n: 3, k: 2 }]); wall.mark('good'); },
      solve() { bl.set([2, 3]); }
    };
  }
},

/* 9 */ {
  prompt: 'To write ' + fr(12, 18) + ' with smaller numbers, divide the numerator and the denominator by the same number. Choose every number that divides both 12 and 18 exactly.',
  why: () => whyBox(wallPic([{ n: 18, k: 12, groups: 6 }]), 25, [
    mx('12 ÷ 2 = 6') + ', ' + mx('12 ÷ 3 = 4') + ' and ' + mx('12 ÷ 6 = 2') + '. Also ' + mx('18 ÷ 2 = 9') + ', ' + mx('18 ÷ 3 = 6') + ' and ' + mx('18 ÷ 6 = 3') + '.',
    mx('18 ÷ 4 = 4.5') + ' is not a whole number, so 4 does not divide both.'
  ]),
  then: {
    prompt: 'Divide the numerator and the denominator of ' + fr(12, 18) + ' by the biggest of those numbers. Write the fraction.',
    why: () => whyBox(wallPic([{ n: 18, k: 12, groups: 6 }, { n: 3, k: 2 }]), 25, [
      'Joining the 18 parts in groups of 6 makes 3 big parts, and 2 of them are shaded.',
      'Dividing by the biggest common factor gets there in one step: ' + fr(12, 18) + ' = ' + fr(2, 3) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const wall = p1.wall;
      const bl = makeFrac(ctl, fr(12, 18) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          return gradeFrac(bl, [2, 3], {
            own(a, b) {
              if (a === 6 && b === 9) return 'You divided by 2. ' + fr(6, 9) + ' is equal to ' + fr(12, 18) + ', but 6 and 9 can both still be divided by 3. Use the biggest number that divides both 12 and 18.';
              if (a === 4 && b === 6) return 'You divided by 3. ' + fr(4, 6) + ' is equal to ' + fr(12, 18) + ', but 4 and 6 can both still be divided by 2. Use the biggest number that divides both 12 and 18.';
              if (a === 12 && b === 18) return 'That is the fraction you started with. Divide the numerator and the denominator by the biggest number you chose.';
              if (a === 2) return 'The numerator is right: ' + mx('12 ÷ 6 = 2') + '. Divide the denominator by 6 as well.';
              if (b === 3) return 'The denominator is right: ' + mx('18 ÷ 6 = 3') + '. Divide the numerator by 6 as well.';
            },
            equal: 'That is equal to ' + fr(12, 18) + ', but the numbers are not smaller. Divide the numerator and the denominator, do not multiply.',
            hint: 'That fraction is not equal to ' + fr(12, 18) + '. Divide the numerator and the denominator by the same number: the biggest one you chose.'
          });
        },
        win: () => fr(2, 3) + '. ' + mx('12 ÷ 6 = 2') + ' and ' + mx('18 ÷ 6 = 3') + '. No number bigger than 1 divides both 2 and 3, so it cannot go any further.',
        won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 18, k: 12, groups: 6 }, { n: 3, k: 2 }]); wall.mark('good'); },
        solve() { bl.set([2, 3]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 18, k: 12 }]);
    const ch = makeChoices(ctl, ['2', '3', '4', '6'].map(mx), ctx, true);
    ch.wrap.classList.add('ef-four');
    return {
      wall,
      check() {
        const s = ch.sel();
        if (s.length === 3 && !s.includes(2)) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return '4 divides 12, but ' + mx('18 ÷ 4') + ' is not a whole number. The number has to divide both.'; }
        return 'There is another one. Test each number on both 12 and 18.';
      },
      win: () => '2, 3 and 6 each divide both 12 and 18. They are common factors of 12 and 18, and 6 is the biggest.',
      won() { [0, 1, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); wall.setRows([{ n: 18, k: 12, groups: 6 }]); },
      solve() { ch.set([0, 1, 3]); },
      recap: () => '2, 3 and 6 each divide both 12 and 18. The biggest is 6.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Dividing the numerator and the denominator by a common factor is called <b>simplifying</b>. When 1 is the only common factor left, the fraction is in <b>simplest form</b>.',
  sub: fr(12, 18) + ' in simplest form is ' + fr(2, 3, '.'),
  show(stage) { stage.append(h('<div class="ef-wallbox">' + wallPic([{ n: 18, k: 12, groups: 6 }, { n: 3, k: 2 }]) + '</div>')); }
},

/* 10 */ {
  prompt: 'Write ' + fr(20, 24) + ' in simplest form.',
  why: () => whyBox(wallPic([{ n: 24, k: 20, groups: 4 }, { n: 6, k: 5 }]), 25, [
    'The common factors of 20 and 24 are 1, 2 and 4. Divide by the biggest: ' + mx('20 ÷ 4 = 5') + ' and ' + mx('24 ÷ 4 = 6') + '.',
    'Only 1 divides both 5 and 6, so ' + fr(5, 6) + ' is the simplest form.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, fr(20, 24) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [5, 6], {
          own(a, b) {
            if (a === 10 && b === 12) return fr(10, 12) + ' is equal to ' + fr(20, 24) + ', but 10 and 12 can both still be divided by 2. Keep going.';
            if (a === 20 && b === 24) return 'That is the fraction you started with. Find a number that divides both 20 and 24.';
            if (a === 5) return 'The numerator is right. Divide the denominator by the same number you divided the numerator by.';
            if (b === 6) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
          },
          equal: 'That is equal to ' + fr(20, 24) + ', but the numbers are not smaller. Divide the numerator and the denominator, do not multiply.',
          hint: 'That fraction is not equal to ' + fr(20, 24) + '. Divide the numerator and the denominator by the same number: one that divides both 20 and 24.'
        });
      },
      win: () => fr(5, 6) + '. The biggest number that divides both is 4: ' + mx('20 ÷ 4 = 5') + ' and ' + mx('24 ÷ 4 = 6') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([5, 6]); }
    };
  }
},

/* 11 */ {
  prompt: 'A lesson lasts 45 minutes. What fraction of an hour is that, in simplest form?',
  sub: 'Each part of the strip is 5 minutes.',
  why: () => whyBox(wallPic([{ n: 12, k: 9, groups: 3, lab: [45, 60] }, { n: 4, k: 3 }]), 25, [
    '45 minutes out of 60 minutes is ' + fr(45, 60) + '. The biggest number that divides both 45 and 60 is 15.',
    mx('45 ÷ 15 = 3') + ' and ' + mx('60 ÷ 15 = 4') + ', so 45 minutes is ' + fr(3, 4) + ' of an hour.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 12, k: 9, lab: '', cap: '45 minutes shaded, out of 60 minutes' }]);
    const bl = makeFrac(ctl, 'Fraction of an hour:', ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 4], {
          own(a, b) {
            if (a === 45 && b === 60) return 'Right so far: 45 minutes out of 60. Now simplify it. Find a number that divides both 45 and 60.';
            if (a === 9 && b === 12) return fr(9, 12) + ' is the right amount, but 9 and 12 can both still be divided by 3.';
            if (a === 15 && b === 20) return fr(15, 20) + ' is the right amount, but 15 and 20 can both still be divided by 5.';
            if (b === 100) return 'An hour has 60 minutes, not 100. Start from 45 minutes out of 60.';
            if (a === 60 && b === 45) return 'The part goes on top and the whole hour goes on the bottom: 45 minutes out of 60.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'Start with 45 minutes out of the 60 minutes in an hour, then simplify.'
        });
      },
      win: () => fr(3, 4) + ' of an hour. ' + fr(45, 60) + ' simplifies by dividing both numbers by 15.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 12, k: 9, groups: 3, lab: [45, 60] }, { n: 4, k: 3 }]); wall.mark('good'); },
      solve() { bl.set([3, 4]); }
    };
  }
},

/* 12 */ {
  prompt: 'Two water tanks are the same size. Tank A is ' + fr(2, 3) + ' full and tank B is ' + fr(5, 6) + ' full. To compare them, write ' + fr(2, 3) + ' in sixths.',
  why: () => whyBox(wallPic([{ name: 'A', n: 3, k: 2, cuts: 2, lab: [2, 3] }, { name: '', n: 6, k: 4 }]), 25, [
    mx('6 ÷ 3 = 2') + ', so each third is 2 sixths.',
    mx('2 × 2 = 4') + ', so ' + fr(2, 3) + ' = ' + fr(4, 6) + '.'
  ]),
  then: {
    prompt: 'Now both tanks are in sixths. Which statement is true?',
    why: () => whyBox(wallPic([{ name: 'A', n: 6, k: 4 }, { name: 'B', n: 6, k: 5 }]), 25, [
      'With the same denominator, the parts are the same size, so compare the numerators: 4 is less than 5.',
      'So ' + fr(4, 6) + ' &lt; ' + fr(5, 6) + ', which means ' + fr(2, 3) + ' &lt; ' + fr(5, 6) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const wall = p1.wall;
      const ch = makeChoices(ctl, [fr(2, 3) + ' <span class="m">&lt;</span> ' + fr(5, 6), fr(2, 3) + ' <span class="m">=</span> ' + fr(5, 6), fr(2, 3) + ' <span class="m">&gt;</span> ' + fr(5, 6)], ctx);
      ch.wrap.classList.add('ef-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 0) return true;
          ch.mark(s, 'bad');
          if (s === 1) return fr(2, 3) + ' is equal to ' + fr(4, 6) + ', not ' + fr(5, 6) + '. Compare 4 sixths with 5 sixths.';
          return 'In sixths, tank A has 4 and tank B has 5. The sign opens towards the bigger number.';
        },
        win: () => fr(2, 3) + ' &lt; ' + fr(5, 6) + ', because 4 sixths is less than 5 sixths. Tank B holds more water.',
        won() { ch.mark(0, 'good'); ch.lock(); wall.setRows([{ name: 'A', n: 6, k: 4 }, { name: 'B', n: 6, k: 5 }]); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ name: 'A', n: 3, k: 2 }]);
    const bl = makeBlanks(ctl, fixedFr(2, 3) + EQ + missFr(6, 'top'), ctx, ['The missing numerator']);
    return {
      wall,
      check() {
        const v = bl.vals()[0];
        if (v === 4) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 5) return '5 sixths is tank B. Work out how many sixths are equal to tank A’s ' + fr(2, 3) + '.';
        if (v === 2) return 'Sixths are smaller than thirds, so it takes more than 2 of them.';
        if (v === 3) return '3 sixths is one half. ' + fr(2, 3) + ' is more than one half.';
        return '3 was multiplied by a number to make 6. Multiply the numerator by the same number.';
      },
      win: () => fr(2, 3) + ' = ' + fr(4, 6) + '. Now both tanks are measured in sixths.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ name: 'A', n: 3, k: 2, cuts: 2, lab: [4, 6] }]); },
      solve() { bl.set([4]); },
      recap: () => 'Tank A is ' + fr(2, 3) + ' = ' + fr(4, 6) + ' full. Tank B is ' + fr(5, 6) + ' full.'
    };
  }
},

/* 13 */ {
  prompt: 'Three students talk about ' + fr(2, 3) + ' and ' + fr(4, 6, '.') + ' Agree or disagree with each one.',
  why: () => whyBox(wallPic([{ n: 3, k: 2, cuts: 2, lab: [2, 3] }, { n: 6, k: 4 }]), 25, [
    'Each third is cut into 2, so 2 thirds become 4 sixths: the same amount in smaller parts.',
    'The numbers 4 and 6 are bigger, but the fraction is not. Adding the same number to the numerator and the denominator would change the amount.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + fr(4, 6) + ' is bigger than ' + fr(2, 3) + ', because 4 and 6 are bigger numbers.”', agree: false,
        hint: 'Bigger numbers can mean smaller parts. How big is one sixth compared with one third?', why: 'Twice as many parts, each half the size: the same amount.' },
      { who: who[1], say: '“They are the same number. In ' + fr(4, 6) + ' each third has been cut in half.”', agree: true,
        hint: 'Think of the chocolate bars. What happened to each of Mia’s pieces?', why: 'Both numbers are multiplied by 2, so the amount stays the same.' },
      { who: who[2], say: '“Adding 1 to the numerator and to the denominator gives an equivalent fraction.”', agree: false,
        hint: 'Test it. Is ' + fr(3, 4) + ' the same amount as ' + fr(2, 3) + '?', why: 'Adding changes the amount: ' + fr(3, 4) + ' is more than ' + fr(2, 3, '.') }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben has it. Equivalent fractions are the same amount: multiply or divide both numbers by the same number.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Same amount'], [3, 'Multiply both numbers'], [9, 'Simplest form'], [14, 'Compare'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Equivalent fractions are the same number, written in different ways.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(2, 3) + ' = ' + fr(4, 6)) + '<span>Equivalent fractions show the same amount and sit at the same point on the number line.</span></li>' +
    '<li>' + art('× 3') + '<span>Multiply the numerator and the denominator by the same number: ' + fr(3, 4) + ' = ' + fr(9, 12) + '. Adding the same number does not work.</span></li>' +
    '<li>' + art('÷ 6') + '<span>Simplify by dividing both by a common factor: ' + fr(12, 18) + ' = ' + fr(2, 3) + '. In simplest form, only 1 divides both.</span></li>' +
    '<li>' + art(fr(4, 6) + ' &lt; ' + fr(5, 6)) + '<span>To compare fractions, write them with the same denominator, then compare the numerators.</span></li></ul>'));
}
