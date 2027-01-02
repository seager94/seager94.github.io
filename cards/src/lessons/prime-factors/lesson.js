// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['prime number', 'prime factors', 'factor', 'factor tree', 'index', 'index notation'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"8": [1, 2, 0]};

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

// Whole-number boxes inside a line of maths: each {} in html becomes a box, and ^{} becomes a small raised box for an index.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer pf-blanks">' + html.replace(/\^\{\}/g, '<sup class="pf-bx">{}</sup>')
    .replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : inp.closest('sup') ? 'Index' : 'Answer');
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
// 2 to the power 4, set in the maths font.
const pw = (b, n) => '<span class="m">' + b + '<sup>' + n + '</sup></span>';
const times = a => a.join(' × ');
const NUMW = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 7: 'seven' };

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pf-wy"><div class="pf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- primes ---------- */
const isPrime = n => { if (typeof n !== 'number' || n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
// The factor pairs of n, leaving out 1 × n.
const pairs = n => { const out = []; for (let d = 2; d * d <= n; d++) if (n % d === 0) out.push([d, n / d]); return out; };
// The prime factors of n in order: primeFactors(48) is [2, 2, 2, 2, 3].
const primeFactors = n => { const out = []; for (let d = 2; n > 1; d++) while (n % d === 0) { out.push(d); n /= d; } return out; };

/* ---------- factor tree ---------- */
// A tree is { v, kids: null or [tree, tree] }. T(60, T(6, 2, 3), T(10, 2, 5)) writes one; a '?' is a number still to find.
const T = (v, a, b) => ({ v, kids: a == null ? null : [typeof a === 'object' ? a : T(a), typeof b === 'object' ? b : T(b)] });
const leavesOf = t => t.kids ? leavesOf(t.kids[0]).concat(leavesOf(t.kids[1])) : [t];
// Rows the tree could need if every number in it were split one prime at a time.
const rowsOf = (t, d) => t.kids ? Math.max(rowsOf(t.kids[0], (d || 0) + 1), rowsOf(t.kids[1], (d || 0) + 1)) : (d || 0) + (typeof t.v === 'number' ? Math.max(1, primeFactors(t.v).length) : 1);
const TW = 250, TROW = 50, TR = 17;
// Yellow ends are prime (known, and finished). A blue ring is a number still to split; a dashed blue ring holds a ?.
// o: { rows, sel: the leaf chosen for splitting, live: true makes each number that can be split a button, tight: true crops the picture to a small tree }
function treeSvg(root, o) {
  const leaves = leavesOf(root), W = o.tight ? Math.max(130, 60 * leaves.length) : TW, slot = Math.min(W / leaves.length, 60), x0 = (W - slot * leaves.length) / 2;
  leaves.forEach((l, i) => { l.x = x0 + slot * (i + 0.5); });
  let lines = '', nodes = '';
  const said = [];
  (function place(t, d) {
    t.y = 22 + d * TROW;
    if (t.kids) {
      t.kids.forEach(k => place(k, d + 1));
      t.x = (t.kids[0].x + t.kids[1].x) / 2;
      t.kids.forEach(k => { lines += '<line class="pf-ln" x1="' + t.x.toFixed(1) + '" y1="' + t.y + '" x2="' + k.x.toFixed(1) + '" y2="' + k.y + '"/>'; });
      said.push(t.v + ' splits into ' + t.kids.map(k => k.v === '?' ? 'a missing number' : k.v).join(' and '));
    }
  })(root, 0);
  (function draw(t) {
    const leaf = !t.kids, i = leaf ? leaves.indexOf(t) : -1;
    const kind = !leaf ? '' : t.v === '?' ? ' q' : isPrime(t.v) ? ' p' : ' c';
    const live = o.live && kind === ' c';
    nodes += '<g class="pf-nd' + kind + (live ? ' live' : '') + (o.sel === t ? ' sel' : '') + '"' + (live ? ' data-i="' + i + '" role="button" tabindex="0" aria-label="Split ' + t.v + '" aria-pressed="' + (o.sel === t) + '"' : '') + '>' +
      '<circle cx="' + t.x.toFixed(1) + '" cy="' + t.y + '" r="' + TR + '"/><text x="' + t.x.toFixed(1) + '" y="' + (t.y + 6) + '" text-anchor="middle">' + t.v + '</text></g>';
    if (t.kids) t.kids.forEach(draw);
  })(root);
  const ends = leaves.map(l => l.v === '?' ? 'a missing number' : l.v);
  const say = 'Factor tree for ' + root.v + '. ' + (said.length ? said.reverse().join('. ') + '. The branches end in ' + ends.join(', ') + '.' : 'It has not been split yet.');
  return '<svg class="pf-svg" viewBox="0 0 ' + W + ' ' + (22 + (o.rows - 1) * TROW + 22) + '"' + (o.live ? ' role="group"' : ' role="img"') + ' aria-label="' + say + '">' + lines + nodes + '</svg>';
}
// A still tree, for Why? panels and bridges.
const treePic = (t, rows, tight) => '<div class="pf-treebox">' + treeSvg(t, { rows: rows || rowsOf(t), tight }) + '</div>';
// Two finished trees side by side, each with a caption.
const twoTrees = (a, b, rows) => '<div class="pf-two">' + [a, b].map(x => '<figure><figcaption>' + x.cap + '</figcaption>' + treePic(x.tree, rows || 3, rows === 2) + '</figure>').join('') + '</div>';
// The tree on a card. The student taps a number in a blue ring (the first one is chosen already) and then one of its factor pairs.
// o: { n: the starting number, first: [a, b] a first split that is already made, tree: a ready-made tree, rows, lock: true for a still tree }
function makeTree(host, o, ctx) {
  let root = o.tree || T(o.n), sel = null, locked = !!o.lock;
  if (o.first) root.kids = [T(o.first[0]), T(o.first[1])];
  const rows = o.rows || rowsOf(root);
  const box = h('<div class="pf-treebox"><div class="pf-tree"></div><div class="pf-pick"></div></div>');
  const treeEl = $('.pf-tree', box), pick = $('.pf-pick', box);
  const open = () => leavesOf(root).filter(l => typeof l.v === 'number' && !isPrime(l.v));
  function draw() {
    const op = open();
    if (locked) sel = null; else if (!op.includes(sel)) sel = op[0] || null;
    treeEl.innerHTML = treeSvg(root, { rows, sel, live: !locked });
    const leaves = leavesOf(root);
    treeEl.querySelectorAll('[data-i]').forEach(g => {
      const leaf = leaves[+g.dataset.i];
      g.addEventListener('click', () => { sel = leaf; draw(); });
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = leaf; draw(); } });
    });
    pick.replaceChildren();
    if (!sel) return;
    pick.append(h('<span>Split ' + sel.v + ' into</span>'));
    pairs(sel.v).forEach(p => {
      const b = h('<button type="button" class="pf-pb">' + p[0] + ' × ' + p[1] + '</button>');
      b.onclick = () => { sel.kids = [T(p[0]), T(p[1])]; sel = null; draw(); ctx.touch(true); };
      pick.append(b);
    });
  }
  draw();
  host.append(box);
  return {
    box,
    ends: () => leavesOf(root).map(l => l.v),
    open: () => open().map(l => l.v),
    setTree(t) { root = t; draw(); },
    // Finish the tree: split every number that is left, taking out its smallest prime each time.
    solve() { for (let op = open(); op.length; op = open()) { const p = primeFactors(op[0].v)[0]; op[0].kids = [T(p), T(op[0].v / p)]; } draw(); },
    lock() { locked = true; draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

/* ---------- prime tiles ---------- */
// The prime factors as a row of yellow tiles, in order and grouped by prime. Tiles in a group touch: they are multiplied together.
// labs: true writes each group in index notation under its brace (a prime that appears once is written with no index).
function tilesPic(list, labs) {
  const primes = [...new Set(list)].sort((a, b) => a - b);
  return '<div class="pf-strip" role="img" aria-label="Prime tiles: ' + times(list.slice().sort((a, b) => a - b)) + '">' + primes.map((p, i) => {
    const n = list.filter(x => x === p).length;
    return (i ? '<span class="pf-op">×</span>' : '') + '<span class="pf-g"><span class="pf-row">' + ('<span class="pf-t">' + p + '</span>').repeat(n) + '</span>' +
      (labs ? '<span class="pf-br"></span><span class="pf-lab">' + (n > 1 ? p + '<sup>' + n + '</sup>' : p) + '</span>' : '') + '</span>';
  }).join('') + '</div>';
}

/* ---------- the doubling list ---------- */
// 1, 2, 4, 8, 16 and so on, each double the one before. upTo: the last index shown; ask: indices shown as a blue ?; labs: indices written under their numbers.
function doublePic(upTo, ask, labs) {
  let s = '<span class="pf-d"><b>1</b><small></small></span>';
  for (let k = 1; k <= upTo; k++) {
    const q = ask.includes(k);
    s += '<span class="pf-x">× 2</span><span class="pf-d' + (q ? ' q' : '') + '"><b>' + (q ? '?' : Math.pow(2, k)) + '</b><small>' + (labs.includes(k) ? '2<sup>' + k + '</sup>' : '') + '</small></span>';
  }
  return '<div class="pf-dbl" role="img" aria-label="A list that starts at 1 and doubles each time: ' +
    Array.from({ length: upTo + 1 }, (_, k) => ask.includes(k) ? 'a missing number' : Math.pow(2, k)).join(', ') + '">' + s + '</div>';
}

/* ---------- cards ---------- */
const ZOE = () => T(60, T(6, 2, 3), T(10, 2, 5)), LEO = () => T(60, T(4, 2, 2), T(15, 3, 5));
const T72 = () => T(72, T(8, 2, T(4, 2, 2)), T(9, 3, 3));
const PRIME_ITEMS = [1, 2, 9, 17, 21, 23];
// A power to work out, then a power to recognise: b^e1 = ? and b^e2 written as a number = b^?.
function powerCard(b, e1, e2) {
  const v1 = Math.pow(b, e1), v2 = Math.pow(b, e2), rep = n => times(Array(n).fill(b));
  return {
    prompt: 'Work out ' + pw(b, e1) + '. Then find the index that makes ' + v2 + '.',
    why: () => whyBox(tilesPic(Array(e2).fill(b), true), 12, [
      pw(b, e1) + ' is ' + NUMW[e1] + ' ' + b + 's multiplied: ' + mx(rep(e1) + ' = ' + v1) + '. It is not ' + mx(b + ' × ' + e1 + ' = ' + b * e1) + '.',
      'One more ' + b + ' gives ' + mx(v1 + ' × ' + b + ' = ' + v2) + ', so ' + mx(v2 + ' = ' + b + '<sup>' + e2 + '</sup>') + '.'
    ]),
    build(stage, ctl, ctx) {
      stage.hidden = true;
      const bl = makeBlanks(ctl, '<span class="m">' + b + '<sup>' + e1 + '</sup> = {}</span><span class="m">' + v2 + ' = ' + b + '^{}</span>', ctx, [b + ' to the power ' + e1, 'The index that makes ' + v2]);
      const how = pw(b, e1) + ' is ' + NUMW[e1] + ' ' + b + 's multiplied: ' + mx(rep(e1)) + '.';
      return {
        check() {
          const v = bl.vals(), bad = [];
          if (v[0] !== v1) bad.push(0);
          if (v[1] !== e2) bad.push(1);
          if (!bad.length) return true;
          bl.mark('bad', bad);
          if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
          const more = bad.length > 1 ? ' Then check the second box.' : '';
          if (bad[0] === 0) {
            if (v[0] === b * e1) return v[0] + ' is ' + b + ' × ' + e1 + '. The index is not a multiplier. ' + how + more;
            if (v[0] === Math.pow(e1, b)) return v[0] + ' is ' + pw(e1, b) + ', with the two numbers swapped. ' + how + more;
            if (v[0] === b + e1) return v[0] + ' is ' + b + ' + ' + e1 + '. The index is not added on. ' + how + more;
            if (v[0] === v1 / b) return v[0] + ' is ' + pw(b, e1 - 1) + ', one ' + b + ' too few. ' + how + more;
            if (v[0] === v1 * b) return v[0] + ' has one ' + b + ' too many in the product. ' + how + more;
            return how + ' Multiply them one at a time.' + more;
          }
          if (v[1] === v2 / b) return v[1] + ' is ' + v2 + ' ÷ ' + b + '. The box is the index: how many ' + b + 's multiply to make ' + v2 + '?';
          if (v[1] >= 1 && v[1] <= 8) return mx(b + '<sup>' + v[1] + '</sup> = ' + Math.pow(b, v[1])) + ', which is ' + (v[1] < e2 ? 'less' : 'more') + ' than ' + v2 + '. Each extra ' + b + ' in the product multiplies the value by ' + b + '.';
          return 'The box is the index: how many ' + b + 's multiply to make ' + v2 + '? Start from your first answer and keep multiplying by ' + b + '.';
        },
        win: () => mx(b + '<sup>' + e1 + '</sup> = ' + v1) + ' and ' + mx(v2 + ' = ' + b + '<sup>' + e2 + '</sup>') + '.',
        won() { bl.mark('good'); bl.lock(); },
        solve() { bl.set([v1, e2]); }
      };
    }
  };
}

const cards = [

/* 1 */ {
  prompt: 'Start small. 3 is a factor of 12. Which number goes in the box?',
  sub: 'Online banking stays secure because huge numbers are very hard to split into primes.',
  why: () => whyBox(treePic(T(12, 3, 4), 3), 11, [
    mx('3 × 4 = 12') + ', so 12 splits into 3 and 4.',
    '3 is prime, so that branch is finished. 4 is not prime.'
  ]),
  then: {
    prompt: '4 is not a prime number, so split it as well. Which two numbers go in the boxes?',
    why: () => whyBox(treePic(T(12, 3, T(4, 2, 2)), 3), 11, [
      mx('4 = 2 × 2') + ', so ' + mx('12 = 3 × 2 × 2') + '.',
      'Every branch now ends in a prime. 1 × 4 would not help: it leaves the 4 unsplit, and 1 is not a prime number.'
    ]),
    build(stage, ctl, ctx, p1) {
      const tree = p1.tree;
      tree.mark('');
      tree.setTree(T(12, 3, T(4, '?', '?')));
      const bl = makeBlanks(ctl, '<span class="m">12 = 3 × {} × {}</span>', ctx, ['First factor of 4', 'Second factor of 4']);
      return {
        check() {
          const v = bl.vals();
          if (v[0] === 2 && v[1] === 2) return true;
          bl.mark('bad');
          if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
          if (v.includes(1) && v.includes(4)) return '1 × 4 is 4, but that leaves the 4 as it was, and 1 is not a prime number. Find two numbers greater than 1 that multiply to make 4.';
          if (v[0] + v[1] === 4) return 'Those two numbers add to make 4. The branches of a factor tree multiply: find two numbers that multiply to make 4.';
          if (v[0] * v[1] === 12) return 'Those two numbers multiply to make 12. Here they replace the 4, so they must multiply to make 4.';
          return 'The two numbers replace the 4, so they must multiply to make 4.';
        },
        win: () => mx('12 = 3 × 2 × 2') + '. Every factor is now prime.',
        won() { bl.mark('good'); bl.lock(); tree.setTree(T(12, 3, T(4, 2, 2))); tree.mark('good'); },
        solve() { bl.set([2, 2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tree = makeTree(stage, { tree: T(12, 3, '?'), rows: 3, lock: true }, ctx);
    const bl = makeBlanks(ctl, '<span class="m">12 = 3 × {}</span>', ctx, ['The missing factor']);
    return {
      tree,
      check() {
        const v = bl.vals()[0];
        if (v === 4) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 9) return '9 is 12 − 3. The two branches multiply to make 12: 3 times which number is 12?';
        if (v === 36) return '36 is 12 × 3. The number in the box is smaller than 12: 3 times which number is 12?';
        return mx('3 × ' + v + ' = ' + 3 * v) + ', not 12. 3 times which number is 12?';
      },
      win: () => mx('12 = 3 × 4') + '. The 3 is prime, so its branch is finished.',
      won() { bl.mark('good'); bl.lock(); tree.setTree(T(12, 3, 4)); },
      solve() { bl.set([4]); },
      recap: () => mx('12 = 3 × 4') + '.'
    };
  }
},

/* 2 */ {
  prompt: 'Build a factor tree for 30. Keep splitting until every branch ends in a prime number.',
  sub: 'The blue ring marks the number to split next. Tap one of the ways to split it.',
  why: () => whyBox(treePic(T(30, 5, T(6, 2, 3)), 3), 11, [
    'Whichever split comes first, 2 × 15, 3 × 10 or 5 × 6, the branches end in 2, 3 and 5.',
    mx('30 = 2 × 3 × 5') + ', and 2, 3 and 5 are all prime.'
  ]),
  build(stage, ctl, ctx) {
    const tree = makeTree(stage, { n: 30 }, ctx);
    return {
      check() {
        const op = tree.open();
        if (!op.length) return true;
        return op[0] + ' is not a prime number: it has a factor other than 1 and itself. The tree is finished only when every branch ends in a prime.';
      },
      win: () => mx('30 = 2 × 3 × 5') + '. Every branch ends in a prime number.',
      won() { tree.lock(); tree.mark('good'); },
      solve() { tree.solve(); }
    };
  }
},

/* 3 */ {
  prompt: 'Which of these are prime numbers? Choose every one.',
  why: () => whyBox(twoTrees({ cap: mx('9 = 3 × 3'), tree: T(9, 3, 3) }, { cap: mx('21 = 3 × 7'), tree: T(21, 3, 7) }, 2), 13, [
    'A prime number has exactly two factors: 1 and itself. 2, 17 and 23 each have exactly two.',
    '1 has only one factor, so it is not prime. ' + mx('9 = 3 × 3') + ' and ' + mx('21 = 3 × 7') + ' can be split, so they are not prime either.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, PRIME_ITEMS.map(String), ctx, true);
    ch.wrap.classList.add('pf-six');
    const at = n => PRIME_ITEMS.indexOf(n);
    return {
      check() {
        const s = ch.sel(), has = n => s.includes(at(n));
        if (s.length === 3 && has(2) && has(17) && has(23)) return true;
        const also = n => [1, 9, 21].filter(x => x !== n && has(x)).length ? ' Then check your other choices for factors as well.' : '';
        if (has(1)) { ch.mark(at(1), 'bad'); return 'A prime number has exactly two factors: 1 and itself. Count the factors of 1.' + also(1); }
        if (has(9)) { ch.mark(at(9), 'bad'); return '9 has a factor other than 1 and 9. Try dividing it by 3.' + also(9); }
        if (has(21)) { ch.mark(at(21), 'bad'); return '21 has factors other than 1 and 21. Try dividing it by 3.'; }
        if (!has(2)) return 'Every number you chose is prime, but at least one is missing. An even number can be prime too, if nothing divides it except 1 and itself. Check each number you left out.';
        return 'Every number you chose is prime, but at least one is missing. For each number left, look for a factor other than 1 and itself.';
      },
      win: () => '2, 17 and 23. Each has exactly two factors, 1 and itself. 1 has only one factor, so it is not prime.',
      won() { [2, 17, 23].forEach(n => ch.mark(at(n), 'good')); ch.lock(); },
      solve() { ch.set([2, 17, 23].map(at)); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The primes at the ends of the branches are the <b>prime factors</b> of the number: ' + mx('30 = 2 × 3 × 5') + '. Keep splitting until every branch ends in a <b>prime number</b>.',
  sub: 'A prime number has exactly two factors, 1 and itself, so it cannot be split. 1 is not a prime number.',
  show(stage) { stage.append(h(treePic(T(30, 5, T(6, 2, 3)), 3))); }
},

/* 5 */ {
  prompt: mx('7<sup>2</sup>') + ' means ' + mx('7 × 7') + ': two 7s multiplied. Write ' + mx('2 × 2 × 2') + ' the same way.',
  why: () => whyBox(tilesPic([2, 2, 2], true), 9, [
    'Three 2s are multiplied, so the small raised number is 3: ' + mx('2 × 2 × 2 = 2<sup>3</sup>') + '.',
    'It is not 6. ' + mx('2 + 2 + 2 = 6') + ', but ' + mx('2 × 2 × 2 = 8') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(tilesPic([2, 2, 2])));
    const bl = makeBlanks(ctl, '<span class="m">8 = 2 × 2 × 2 = 2^{}</span>', ctx, ['The small raised number']);
    const count = 'The small raised number counts how many 2s are multiplied. Count the tiles.';
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 3) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 4) return '4 is 8 ÷ 2, or 2 × 2. ' + count;
        if (v === 6) return '6 is 2 + 2 + 2, or 2 × 3. The small raised number is not a total. ' + count;
        if (v === 8) return '8 is the value of 2 × 2 × 2. ' + count;
        if (v === 2) return '2 is the number being multiplied. ' + count;
        return count;
      },
      win: () => mx('8 = 2 × 2 × 2 = 2<sup>3</sup>') + ': three 2s multiplied.',
      won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(tilesPic([2, 2, 2], true))); },
      solve() { bl.set([3]); }
    };
  }
},

/* 6 */ {
  prompt: 'This factor tree for 48 starts with 6 × 8. Finish it.',
  why: () => whyBox(treePic(T(48, T(6, 2, 3), T(8, 2, T(4, 2, 2))), 4), 11, [
    mx('6 = 2 × 3') + '. ' + mx('8 = 2 × 4') + ', and the 4 splits again into 2 × 2.',
    'The branches end in 2, 3, 2, 2 and 2: ' + mx('48 = 2 × 2 × 2 × 2 × 3') + '.'
  ]),
  then: {
    prompt: 'The tiles show the prime factors of 48 in order. Write 48 with an index.',
    why: () => whyBox(tilesPic([2, 2, 2, 2, 3], true), 14, [
      'Four 2s are multiplied, so the index on 2 is 4: ' + mx('48 = 2<sup>4</sup> × 3') + '.',
      'Check: ' + mx('2<sup>4</sup> = 16') + ' and ' + mx('16 × 3 = 48') + '. The 3 appears once, so it needs no index.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.tree.box.hidden = true;
      const strip = h(tilesPic([2, 2, 2, 2, 3]));
      stage.append(strip);
      const bl = makeBlanks(ctl, '<span class="m">48 = 2^{} × 3</span>', ctx, ['The index on 2']);
      const count = 'The index counts how many 2s are multiplied. Count the tiles that show 2.';
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 4) return true;
          bl.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 5) return '5 is the number of tiles altogether, but one of them is a 3. The index on 2 counts only the 2s.';
          if (v === 8) return '8 is 2 + 2 + 2 + 2. The index is not a total. ' + count;
          if (v === 16) return '16 is the value of the 2s multiplied together. ' + count;
          if (v === 3) return mx('2<sup>3</sup> × 3 = 8 × 3 = 24') + ', which is only half of 48. ' + count;
          return count;
        },
        win: () => mx('48 = 2<sup>4</sup> × 3') + ': four 2s and one 3.',
        won() { bl.mark('good'); bl.lock(); strip.replaceWith(h(tilesPic([2, 2, 2, 2, 3], true))); },
        solve() { bl.set([4]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tree = makeTree(stage, { n: 48, first: [6, 8] }, ctx);
    return {
      tree,
      check() {
        const op = tree.open();
        if (!op.length) return true;
        return op[0] + ' is not a prime number: it can still be split. Keep going until every branch ends in a prime.';
      },
      win: () => 'The branches end in 2, 3, 2, 2 and 2, so ' + mx('48 = 2 × 2 × 2 × 2 × 3') + '.',
      won() { tree.lock(); tree.mark('good'); },
      solve() { tree.solve(); },
      recap: () => 'The tree for 48 ends in 2, 3, 2, 2 and 2.'
    };
  }
},

/* 7 */ {
  prompt: 'Here is a finished factor tree for 72. Write 72 using an index on each prime.',
  why: () => whyBox(tilesPic([2, 2, 2, 3, 3], true), 14, [
    'The branches end in three 2s and two 3s: ' + mx('72 = 2 × 2 × 2 × 3 × 3 = 2<sup>3</sup> × 3<sup>2</sup>') + '.',
    'Check: ' + mx('8 × 9 = 72') + '. Swapping the indices gives ' + mx('2<sup>2</sup> × 3<sup>3</sup> = 4 × 27 = 108') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tree = makeTree(stage, { tree: T72(), rows: 4, lock: true }, ctx);
    const bl = makeBlanks(ctl, '<span class="m">72 = 2^{} × 3^{}</span>', ctx, ['The index on 2', 'The index on 3']);
    const count = 'Count the 2s at the ends of the branches for the index on 2, then count the 3s for the index on 3.';
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 3 && v[1] === 2) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 2 && v[1] === 3) return 'Your answer makes ' + mx('2<sup>2</sup> × 3<sup>3</sup> = 4 × 27 = 108') + ', not 72. ' + count;
        if (v[0] === 8 && v[1] === 9) return '8 and 9 are the values of the two groups, since ' + mx('8 × 9 = 72') + '. Each index counts how many times its prime is multiplied. ' + count;
        if (v[0] >= 1 && v[0] <= 6 && v[1] >= 1 && v[1] <= 4) return 'Your answer makes ' + mx(Math.pow(2, v[0]) + ' × ' + Math.pow(3, v[1]) + ' = ' + Math.pow(2, v[0]) * Math.pow(3, v[1])) + ', not 72. ' + count;
        return 'Each index counts how many times its prime is multiplied. ' + count;
      },
      win: () => mx('72 = 2<sup>3</sup> × 3<sup>2</sup>') + ': three 2s and two 3s.',
      won() { bl.mark('good'); bl.lock(); tree.mark('good'); },
      solve() { bl.set([3, 2]); }
    };
  }
},

/* 8 */ {
  prompt: 'Zoe starts her tree for 60 with 6 × 10. Leo starts his with 4 × 15. Do the two trees end with the same prime factors?',
  why: () => whyBox(tilesPic([2, 2, 3, 5], true), 13, [
    'Zoe’s branches end in 2, 3, 2 and 5. Leo’s end in 2, 2, 3 and 5. In order, both are ' + mx('2 × 2 × 3 × 5') + '.',
    'A different start only changes the order in which the primes appear. ' + mx('60 = 2<sup>2</sup> × 3 × 5') + ' every time.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(twoTrees({ cap: 'Zoe: ' + mx('6 × 10'), tree: ZOE() }, { cap: 'Leo: ' + mx('4 × 15'), tree: LEO() })));
    const ch = makeChoices(ctl, ['Yes, always: ' + mx('2 × 2 × 3 × 5'), 'No. A different start gives different primes.', 'Only if both start with the smallest prime.'], ctx);
    const read = 'Read the numbers at the ends of the branches in each tree and write each list in order. Then compare the two lists.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'The two trees look different in the middle, but the question is about the ends. ' + read;
        return 'Neither tree starts with the smallest prime factor of 60, which is 2. ' + read;
      },
      win: () => 'Yes. Both trees end in two 2s, a 3 and a 5: ' + mx('60 = 2 × 2 × 3 × 5') + ', whichever split comes first.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 9 */ {
  prompt: 'Write 100 as a product of its prime factors, with an index on each prime.',
  why: () => whyBox(treePic(T(100, T(10, 2, 5), T(10, 2, 5)), 3) + tilesPic([2, 2, 5, 5], true), 11, [
    mx('100 = 10 × 10') + ', and each 10 splits into 2 × 5. 10 is not prime, so ' + pw(10, 2) + ' is not finished.',
    'Two 2s and two 5s: ' + mx('100 = 2<sup>2</sup> × 5<sup>2</sup> = 4 × 25') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="m">100 = 2^{} × 5^{}</span>', ctx, ['The index on 2', 'The index on 5']);
    const split = 'Split 100 until every factor is prime, then count the 2s and the 5s.';
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 2 && v[1] === 2) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 10 && v[1] === 10) return mx('10 × 10') + ' is 100, but the boxes are the indices on 2 and on 5. Each index counts how many times its prime is multiplied. ' + split;
        if (v[0] === 1 && v[1] === 2) return mx('2 × 5<sup>2</sup> = 2 × 25 = 50') + ', which is only half of 100. ' + split;
        if (v[0] === 4 && v[1] === 25) return '4 and 25 are the values of the two groups, since ' + mx('4 × 25 = 100') + '. Each index counts how many times its prime is multiplied.';
        if (v[0] >= 1 && v[0] <= 6 && v[1] >= 1 && v[1] <= 4) return 'Your answer makes ' + mx(Math.pow(2, v[0]) + ' × ' + Math.pow(5, v[1]) + ' = ' + Math.pow(2, v[0]) * Math.pow(5, v[1])) + ', not 100. ' + split;
        return 'Each index counts how many times its prime is multiplied. ' + split;
      },
      win: () => mx('100 = 2<sup>2</sup> × 5<sup>2</sup>') + ': each 10 is 2 × 5, so there are two 2s and two 5s.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([2, 2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Index notation</b>: ' + mx('2 × 2 × 2 × 2 = 2<sup>4</sup>') + '. The <b>index</b> (also called the exponent) counts the repeated factors.',
  sub: 'Every whole number greater than 1 has exactly one list of prime factors, however its tree is started: ' + mx('48 = 2<sup>4</sup> × 3') + '.',
  show(stage) { stage.append(h(tilesPic([2, 2, 2, 2, 3], true))); }
},

/* 11 */ {
  prompt: 'Each number in this list is double the one before. Use it to find ' + pw(2, 5) + ' and ' + pw(2, 7) + '.',
  why: () => whyBox(doublePic(7, [], [2, 3, 4, 5, 6, 7]), 22, [
    'Each extra 2 in the product doubles the value: ' + mx('2<sup>5</sup> = 16 × 2 = 32') + '.',
    'Two more doublings give 64 and then ' + mx('2<sup>7</sup> = 128') + '. The index is not a multiplier: ' + mx('2 × 5 = 10') + ' and ' + mx('2 × 7 = 14') + ' are far too small.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(doublePic(4, [], [2, 3, 4])));
    const bl = makeBlanks(ctl, '<span class="m">2<sup>5</sup> = {}</span><span class="m">2<sup>7</sup> = {}</span>', ctx, ['2 to the power 5', '2 to the power 7']);
    const E = [5, 7];
    return {
      check() {
        const v = bl.vals(), bad = [0, 1].filter(i => v[i] !== Math.pow(2, E[i]));
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        const i = bad[0], e = E[i], x = v[i], more = bad.length > 1 ? ' Then check the other box the same way.' : '';
        if (x === 2 * e) return x + ' is 2 × ' + e + '. The index is not a multiplier: ' + pw(2, e) + ' is ' + NUMW[e] + ' 2s multiplied. The list already reaches ' + mx('2<sup>4</sup> = 16') + '.' + more;
        if (x === e * e) return x + ' is ' + pw(e, 2) + ', with the two numbers swapped. ' + pw(2, e) + ' is ' + NUMW[e] + ' 2s multiplied.' + more;
        if (x === 2 + e) return x + ' is 2 + ' + e + '. The index is not added on: ' + pw(2, e) + ' is ' + NUMW[e] + ' 2s multiplied.' + more;
        if (x === Math.pow(2, e - 1) || x === Math.pow(2, e + 1)) return x + ' is in the doubling list, but it is ' + pw(2, x < Math.pow(2, e) ? e - 1 : e + 1) + '. Count the doublings again from ' + mx('2<sup>4</sup> = 16') + '.' + more;
        return 'The list reaches ' + mx('2<sup>4</sup> = 16') + '. Each extra 2 doubles the value, so keep doubling until you reach ' + pw(2, e) + '.' + more;
      },
      win: () => mx('2<sup>5</sup> = 32') + ' and ' + mx('2<sup>7</sup> = 128') + '. Keep doubling: 16, 32, 64, 128.',
      won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(doublePic(7, [], [2, 3, 4, 5, 6, 7]))); },
      solve() { bl.set([32, 128]); }
    };
  }
},

/* 12 */ powerCard(3, 4, 5),

/* 13 */ powerCard(5, 3, 4),

/* 14 */ {
  prompt: 'What is ' + pw(2, 5) + '?',
  why: () => whyBox(tilesPic([2, 2, 2, 2, 2], true), 12, [
    pw(2, 5) + ' is five 2s multiplied: ' + mx('2 × 2 × 2 × 2 × 2 = 32') + '.',
    'It is not ' + mx('2 × 5 = 10') + '. The index counts the 2s; it does not multiply the 2.'
  ]),
  then: {
    prompt: 'Now swap the two numbers. What is ' + pw(5, 2) + '?',
    why: () => whyBox(tilesPic([2, 2, 2, 2, 2], true) + tilesPic([5, 5], true), 12, [
      pw(5, 2) + ' is two 5s multiplied: ' + mx('5 × 5 = 25') + '. ' + pw(2, 5) + ' is five 2s multiplied: 32.',
      'Swapping the two numbers changes the value, and neither is ' + mx('2 × 5 = 10') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, pw(5, 2) + ' <span class="m">=</span>', ctx);
      const two = pw(5, 2) + ' is two 5s multiplied.';
      return {
        check() {
          const v = ans.value();
          if (v === 25) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 10) return '10 is 5 × 2. The index is not a multiplier. ' + two;
          if (v === 32) return '32 is ' + pw(2, 5) + '. With the numbers swapped, the 5 is the number multiplied and the 2 counts how many. ' + two;
          if (v === 7) return '7 is 5 + 2. The index is not added on. ' + two;
          if (v === 52) return 'The small 2 is not a digit of the number. ' + two;
          return two;
        },
        win: () => mx('5<sup>2</sup> = 25') + ' and ' + mx('2<sup>5</sup> = 32') + '. Swapping the two numbers changes the value, and neither is 10.',
        won() { ans.mark('good'); ans.lock(); stage.append(h(tilesPic([5, 5], true))); },
        solve() { ans.set(25); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, pw(2, 5) + ' <span class="m">=</span>', ctx);
    const five = pw(2, 5) + ' is five 2s multiplied.';
    return {
      check() {
        const v = ans.value();
        if (v === 32) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10) return '10 is 2 × 5. The index is not a multiplier. ' + five;
        if (v === 25) return '25 is 5 × 5, which is ' + pw(5, 2) + '. Here the 2 is the number multiplied and the 5 counts how many. ' + five;
        if (v === 7) return '7 is 2 + 5. The index is not added on. ' + five;
        if (v === 16 || v === 64) return v + ' is ' + pw(2, v === 16 ? 4 : 6) + ', one 2 too ' + (v === 16 ? 'few' : 'many') + '. ' + five;
        return five + ' Double, and keep doubling.';
      },
      win: () => mx('2<sup>5</sup> = 32') + ': five 2s multiplied.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(tilesPic([2, 2, 2, 2, 2], true))); },
      solve() { ans.set(32); },
      recap: () => mx('2<sup>5</sup> = 2 × 2 × 2 × 2 × 2 = 32') + '.'
    };
  }
},

/* 15 */ {
  prompt: 'A number is written in index notation as ' + mx('2<sup>2</sup> × 3 × 7') + '. Which number is it?',
  why: () => whyBox(tilesPic([2, 2, 3, 7], true), 11, [
    pw(2, 2) + ' is two 2s multiplied, so the number is ' + mx('2 × 2 × 3 × 7') + '.',
    mx('4 × 3 = 12') + ' and ' + mx('12 × 7 = 84') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, mx('2<sup>2</sup> × 3 × 7 =') + '', ctx);
    const all = 'Work out ' + pw(2, 2) + ' first, then multiply by 3 and by 7.';
    return {
      check() {
        const v = ans.value();
        if (v === 84) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 42) return '42 is 2 × 3 × 7, with only one 2. ' + pw(2, 2) + ' is two 2s multiplied.';
        if (v === 49) return '49 is 7 × 7. That adds the 4 and the 3 to make another 7, but every part of this number is multiplied. ' + all;
        if (v === 14) return '14 is 4 + 3 + 7. The parts are multiplied, not added. ' + all;
        if (v === 168) return '168 uses three 2s, or doubles ' + pw(2, 2) + '. ' + pw(2, 2) + ' is two 2s multiplied.';
        if (v === 12 || v === 21 || v === 28) return v + ' multiplies only two of the three parts. ' + all;
        return all;
      },
      win: () => '84. ' + mx('2<sup>2</sup> × 3 × 7 = 4 × 3 × 7 = 84') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(84); }
    };
  }
},

/* 16 */ {
  prompt: '“Write 36 as a product of prime factors.” Agree or disagree with each student.',
  why: () => whyBox(twoTrees({ cap: 'Ava’s start', tree: T(36, T(4, 2, 2), T(9, 3, 3)) }, { cap: 'Cam’s start', tree: T(36, T(6, 2, 3), T(6, 2, 3)) }), 19, [
    'Ava stopped too soon: 4 and 9 are not prime. Splitting them gives ' + mx('2 × 2 × 3 × 3') + '.',
    'Cam’s tree ends in the same primes, and Ben wrote them with indices: ' + mx('36 = 2<sup>2</sup> × 3<sup>2</sup>') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + mx('4 × 9') + '.”', agree: false,
        hint: 'The product is 36. Now check whether 4 and 9 are prime numbers.', why: mx('4 × 9 = 36') + ', but 4 and 9 are not prime: ' + mx('4 = 2 × 2') + ' and ' + mx('9 = 3 × 3') + '.' },
      { who: who[1], say: '“' + mx('2<sup>2</sup> × 3<sup>2</sup>') + '.”', agree: true,
        hint: 'Work out ' + pw(2, 2) + ' and ' + pw(3, 2) + ', then multiply them. Are 2 and 3 prime?', why: mx('2<sup>2</sup> × 3<sup>2</sup> = 4 × 9 = 36') + ', and 2 and 3 are prime.' },
      { who: who[2], say: '“' + mx('6 × 6') + ', then split each 6: ' + mx('2 × 3 × 2 × 3') + '.”', agree: true,
        hint: 'Check the last line: is every number in it prime, and is the product 36?', why: mx('2 × 3 × 2 × 3 = 36') + ', and every factor is prime. These are the same primes as Ben’s, in a different order.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + mx('36 = 2 × 2 × 3 × 3 = 2<sup>2</sup> × 3<sup>2</sup>') + '. Ava stopped at factors that are not prime.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Break it down'], [4, 'Index notation'], [10, 'Powers of 2, 3 and 5']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Every whole number greater than 1 is a prime or a product of primes.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('2 × 3 × 5') + '<span>Split until every factor is prime: ' + mx('30 = 2 × 3 × 5') + '.</span></li>' +
    '<li>' + art('60') + '<span>Any tree for a number ends with the same primes: 60 is ' + mx('2 × 2 × 3 × 5') + ' whether it starts 6 × 10 or 4 × 15.</span></li>' +
    '<li>' + art('2<sup>4</sup>') + '<span>An index counts repeated factors: ' + mx('2<sup>4</sup> = 2 × 2 × 2 × 2 = 16') + ', not 2 × 4.</span></li>' +
    '<li>' + art('1') + '<span>1 is not a prime number. A prime has exactly two factors, and 1 has only one.</span></li></ul>'));
}
