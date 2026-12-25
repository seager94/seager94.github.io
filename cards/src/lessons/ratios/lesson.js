// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['ratio', 'equivalent ratios', 'simplest form', 'rate'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"8": [1, 2, 0]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A ratio in a line of text, kept on one line: rt(2, 3) is 2 : 3.
const rt = (...p) => mx(p.join('&nbsp;:&nbsp;'));
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="ra-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="ra-nw">' + f + after + '</span>' : f;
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

// One whole number. before and after are the words (or symbols) on each side of the box.
// value() is the number, or NaN; raw() is what was typed, so a card can answer a fraction or a decimal typed here.
function makeAnswer(host, before, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + before + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const raw = () => inp.value.trim().replace(/^\$/, '').replace(/%$/, '').trim();
  return {
    raw,
    value: () => { const v = raw(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ra-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const FBX = '<span class="ra-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// A ratio typed as two boxes with a colon between them.
const COLON = '<span class="m">:</span>';
const makeRatio = (host, label, ctx, names) => makeBlanks(host, '<span>' + label + '</span>{}' + COLON + '{}', ctx, names);

const WHOLE = 'Type a whole number in each box, using digits only.';
const ONE = 'Type a whole number, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The part goes on top (the numerator). The whole goes on the bottom (the denominator).';

// Marks a fraction typed as two boxes. want: [a, b]. o: { any: true (every equal fraction is right), own(a, b): this card's feedback,
// equal: feedback for an equal fraction that is not the one wanted, hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  if (o.any && a * want[1] === b * want[0]) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

// Marks a ratio typed as two boxes. want: [a, b]. o: { any: true (every equivalent ratio is right), own(a, b): this card's feedback,
// swap: feedback for the two numbers in the other order, equal: feedback for an equivalent ratio that is not the one wanted, hint: the fallback }
function gradeRatio(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  const same = a > 0 && a * want[1] === b * want[0];
  if (o.any && same) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0] && o.swap) return o.swap;
  if (same && o.equal) return o.equal;
  return o.hint;
}

/* ---------- counters ---------- */
// Groups of counters. groups: [{ name: label on the left ('' for none), n: how many, c: 'y' yellow (the first group),
//   'p' purple (the second group), 'w' white or 'g' grey (a plain group, used where a story names its own colours), say: its name for a screen reader }]
// o: { nums: true (the count at the end of each row), sets: s (draw the counters in s equal sets, each in a box),
//      q: [group indexes drawn as a blue ? in every set after the first], title: text over the picture, cap: text under it }
const COLW = { y: 'yellow', p: 'purple', w: 'white', g: 'grey' };
const dots = (n, c) => new Array(n + 1).join('<i class="ra-d ' + c + '"></i>');
const sayGroup = g => g.n + ' ' + (g.say || (g.name ? g.name.toLowerCase() : COLW[g.c]));
function cntPic(groups, o) {
  o = o || {};
  let body;
  if (o.sets) {
    body = '';
    for (let k = 0; k < o.sets; k++) {
      body += '<div class="ra-set">' + groups.map((g, i) => '<div class="ra-sr">' + (o.q && o.q.includes(i) && k > 0 ? '<b class="ra-q">?</b>' : dots(g.n / o.sets, g.c)) + '</div>').join('') + '</div>';
    }
    body = '<div class="ra-sets">' + body + '</div>';
  } else {
    body = '<div class="ra-cnt">' + groups.map(g => '<span class="ra-nm">' + (g.name || '') + '</span><div class="ra-dots">' + dots(g.n, g.c) + '</div>' +
      (o.nums ? '<b class="ra-n">' + g.n + '</b>' : '<span></span>')).join('') + '</div>';
  }
  const say = (o.title ? o.title + ': ' : '') + andList(groups.map((g, i) => o.sets && o.q && o.q.includes(i) ? sayGroup(Object.assign({}, g, { n: g.n / o.sets })) + ' in the first set and a question mark in the others' : sayGroup(g))) + (o.sets ? ', drawn in ' + o.sets + ' equal sets' : '');
  return '<div class="ra-pic" role="img" aria-label="' + say + '">' + (o.title ? '<p class="ra-tt">' + o.title + '</p>' : '') + body + (o.cap ? '<p class="ra-cap">' + o.cap + '</p>' : '') + '</div>';
}
const cntBox = (groups, o) => '<div class="ra-box">' + cntPic(groups, o) + '</div>';

// A still picture on a card that can be redrawn when the card is answered.
function makePic(host, html) {
  const box = h('<div class="ra-box"></div>');
  box.innerHTML = html;
  host.append(box);
  return {
    set(x) { box.innerHTML = x; },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
  };
}

// Counters the student sets: each group has a − and a + button, and its count at the end of the row.
// groups as for cntPic. o: { max: the most counters in one group }. onchange() runs after every tap.
function makeCounters(host, groups, o, onchange) {
  groups = groups.map(g => Object.assign({}, g));
  const max = o.max || 10;
  const box = h('<div class="ra-box"></div>');
  let locked = false, rows = [];
  function build() {
    box.innerHTML = '<div class="ra-cnt ra-live" role="group" aria-label="Counters" style="--mx:' + max + '">' + groups.map((g, i) =>
      '<span class="ra-nm">' + g.name + '</span>' +
      '<button type="button" class="ra-pm" data-i="' + i + '" data-d="-1" aria-label="One fewer: ' + g.name + '">−</button>' +
      '<div class="ra-dots" role="img"></div>' +
      '<button type="button" class="ra-pm" data-i="' + i + '" data-d="1" aria-label="One more: ' + g.name + '">+</button>' +
      '<b class="ra-n" aria-live="polite"></b>').join('') + '</div>';
    const btns = [...box.querySelectorAll('.ra-pm')], ds = [...box.querySelectorAll('.ra-dots')], ns = [...box.querySelectorAll('.ra-n')];
    rows = groups.map((g, i) => ({ less: btns[2 * i], more: btns[2 * i + 1], dots: ds[i], n: ns[i] }));
    update();
  }
  function update() {
    rows.forEach((r, i) => {
      const g = groups[i];
      r.dots.innerHTML = dots(g.n, g.c);
      r.dots.setAttribute('aria-label', sayGroup(g) + (g.n === 1 ? ' counter' : ' counters'));
      r.n.textContent = g.n;
      r.less.disabled = locked || g.n <= 0;
      r.more.disabled = locked || g.n >= max;
    });
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('.ra-pm');
    if (!b || locked || b.disabled) return;
    const i = +b.dataset.i, d = +b.dataset.d, r = rows[i];
    groups[i].n = Math.max(0, Math.min(max, groups[i].n + d));
    box.classList.remove('bad', 'good');
    update();
    if (b.disabled) (d < 0 ? r.more : r.less).focus({ preventScroll: true });   // keep the keyboard on this row
    if (onchange) onchange();
  });
  build();
  host.append(box);
  return {
    vals: () => groups.map(g => g.n),
    set(a) { a.forEach((v, i) => { groups[i].n = v; }); if (rows.length) update(); },
    onchange(f) { onchange = f; },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    // lock(): the buttons stop working. lock(pic): the rows are replaced by a still picture (cntPic settings).
    lock(pic) { locked = true; if (pic) { rows = []; box.innerHTML = cntPic(groups.map(g => Object.assign({}, g, pic.sets ? { name: '' } : {})), pic); } else update(); },
    unlock() { locked = false; if (!rows.length) build(); else update(); }
  };
}

/* ---------- part bar ---------- */
// One bar cut into equal parts, each part belonging to a group.
// o: { groups: [{ name: label under the group's parts, n: parts, c: 'y', 'p', 'w' or 'g' as for counters }],
//      amt: text on every part ('?' is drawn blue; '' for none), total: text over the whole bar ('' for none) }
const PW = 360, PH = 44;
function partsSvg(o) {
  const N = o.groups.reduce((s, g) => s + g.n, 0), L = 10, w = PW / N, top = o.total ? 32 : 4;
  let s = '', x = L, j = 0;
  if (o.total) {
    s += '<path class="ra-br" d="M' + L + ' 26v-6h' + PW + 'v6"/><text class="ra-ptot" x="' + (L + PW / 2) + '" y="13" text-anchor="middle">' + o.total + '</text>';
  }
  o.groups.forEach((g, gi) => {
    const x0 = x;
    for (let k = 0; k < g.n; k++, j++) {
      s += '<rect class="ra-pt ' + g.c + '" x="' + x.toFixed(2) + '" y="' + top + '" width="' + w.toFixed(2) + '" height="' + PH + '"/>';
      if (o.amt) s += '<text class="ra-pa ' + (o.amt === '?' ? 'q' : g.c) + '" x="' + (x + w / 2).toFixed(2) + '" y="' + (top + PH / 2 + (o.amt === '?' ? 7 : 5)) + '" text-anchor="middle">' + o.amt + '</text>';
      x += w;
    }
    if (g.name) {
      const y = top + PH + 6;
      s += '<path class="ra-br" d="M' + (x0 + 4).toFixed(2) + ' ' + y + 'v6h' + (x - x0 - 8).toFixed(2) + 'v-6"/><text class="ra-pn" x="' + ((x0 + x) / 2).toFixed(2) + '" y="' + (y + 23) + '" text-anchor="middle">' + g.name + '</text>';
    }
  });
  x = L; j = 0;
  o.groups.forEach((g, gi) => {
    for (let k = 0; k < g.n; k++, j++) {
      if (j > 0) s += '<line class="ra-pl' + (k === 0 ? ' grp' : '') + '" x1="' + x.toFixed(2) + '" y1="' + top + '" x2="' + x.toFixed(2) + '" y2="' + (top + PH) + '"/>';
      x += w;
    }
  });
  s += '<rect class="ra-po" x="' + L + '" y="' + top + '" width="' + PW + '" height="' + PH + '" rx="3"/>';
  const say = 'A bar cut into ' + N + ' equal parts: ' + andList(o.groups.map(g => g.n + (g.n === 1 ? ' part ' : ' parts ') + (g.say || g.name))) +
    (o.amt ? '. Each part is labelled ' + (o.amt === '?' ? 'with a question mark' : o.amt) : '') + (o.total ? '. The whole bar is ' + o.total : '');
  return '<svg class="ra-parts" viewBox="0 0 ' + (PW + 2 * L) + ' ' + (top + PH + (o.groups.some(g => g.name) ? 34 : 4)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const partsPic = o => '<div class="ra-pbox">' + partsSvg(o) + '</div>';
// The bar on a card. set(changes) redraws it.
function makeParts(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="ra-pbox"></div>');
  box.innerHTML = partsSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = partsSvg(o); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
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

/* ---------- cards ---------- */
const CORDIAL = [{ name: 'Cordial', n: 0, c: 'y' }, { name: 'Water', n: 0, c: 'p' }];
const cordial = (c, w) => [Object.assign({}, CORDIAL[0], { n: c }), Object.assign({}, CORDIAL[1], { n: w })];
const YP = (y, p) => [{ name: '', n: y, c: 'y' }, { name: '', n: p, c: 'p' }];
const SMOOTHIE = (b, m, k) => [{ name: 'Banana', n: b, c: 'y' }, { name: 'Mango', n: m, c: 'p' }, { name: 'Milk', n: k, c: 'w' }];
const paint = (y, b) => [{ name: 'Yellow', n: y, c: 'y', say: 'tins of yellow paint' }, { name: 'Blue', n: b, c: 'w', say: 'tins of blue paint' }];
const CLASS = { groups: [{ name: 'walk', n: 2, c: 'y' }, { name: 'ride', n: 3, c: 'p' }], total: 'the whole class' };
const NETBALL = { groups: [{ name: 'wins', n: 3, c: 'y' }, { name: 'losses', n: 1, c: 'p' }] };
const ORANGES = { groups: [{ name: '1 kg', n: 1, c: 'w' }, { name: '1 kg', n: 1, c: 'w' }], amt: '?', total: '$6 for 2 kg of oranges' };
const ORANGES_DONE = { groups: [{ name: '1 kg', n: 1, c: 'y' }, { name: '1 kg', n: 1, c: 'y' }], amt: '$3', total: '$6 for 2 kg of oranges' };

const cards = [

/* 1 */ {
  prompt: 'Cordial is mixed using 1 cup of cordial for every 4 cups of water. Build the mix for 1 cup of cordial.',
  sub: 'Get the mix wrong and the drink is too weak or too sweet. Tap + and − to set the cups.',
  why: () => whyBox(cntBox(cordial(1, 4), { nums: true }), 14, [
    '1 cup of cordial goes with 4 cups of water.',
    'The taste depends on how much water there is for each cup of cordial, not on either number alone.'
  ]),
  then: {
    prompt: 'Now make a bigger jug that uses 2 cups of cordial. Set the cups so that the drink tastes the same.',
    why: () => whyBox(cntBox(cordial(2, 8), { sets: 2, cap: '2 sets of 1 cordial and 4 water' }), 17, [
      'Each cup of cordial brings its own 4 cups of water: ' + mx('2 × 4 = 8') + ' cups of water.',
      'Doubling the cordial doubles the water. Adding 1 cup of each would give 2 cups of cordial and 5 of water, which is a stronger drink.'
    ]),
    build(stage, ctl, ctx, p1) {
      const cnt = p1.cnt;
      cnt.unlock(); cnt.mark('');
      cnt.onchange(() => { const v = cnt.vals(); ctx.touch(!(v[0] === 1 && v[1] === 4)); });
      const own = 'Each cup of cordial needs its own 4 cups of water.';
      return {
        check() {
          const v = cnt.vals(), c = v[0], w = v[1];
          if (c === 2 && w === 8) return true;
          cnt.mark('bad');
          if (c !== 2) return 'The bigger jug uses 2 cups of cordial. Set the cordial row to 2, then work out the water.';
          if (w === 5) return 'You added 1 cup of each. Now 2 cups of cordial share 5 cups of water, so there is less water for each cup of cordial and the drink is stronger. ' + own;
          if (w === 4) return 'The water has not changed, but there is twice as much cordial, so this drink is stronger. ' + own;
          if (w === 6) return 'You added 2 cups of water. That gives 3 cups of water for each cup of cordial, and the recipe needs 4 for each.';
          if (w < 8) return 'That is too little water, so the drink is too strong. ' + own;
          return 'That is too much water, so the drink is too weak. ' + own;
        },
        win: () => '2 cups of cordial and 8 cups of water. Twice the cordial needs twice the water, so the drink tastes the same.',
        won() { cnt.lock({ sets: 2, cap: '2 sets of 1 cordial and 4 water' }); cnt.mark('good'); },
        solve() { cnt.set([2, 8]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const cnt = makeCounters(stage, CORDIAL, { max: 10 }, () => { const v = cnt.vals(); ctx.touch(v[0] + v[1] > 0); });
    return {
      cnt,
      check() {
        const v = cnt.vals(), c = v[0], w = v[1];
        if (c === 1 && w === 4) return true;
        cnt.mark('bad');
        if (c === 4 && w === 1) return 'The two groups are the wrong way round. You have built 4 cups of cordial and 1 cup of water. Read the recipe again: which one is there more of?';
        if (c !== 1) return 'This mix uses 1 cup of cordial. Set the cordial row to 1 first.';
        if (w === 1) return 'That is 1 cup of water for 1 cup of cordial, which is very strong. Read the recipe again: how many cups of water go with each cup of cordial?';
        return 'The cordial is right. Read the recipe again: how many cups of water go with each cup of cordial?';
      },
      win: () => '1 cup of cordial and 4 cups of water. That is the recipe, made once.',
      won() { cnt.lock(); cnt.mark('good'); },
      solve() { cnt.set([1, 4]); },
      recap: () => '1 cup of cordial goes with 4 cups of water.'
    };
  }
},

/* 2 */ {
  prompt: 'Write the ratio of yellow counters to purple counters.',
  why: () => whyBox(cntBox(YP(3, 5), { nums: true }), 14, [
    'There are 3 yellow counters and 5 purple counters.',
    'The numbers follow the order of the words. Yellow is named first, so yellow to purple is ' + rt(3, 5) + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, cntPic(YP(3, 5)));
    const bl = makeRatio(ctl, 'Yellow to purple:', ctx, ['First number of the ratio', 'Second number of the ratio']);
    return {
      check() {
        return gradeRatio(bl, [3, 5], {
          own(a, b) {
            if (a === 3 && b === 8) return '8 is all the counters. This ratio compares yellow with purple, so the second number counts only the purple counters.';
            if (a === 8 || b === 8) return '8 is all the counters. This ratio compares the yellow counters with the purple counters, so neither number is the total.';
            if (a === 3) return 'The first number is right: there are 3 yellow counters. For the second number, count the purple counters.';
            if (b === 5) return 'The second number is right: there are 5 purple counters. For the first number, count the yellow counters.';
          },
          swap: 'Those are the right numbers in the wrong order. The words say yellow first, so the number of yellow counters goes first.',
          hint: 'Count the yellow counters for the first number and the purple counters for the second.'
        });
      },
      win: () => rt(3, 5) + '. There are 3 yellow counters for every 5 purple counters.',
      won() { bl.mark('good'); bl.lock(); pic.set(cntPic(YP(3, 5), { nums: true })); },
      solve() { bl.set([3, 5]); }
    };
  }
},

/* 3 */ {
  prompt: 'These are the same counters. Now write the ratio of purple counters to yellow counters.',
  why: () => whyBox(cntBox(YP(3, 5), { nums: true }), 14, [
    'Purple is named first this time, so its number goes first: ' + rt(5, 3) + '.',
    rt(3, 5) + ' and ' + rt(5, 3) + ' are different ratios. In ' + rt(5, 3) + ' the first group is the bigger one.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, cntPic(YP(3, 5)));
    const bl = makeRatio(ctl, 'Purple to yellow:', ctx, ['First number of the ratio', 'Second number of the ratio']);
    return {
      check() {
        return gradeRatio(bl, [5, 3], {
          own(a, b) {
            if (a === 8 || b === 8) return '8 is all the counters. This ratio compares the purple counters with the yellow counters, so neither number is the total.';
            if (a === 5) return 'The first number is right: there are 5 purple counters. For the second number, count the yellow counters.';
            if (b === 3) return 'The second number is right: there are 3 yellow counters. For the first number, count the purple counters.';
          },
          swap: 'That is the ratio of yellow to purple. The order of the numbers follows the order of the words, and this time purple is named first.',
          hint: 'Count the purple counters for the first number and the yellow counters for the second.'
        });
      },
      win: () => rt(5, 3) + '. The counters have not changed, but the order of the ratio follows the order of the words.',
      won() { bl.mark('good'); bl.lock(); pic.set(cntPic(YP(3, 5), { nums: true })); },
      solve() { bl.set([5, 3]); }
    };
  }
},

/* 4 */ {
  prompt: 'A smoothie uses banana, mango and milk in the ratio ' + rt(1, 1, 2) + '. Build it using exactly 8 counters.',
  sub: 'Each counter is one cup.',
  why: () => whyBox(cntBox(SMOOTHIE(2, 2, 4), { sets: 2, cap: '2 sets of 1 banana, 1 mango and 2 milk' }), 15, [
    'One set of ' + rt(1, 1, 2) + ' uses ' + mx('1 + 1 + 2 = 4') + ' counters, so 8 counters make ' + mx('8 ÷ 4 = 2') + ' sets.',
    '2 sets hold 2 banana, 2 mango and 4 milk. ' + rt(2, 2, 4) + ' is the same mix as ' + rt(1, 1, 2) + '.'
  ]),
  build(stage, ctl, ctx) {
    const cnt = makeCounters(stage, SMOOTHIE(0, 0, 0), { max: 6 }, () => ctx.touch(cnt.vals().some(n => n > 0)));
    return {
      check() {
        const v = cnt.vals(), b = v[0], m = v[1], k = v[2], t = b + m + k;
        if (b === 2 && m === 2 && k === 4) return true;
        cnt.mark('bad');
        if (b === 1 && m === 1 && k === 2) return 'That is the ratio ' + rt(1, 1, 2) + ', but it uses only 4 counters. The smoothie needs 8. Keep the same mix with more of everything.';
        if (b === 3 && m === 3 && k === 2) return 'That uses 8 counters, but look at the milk. In ' + rt(1, 1, 2) + ' milk is the biggest part, with twice as much milk as banana. Here it is the smallest.';
        if (b > 0 && b === m && k === 2 * b) return 'That keeps the ratio ' + rt(1, 1, 2) + ', but it uses ' + t + ' counters. The smoothie needs exactly 8.';
        if (t !== 8) return 'You have used ' + t + (t === 1 ? ' counter' : ' counters') + '. Use exactly 8, and keep as much mango as banana, with twice as much milk as banana.';
        if (b !== m) return 'That uses 8 counters, but the first two numbers in ' + rt(1, 1, 2) + ' are equal, so there must be as much mango as banana.';
        return 'That uses 8 counters, but there must be twice as much milk as banana. Here there are ' + k + ' of milk and ' + b + ' of banana.';
      },
      win: () => '2 banana, 2 mango and 4 milk. Two sets of ' + rt(1, 1, 2) + ' make 8 counters.',
      won() { cnt.lock({ sets: 2, cap: '2 sets of 1 banana, 1 mango and 2 milk' }); cnt.mark('good'); },
      solve() { cnt.set([2, 2, 4]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>ratio</b> compares groups, in order. ' + rt(3, 5) + ' means 3 of the first group for every 5 of the second.',
  sub: 'Yellow to purple is ' + rt(3, 5) + '. Purple to yellow is ' + rt(5, 3) + '. A ratio can compare three groups as well: ' + rt(1, 1, 2) + '.',
  show(stage) { stage.append(h(cntBox(YP(3, 5), { nums: true }))); }
},

/* 6 */ {
  prompt: 'The counters are in three equal sets. Each set has 2 yellow and 3 purple. Find the missing number.',
  why: () => whyBox(cntBox(YP(6, 9), { sets: 3 }), 16, [
    '6 yellow counters make ' + mx('6 ÷ 2 = 3') + ' sets of 2.',
    'Each set has 3 purple: ' + mx('3 × 3 = 9') + '. Both numbers in the ratio are multiplied by 3, so ' + rt(2, 3) + ' = ' + rt(6, 9) + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, cntPic(YP(6, 9), { sets: 3, q: [1] }));
    const bl = makeBlanks(ctl, '<span class="m">2&nbsp;:&nbsp;3 = 6&nbsp;:</span>{}', ctx, ['The missing number']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 9) return true;
        bl.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 7) return '7 is 3 + 4. The yellow went up by 4, from 2 to 6, but adding the same number to the purple does not keep 3 purple for every 2 yellow. How many sets of 2 yellow make 6? There are that many sets of 3 purple.';
        if (v === 3) return '3 is the purple in one set. There are three sets.';
        if (v === 6) return '6 is the number of yellow counters. The purple counters come 3 to a set, not 2, so there are more purple than yellow.';
        if (v === 18) return '18 is 3 × 6. The 2 was not multiplied by 6: it was multiplied by a smaller number to make 6. Multiply the 3 by that number.';
        return '2 was multiplied by a number to make 6. Multiply 3 by the same number.';
      },
      win: () => '9. Three sets of 2 yellow is 6, and three sets of 3 purple is 9, so ' + rt(2, 3) + ' = ' + rt(6, 9) + '.',
      won() { bl.mark('good'); bl.lock(); pic.set(cntPic(YP(6, 9), { sets: 3 })); pic.mark('good'); },
      solve() { bl.set([9]); }
    };
  }
},

/* 7 */ {
  prompt: 'There are 12 yellow and 8 purple counters. Share them into 4 equal sets. How many of each colour go in one set?',
  why: () => whyBox(cntBox(YP(12, 8), { sets: 4 }), 23, [
    mx('12 ÷ 4 = 3') + ' yellow and ' + mx('8 ÷ 4 = 2') + ' purple go in each set.',
    'Every set has the same mix as the whole collection.'
  ]),
  then: {
    prompt: 'Write the ratio of yellow to purple in simplest form.',
    sub: 'A ratio is in simplest form when no number bigger than 1 divides every part.',
    why: () => whyBox(cntBox(YP(12, 8), { sets: 4 }), 23, [
      'Divide both parts by 4: ' + mx('12 ÷ 4 = 3') + ' and ' + mx('8 ÷ 4 = 2') + ', so ' + rt(12, 8) + ' = ' + rt(3, 2) + '.',
      'Only 1 divides both 3 and 2, so ' + rt(3, 2) + ' is the simplest form. It is the mix in one set.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, '<span class="m">12&nbsp;:&nbsp;8 =</span>{}' + COLON + '{}', ctx, ['First number of the ratio', 'Second number of the ratio']);
      return {
        check() {
          return gradeRatio(bl, [3, 2], {
            own(a, b) {
              if (a === 6 && b === 4) return rt(6, 4) + ' is equal to ' + rt(12, 8) + ', but it is not in simplest form: 6 and 4 can both still be divided by 2.';
              if (a === 12 && b === 8) return 'That is the ratio you started with. Divide both parts by the same number.';
              if (a === 8 && b === 4) return 'You took 4 from each part. Subtracting the same number changes the mix, just as adding does. Divide both parts by the same number instead.';
              if (a === 3) return 'The first number is right: ' + mx('12 ÷ 4 = 3') + '. Divide the 8 by 4 as well.';
              if (b === 2) return 'The second number is right: ' + mx('8 ÷ 4 = 2') + '. Divide the 12 by 4 as well.';
            },
            swap: 'Those are the right numbers in the wrong order. Yellow is named first, so the yellow number goes first.',
            equal: 'That is equal to ' + rt(12, 8) + ', but it is not the simplest form. Look at what one set holds.',
            hint: 'That ratio is not equal to ' + rt(12, 8) + '. Divide both parts by the same number: the picture shows what one set holds.'
          });
        },
        win: () => rt(3, 2) + '. Dividing both parts by 4 gives the mix in one set: ' + mx('12 ÷ 4 = 3') + ' and ' + mx('8 ÷ 4 = 2') + '.',
        won() { bl.mark('good'); bl.lock(); },
        solve() { bl.set([3, 2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pic = makePic(stage, cntPic(YP(12, 8), { nums: true }));
    const bl = makeBlanks(ctl, '<span>Each set:</span>{}<span>yellow and</span>{}<span>purple</span>', ctx, ['Yellow counters in one set', 'Purple counters in one set']);
    return {
      check() {
        const v = bl.vals(), a = v[0], b = v[1];
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
        if (a === 3 && b === 2) return true;
        bl.mark('bad', a === 3 ? [1] : b === 2 ? [0] : null);
        if (a === 12 && b === 8) return 'That is all the counters. Share each colour equally between the 4 sets.';
        if (a === 2 && b === 3) return 'The two numbers are the wrong way round. The yellow counters go in the first box.';
        if (a === 6 && b === 4) return 'That would make 2 sets. There are 4 sets, so each one holds fewer counters.';
        if (a === 3) return 'The yellow is right: ' + mx('12 ÷ 4 = 3') + '. Share the 8 purple counters between the 4 sets in the same way.';
        if (b === 2) return 'The purple is right: ' + mx('8 ÷ 4 = 2') + '. Share the 12 yellow counters between the 4 sets in the same way.';
        return 'Share the 12 yellow counters equally between the 4 sets, then do the same with the 8 purple counters.';
      },
      win: () => '3 yellow and 2 purple in each set: ' + mx('12 ÷ 4 = 3') + ' and ' + mx('8 ÷ 4 = 2') + '.',
      won() { bl.mark('good'); bl.lock(); pic.set(cntPic(YP(12, 8), { sets: 4 })); pic.mark('good'); },
      solve() { bl.set([3, 2]); },
      recap: () => '12 yellow and 8 purple counters make 4 equal sets of 3 yellow and 2 purple.'
    };
  }
},

/* 8 */ {
  prompt: 'Zoe mixes 2 tins of yellow paint with 3 tins of blue to make green. Leo adds 2 more tins of each colour, making 4 tins of yellow and 5 of blue. Is Leo’s green the same colour as Zoe’s?',
  why: () => whyBox(cntBox(paint(4, 6), { sets: 2, cap: 'Zoe’s mix made twice: 4 yellow and 6 blue' }), 15, [
    'Two sets of Zoe’s mix use 4 tins of yellow and 6 tins of blue: ' + rt(2, 3) + ' = ' + rt(4, 6) + '.',
    'Leo’s ' + rt(4, 5) + ' is 1 tin of blue short, so it is a different ratio. Adding the same number to each part changes the mix.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, cntPic(paint(2, 3), { nums: true, title: 'Zoe’s mix' }) + cntPic(paint(4, 5), { nums: true, title: 'Leo’s mix' }));
    const ch = makeChoices(ctl, ['No: the same colour needs 4 tins of yellow to 6 of blue', 'Yes: he added the same number of tins to both colours', 'Yes: both mixes have 1 more tin of blue than yellow'], ctx);
    const sets = 'Think in sets. Zoe’s mix is one set of 2 yellow and 3 blue, and Leo’s 4 tins of yellow are enough for two of those sets. How many tins of blue do two sets need?';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'He did add the same number of tins to each colour. Test whether that keeps the mix. ' + sets;
        return 'The difference is 1 tin in both mixes, but the colour depends on how much blue there is for each tin of yellow, not on the difference. ' + sets;
      },
      win: () => 'Not the same. Two sets of Zoe’s mix need 4 tins of yellow and 6 of blue. Leo has only 5 of blue, so his green is more yellow.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 9 */ {
  prompt: 'Choose every ratio that is equal to ' + rt(4, 6) + '.',
  why: () => whyBox(cntBox(YP(4, 6), { sets: 2 }), 13, [
    rt(4, 6) + ' is two sets of ' + rt(2, 3) + ': divide both parts by 2. Multiply both parts by 2 and you get ' + rt(8, 12) + '.',
    rt(5, 7) + ' adds 1 to each part, and ' + rt(6, 4) + ' swaps the order. Neither is the same mix.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, cntPic(YP(4, 6), { nums: true }));
    const ch = makeChoices(ctl, [rt(2, 3), rt(8, 12), rt(5, 7), rt(6, 4)], ctx, true);
    ch.wrap.classList.add('ra-four');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(1)) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return rt(5, 7) + ' adds 1 to each part of ' + rt(4, 6) + '. Adding the same number to each part changes the mix.'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return rt(6, 4) + ' has the same numbers in the other order. It has more of the first group, and ' + rt(4, 6) + ' has more of the second.'; }
        return 'There is another one. For each ratio, ask whether 4 and 6 were both multiplied, or both divided, by the same number.';
      },
      win: () => rt(2, 3) + ' and ' + rt(8, 12) + '. Divide both parts of ' + rt(4, 6) + ' by 2, or multiply both by 2.',
      won() { ch.mark(0, 'good'); ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Equivalent ratios</b> describe the same mix. To make one, multiply or divide every part by the same number.',
  sub: rt(2, 3) + ' = ' + rt(4, 6) + ' = ' + rt(6, 9) + '. Adding the same number to each part changes the mix: ' + rt(4, 5) + ' is not equal to ' + rt(2, 3) + '.',
  show(stage) { stage.append(h(cntBox(YP(6, 9), { sets: 3, cap: '3 sets of 2 yellow and 3 purple: 6 yellow and 9 purple' }))); }
},

/* 11 */ {
  prompt: 'In a class, the ratio of students who walk to school to students who ride is ' + rt(2, 3) + '. The bar shows the whole class. How many equal parts are in the bar?',
  why: () => whyBox(partsPic(CLASS), 19, [
    '2 parts walk and 3 parts ride.',
    mx('2 + 3 = 5') + ' equal parts make the whole class.'
  ]),
  then: {
    prompt: 'What fraction of the class walk to school?',
    why: () => whyBox(partsPic(CLASS), 19, [
      '2 of the 5 equal parts walk, so ' + fr(2, 5) + ' of the class walk. The other ' + fr(3, 5) + ' ride.',
      'The 3 in ' + rt(2, 3) + ' is the other group, not the whole class, so the fraction is not ' + fr(2, 3, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      const bl = makeFrac(ctl, 'Fraction who walk:', ctx);
      return {
        check() {
          return gradeFrac(bl, [2, 5], {
            any: true,
            own(a, b) {
              if (a === 2 && b === 3) return '3 is the parts for the students who ride. That is the other group, not the whole class. The denominator counts every part in the bar.';
              if (a === 3 && b === 5) return 'That is the fraction of the class who ride. The question asks about the students who walk.';
              if (a === 3 && b === 2) return 'That compares the riders with the walkers. For a fraction of the class, put the parts that walk over all the parts in the bar.';
              if (a === 2) return 'The numerator is right: 2 parts walk. For the denominator, count every part in the whole bar.';
              if (b === 5) return 'The denominator is right: the whole class is 5 parts. For the numerator, count the parts that walk.';
            },
            hint: 'The numerator counts the parts that walk. The denominator counts all the parts in the bar.'
          });
        },
        win: () => fr(2, 5, '.') + ' 2 of the 5 equal parts walk. The ratio ' + rt(2, 3) + ' compares the two groups, and the fraction compares one group with the whole class.',
        won() { bl.mark('good'); bl.lock(); bar.mark('good'); },
        solve() { bl.set([2, 5]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, CLASS);
    const ans = makeAnswer(ctl, 'Equal parts in the bar:', ctx);
    return {
      bar,
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 2) return '2 is only the parts for the students who walk. Count every part in the bar.';
        if (v === 3) return '3 is only the parts for the students who ride. Count every part in the bar.';
        if (v === 6) return '6 is 2 × 3. The walking parts and the riding parts sit side by side in one bar, so count them all.';
        return 'Count every part in the bar: the parts that walk and the parts that ride.';
      },
      win: () => '5 parts: ' + mx('2 + 3 = 5') + '. Adding the parts of the ratio gives the whole class.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(5); },
      recap: () => 'Walk to ride is ' + rt(2, 3) + ', so the whole class is ' + mx('2 + 3 = 5') + ' equal parts.'
    };
  }
},

/* 12 */ {
  prompt: 'A netball team’s wins to losses are in the ratio ' + rt(3, 1) + '. What fraction of its games did the team win?',
  sub: 'Every game was a win or a loss. It could be 3 wins and 1 loss, or 6 wins and 2 losses: equivalent ratios give the same fraction.',
  why: () => whyBox(partsPic(NETBALL), 19, [
    mx('3 + 1 = 4') + ' equal parts make all the games.',
    'Wins are 3 of the 4 parts, so the team won ' + fr(3, 4) + ' of its games and lost ' + fr(1, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, NETBALL);
    const bl = makeFrac(ctl, 'Fraction of games won:', ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 4], {
          any: true,
          own(a, b) {
            if (a === 3 && b === 1) return '1 is the part for the losses. That is the other group, not all the games. The denominator must count the wins and the losses together.';
            if (a === 1 && b === 3) return 'That compares the losses with the wins. For the fraction of games won, put the winning parts over all the parts.';
            if (a === 1 && b === 4) return 'That is the fraction of games the team lost. The question asks for the games it won.';
            if (a === 3) return 'The numerator is right: 3 parts are wins. For the denominator, count all the parts, wins and losses together.';
            if (b === 4) return 'The denominator is right: all the games make 4 parts. For the numerator, count the parts that are wins.';
          },
          hint: 'Add the parts to find the whole: wins and losses together. Then put the winning parts over that total.'
        });
      },
      win: () => fr(3, 4, '.') + ' There are ' + mx('3 + 1 = 4') + ' parts altogether, and 3 of them are wins.',
      won() { bl.mark('good'); bl.lock(); bar.mark('good'); },
      solve() { bl.set([3, 4]); }
    };
  }
},

/* 13 */ {
  prompt: fr(1, 4) + ' of the lollies in a bag are red and the rest are blue. Write the ratio of red lollies to blue lollies.',
  why: () => whyBox(partsPic({ groups: [{ name: 'red', n: 1, c: 'g' }, { name: 'blue', n: 3, c: 'w' }], total: 'the whole bag' }), 19, [
    fr(1, 4) + ' red means 1 part out of 4 is red. The rest, ' + mx('4 − 1 = 3') + ' parts, are blue.',
    'Red to blue is ' + rt(1, 3) + '. The 4 is the whole bag, so it is not a number in the ratio.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeRatio(ctl, 'Red to blue:', ctx, ['First number of the ratio', 'Second number of the ratio']);
    let typed = [1, 3];
    return {
      check() {
        const r = gradeRatio(bl, [1, 3], {
          any: true,
          own(a, b) {
            if (a === 1 && b === 4) return '4 is the whole bag: 1 lolly in every 4 is red. The ratio compares red with blue, so the second number counts only the blue lollies in every 4.';
            if (a === 4 && b === 1) return '4 is the whole bag, and the red lollies are named first. Think of the bag as 4 equal parts: how many are red, and how many are blue?';
            if (a === 3 && b === 4) return '3 out of every 4 lollies are blue, but this ratio starts with red and compares it with blue, not with the whole bag.';
            if (a === 1) return 'The first number is right: 1 part is red. Think of the bag as 4 equal parts. How many of them are blue?';
            if (b === 3) return 'The second number is right: 3 parts are blue. Think of the bag as 4 equal parts. How many of them are red?';
          },
          swap: 'Those are the right numbers in the wrong order. Red is named first, so the red number goes first.',
          hint: 'Think of the bag as 4 equal parts. 1 part is red. How many parts are blue?'
        });
        if (r === true) typed = bl.vals();
        return r;
      },
      win: () => (typed[0] === 1 ? rt(1, 3) + '.' : rt(typed[0], typed[1]) + ' is right, and in simplest form it is ' + rt(1, 3) + '.') + ' Out of every 4 lollies, 1 is red and 3 are blue.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 3]); typed = [1, 3]; }
    };
  }
},

/* 14 */ {
  prompt: 'Concrete is made by mixing sand and cement in the ratio ' + rt(4, 1) + '. What percentage of the mix is cement?',
  why: () => whyBox(partsPic({ groups: [{ name: 'sand', n: 4, c: 'y' }, { name: 'cement', n: 1, c: 'p' }], amt: '20%', total: 'the whole mix, 100%' }), 19, [
    mx('4 + 1 = 5') + ' equal parts make the whole mix, so cement is ' + fr(1, 5) + ' of it.',
    mx('100% ÷ 5 = 20%') + ', so each part is 20%. Cement is 20% of the mix and sand is 80%.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Cement:', ctx, '%');
    return {
      check() {
        const v = ans.value();
        if (v === 20) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 25) return '25% is ' + fr(1, 4, '.') + ' That treats the 4 parts of sand as the whole mix. The whole mix is the sand and the cement together.';
        if (v === 4) return '4 is the number of sand parts. Find what fraction of the whole mix is cement, then write that fraction as a percentage.';
        if (v === 80) return '80% is the sand. The question asks for the cement.';
        if (v === 5) return '5 is the number of parts in the whole mix, and cement is 1 of them. Write that fraction as a percentage.';
        if (v === 1) return '1 is the number of cement parts. Find what fraction of the whole mix that is, then write it as a percentage.';
        return 'Add the parts to find the whole mix. Cement is 1 of those parts. Write that fraction as a percentage.';
      },
      win: () => '20%. Cement is 1 part out of ' + mx('4 + 1 = 5') + ', and ' + fr(1, 5) + ' = 20%.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(20); }
    };
  }
},

/* 15 */ {
  prompt: '$6 buys 2 kg of oranges. Written as a rate, that is how many dollars for each kilogram?',
  sub: 'A rate compares two amounts that have different units. Here the units are dollars and kilograms.',
  why: () => whyBox(partsPic(ORANGES_DONE), 19, [
    'The $6 is shared equally between the 2 kilograms: ' + mx('6 ÷ 2 = 3') + '.',
    '$6 for 2 kg and $3 for each kilogram describe the same relationship. The second one is a rate.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, ORANGES);
    const ans = makeAnswer(ctl, '$', ctx, 'for each kilogram');
    const share = 'Share the $6 equally between the 2 kilograms.';
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 3) return true;
        ans.mark('bad');
        if (/^1\s*\/\s*3$/.test(raw) || /^0?\.3+$/.test(raw)) return 'That is 2 ÷ 6, the kilograms you get for each dollar. This rate asks for the dollars for each kilogram: ' + share.toLowerCase();
        if (isNaN(v)) return ONE;
        if (v === 12) return '12 is 6 × 2. Two kilograms cost $6 altogether, so one kilogram costs less than $6. ' + share;
        if (v === 6) return '$6 is the price of both kilograms together. ' + share;
        if (v === 2) return '2 is the number of kilograms. The rate is the number of dollars for one of them. ' + share;
        if (v === 4) return '4 is 6 − 2. Taking away does not share the cost. ' + share;
        return share + ' Each part of the bar is 1 kg.';
      },
      win: () => '$3 for each kilogram, because ' + mx('6 ÷ 2 = 3') + '. $6 for 2 kg and $3 for 1 kg describe the same relationship.',
      won() { ans.mark('good'); ans.lock(); bar.set(ORANGES_DONE); bar.mark('good'); },
      solve() { ans.set(3); }
    };
  }
},

/* 16 */ {
  prompt: '3 out of every 4 seats on a bus are full. Choose every statement that describes the bus.',
  why: () => whyBox(partsPic({ groups: [{ name: 'full', n: 3, c: 'y' }, { name: 'empty', n: 1, c: 'p' }], amt: '25%', total: 'all the seats, 100%' }), 19, [
    '3 of the 4 equal parts are full: ' + fr(3, 4) + ' of the seats, which is ' + mx('3 × 25% = 75%') + '.',
    mx('4 − 3 = 1') + ' part is empty, so full to empty is ' + rt(3, 1) + '. In ' + rt(3, 4) + ' the 4 would be all the seats, not the empty ones.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [fr(3, 4) + ' of the seats are full', '75% of the seats are full', 'Full seats to empty seats is ' + rt(3, 1), 'Full seats to empty seats is ' + rt(3, 4)], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && !s.includes(3)) return true;
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'In ' + rt(3, 4) + ' the 4 is all the seats in each group of 4, full and empty together. A ratio of full to empty needs the number of empty seats.'; }
        if (s.length === 2 && !s.includes(2)) return 'There is one more. Out of every 4 seats, 3 are full. How many are empty?';
        if (s.length === 2 && !s.includes(1)) return 'There is one more. Write the fraction of seats that are full as a percentage.';
        if (s.length === 2 && !s.includes(0)) return 'There is one more. “3 out of every 4” can be written as a fraction.';
        return 'There are more. “3 out of every 4” can be written as a fraction, as a percentage and as a ratio.';
      },
      win: () => fr(3, 4, ',') + ' 75% and ' + rt(3, 1) + ' all describe this bus. The ratio compares full with empty. The fraction and the percentage compare full with all the seats.',
      won() { [0, 1, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1, 2]); }
    };
  }
},

/* 17 */ {
  prompt: 'Paint is mixed with orange to yellow in the ratio ' + rt(2, 3) + '. What fraction of the mix is orange? Agree or disagree with each student.',
  why: () => whyBox(partsPic({ groups: [{ name: 'orange', n: 2, c: 'g' }, { name: 'yellow', n: 3, c: 'w' }], amt: '20%', total: 'the whole mix, 100%' }), 19, [
    mx('2 + 3 = 5') + ' equal parts make the whole mix, and 2 of them are orange: ' + fr(2, 5, '.'),
    'Each part is ' + mx('100% ÷ 5 = 20%') + ', so orange is ' + mx('2 × 20% = 40%') + '. ' + fr(2, 3) + ' would compare orange with yellow, not with the whole mix.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + fr(2, 3, '.') + ' The ratio says 2 and 3.”', agree: false,
        hint: 'The 3 is the yellow paint, which is the other group. How many parts are in the whole mix?', why: 'The whole mix is ' + mx('2 + 3 = 5') + ' parts, so the denominator is 5, not 3.' },
      { who: who[1], say: '“' + fr(2, 5, '.') + ' There are 2 orange parts out of 5 parts altogether.”', agree: true,
        hint: 'Add the parts of the ratio. How many parts are in the whole mix?', why: mx('2 + 3 = 5') + ' parts altogether, and 2 of them are orange.' },
      { who: who[2], say: '“40%, because 2 parts out of 5 is 40 out of 100.”', agree: true,
        hint: 'Is 2 out of 5 the same as 40 out of 100? Multiply both numbers by 20.', why: fr(2, 5) + ' = ' + fr(40, 100) + ' = 40%.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right. Add the parts of a ratio to get the whole: ' + rt(2, 3) + ' means ' + fr(2, 5) + ' and ' + fr(3, 5, '.'),
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Comparing groups'], [5, 'The same ratio'], [10, 'Parts and wholes'], [14, 'Other ways to write it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A ratio compares groups, in a fixed order.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('3&nbsp;:&nbsp;5') + '<span>A ratio compares groups, in order. Yellow to purple ' + rt(3, 5) + ' is not the same as purple to yellow ' + rt(5, 3) + '.</span></li>' +
    '<li>' + art('× 2') + '<span>Equivalent ratios come from multiplying or dividing every part by the same number: ' + rt(2, 3) + ' = ' + rt(4, 6) + '. Adding the same number changes the mix.</span></li>' +
    '<li>' + art('2 + 3') + '<span>Add the parts to get the whole: ' + rt(2, 3) + ' means ' + fr(2, 5) + ' and ' + fr(3, 5, '.') + '</span></li>' +
    '<li>' + art('75%') + '<span>A ratio, a fraction, a percentage and a rate can describe the same relationship: ' + rt(3, 1) + ' full to empty is ' + fr(3, 4) + ' full, or 75% full.</span></li></ul>'));
}
