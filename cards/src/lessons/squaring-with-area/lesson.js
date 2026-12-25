// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['area', 'perimeter'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"7": [1, 0, 2], "11": [3, 1, 0, 2]};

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
  const row = h('<div class="answer sw-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// 13 squared and the square root of 144, set in the maths font.
const sq = n => '<span class="m sw-nw">' + n + '<sup>2</sup></span>';
const rt = n => '<span class="m sw-rt">√<span>' + n + '</span></span>';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sw-wy"><div class="sw-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sw-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- area model ---------- */
// A square with side t + u, split into tens (t) and ones (u) on both sides: a large square, two equal rectangles and a small square.
// Every part is yellow (known lengths multiplied); a box to type in has a blue border. The ones strip is drawn wide enough to
// hold a number, so a model with 20 or more tens carries a "Not to scale" note.
// o: { t, u, unit: text after each side length (' m'), cells: [large square, right rectangle, lower rectangle, small square] as HTML ('' for empty),
//      input: true puts a box in each part instead, shade: [indexes] fills those parts strongly and leaves the rest white,
//      plain: true draws the square with no split and its whole side length on each side }
function areaHTML(o) {
  const n = o.t + o.u, un = o.unit || '';
  const b = Math.round(Math.max(0.28, Math.min(0.36, o.u / n)) * 100), a = 100 - b;
  const tr = o.plain ? 'minmax(0,1fr)' : 'minmax(0,' + a + 'fr) minmax(0,' + b + 'fr)';
  const lens = (o.plain ? [n] : [o.t, o.u]).map(v => '<span class="sw-len">' + v + un + '</span>').join('');
  const dims = o.plain ? [[n, n]] : [[o.t, o.t], [o.u, o.t], [o.t, o.u], [o.u, o.u]];
  const cells = o.cells || [];
  const plainText = s => String(s == null ? '' : s).replace(/<sup>2<\/sup>/g, ' squared').replace(/<[^>]*>/g, '');
  const parts = dims.map((d, i) => {
    const name = d[0] + un + ' by ' + d[1] + un;
    const inner = o.input ? '<input class="sw-in" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4" aria-label="Area of the part that is ' + name + '">'
      : cells[i] ? '<span class="sw-lab">' + cells[i] + '</span>' : '';
    return '<div class="sw-part' + (i === 1 || i === 3 ? ' sm' : '') + (o.shade && o.shade.includes(i) ? ' on' : '') + '">' + inner + '</div>';
  }).join('');
  const say = o.plain ? 'A square with sides of ' + n + un + ', not split into parts'
    : 'A square with sides of ' + n + un + ', split into ' + o.t + un + ' and ' + o.u + un + ' on both sides. It has four parts: a large square ' + o.t + ' by ' + o.t +
      ', two rectangles ' + o.t + ' by ' + o.u + ' and a small square ' + o.u + ' by ' + o.u + '.' +
      (o.shade ? ' The two squares are shaded.' : '') +
      (o.input ? '' : ' Written in the parts: ' + dims.map((d, i) => plainText(cells[i]) || 'nothing').join(', ') + '.') +
      (o.t >= 20 ? ' Not drawn to scale.' : '');
  return '<div class="sw-am"><div class="sw-top" aria-hidden="true" style="grid-template-columns:' + tr + '">' + lens + '</div>' +
    '<div class="sw-side" aria-hidden="true" style="grid-template-rows:' + tr + '">' + lens + '</div>' +
    '<div class="sw-sq' + (o.shade ? ' shaded' : '') + '" style="grid-template-columns:' + tr + ';grid-template-rows:' + tr + '" role="' + (o.input ? 'group' : 'img') + '" aria-label="' + say + '">' + parts + '</div>' +
    (o.t >= 20 && !o.plain ? '<p class="sw-note" aria-hidden="true">Not to scale</p>' : '') + '</div>';
}
const areaPic = o => '<div class="sw-box">' + areaHTML(o) + '</div>';
// The model on a card. set(changes) redraws it. With input: true, vals() reads the four boxes.
function makeArea(host, o, ctx) {
  o = Object.assign({}, o);
  const box = h('<div class="sw-box"></div>');
  let inps = [];
  function draw() {
    box.innerHTML = areaHTML(o);
    inps = [...box.querySelectorAll('input')];
    inps.forEach(inp => {
      inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
  }
  draw();
  host.append(box);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    set(x) { Object.assign(o, x); draw(); },
    vals: () => inps.map(x => num(x.value)),
    setVals(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    markBox(i, c) { inps[i].classList.add(c); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}
// The products and the areas written in the four parts.
const products = (t, u) => [mx(t + ' × ' + t), mx(u + ' × ' + t), mx(t + ' × ' + u), mx(u + ' × ' + u)];
const areas = (t, u) => [t * t, t * u, t * u, u * u].map(String);
const sumLine = (t, u) => mx(t * t + ' + ' + t * u + ' + ' + t * u + ' + ' + u * u + ' = ' + (t + u) * (t + u));

/* ---------- the square of tiles ---------- */
// An n by n square of tiles (from square-numbers). The tiles are one filled rectangle with grid lines over it.
// o: { n, side: the label on the top and left edges (default n; '?' is blue; '' for none), plain: true hides the grid lines,
//      count: text in the middle, around: true repeats the side label on the right and bottom edges as well (the four sides of the perimeter),
//      edge: a label for a blue line drawn along the bottom side ('?' while it is still to find) }
const SQS = 180, SQX = 38, SQY = 34;
function sqSvg(o) {
  const t = SQS / o.n, f = v => (+v.toFixed(2));
  let s = '<rect class="sw-y" x="' + SQX + '" y="' + SQY + '" width="' + SQS + '" height="' + SQS + '"/>';
  if (!o.plain) {
    let d = '';
    for (let i = 1; i < o.n; i++) d += 'M' + f(SQX + i * t) + ' ' + SQY + 'v' + SQS + 'M' + SQX + ' ' + f(SQY + i * t) + 'h' + SQS;
    s += '<path class="sw-g" d="' + d + '"/>';
  }
  s += '<rect class="sw-o" x="' + SQX + '" y="' + SQY + '" width="' + SQS + '" height="' + SQS + '"/>';
  const lab = o.side == null ? String(o.n) : o.side, q = lab === '?' ? ' q' : '';
  if (lab) {
    s += '<path class="sw-br" d="M' + (SQX + 1) + ' ' + (SQY - 5) + 'v-5h' + (SQS - 2) + 'v5"/><text class="sw-sl' + q + '" x="' + (SQX + SQS / 2) + '" y="' + (SQY - 15) + '" text-anchor="middle">' + lab + '</text>' +
      '<path class="sw-br" d="M' + (SQX - 5) + ' ' + (SQY + 1) + 'h-5v' + (SQS - 2) + 'h5"/><text class="sw-sl' + q + '" x="' + (SQX - 15) + '" y="' + (SQY + SQS / 2 + 6) + '" text-anchor="end">' + lab + '</text>';
    if (o.around) {
      s += '<path class="sw-br" d="M' + (SQX + 1) + ' ' + (SQY + SQS + 5) + 'v5h' + (SQS - 2) + 'v-5"/><text class="sw-sl' + q + '" x="' + (SQX + SQS / 2) + '" y="' + (SQY + SQS + 28) + '" text-anchor="middle">' + lab + '</text>' +
        '<path class="sw-br" d="M' + (SQX + SQS + 5) + ' ' + (SQY + 1) + 'h5v' + (SQS - 2) + 'h-5"/><text class="sw-sl' + q + '" x="' + (SQX + SQS + 15) + '" y="' + (SQY + SQS / 2 + 6) + '">' + lab + '</text>';
    }
  }
  if (o.edge) {
    s += '<line class="sw-edge" x1="' + (SQX + 3) + '" y1="' + (SQY + SQS) + '" x2="' + (SQX + SQS - 3) + '" y2="' + (SQY + SQS) + '"/>' +
      '<text class="sw-sl q" x="' + (SQX + SQS / 2) + '" y="' + (SQY + SQS + 24) + '" text-anchor="middle">' + o.edge + '</text>';
  }
  if (o.count) {
    const cx = SQX + SQS / 2, cy = SQY + SQS / 2, w = String(o.count).length * 9.6 + 18;
    s += '<rect class="sw-pill" x="' + f(cx - w / 2) + '" y="' + f(cy - 15) + '" width="' + f(w) + '" height="30" rx="15"/><text class="sw-ct" x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle">' + o.count + '</text>';
  }
  const say = (o.plain ? 'A square floor with no grid lines' : 'A square with ' + o.n + ' rows of ' + o.n + ' tiles') +
    (lab ? ', its ' + (o.around ? 'four ' : '') + 'sides labelled ' + (lab === '?' ? 'with a question mark' : lab) : '') +
    (o.count ? ', marked ' + String(o.count).replace('?', 'an unknown number of') : '') +
    (o.edge ? ', with a blue line along one side labelled ' + (o.edge === '?' ? 'with a question mark' : o.edge) : '');
  const extra = o.around && lab;
  return '<svg class="sw-svg" viewBox="0 0 ' + (SQX + SQS + (extra ? 38 : 8)) + ' ' + (SQY + SQS + (extra ? 34 : o.edge ? 30 : 6)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const sqPic = o => '<div class="sw-tbox">' + sqSvg(o) + '</div>';
function makeSquare(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="sw-tbox"></div>');
  box.innerHTML = sqSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = sqSvg(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

/* ---------- cards ---------- */
// Feedback for a wrong total when (t + u) is squared with the area model.
function squareHint(v, t, u) {
  const n = t + u;
  if (v === t * t + u * u) return v + ' is ' + mx(t + ' × ' + t) + ' and ' + mx(u + ' × ' + u) + ' added together: only the two squares. The ' + n + ' by ' + n + ' square has four parts. Find the two rectangles as well.';
  if (v === 2 * n) return v + ' is ' + n + ' × 2, which doubles ' + n + '. ' + sq(n) + ' is ' + n + ' × ' + n + ': the area of the whole square.';
  if (v === t * t + t * u + u * u) return 'That total has only one ' + t + ' by ' + u + ' rectangle in it. The square has two of them: one beside the large square and one below it.';
  if (v === t * t + 2 * t * u) return 'That total leaves out the small ' + u + ' by ' + u + ' square in the corner.';
  if (v === 2 * t * u + u * u) return 'That total leaves out the large ' + t + ' by ' + t + ' square.';
  if (v === t * t) return v + ' is the large ' + t + ' by ' + t + ' square alone. Three more parts make up the ' + n + ' by ' + n + ' square.';
  if (v === 4 * n) return v + ' is 4 × ' + n + ', the distance around the square. ' + sq(n) + ' is the area inside it.';
  return 'Split ' + n + ' into ' + t + ' + ' + u + ' each way. Work out the four parts, ' + t + ' × ' + t + ', ' + t + ' × ' + u + ', ' + u + ' × ' + t + ' and ' + u + ' × ' + u + ', then add them.';
}
// Marks a side length typed for a square of `tiles` tiles: a side that is too short or too long is told what its own square would hold.
const sideHint = (v, tiles, unit) => v < 2 ? 'A square with ' + (v === 1 ? '1 along each side is a single ' + unit.slice(0, -1) : 'nothing along a side is empty') + '. Try a longer side.' : v * v < tiles
  ? 'A square with ' + v + ' ' + unit + ' along each side has ' + mx(v + ' × ' + v + ' = ' + v * v) + ' ' + unit + ', which is fewer than ' + tiles + '. Try a longer side.'
  : 'A square with ' + v + ' ' + unit + ' along each side has ' + mx(v + ' × ' + v + ' = ' + v * v) + ' ' + unit + ', which is more than ' + tiles + '. Try a shorter side.';
// A card that asks for (t + u) squared as one typed number. o: { prompt, sub, model: what the model shows before the answer, why: second line of the Why? panel }
function squareCard(t, u, o) {
  const n = t + u;
  return {
    prompt: o.prompt, sub: o.sub,
    why: () => whyBox(areaPic({ t, u, cells: areas(t, u) }), 12, [
      'The four parts are ' + mx(t + ' × ' + t + ' = ' + t * t) + ', ' + mx(t + ' × ' + u + ' = ' + t * u) + ' twice, and ' + mx(u + ' × ' + u + ' = ' + u * u) + '.',
      sumLine(t, u) + '. ' + o.why
    ]),
    build(stage, ctl, ctx) {
      const am = makeArea(stage, Object.assign({ t, u }, o.model), ctx);
      const ans = makeAnswer(ctl, sq(n) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === n * n) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          return (o.hint && o.hint(v)) || squareHint(v, t, u);
        },
        win: () => n * n + '. ' + sumLine(t, u) + '.',
        won() { ans.mark('good'); ans.lock(); am.set({ plain: false, cells: areas(t, u) }); am.mark('good'); },
        solve() { ans.set(n * n); }
      };
    }
  };
}
const HALL = [100, 30, 30, 9], HALL_DIMS = [[10, 10], [3, 10], [10, 3], [3, 3]];

const cards = [

/* 1 */ {
  prompt: 'A square hall is 13 m by 13 m and needs new flooring. The floor is split into 10 m + 3 m each way. Type the area of each of the four parts, in square metres.',
  sub: 'Flooring is sold by the square metre, so the area sets the cost.',
  why: () => whyBox(areaPic({ t: 10, u: 3, unit: ' m', cells: areas(10, 3) }), 12, [
    'Each part is a rectangle, so its area is its two sides multiplied.',
    mx('10 × 10 = 100') + ', ' + mx('3 × 10 = 30') + ', ' + mx('10 × 3 = 30') + ' and ' + mx('3 × 3 = 9') + '.'
  ]),
  then: {
    prompt: 'What is the area of the whole 13 m by 13 m floor?',
    why: () => whyBox(areaPic({ t: 10, u: 3, unit: ' m', cells: areas(10, 3) }), 12, [
      'The four parts make the whole floor: ' + sumLine(10, 3) + ' square metres, and ' + mx('13 × 13 = 169') + '.',
      'The two squares alone are only ' + mx('100 + 9 = 109') + '. The two rectangles add ' + mx('30 + 30 = 60') + ' more.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.am.mark('');
      const ans = makeAnswer(ctl, 'Area in m<sup>2</sup>:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 169) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 109) return '109 is the two squares, 100 and 9. The two rectangles are part of the floor as well.';
          if (v === 139) return '139 counts only one of the 30 m<sup>2</sup> rectangles. The floor has two of them.';
          if (v === 160) return '160 leaves out the small 3 m by 3 m square in the corner.';
          if (v === 26) return '26 is 13 × 2, or 13 + 13. The floor is 13 m by 13 m: add the areas of its four parts.';
          if (v === 52) return '52 is 4 × 13, the distance around the hall. The flooring covers the area inside: add the four parts.';
          return 'The four parts make up the whole floor. Add the four areas written in the model.';
        },
        win: () => '169 m<sup>2</sup>. ' + sumLine(10, 3) + ', so ' + mx('13<sup>2</sup> = 169') + '.',
        won() { ans.mark('good'); ans.lock(); p1.am.mark('good'); },
        solve() { ans.set(169); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { t: 10, u: 3, unit: ' m', input: true }, ctx);
    return {
      am,
      check() {
        const v = am.vals(), wrong = HALL.map((w, i) => v[i] !== w ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => am.markBox(i, 'bad'));
        if (v.some(isNaN)) return WHOLES;
        const i = wrong[0], w = HALL_DIMS[i][0], t = HALL_DIMS[i][1], x = v[i], name = 'the part that is ' + w + ' m by ' + t + ' m';
        const msg = x === w + t ? x + ' is ' + w + ' + ' + t + ', which adds the two sides of ' + name + '. Its area is its two sides multiplied.'
          : x === 2 * (w + t) ? x + ' is the distance around ' + name + '. Its area is its two sides multiplied.'
          : x === 13 * w || x === 13 * t ? x + ' uses the whole 13 m side. Look at ' + name + ' alone: multiply its own two sides.'
          : 'Look at ' + name + '. Its area is its two sides multiplied.';
        return msg + (wrong.length > 1 ? ' Then check the other highlighted box' + (wrong.length > 2 ? 'es' : '') + ' the same way.' : '');
      },
      win: () => mx('10 × 10 = 100') + ', ' + mx('3 × 10 = 30') + ', ' + mx('10 × 3 = 30') + ' and ' + mx('3 × 3 = 9') + '.',
      won() { am.set({ input: false, cells: areas(10, 3) }); am.mark('good'); },
      solve() { am.setVals(HALL); },
      recap: () => 'The four parts of the floor are 100, 30, 30 and 9 square metres.'
    };
  }
},

/* 2 */ squareCard(10, 2, {
  prompt: 'What is ' + sq(12) + '? The 12 by 12 square is split into 10 + 2 each way.',
  sub: 'Each part shows the multiplication that gives its area.',
  model: { cells: products(10, 2) },
  why: 'Doubling gives only ' + mx('12 × 2 = 24') + '.'
}),

/* 3 */ squareCard(10, 5, {
  prompt: 'What is ' + sq(15) + '? Split 15 into 10 + 5 each way and add the four parts.',
  model: {},
  why: 'The two squares alone are only ' + mx('100 + 25 = 125') + '.'
}),

/* bridge */ {
  bridge: true,
  prompt: mx('(10 + 3)<sup>2</sup> = 10<sup>2</sup> + 2 × 10 × 3 + 3<sup>2</sup>') + '. A square split into tens and ones is two squares and <b>two equal rectangles</b>.',
  sub: mx('100 + 60 + 9 = 169') + '. The 60 is the two rectangles: ' + mx('2 × 10 × 3') + '.',
  show(stage) { stage.append(h(areaPic({ t: 10, u: 3, cells: [mx('10<sup>2</sup>'), mx('3 × 10'), mx('10 × 3'), mx('3<sup>2</sup>')] }))); }
},

/* 5 */ squareCard(20, 1, {
  prompt: 'What is ' + sq(21) + '? This time the split is 20 + 1.',
  model: {},
  hint: v => v === 81 ? '81 uses 40 for the large square. 20 × 2 is 40, but the large square is 20 × 20: 2 × 2 = 4, and each 20 brings a zero.'
    : v === 4041 ? 'The large square is 20 × 20. 2 × 2 = 4, and each 20 brings one zero, so there are two zeros, not three.' : '',
  why: 'The two rectangles are thin, but they still add ' + mx('20 + 20 = 40') + '.'
}),

/* 6 */ {
  prompt: 'To find ' + sq(43) + ', split 43 into 40 + 3. Start with the large square, then the two rectangles together.',
  why: () => whyBox(areaPic({ t: 40, u: 3, cells: ['1600', '120', '120', ''] }), 12, [
    mx('40<sup>2</sup> = 40 × 40 = 1600') + ': ' + mx('4 × 4 = 16') + ', and each 40 brings a zero.',
    'Each rectangle is ' + mx('40 × 3 = 120') + ', and there are two: ' + mx('2 × 40 × 3 = 240') + '.'
  ]),
  then: {
    prompt: 'Now add the small square. What is ' + sq(43) + '?',
    why: () => whyBox(areaPic({ t: 40, u: 3, cells: areas(40, 3) }), 12, [
      mx('43<sup>2</sup> = 40<sup>2</sup> + 2 × 40 × 3 + 3<sup>2</sup>') + '.',
      mx('1600 + 240 + 9 = 1849') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.am.mark('');
      const ans = makeAnswer(ctl, sq(43) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 1849) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 1609) return '1609 is ' + mx('40<sup>2</sup> + 3<sup>2</sup>') + ': only the two squares. You have already found the area of the two rectangles. Add it as well.';
          if (v === 1840) return '1840 is the large square and the two rectangles. The small 3 by 3 square in the corner is still to add.';
          if (v === 1729) return '1729 has only one 120 rectangle in it. The square has two of them.';
          if (v === 249 || v === 243) return 'Add all the parts: the large square, the two rectangles and the small 3 by 3 square.';
          return 'Add three numbers: the large square, the two rectangles together, and the small square, which is 3 × 3.';
        },
        win: () => '1849. ' + mx('1600 + 240 + 9 = 1849') + '.',
        won() { ans.mark('good'); ans.lock(); p1.am.set({ cells: areas(40, 3) }); p1.am.mark('good'); },
        solve() { ans.set(1849); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { t: 40, u: 3 }, ctx);
    const bl = makeBlanks(ctl, '<span>' + mx('40<sup>2</sup> =') + '</span>{}<span>' + mx('2 × 40 × 3 =') + '</span>{}', ctx, ['40 squared', '2 times 40 times 3']);
    return {
      am,
      check() {
        const v = bl.vals(), bad = [];
        if (v[0] !== 1600) bad.push(0);
        if (v[1] !== 240) bad.push(1);
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        const more = bad.length > 1 ? ' Then check the second box.' : '';
        if (bad[0] === 0) {
          if (v[0] === 80) return '80 is 40 × 2. ' + sq(40) + ' is 40 × 40: the large square in the model.' + more;
          if (v[0] === 160) return '160 is too small: even 40 × 10 is 400. Work out 4 × 4, then count the zeros that the two 40s bring.' + more;
          return sq(40) + ' is 40 × 40, the large square. Work out 4 × 4, then put back the zero from each 40.' + more;
        }
        if (v[1] === 120) return '120 is one rectangle, 40 × 3. The model has two equal rectangles.';
        if (v[1] === 45) return '45 is 2 + 40 + 3. The numbers are multiplied: two rectangles, each 40 by 3.';
        if (v[1] === 24) return mx('2 × 4 × 3 = 24') + ', but the long side of each rectangle is 40, not 4.';
        if (v[1] === 2400) return '2400 is too large: it is more than the whole large square. Count the zeros again.';
        if (v[1] === 86) return '86 is 2 × 43. This box is for the two rectangles, each 40 by 3.';
        return mx('2 × 40 × 3') + ' is the two rectangles together. Work out one rectangle, 40 × 3, then double it.';
      },
      win: () => mx('40<sup>2</sup> = 1600') + ' and ' + mx('2 × 40 × 3 = 240') + ': each rectangle is 120.',
      won() { bl.mark('good'); bl.lock(); am.set({ cells: ['1600', '120', '120', ''] }); am.mark('good'); },
      solve() { bl.set([1600, 240]); },
      recap: () => mx('40<sup>2</sup> = 1600') + ' and ' + mx('2 × 40 × 3 = 240') + '.'
    };
  }
},

/* 7 */ {
  prompt: 'Leo says ' + mx('43<sup>2</sup> = 40<sup>2</sup> + 3<sup>2</sup> = 1609') + '. His two squares are shaded. Which parts of the 43 by 43 square did he leave out?',
  why: () => whyBox(areaPic({ t: 40, u: 3, shade: [0, 3], cells: areas(40, 3) }), 12, [
    'Leo’s ' + mx('40<sup>2</sup> = 1600') + ' and ' + mx('3<sup>2</sup> = 9') + ' are the two shaded squares. They do not cover the whole 43 by 43 square.',
    'The two unshaded rectangles are ' + mx('40 × 3 = 120') + ' each, so Leo is 240 short: ' + mx('1609 + 240 = 1849') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { t: 40, u: 3, shade: [0, 3], cells: ['1600', '', '', '9'] }, ctx);
    const ch = makeChoices(ctl, ['The two 40 by 3 rectangles', 'The 3 by 3 square', 'Nothing. He is correct.'], ctx);
    ch.wrap.classList.add('sw-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'The 3 by 3 square is shaded: it is Leo’s ' + mx('3<sup>2</sup> = 9') + '. Look for the parts with no shading.';
        return sq(43) + ' is the area of the whole 43 by 43 square. Leo’s two shaded squares do not cover all of it.';
      },
      win: () => 'The two 40 by 3 rectangles. Each is 120, so Leo is 240 short: ' + mx('1609 + 240 = 1849') + '.',
      won() { ch.mark(0, 'good'); ch.lock(); am.set({ cells: areas(40, 3) }); },
      solve() { ch.set([0]); }
    };
  }
},

/* 8 */ squareCard(30, 5, {
  prompt: 'What is ' + sq(35) + '?',
  sub: 'The square is split into 30 + 5 each way.',
  model: {},
  hint: v => v === 415 ? '415 uses 90 for the large square, but 30 × 30 is not 90: 3 × 3 = 9, and each 30 brings a zero.'
    : v === 1525 ? '1525 uses 300 for each rectangle. One rectangle is 30 × 5: check that product.' : '',
  why: 'The two squares alone are only ' + mx('900 + 25 = 925') + '.'
}),

/* 9 */ squareCard(50, 2, {
  prompt: 'What is ' + sq(52) + '?',
  sub: 'This square is not split yet. Choose the split yourself.',
  model: { plain: true },
  hint: v => v === 2504 ? '2504 is ' + mx('50 × 50') + ' and ' + mx('2 × 2') + ' added together: only two squares. Splitting 52 into 50 + 2 each way makes four parts. Find the two rectangles as well.' : '',
  why: 'The two squares alone are only ' + mx('2500 + 4 = 2504') + '.'
}),

/* bridge */ {
  bridge: true,
  prompt: 'Squaring a sum gives <b>more than squaring each part and adding</b>. ' + mx('43<sup>2</sup> = 1849') + ', but ' + mx('40<sup>2</sup> + 3<sup>2</sup> = 1609') + '.',
  sub: 'The difference is the two rectangles: ' + mx('2 × 40 × 3 = 240') + '.',
  show(stage) { stage.append(h(areaPic({ t: 40, u: 3, shade: [0, 3], cells: areas(40, 3) }))); }
},

/* 11 */ {
  prompt: 'Without working it out exactly, which of these is ' + sq(38) + ' closest to?',
  why: () => whyBox(areaPic({ t: 30, u: 8, cells: areas(30, 8) }), 12, [
    mx('30<sup>2</sup> = 900') + ' and ' + mx('40<sup>2</sup> = 1600') + '. 38 is much nearer 40 than 30, so ' + sq(38) + ' is well above 900 and somewhat under 1600.',
    'Exactly: ' + sumLine(30, 8) + ', which is closest to 1400.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['1400', '900', '1600', '76'], ctx);
    ch.wrap.classList.add('sw-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '900 is ' + mx('30 × 30') + '. 38 is much nearer 40 than 30, so ' + sq(38) + ' is a long way above 900.';
        if (s === 2) return '1600 is ' + mx('40 × 40') + '. A 38 by 38 square is smaller than that by about two strips, each 40 by 2. Is another choice nearer?';
        return '76 is 38 × 2, which doubles 38. ' + sq(38) + ' is 38 × 38, and even 30 × 30 is 900.';
      },
      win: () => '1400. ' + sq(38) + ' lies between ' + mx('30<sup>2</sup> = 900') + ' and ' + mx('40<sup>2</sup> = 1600') + ', and nearer 1600 because 38 is nearer 40. Exactly, it is 1444.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 12 */ {
  prompt: 'A square floor is covered by 144 square tiles. How many tiles are along one side?',
  why: () => whyBox(sqPic({ n: 12, count: '144' }), 11, [
    'The side multiplied by itself must make 144, and ' + mx('12 × 12 = 144') + '. So the side is ' + rt(144) + mx(' = 12') + ' tiles.',
    'Half of 144 is 72, but 72 rows of 72 tiles would be far more than 144.'
  ]),
  then: {
    prompt: 'What is the perimeter of the floor, in tile lengths?',
    why: () => whyBox(sqPic({ n: 12, count: '144', around: true }), 12, [
      'The perimeter is the distance around the four sides, and each side is 12 tile lengths.',
      mx('4 × 12 = 48') + ' tile lengths. The 144 is the area: the tiles inside.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pic = p1.pic;
      pic.mark('');
      const ans = makeAnswer(ctl, 'Perimeter in tile lengths:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 48) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 24) return '24 is 12 + 12, which is two of the sides. The perimeter goes all the way around the square.';
          if (v === 144) return '144 is 12 × 12, the number of tiles inside the square: its area. The perimeter is the distance around the edge.';
          if (v === 12) return '12 is the length of one side. The perimeter goes all the way around the square.';
          if (v === 36) return '36 is three sides of 12 (and also 144 ÷ 4). Go around every side of the square once.';
          if (v === 44) return '44 is the number of tiles that touch the edge. The perimeter measures length: each side is 12 tile lengths long, corners included.';
          return 'The perimeter is the distance around the square. Each side is 12 tile lengths long.';
        },
        win: () => '48 tile lengths. Four sides of 12: ' + mx('4 × 12 = 48') + '.',
        won() { ans.mark('good'); ans.lock(); pic.set({ around: true }); pic.mark('good'); },
        solve() { ans.set(48); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 12, plain: true, side: '?', count: '144 tiles' });
    const ans = makeAnswer(ctl, 'Tiles along one side:', ctx);
    const which = 'Which number multiplied by itself makes 144?';
    return {
      pic,
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 72) return '72 is half of 144. Halving makes two equal piles, not a square: 72 rows of 72 tiles would be far more than 144. ' + which;
        if (v === 36) return '36 is 144 ÷ 4, which shares the tiles among the four sides. But the tiles fill the whole square: 36 rows of 36 would be far more than 144. ' + which;
        if (v === 144) return '144 is all the tiles. They lie in equal rows, with as many rows as there are tiles in a row.';
        return sideHint(v, 144, 'tiles');
      },
      win: () => '12. ' + mx('12 × 12 = 144') + ', so 144 tiles make 12 rows of 12.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '12', count: '144' }); pic.mark('good'); },
      solve() { ans.set(12); },
      recap: () => '144 tiles make a square with 12 tiles along each side.'
    };
  }
},

/* 13 */ {
  prompt: 'A square floor uses 400 tiles. What is its perimeter, in tile lengths?',
  why: () => whyBox(sqPic({ n: 20, count: '400', around: true }), 12, [
    mx('20 × 20 = 400') + ', so each side is ' + rt(400) + mx(' = 20') + ' tile lengths.',
    'Four sides: ' + mx('4 × 20 = 80') + ' tile lengths. Dividing 400 by 4 gives 100, but a side of 100 would need ' + mx('100 × 100 = 10,000') + ' tiles.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 20, plain: true, side: '?', count: '400 tiles' });
    const ans = makeAnswer(ctl, 'Perimeter in tile lengths:', ctx);
    const first = 'First find one side: which number multiplied by itself makes 400?';
    return {
      check() {
        const v = ans.value();
        if (v === 80) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 100) return '100 is 400 ÷ 4, which shares the tiles among the four sides. But the 400 tiles fill the inside of the square. ' + first;
        if (v === 20) return '20 is the length of one side, since ' + mx('20 × 20 = 400') + '. The perimeter goes all the way around the square.';
        if (v === 1600) return '1600 is 400 × 4. The 400 is the number of tiles inside, not the length of a side. ' + first;
        if (v === 200) return '200 is half of 400. Halving does not find the side of a square. ' + first;
        if (v === 40) return '40 is two of the sides. The perimeter goes all the way around the square.';
        if (v === 76) return '76 is the number of tiles that touch the edge. The perimeter measures length: every side is the same number of tile lengths, corners included.';
        if (v === 400) return '400 is the number of tiles inside the square: its area. The perimeter is the distance around the edge. ' + first;
        return first + ' Then go around all the sides.';
      },
      win: () => '80 tile lengths. ' + mx('20 × 20 = 400') + ', so each side is 20, and ' + mx('4 × 20 = 80') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '20', count: '400', around: true }); pic.mark('good'); },
      solve() { ans.set(80); }
    };
  }
},

/* 14 */ {
  prompt: 'A square floor has a perimeter of 36 tile lengths. How many tiles cover it?',
  why: () => whyBox(sqPic({ n: 9, count: '81', around: true }), 12, [
    'The four equal sides share the perimeter: ' + mx('36 ÷ 4 = 9') + ' tile lengths each.',
    '9 rows of 9 tiles: ' + mx('9 × 9 = 81') + ' tiles.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 9, plain: true, side: '', count: '? tiles' });
    const ans = makeAnswer(ctl, 'Tiles:', ctx);
    const first = 'First find the length of one side from the perimeter.';
    return {
      check() {
        const v = ans.value();
        if (v === 81) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 9) return '9 is the length of one side, since ' + mx('36 ÷ 4 = 9') + '. The question asks how many tiles cover the whole floor.';
        if (v === 36) return '36 is the perimeter, the distance around the edge. The tiles cover the inside. ' + first;
        if (v === 1296) return '1296 is 36 × 36, a floor with 36 tiles along every side. Here 36 is the distance around all four sides together. ' + first;
        if (v === 144) return '144 is 36 × 4. The 36 is already the distance around all four sides. ' + first;
        if (v === 18) return '18 is half of 36, which is two sides of the square together. ' + first;
        if (v === 324) return '324 is 18 × 18, but 18 is half of the perimeter: two sides together, not one. ' + first;
        if (v === 6) return '6 × 6 = 36 would make 36 the number of tiles. Here 36 is the perimeter. ' + first;
        return first + ' Then count the rows of tiles and the tiles in each row.';
      },
      win: () => '81 tiles. ' + mx('36 ÷ 4 = 9') + ' along each side, and ' + mx('9 × 9 = 81') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '9', count: '81', around: true }); pic.mark('good'); },
      solve() { ans.set(81); }
    };
  }
},

/* 15 */ {
  prompt: 'A square courtyard is covered by 225 pavers. A drain runs along one side. How many pavers long is the drain?',
  why: () => whyBox(sqPic({ n: 15, side: '', count: '225', edge: '15' }), 11, [
    'The drain is as long as one side of the square, and ' + mx('15 × 15 = 225') + '.',
    'So the drain is ' + rt(225) + mx(' = 15') + ' pavers long. ' + mx('225 ÷ 4') + ' is about 56, but 56 rows of 56 pavers would be far more than 225.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 15, plain: true, side: '', count: '225 pavers', edge: '?' });
    const ans = makeAnswer(ctl, 'Length of the drain in pavers:', ctx);
    const which = 'Which number multiplied by itself makes 225?';
    return {
      check() {
        const v = ans.value();
        if (v === 15) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 56 || v === 57) return v + ' is close to 225 ÷ 4, which shares the pavers among the four sides. But the pavers fill the whole courtyard: ' + v + ' rows of ' + v + ' would be far more than 225. ' + which;
        if (v === 112 || v === 113) return v + ' is about half of 225. Halving does not find the side of a square: ' + v + ' rows of ' + v + ' would be far more than 225. ' + which;
        if (v === 60) return '60 is the distance around all four sides. The drain runs along only one of them.';
        if (v === 225) return '225 is all the pavers. The drain is as long as one row of them.';
        return sideHint(v, 225, 'pavers');
      },
      win: () => '15 pavers. ' + mx('15 × 15 = 225') + ', so each side of the courtyard is 15 pavers long.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, count: '225', edge: '15' }); pic.mark('good'); },
      solve() { ans.set(15); }
    };
  }
},

/* 16 */ {
  prompt: '“What is ' + sq(23) + '?” Agree or disagree with each student.',
  why: () => whyBox(areaPic({ t: 20, u: 3, cells: areas(20, 3) }), 12, [
    sq(23) + ' is ' + sumLine(20, 3) + '. Ava’s 409 is only the two squares.',
    'Cam cuts the same square into two strips: ' + mx('23 × 20 = 460') + ' and ' + mx('23 × 3 = 69') + ', and ' + mx('460 + 69 = 529') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“409. ' + sq(20) + ' is 400 and ' + sq(3) + ' is 9.”', agree: false,
        hint: 'Picture the 23 by 23 square split into 20 + 3 each way. How many parts does it have?', why: '400 and 9 are only the two squares. The two 20 by 3 rectangles are missing.' },
      { who: who[1], say: '“529. 400 + 60 + 60 + 9.”', agree: true,
        hint: 'Split 23 into 20 + 3 each way and work out all four parts.', why: 'Two squares, 400 and 9, and two rectangles of 60: ' + sumLine(20, 3) + '.' },
      { who: who[2], say: '“529. 23 × 20 = 460, and 23 × 3 = 69.”', agree: true,
        hint: 'Cam splits only one of the 23s: 20 rows of 23, then 3 more rows of 23. Add the two results.', why: '20 rows of 23 and 3 rows of 23 make 23 rows of 23: ' + mx('460 + 69 = 529') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + mx('23<sup>2</sup> = 529') + '. Ava squared each part and added, which leaves out the two rectangles.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Split the square'], [4, 'Two-digit squares'], [10, 'Does it look right?'], [11, 'Tiled floors']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To square a two-digit number, split the square into four parts.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('40 + 3') + '<span>Split the number into tens and ones on both sides of the square: 43 is 40 + 3.</span></li>' +
    '<li>' + art('43<sup>2</sup>') + '<span>Four parts, two squares and two equal rectangles: ' + mx('1600 + 120 + 120 + 9 = 1849') + '.</span></li>' +
    '<li>' + art('+ 240') + '<span>Squaring each part and adding misses the rectangles: ' + mx('40<sup>2</sup> + 3<sup>2</sup> = 1609') + ' is 240 short.</span></li>' +
    '<li>' + art(rt(144)) + '<span>From the number of tiles, the square root gives the side, and four sides give the perimeter: ' + rt(144) + mx(' = 12') + ' and ' + mx('4 × 12 = 48') + '.</span></li></ul>'));
}
