// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['ratio'];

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
  const f = '<span class="sr-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="sr-nw">' + f + after + '</span>' : f;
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

// What a student may type for a whole number: 8, $8, 8.00 and "8 mL" are all 8. Anything else is NaN.
const tidy = s => s.trim().replace(/^\$\s*/, '').replace(/\s*(ml|l|min|mins|minutes)$/i, '').replace(/(\d),(?=\d{3})/g, '$1');
const whole = s => { s = tidy(s); return /^\d+(\.0+)?$/.test(s) ? parseFloat(s) : NaN; };
// The same, but a decimal such as 17.5 or 17.50 is read as a number, so a card can answer it.
const loose = s => { s = tidy(s); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? parseFloat(s) : NaN; };

// One whole number. before and after are the words (or symbols) on each side of the box.
function makeAnswer(host, before, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + before + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="7">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => whole(inp.value),
    loose: () => loose(inp.value),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer sr-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="7">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => inps.map(n => whole(n.value)),
    loose: () => inps.map(n => loose(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="sr-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// Two shares typed as two boxes. a and b are the words before each box; unit goes after each box ('' for none).
// Each label stays on one line with its box, so on a narrow phone the second share drops to a new line as a whole.
const pair = (label, unit) => '<span class="sr-pair"><span>' + label + '</span>{}' + (unit ? '<span>' + unit + '</span>' : '') + '</span>';
const makeShares = (host, a, b, unit, ctx, names) => makeBlanks(host, pair(a, unit) + pair(b, unit), ctx, names);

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

// Marks two shares typed as two boxes. want: [a, b]. o: { total: the amount shared, parts: [p, q] the ratio,
//   own(a, b): this card's feedback, swap: the two shares in the other order, parts_: the ratio numbers typed as the amounts,
//   equal: two equal shares, first / second: only that box is right, sum(s): the shares add to s and not to the total, hint: the fallback }
function gradeShare(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (a === want[0] && b === want[1]) return true;
  if (isNaN(a) || isNaN(b)) {
    const l = bl.loose();
    bl.mark('bad');
    if (!isNaN(l[0]) && l[0] === l[1] && l[0] + l[1] === o.total) return o.equal;   // an equal share that is not a whole number, such as 17.50
    return WHOLE;
  }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return o.swap;
  if (a === o.parts[0] && b === o.parts[1]) return o.parts_;
  if (a === b && a + b === o.total) return o.equal;
  if (a === want[0]) return o.first;
  if (b === want[1]) return o.second;
  if (a + b !== o.total) return o.sum(a + b);
  return o.hint;
}

/* ---------- part bar ---------- */
// One bar cut into equal parts, each part belonging to a group.
// o: { groups: [{ name: label under the group's parts (may hold a <tspan>), n: parts, c: 'y' yellow (the first group), 'p' purple (the second group),
//        'w' white or 'g' grey (a plain group: a third group, or one whose story names its own colour),
//        amt: text on this group's parts in place of o.amt, say: its name for a screen reader }],
//      amt: text on every part ('?' is drawn blue; '' for none), total: text over the whole bar ('' for none), cap: a line of HTML under the bar }
const PW = 360, PH = 44, PL = 24;
function partsSvg(o) {
  const N = o.groups.reduce((s, g) => s + g.n, 0), L = PL, w = PW / N, top = o.total ? 32 : 4;
  let s = '', x = L, j = 0;
  if (o.total) {
    s += '<path class="sr-br" d="M' + L + ' 26v-6h' + PW + 'v6"/><text class="sr-ptot" x="' + (L + PW / 2) + '" y="13" text-anchor="middle">' + o.total + '</text>';
  }
  o.groups.forEach(g => {
    const x0 = x, amt = g.amt != null ? g.amt : o.amt;
    // long labels (100 mL, 10 min) are drawn smaller so that they stay inside their part
    const size = amt && amt !== '?' ? Math.min(15, Math.floor((w - 8) / (amt.length * 0.68))) : 0;
    for (let k = 0; k < g.n; k++, j++) {
      s += '<rect class="sr-pt ' + g.c + '" x="' + x.toFixed(2) + '" y="' + top + '" width="' + w.toFixed(2) + '" height="' + PH + '"/>';
      if (amt === '?') s += '<rect class="sr-qb" x="' + (x + w / 2 - 12).toFixed(2) + '" y="' + (top + PH / 2 - 13) + '" width="24" height="26" rx="6"/>';   // a white tile, so the blue ? reads on any colour
      if (amt) s += '<text class="sr-pa ' + (amt === '?' ? 'q' : g.c) + '"' + (size && size < 15 ? ' style="font-size:' + size + 'px"' : '') + ' x="' + (x + w / 2).toFixed(2) + '" y="' + (top + PH / 2 + (amt === '?' ? 7 : 5)) + '" text-anchor="middle">' + amt + '</text>';
      x += w;
    }
    if (g.name) {
      const y = top + PH + 6;
      s += '<path class="sr-br" d="M' + (x0 + 4).toFixed(2) + ' ' + y + 'v6h' + (x - x0 - 8).toFixed(2) + 'v-6"/><text class="sr-pn" x="' + ((x0 + x) / 2).toFixed(2) + '" y="' + (y + 23) + '" text-anchor="middle">' + g.name + '</text>';
    }
  });
  x = L; j = 0;
  o.groups.forEach(g => {
    for (let k = 0; k < g.n; k++, j++) {
      if (j > 0) s += '<line class="sr-pl' + (k === 0 ? ' grp' : '') + '" x1="' + x.toFixed(2) + '" y1="' + top + '" x2="' + x.toFixed(2) + '" y2="' + (top + PH) + '"/>';
      x += w;
    }
  });
  s += '<rect class="sr-po" x="' + L + '" y="' + top + '" width="' + PW + '" height="' + PH + '" rx="3"/>';
  const sayAmt = g => { const a = g.amt != null ? g.amt : o.amt; return a ? (a === '?' ? ', each labelled with a question mark' : ', each labelled ' + a) : ''; };
  const say = 'A bar cut into ' + N + ' equal parts: ' + andList(o.groups.map(g => g.n + (g.n === 1 ? ' part ' : ' parts ') + (g.say || g.name) + sayAmt(g))) +
    (o.total ? '. The whole bar is ' + o.total : '');
  return '<svg class="sr-parts" viewBox="0 0 ' + (PW + 2 * L) + ' ' + (top + PH + (o.groups.some(g => g.name) ? 34 : 4)) + '" role="img" aria-label="' + say + '">' + s + '</svg>' +
    (o.cap ? '<p class="sr-cap">' + o.cap + '</p>' : '');
}
const partsPic = o => '<div class="sr-pbox">' + partsSvg(o) + '</div>';
// The bar on a card. set(changes) redraws it.
function makeParts(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="sr-pbox"></div>');
  box.innerHTML = partsSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = partsSvg(o); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sr-wy"><div class="sr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// Yellow is the first share and purple the second. A third share is white. Where a story names its own colours
// (blue and white paint) the parts are grey and white, so that a part named "blue" is never drawn purple.
const two = (a, na, b, nb) => [{ name: na, n: a, c: 'y' }, { name: nb, n: b, c: 'p' }];
const WASH = { groups: two(2, 'Zoe', 3, 'Leo'), total: '$20' };
const WASH_DONE = { groups: two(2, 'Zoe: $8', 3, 'Leo: $12'), amt: '$4', total: '$20' };
const S35 = { groups: two(3, 'first share', 4, 'second share'), total: '$35' };
const S35_DONE = { groups: two(3, '3 parts: $15', 4, '4 parts: $20'), amt: '$5', total: '$35' };
const LOLLY = { groups: two(1, 'Mia', 3, 'Ben'), total: '24 lollies' };
const LOLLY_DONE = { groups: two(1, 'Mia: 6', 3, 'Ben: 18'), amt: '6', total: '24 lollies' };
const three = (a, b, c) => [{ name: a, n: 1, c: 'y' }, { name: b, n: 2, c: 'p' }, { name: c, n: 3, c: 'w' }];
const S48 = { groups: three('Ava', 'Ben', 'Cam'), total: '$48' };
const S48_DONE = { groups: three('Ava: $8', 'Ben: $16', 'Cam: $24'), amt: '$8', total: '$48' };
const HOMEWORK = { groups: two(5, 'study: 50 minutes', 1, 'breaks'), amt: '10 min', total: '60 minutes' };
const S30 = { groups: two(1, 'first: $10', 2, 'second: $20'), amt: '$10', total: '$30' };
const DRINK = { groups: two(1, 'concentrate', 4, 'water'), total: '500 mL of drink' };
const DRINK_Q = { groups: [{ name: 'concentrate', n: 1, c: 'y', amt: '100 mL' }, { name: 'water: <tspan class="sr-q">?</tspan>', n: 4, c: 'p', say: 'water, amount to find' }], total: '500 mL of drink' };
const DRINK_DONE = { groups: two(1, 'concentrate', 4, 'water: 400 mL'), amt: '100 mL', total: '500 mL of drink' };
const CONCRETE = { groups: three('cement: 2', 'sand: 4', 'gravel: 6'), amt: '2', total: '12 buckets' };
const PAINT = { groups: [{ name: 'blue: 6 L', n: 2, c: 'g' }, { name: 'white: <tspan class="sr-q">?</tspan>', n: 5, c: 'w', say: 'white, amount to find' }] };
const PAINT_DONE = { groups: [{ name: 'blue: 6 L', n: 2, c: 'g' }, { name: 'white: 15 L', n: 5, c: 'w' }], amt: '3 L' };
const S30B = { groups: two(3, 'Ava: $18', 2, 'Ben: $12'), amt: '$6', total: '$30 altogether' };
const S40 = { groups: two(3, '3 parts: $15', 5, '5 parts: $25'), amt: '$5', total: '$40' };

const cards = [

/* 1 */ {
  prompt: 'Zoe and Leo earn $20 washing cars. Zoe worked for 2 hours and Leo for 3 hours, so they share the money in the ratio ' + rt(2, 3) + '. The bar is the $20. How many equal parts is it cut into?',
  sub: 'A fair share is not always an equal share: Leo worked for longer, so he should get more.',
  why: () => whyBox(partsPic(WASH), 19, [
    'Zoe has 2 parts, one for each hour she worked, and Leo has 3.',
    mx('2 + 3 = 5') + ' equal parts make the whole $20.'
  ]),
  then: {
    prompt: 'Every part is worth the same amount. How much money is one part?',
    why: () => whyBox(partsPic(Object.assign({}, WASH, { amt: '$4' })), 19, [
      'The $20 is shared equally between the 5 parts: ' + mx('20 ÷ 5 = 4') + '.',
      'Each part is $4. That is what each of them earns for one hour.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark(''); bar.set({ amt: '?' });
      const ans = makeAnswer(ctl, 'One part: $', ctx);
      const share = 'Share the $20 equally between all the parts in the bar.';
      return {
        check() {
          const v = ans.value();
          if (v === 4) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 10) return '$10 is half of the $20. That shares it between 2 people, but the bar has more than 2 parts. ' + share;
          if (v === 20) return '$20 is the whole bar. One part is much smaller. ' + share;
          if (v === 5) return '5 is the number of parts. The question asks how many dollars one part is worth. ' + share;
          if (v === 100) return '100 is 20 × 5. The $20 is cut into the parts, so one part is less than $20. ' + share;
          if (v === 15) return '15 is 20 − 5. Taking away does not share the money. ' + share;
          if (v === 2 || v === 3) return v + ' is a number of parts, not a number of dollars. ' + share;
          return share;
        },
        win: () => '$4, because ' + mx('20 ÷ 5 = 4') + '. Every part is worth the same.',
        won() { ans.mark('good'); ans.lock(); bar.set({ amt: '$4' }); bar.mark('good'); },
        solve() { ans.set(4); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, WASH);
    const ans = makeAnswer(ctl, 'Equal parts in the bar:', ctx);
    return {
      bar,
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 2) return '2 is only Zoe’s parts. Count every part in the bar.';
        if (v === 3) return '3 is only Leo’s parts. Count every part in the bar.';
        if (v === 6) return '6 is 2 × 3. Zoe’s parts and Leo’s parts sit side by side in one bar, so count them all.';
        if (v === 20) return '20 is the number of dollars. The question asks how many parts the bar is cut into.';
        return 'Count every part in the bar: Zoe’s parts and Leo’s parts.';
      },
      win: () => '5 parts: ' + mx('2 + 3 = 5') + '. Zoe gets 2 of them and Leo gets 3.',
      won() { ans.mark('good'); ans.lock(); bar.mark('good'); },
      solve() { ans.set(5); },
      recap: () => 'Zoe to Leo is ' + rt(2, 3) + ', so the $20 is cut into ' + mx('2 + 3 = 5') + ' equal parts.'
    };
  }
},

/* 2 */ {
  prompt: 'Each of the 5 parts is worth $4. How much money does each person get?',
  why: () => whyBox(partsPic(WASH_DONE), 19, [
    'Zoe has 2 parts: ' + mx('2 × 4 = 8') + '. Leo has 3 parts: ' + mx('3 × 4 = 12') + '.',
    'Check: ' + mx('8 + 12 = 20') + ', so all the money is shared out.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, Object.assign({}, WASH, { amt: '$4' }));
    const bl = makeShares(ctl, 'Zoe: $', 'Leo: $', '', ctx, ['Zoe’s share in dollars', 'Leo’s share in dollars']);
    return {
      check() {
        return gradeShare(bl, [8, 12], {
          total: 20, parts: [2, 3],
          own(a, b) {
            if (a === 4 && b === 4) return '$4 is one part. Zoe has more than one part, and so does Leo. Count the parts each person has.';
          },
          swap: 'Those are the right amounts, but with the wrong people. Leo worked for longer, so Leo has more parts than Zoe.',
          parts_: '2 and 3 are the numbers of parts, not the numbers of dollars. Together they make only $5, and there is $20 to share. Each part is worth $4.',
          equal: 'That is an equal share, which is the ratio ' + rt(1, 1) + '. In ' + rt(2, 3) + ' Leo has more parts than Zoe, so Leo gets more. Count the parts each person has.',
          first: 'Zoe’s share is right: 2 parts of $4. Work out Leo’s share in the same way, from his parts.',
          second: 'Leo’s share is right: 3 parts of $4. Work out Zoe’s share in the same way, from her parts.',
          sum: s => 'Your two shares add to $' + s + ', but there is $20 to share. Count the parts each person has. Each part is $4.',
          hint: 'Those add to $20, but they do not match the bar. Count the parts each person has. Each part is $4.'
        });
      },
      win: () => 'Zoe gets $8 and Leo gets $12: ' + mx('2 × 4 = 8') + ' and ' + mx('3 × 4 = 12') + '. Together that is the whole $20.',
      won() { bl.mark('good'); bl.lock(); bar.set(WASH_DONE); bar.mark('good'); },
      solve() { bl.set([8, 12]); }
    };
  }
},

/* 3 */ {
  prompt: 'Share $35 in the ratio ' + rt(3, 4) + '. How much is each share?',
  sub: 'The parts of this bar have no amounts on them. Find what one part is worth first.',
  why: () => whyBox(partsPic(S35_DONE), 19, [
    mx('3 + 4 = 7') + ' equal parts make $35, so one part is ' + mx('35 ÷ 7 = 5') + ' dollars.',
    'The shares are ' + mx('3 × 5 = 15') + ' and ' + mx('4 × 5 = 20') + ' dollars. Check: ' + mx('15 + 20 = 35') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, S35);
    const bl = makeShares(ctl, 'First share: $', 'Second share: $', '', ctx, ['First share in dollars', 'Second share in dollars']);
    const one = 'Count all the parts in the bar, then share the $35 equally between them to find one part.';
    return {
      check() {
        return gradeShare(bl, [15, 20], {
          total: 35, parts: [3, 4],
          own(a, b) {
            if (a === 5 && b === 5) return '$5 is one part. The first share is 3 parts and the second share is 4 parts.';
          },
          swap: 'Those are the right amounts in the wrong order. The first number in ' + rt(3, 4) + ' is the smaller one, so the first share is the smaller one.',
          parts_: '3 and 4 are the numbers of parts, not the numbers of dollars. Together they make only $7, and there is $35 to share. ' + one,
          equal: 'That is an equal share, which is the ratio ' + rt(1, 1) + '. In ' + rt(3, 4) + ' the second share has more parts, so it is bigger. ' + one,
          first: 'The first share is right: 3 parts. The second share is 4 parts of the same size.',
          second: 'The second share is right: 4 parts. The first share is 3 parts of the same size.',
          sum: s => 'Your two shares add to $' + s + ', but there is $35 to share. ' + one,
          hint: 'Those add to $35, but they are not 3 parts and 4 parts of the same size. ' + one
        });
      },
      win: () => '$15 and $20. One part is ' + mx('35 ÷ 7 = 5') + ' dollars, so the shares are ' + mx('3 × 5') + ' and ' + mx('4 × 5') + '.',
      won() { bl.mark('good'); bl.lock(); bar.set(S35_DONE); bar.mark('good'); },
      solve() { bl.set([15, 20]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To share in a ratio: add the parts, find <b>one part</b>, then multiply.',
  sub: '$35 in the ratio ' + rt(3, 4) + ': there are ' + mx('3 + 4 = 7') + ' parts. One part is ' + mx('35 ÷ 7 = 5') + ' dollars. The shares are ' + mx('3 × 5 = 15') + ' and ' + mx('4 × 5 = 20') + ' dollars.',
  show(stage) { stage.append(h(partsPic(S35_DONE))); }
},

/* 5 */ {
  prompt: 'Mia and Ben share 24 lollies in the ratio ' + rt(1, 3) + '. How many lollies does each of them get?',
  why: () => whyBox(partsPic(LOLLY_DONE), 19, [
    mx('1 + 3 = 4') + ' equal parts make 24 lollies, so one part is ' + mx('24 ÷ 4 = 6') + ' lollies.',
    'Mia has 1 part, which is 6. Ben has 3 parts: ' + mx('3 × 6 = 18') + '. Check: ' + mx('6 + 18 = 24') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, LOLLY);
    const bl = makeShares(ctl, 'Mia:', 'Ben:', '', ctx, ['Mia’s lollies', 'Ben’s lollies']);
    const one = 'Add the parts of the ratio first, then share the 24 lollies equally between that many parts.';
    return {
      check() {
        return gradeShare(bl, [6, 18], {
          total: 24, parts: [1, 3],
          own(a, b) {
            if (a === 8 && b === 16) return '8 is 24 ÷ 3. You divided by the 3 in the ratio, but that 3 counts only Ben’s parts. Mia has a part as well, so the bar has more than 3 parts.';
            if (a === 8 || b === 8) return '8 is 24 ÷ 3, but the 3 in the ratio counts only Ben’s parts. Mia has a part as well. ' + one;
            if (a === 6 && b === 6) return '6 lollies is one part. That is right for Mia, but Ben has 3 parts.';
          },
          swap: 'Those are the right amounts, but with the wrong people. Mia is named first, so the 1 in ' + rt(1, 3) + ' is Mia’s: she gets the smaller share.',
          parts_: '1 and 3 are the numbers of parts, not the numbers of lollies. Together they make only 4 lollies, and there are 24 to share. ' + one,
          equal: 'That is an equal share, which is the ratio ' + rt(1, 1) + '. In ' + rt(1, 3) + ' Ben gets 3 times as many as Mia. ' + one,
          first: 'Mia’s share is right: 1 part. Ben has 3 parts of the same size.',
          second: 'Ben’s share is right: 3 parts. Mia has 1 part of the same size.',
          sum: s => 'Your two shares add to ' + s + ', but there are 24 lollies to share. ' + one,
          hint: 'Those add to 24, but Ben must get exactly 3 times as many as Mia. ' + one
        });
      },
      win: () => 'Mia gets 6 and Ben gets 18. One part is ' + mx('24 ÷ 4 = 6') + ' lollies, and Ben has 3 parts: ' + mx('3 × 6 = 18') + '.',
      won() { bl.mark('good'); bl.lock(); bar.set(LOLLY_DONE); bar.mark('good'); },
      solve() { bl.set([6, 18]); }
    };
  }
},

/* 6 */ {
  prompt: 'Ava, Ben and Cam share $48 in the ratio ' + rt(1, 2, 3) + '. How much is one part?',
  why: () => whyBox(partsPic(Object.assign({}, S48, { amt: '$8' })), 19, [
    'Three people, but ' + mx('1 + 2 + 3 = 6') + ' equal parts.',
    'One part is ' + mx('48 ÷ 6 = 8') + ' dollars.'
  ]),
  then: {
    prompt: 'How much is the largest share?',
    why: () => whyBox(partsPic(S48_DONE), 19, [
      'The largest number in ' + rt(1, 2, 3) + ' is 3, so the largest share is Cam’s 3 parts: ' + mx('3 × 8 = 24') + ' dollars.',
      'Check: ' + mx('8 + 16 + 24 = 48') + '. Cam gets half of the money, because 3 parts out of 6 is half.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      const ans = makeAnswer(ctl, 'Largest share: $', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 24) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 16) return '$16 is 2 parts, which is Ben’s share. Look for the share with the most parts.';
          if (v === 8) return '$8 is one part, which is the smallest share. Look for the share with the most parts.';
          if (v === 3) return '3 is the number of parts in the largest share, not the number of dollars. Use what one part is worth.';
          if (v === 48) return '$48 is all the money. The largest share is only some of the parts.';
          if (v === 32 || v === 40) return 'That is more than one person’s share. Find the person with the most parts, and count only their parts.';
          return 'Find the share with the most parts, then multiply the number of parts by $8.';
        },
        win: () => '$24. Cam has 3 parts and ' + mx('3 × 8 = 24') + '. The three shares are $8, $16 and $24.',
        won() { ans.mark('good'); ans.lock(); bar.set(S48_DONE); bar.mark('good'); },
        solve() { ans.set(24); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, S48);
    const ans = makeAnswer(ctl, 'One part: $', ctx);
    const all = 'Add all three numbers in the ratio to count the parts, then share the $48 equally between them.';
    return {
      bar,
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 16) return '16 is 48 ÷ 3. There are 3 people, but the bar is not cut into 3 parts. ' + all;
        if (v === 6) return '6 is the number of parts. The question asks how many dollars one part is worth.';
        if (v === 24) return '24 is 48 ÷ 2. The bar is cut into more than 2 parts. ' + all;
        if (v === 48) return '$48 is the whole bar. One part is much smaller. ' + all;
        return all;
      },
      win: () => '$8. There are ' + mx('1 + 2 + 3 = 6') + ' parts, and ' + mx('48 ÷ 6 = 8') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ amt: '$8' }); bar.mark('good'); },
      solve() { ans.set(8); },
      recap: () => '$48 in the ratio ' + rt(1, 2, 3) + ' is ' + mx('1 + 2 + 3 = 6') + ' parts of $8.'
    };
  }
},

/* 7 */ {
  prompt: 'Dee splits one hour of homework time between study and breaks in the ratio ' + rt(5, 1) + '. How many minutes does she spend on each?',
  why: () => whyBox(partsPic(HOMEWORK), 19, [
    'One hour is 60 minutes, and ' + mx('5 + 1 = 6') + ' parts, so one part is ' + mx('60 ÷ 6 = 10') + ' minutes.',
    'Study is ' + mx('5 × 10 = 50') + ' minutes and breaks are 10 minutes. Check: ' + mx('50 + 10 = 60') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeShares(ctl, 'Study:', 'Breaks:', 'min', ctx, ['Minutes of study', 'Minutes of breaks']);
    const one = 'Add the parts of the ratio, then share the 60 minutes equally between that many parts.';
    return {
      check() {
        return gradeShare(bl, [50, 10], {
          total: 60, parts: [5, 1],
          own(a, b) {
            if (a === 55 && b === 5) return 'Those add to 60, but study must be 5 times as long as the breaks, and 55 minutes is 11 times as long as 5 minutes. The 5 and the 1 count parts, not minutes. ' + one;
            if (a === 12 || b === 12) return '12 is 60 ÷ 5. The 5 in the ratio counts only the study parts. The breaks have a part as well. ' + one;
            if (a === 10 && b === 10) return '10 minutes is one part. That is right for the breaks, but study has 5 parts.';
          },
          swap: 'Those are the right amounts in the wrong order. Study is named first, so the 5 in ' + rt(5, 1) + ' belongs to study: it gets the longer time.',
          parts_: '5 and 1 are the numbers of parts, not the numbers of minutes. Together they make only 6 minutes, and Dee has an hour. ' + one,
          equal: 'That is an equal split, which is the ratio ' + rt(1, 1) + '. In ' + rt(5, 1) + ' study is 5 times as long as the breaks. ' + one,
          first: 'The study time is right: 5 parts. The breaks are 1 part of the same size.',
          second: 'The break time is right: 1 part. Study is 5 parts of the same size.',
          sum: s => 'Your two times add to ' + s + ' minutes, but one hour is 60 minutes. ' + one,
          hint: 'Those add to 60, but study must be exactly 5 times as long as the breaks. ' + one
        });
      },
      win: () => '50 minutes of study and 10 minutes of breaks. One part is ' + mx('60 ÷ 6 = 10') + ' minutes, and study has 5 parts.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([50, 10]); }
    };
  }
},

/* 8 */ {
  prompt: 'Leo has to share $30 between two people in the ratio ' + rt(1, 2) + '. He gives them $15 each, “because there are two people”. What should the two shares be?',
  why: () => whyBox(partsPic(S30), 19, [
    'Two people, but ' + mx('1 + 2 = 3') + ' equal parts. One part is ' + mx('30 ÷ 3 = 10') + ' dollars.',
    'The shares are $10 and ' + mx('2 × 10 = 20') + ' dollars. $15 each is the ratio ' + rt(1, 1) + ', not ' + rt(1, 2) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeShares(ctl, 'First share: $', 'Second share: $', '', ctx, ['First share in dollars', 'Second share in dollars']);
    const one = 'Count the parts in the ratio, not the people, then share the $30 equally between the parts.';
    return {
      check() {
        return gradeShare(bl, [10, 20], {
          total: 30, parts: [1, 2],
          own(a, b) {
            if (a === 10 && b === 10) return '$10 is one part. That is right for the first share, but the second share is 2 parts.';
            if (a === 30 && b === 60) return 'Those are 30 × 1 and 30 × 2, which come to $90. There is only $30, and it has to be cut into the parts of the ratio. ' + one;
          },
          swap: 'Those are the right amounts in the wrong order. The first number in ' + rt(1, 2) + ' is the smaller one, so the first share is the smaller one.',
          parts_: '1 and 2 are the numbers of parts, not the numbers of dollars. Together they make only $3, and there is $30 to share. ' + one,
          equal: 'That is Leo’s answer. Two equal shares are in the ratio ' + rt(1, 1) + '. In ' + rt(1, 2) + ' the second share is twice the first, so the money is not cut in half. ' + one,
          first: 'The first share is right: 1 part. The second share is 2 parts of the same size.',
          second: 'The second share is right: 2 parts. The first share is 1 part of the same size.',
          sum: s => 'Your two shares add to $' + s + ', but there is $30 to share. ' + one,
          hint: 'Those add to $30, but the second share must be exactly twice the first. ' + one
        });
      },
      win: () => '$10 and $20. There are two people but ' + mx('1 + 2 = 3') + ' parts, so one part is ' + mx('30 ÷ 3 = 10') + ' dollars.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([10, 20]); }
    };
  }
},

/* 9 */ {
  prompt: 'A cordial drink is mixed from concentrate and water in the ratio ' + rt(1, 4) + ', to make 500 mL. What fraction of the drink is concentrate?',
  why: () => whyBox(partsPic(DRINK), 19, [
    mx('1 + 4 = 5') + ' equal parts make the whole drink.',
    'Concentrate is 1 of the 5 parts, so it is ' + fr(1, 5) + ' of the drink. The 4 is the water, not the whole drink.'
  ]),
  then: {
    prompt: 'How many millilitres of concentrate are in the 500 mL drink?',
    why: () => whyBox(partsPic(Object.assign({}, DRINK, { amt: '100 mL' })), 19, [
      'Concentrate is ' + fr(1, 5) + ' of 500 mL: ' + mx('500 ÷ 5 = 100') + ' mL.',
      'That is the size of one part. Each of the 5 parts is 100 mL.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      const ans = makeAnswer(ctl, 'Concentrate:', ctx, 'mL');
      const fifth = 'Concentrate is ' + fr(1, 5) + ' of the 500 mL.';
      return {
        check() {
          const v = ans.value();
          if (v === 100) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 125) return '125 is 500 ÷ 4. The 4 counts only the water parts, and the drink has a concentrate part as well. ' + fifth;
          if (v === 400) return 'That is most of the drink. Concentrate is only 1 of the 5 parts, so it is the smaller amount.';
          if (v === 500) return '500 mL is the whole drink. ' + fifth;
          if (v === 250) return '250 mL is half of the drink. Concentrate is 1 part out of 5, which is much less than half.';
          if (v === 5 || v === 1) return v + ' is a number of parts, not a number of millilitres. ' + fifth;
          return fifth + ' The bar shows the drink cut into 5 equal parts.';
        },
        win: () => '100 mL. Concentrate is ' + fr(1, 5) + ' of the drink, and ' + mx('500 ÷ 5 = 100') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set({ amt: '100 mL' }); bar.mark('good'); },
        solve() { ans.set(100); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, DRINK);
    const bl = makeFrac(ctl, 'Fraction that is concentrate:', ctx);
    return {
      bar,
      check() {
        return gradeFrac(bl, [1, 5], {
          any: true,
          own(a, b) {
            if (a * 4 === b) return '4 is the number of water parts. That is the other group, not the whole drink. The denominator counts every part in the bar.';
            if (a * 5 === b * 4) return 'That is the fraction of the drink that is water. The question asks about the concentrate.';
            if (a === 4 && b === 1) return 'That compares the water with the concentrate. For a fraction of the drink, put the concentrate parts over all the parts in the bar.';
            if (a === 1) return 'The numerator is right: 1 part is concentrate. For the denominator, count every part in the whole bar.';
            if (b === 5) return 'The denominator is right: the whole drink is 5 parts. For the numerator, count the parts that are concentrate.';
          },
          hint: 'The numerator counts the concentrate parts. The denominator counts all the parts in the bar.'
        });
      },
      win: () => fr(1, 5, '.') + ' The drink is ' + mx('1 + 4 = 5') + ' equal parts, and 1 of them is concentrate.',
      won() { bl.mark('good'); bl.lock(); bar.mark('good'); },
      solve() { bl.set([1, 5]); },
      recap: () => 'Concentrate to water is ' + rt(1, 4) + ', so concentrate is ' + fr(1, 5) + ' of the 500 mL drink.'
    };
  }
},

/* 10 */ {
  prompt: 'This is the same 500 mL drink, with concentrate and water in the ratio ' + rt(1, 4) + '. How many millilitres of water are in it?',
  why: () => whyBox(partsPic(DRINK_DONE), 19, [
    'Water is 4 of the 5 parts, and each part is 100 mL: ' + mx('4 × 100 = 400') + ' mL.',
    'Another way: ' + mx('500 − 100 = 400') + '. The water is ' + fr(4, 5) + ' of the drink.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, DRINK_Q);
    const ans = makeAnswer(ctl, 'Water:', ctx, 'mL');
    const parts = 'Water is 4 of the 5 equal parts, and the concentrate part shows the size of one part.';
    return {
      check() {
        const v = ans.value();
        if (v === 400) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 375) return '375 is 500 − 125, and 125 is 500 ÷ 4. The drink has 5 parts, not 4, so each part is smaller than that. ' + parts;
        if (v === 100) return '100 mL is the concentrate, which is one part. Water has more parts than that.';
        if (v === 125) return '125 is 500 ÷ 4. The drink has 5 parts, not 4, and the water is more than one of them. ' + parts;
        if (v === 500) return '500 mL is the whole drink, concentrate and water together. ' + parts;
        if (v === 2000) return '2000 is 500 × 4. The water is only part of the 500 mL drink, so it must be less than 500 mL. ' + parts;
        if (v === 4) return '4 is the number of water parts, not the number of millilitres. ' + parts;
        if (v > 500) return 'That is more than the whole drink. ' + parts;
        return parts;
      },
      win: () => '400 mL. Water is 4 parts of 100 mL, and ' + mx('100 + 400 = 500') + ' makes the whole drink.',
      won() { ans.mark('good'); ans.lock(); bar.set(DRINK_DONE); bar.mark('good'); },
      solve() { ans.set(400); }
    };
  }
},

/* 11 */ {
  prompt: 'Which calculation gives the millilitres of water in the 500 mL drink?',
  sub: 'The drink is concentrate and water in the ratio ' + rt(1, 4) + '.',
  why: () => whyBox(partsPic(DRINK_DONE), 19, [
    'Water is ' + fr(4, 5) + ' of the drink, and ' + fr(4, 5) + ' = ' + fr(8, 10) + ' = 0.8.',
    mx('0.8 × 500 = 400') + ' mL, the same as 4 parts of 100 mL.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('0.2 × 500'), mx('0.8 × 500'), mx('0.4 × 500'), mx('500 ÷ 4')], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '0.2 is ' + fr(1, 5, ',') + ' which is the fraction of the drink that is concentrate. What fraction of the drink is water?';
        if (s === 2) return '0.4 is ' + fr(4, 10, '.') + ' The 4 water parts are out of 5 parts altogether, not out of 10. Write 4 out of 5 as a decimal.';
        return 'Dividing by 4 treats the drink as 4 equal parts and gives one of them. The drink has 5 parts, and water is 4 of them.';
      },
      win: () => mx('0.8 × 500') + '. Water is ' + fr(4, 5) + ' of the drink, and ' + fr(4, 5) + ' is 0.8. It comes to 400 mL.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A ratio of ' + rt(1, 4) + ' means <b>' + fr(1, 5) + '</b> of the whole and <b>' + fr(4, 5) + '</b> of the whole.',
  sub: 'Add the parts to get the denominator: ' + mx('1 + 4 = 5') + '. Then each share is a fraction of the whole amount.',
  show(stage) {
    stage.append(h(partsPic(Object.assign({}, DRINK_DONE, { cap: fr(1, 5) + ' of 500 mL is 100 mL, and ' + fr(4, 5) + ' of 500 mL is 400 mL.' }))));
  }
},

/* 13 */ {
  prompt: 'Concrete is mixed from cement, sand and gravel in the ratio ' + rt(1, 2, 3) + '. A job needs 12 buckets altogether. How many of them are buckets of sand?',
  why: () => whyBox(partsPic(CONCRETE), 19, [
    mx('1 + 2 + 3 = 6') + ' parts make 12 buckets, so one part is ' + mx('12 ÷ 6 = 2') + ' buckets.',
    'Sand is the middle number, 2 parts: ' + mx('2 × 2 = 4') + ' buckets. That is ' + fr(2, 6) + ' of the 12 buckets.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Sand:', ctx, 'buckets');
    const one = 'Add all three numbers in the ratio, then share the 12 buckets equally between that many parts.';
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 2) return '2 buckets is the size of one part, which is the cement. Sand has more than one part.';
        if (v === 6) return '6 is 12 ÷ 2, and it is also the gravel’s share. Sand has 2 parts, but the 12 buckets are cut into more than 2 parts. ' + one;
        if (v === 12) return '12 is all the buckets. Sand is only some of the parts. ' + one;
        if (v === 24) return '24 is 12 × 2. The sand is part of the 12 buckets, so it must be fewer than 12. ' + one;
        if (v === 3 || v === 1) return v + ' is a number from the ratio, not a number of buckets. ' + one;
        if (v > 12) return 'That is more than all the buckets in the job. ' + one;
        return one + ' Sand is the middle number in the ratio.';
      },
      win: () => '4 buckets. One part is ' + mx('12 ÷ 6 = 2') + ' buckets, and sand has 2 parts: ' + mx('2 × 2 = 4') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(4); }
    };
  }
},

/* 14 */ {
  prompt: 'Pale blue paint is mixed from blue paint and white paint in the ratio ' + rt(2, 5) + '. You use 6 L of blue. How many litres of white do you need?',
  sub: 'This time you know one share, not the total.',
  why: () => whyBox(partsPic(PAINT_DONE), 19, [
    'The 6 L of blue is 2 parts, so one part is ' + mx('6 ÷ 2 = 3') + ' litres.',
    'White is 5 parts: ' + mx('5 × 3 = 15') + ' litres. Adding 4 to both numbers in the ratio would give ' + rt(6, 9) + ', which is a different colour.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeParts(stage, PAINT);
    const ans = makeAnswer(ctl, 'White:', ctx, 'L');
    const one = 'The 6 L of blue fills 2 parts. Find the size of one part, then look at how many parts are white.';
    return {
      check() {
        const v = ans.value();
        if (v === 15) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 9) return '9 is 5 + 4. The blue went up by 4, from 2 to 6, but adding the same number to the white changes the mix. ' + one;
        if (v === 30) return '30 is 6 × 5. That treats 6 L as the size of one part, but the 6 L of blue is spread over 2 parts. ' + one;
        if (v === 3) return '3 L is the size of one part. White has more than one part.';
        if (v === 21) return 'The question asks for the white paint only, not the blue and the white together. ' + one;
        if (v === 5) return '5 is the number of white parts, not the number of litres. ' + one;
        if (v === 12) return '12 is 6 × 2. The 6 L of blue is already 2 parts, so divide to find one part. ' + one;
        return one;
      },
      win: () => '15 L. One part is ' + mx('6 ÷ 2 = 3') + ' litres, and white has 5 parts: ' + mx('5 × 3 = 15') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set(PAINT_DONE); bar.mark('good'); },
      solve() { ans.set(15); }
    };
  }
},

/* 15 */ {
  prompt: 'Ava and Ben share some money in the ratio ' + rt(3, 2) + '. Ava gets $18. How much money was shared altogether?',
  why: () => whyBox(partsPic(S30B), 19, [
    'Ava’s $18 is 3 parts, so one part is ' + mx('18 ÷ 3 = 6') + ' dollars.',
    'There are ' + mx('3 + 2 = 5') + ' parts altogether: ' + mx('5 × 6 = 30') + ' dollars. Ben gets ' + mx('2 × 6 = 12') + ' dollars.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Altogether: $', ctx);
    const one = 'Ava’s $18 is 3 parts. Find one part, then count all the parts, Ava’s and Ben’s.';
    return {
      check() {
        const v = ans.value();
        if (v === 30) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 12) return 'That is less than Ava’s $18 alone. The question asks for all the money that was shared, not one person’s share. ' + one;
        if (v === 27) return '27 is 18 ÷ 2 × 3. That uses the 2 for Ava, but Ava is named first, so her $18 is the 3 parts. ' + one;
        if (v === 6) return '$6 is one part. The money altogether is all the parts.';
        if (v === 90) return '90 is 18 × 5. That treats $18 as one part, but Ava’s $18 is 3 parts. ' + one;
        if (v === 45) return '45 is 18 ÷ 2 × 5. That uses the 2 for Ava, but Ava is named first, so her $18 is the 3 parts. ' + one;
        if (v === 18) return '$18 is only Ava’s share. Ben gets some money as well. ' + one;
        if (v === 23) return '23 is 18 + 5. The 5 is a number of parts, not a number of dollars. ' + one;
        if (v === 36) return '36 is 18 × 2. Ben does not get the same as Ava: he has 2 parts and she has 3. ' + one;
        if (v < 18) return 'That is less than Ava’s share alone, so it cannot be all the money. ' + one;
        return one;
      },
      win: () => '$30. One part is ' + mx('18 ÷ 3 = 6') + ' dollars and there are 5 parts: ' + mx('5 × 6 = 30') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(30); }
    };
  }
},

/* 16 */ {
  prompt: 'Share $40 in the ratio ' + rt(3, 5) + '. Agree or disagree with each student.',
  why: () => whyBox(partsPic(S40), 19, [
    mx('3 + 5 = 8') + ' parts make $40, so one part is ' + mx('40 ÷ 8 = 5') + ' dollars. The shares are ' + mx('3 × 5 = 15') + ' and ' + mx('5 × 5 = 25') + ' dollars.',
    'The first share is also ' + fr(3, 8) + ' of $40. The numbers in a ratio count equal parts, not dollars.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“$3 and $5.”', agree: false,
        hint: 'Add Ava’s two shares. Has all of the $40 been shared out?', why: '$3 and $5 make only $8. The 3 and the 5 count parts, and each part is worth $5.' },
      { who: who[1], say: '“There are 8 parts and each is $5, so $15 and $25.”', agree: true,
        hint: 'Check each step: add the parts of the ratio, divide $40 by that number, then multiply.', why: mx('3 + 5 = 8') + ' parts, ' + mx('40 ÷ 8 = 5') + ', then ' + mx('3 × 5 = 15') + ' and ' + mx('5 × 5 = 25') + '.' },
      { who: who[2], say: '“' + fr(3, 8) + ' of $40 is $15, and the rest is $25.”', agree: true,
        hint: 'The first share is 3 of the 8 parts. Work out 40 ÷ 8, then multiply by 3.', why: fr(3, 8) + ' of 40 is ' + mx('40 ÷ 8 × 3 = 15') + ', and ' + mx('40 − 15 = 25') + '. A fraction of the whole gives the same shares.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right: the shares are $15 and $25. Ava used the numbers of parts as the amounts.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Equal parts'], [4, 'Other amounts'], [8, 'Mixing'], [13, 'Working backwards']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To share in a ratio, find one part first.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('2 + 3') + '<span>Add the parts to find how many there are: ' + rt(2, 3) + ' is 5 equal parts.</span></li>' +
    '<li>' + art('20 ÷ 5') + '<span>One part is the total divided by the number of parts: ' + mx('$20 ÷ 5 = $4') + '.</span></li>' +
    '<li>' + art('2 × 4') + '<span>Each share is its number of parts times one part: $8 and $12. The shares add to the total.</span></li>' +
    '<li>' + art('1&nbsp;:&nbsp;4') + '<span>A ratio gives each share as a fraction of the whole: ' + rt(1, 4) + ' means ' + fr(1, 5) + ' and ' + fr(4, 5, '.') + '</span></li></ul>'));
}
