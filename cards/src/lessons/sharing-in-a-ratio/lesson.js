// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['ratio'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"11": [3, 1, 0, 2]};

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

// One whole number. before and after are the words (or symbols) on each side of the box.
// value() is the number, or NaN; raw() is what was typed, so a card can answer a fraction or a decimal typed here.
function makeAnswer(host, before, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + before + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="7">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const raw = () => inp.value.trim().replace(/^\$\s*/, '').replace(/\s*(mL|L|%)$/i, '').replace(/\.0{1,2}$/, '').trim();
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
  const row = h('<div class="answer sr-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="6">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^\$\s*/, '').replace(/\.0{1,2}$/, ''); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="sr-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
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

/* ---------- part bar ---------- */
// One bar cut into equal parts, each part belonging to a group.
// o: { groups: [{ name: label under the group's parts, n: parts, c: 'y' yellow (the first group), 'p' purple (the second group),
//      'w' white or 'g' grey (a plain group, also used where a story names its own colours) }],
//      amt: text on every part ('?' for a number still to find; '' for none), total: text over the whole bar ('' for none) }
// A group may carry its own amt, which replaces o.amt on its parts.
const PW = 360, PH = 44;
function partsSvg(o) {
  const N = o.groups.reduce((s, g) => s + g.n, 0), L = 10, w = PW / N, top = o.total ? 32 : 4;
  let s = '', x = L, j = 0;
  if (o.total) {
    s += '<path class="sr-br" d="M' + L + ' 26v-6h' + PW + 'v6"/><text class="sr-ptot" x="' + (L + PW / 2) + '" y="13" text-anchor="middle">' + o.total + '</text>';
  }
  o.groups.forEach((g, gi) => {
    const x0 = x, amt = g.amt !== undefined ? g.amt : o.amt;
    for (let k = 0; k < g.n; k++, j++) {
      s += '<rect class="sr-pt ' + g.c + '" x="' + x.toFixed(2) + '" y="' + top + '" width="' + w.toFixed(2) + '" height="' + PH + '"/>';
      if (amt) s += '<text class="sr-pa ' + g.c + (amt === '?' ? ' q' : '') + '" x="' + (x + w / 2).toFixed(2) + '" y="' + (top + PH / 2 + (amt === '?' ? 7 : 5)) + '" text-anchor="middle">' + amt + '</text>';
      x += w;
    }
    if (g.name) {
      const y = top + PH + 6;
      s += '<path class="sr-br" d="M' + (x0 + 4).toFixed(2) + ' ' + y + 'v6h' + (x - x0 - 8).toFixed(2) + 'v-6"/><text class="sr-pn" x="' + ((x0 + x) / 2).toFixed(2) + '" y="' + (y + 23) + '" text-anchor="middle">' + g.name + '</text>';
    }
  });
  x = L; j = 0;
  o.groups.forEach((g, gi) => {
    for (let k = 0; k < g.n; k++, j++) {
      if (j > 0) s += '<line class="sr-pl' + (k === 0 ? ' grp' : '') + '" x1="' + x.toFixed(2) + '" y1="' + top + '" x2="' + x.toFixed(2) + '" y2="' + (top + PH) + '"/>';
      x += w;
    }
  });
  s += '<rect class="sr-po" x="' + L + '" y="' + top + '" width="' + PW + '" height="' + PH + '" rx="3"/>';
  const say = 'A bar cut into equal parts: ' + andList(o.groups.map(g => { const amt = g.amt !== undefined ? g.amt : o.amt; return g.n + (g.n === 1 ? ' part ' : ' parts ') + (g.say || g.name) + (amt ? ', each labelled ' + (amt === '?' ? 'with a question mark' : amt) : ''); })) + (o.total ? '. The whole bar is ' + o.total : '');
  return '<svg class="sr-parts" viewBox="0 0 ' + (PW + 2 * L) + ' ' + (top + PH + (o.groups.some(g => g.name) ? 34 : 4)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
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

// Marks two shares typed in two boxes. want: [a, b]. total: what the shares must add to.
// o: { own(a, b): this card's feedback, swap: the shares the wrong way round, first, second: one share right,
//      sum(s): the shares add to s, not the total, hint: the fallback }
function gradePair(bl, want, total, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return o.swap;
  if (a === want[0]) return o.first;
  if (b === want[1]) return o.second;
  if (a + b !== total) return o.sum(a + b);
  return o.hint;
}

/* ---------- cards ---------- */
const bar = (groups, total, amt) => ({ groups: groups.map(g => ({ name: g[0], n: g[1], c: g[2], amt: g[3] })), total: total || '', amt: amt || '' });
const WASH = [['Zoe', 2, 'y'], ['Leo', 3, 'p']];
const WASH_DONE = bar([['Zoe, $8', 2, 'y'], ['Leo, $12', 3, 'p']], '$20', '$4');
const M35 = [['Mia', 3, 'y'], ['Dee', 4, 'p']];
const LOL = [['Cam', 1, 'y'], ['Ava', 3, 'p']];
const THREE = [['Ben', 1, 'y'], ['Cam', 2, 'p'], ['Dee', 3, 'w']];
const HOUR = [['study', 5, 'y'], ['breaks', 1, 'p']];
const DRINK = (c, w) => bar([['concentrate', 1, 'y', c], ['water', 4, 'p', w]], '500 mL');
const PAINT = [['blue, 6 L', 2, 'g'], ['white, ? L', 5, 'w']];

const cards = [

/* 1 */ {
  prompt: 'Zoe and Leo earn $20 washing cars. Zoe worked for 2 hours and Leo for 3, so they share the money in the ratio ' + rt(2, 3) + '. How many equal parts is the $20 cut into?',
  sub: 'A fair share is not always an equal share.',
  why: () => whyBox(partsPic(bar(WASH, '$20')), 19, [
    'Zoe has 2 parts and Leo has 3 parts.',
    mx('2 + 3 = 5') + ' equal parts make the $20.'
  ]),
  then: {
    prompt: 'How much money is each part?',
    why: () => whyBox(partsPic(bar(WASH, '$20', '$4')), 19, [
      'The 5 parts are equal and together they make $20.',
      mx('20 ÷ 5 = 4') + ', so each part is $4.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pb = p1.pb;
      pb.set({ amt: '?' });
      const ans = makeAnswer(ctl, 'Each part: $', ctx);
      const share = 'Share the $20 equally between the 5 parts.';
      return {
        check() {
          const v = ans.value();
          if (v === 4) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 10) return '$10 is half of $20. Halving makes 2 equal parts, but this bar has 5 equal parts.';
          if (v === 20) return '$20 is the whole bar. It is cut into 5 equal parts, so each part is less than that.';
          if (v === 5) return '5 is the number of parts. How many dollars is each one? ' + share;
          if (v === 100) return '100 is 20 × 5. Each part is smaller than the whole $20. ' + share;
          if (v === 15) return '15 is 20 − 5. Taking away does not share the money. ' + share;
          return 'The 5 equal parts add to $20. ' + share;
        },
        win: () => '$4. ' + mx('20 ÷ 5 = 4') + ', so each of the 5 parts is $4.',
        won() { ans.mark('good'); ans.lock(); pb.set({ amt: '$4' }); pb.mark('good'); },
        solve() { ans.set(4); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(WASH, '$20'));
    const ans = makeAnswer(ctl, 'Equal parts:', ctx);
    return {
      pb,
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 2) return '2 is only Zoe’s parts, or the number of people. Count every part in the bar.';
        if (v === 3) return '3 is only Leo’s parts. Count every part in the bar.';
        if (v === 6) return '6 is 2 × 3. Zoe’s parts and Leo’s parts sit side by side in one bar, so count them all.';
        if (v === 20) return '$20 is the money. The question asks how many equal parts the bar has.';
        return 'Count every part in the bar: Zoe’s parts and Leo’s parts.';
      },
      win: () => '5 parts: ' + mx('2 + 3 = 5') + '. The ratio tells you how many parts each person gets.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(5); },
      recap: () => 'Zoe has 2 parts and Leo has 3, so the $20 is ' + mx('2 + 3 = 5') + ' equal parts.'
    };
  }
},

/* 2 */ {
  prompt: 'Each part is $4. How much money does each person get?',
  why: () => whyBox(partsPic(WASH_DONE), 19, [
    'Zoe has 2 parts: ' + mx('2 × 4 = 8') + '. Leo has 3 parts: ' + mx('3 × 4 = 12') + '.',
    'Check: ' + mx('8 + 12 = 20') + ', the whole amount.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(WASH, '$20', '$4'));
    const bl = makeBlanks(ctl, '<span>Zoe gets $</span>{}<span>and Leo gets $</span>{}', ctx, ['Zoe’s share in dollars', 'Leo’s share in dollars']);
    return {
      check() {
        return gradePair(bl, [8, 12], 20, {
          own(a, b) {
            if (a === 2 && b === 3) return '2 and 3 are the numbers of parts, not the dollars. $2 and $3 add to only $5, and there is $20 to share. Each part is worth $4.';
            if (a === 10 && b === 10) return 'That is an equal share, which is the ratio ' + rt(1, 1) + '. Leo worked for longer, so he has 3 parts and Zoe has 2.';
            if (a === 4 && b === 4) return '$4 is one part. Zoe has 2 parts and Leo has 3.';
          },
          swap: 'The shares are the wrong way round. Zoe has 2 parts and Leo has 3, so Leo gets more.',
          first: 'Zoe’s share is right: 2 parts of $4. Leo has 3 parts of $4.',
          second: 'Leo’s share is right: 3 parts of $4. Zoe has 2 parts of $4.',
          sum: s => 'Those shares add to $' + s + ', but there is $20 to share. Count each person’s parts: each part is $4.',
          hint: 'Those shares add to $20, but they are not 2 parts and 3 parts. Multiply each person’s number of parts by $4.'
        });
      },
      win: () => 'Zoe gets $8 and Leo gets $12. ' + mx('2 × 4 = 8') + ', ' + mx('3 × 4 = 12') + ', and the shares add to $20.',
      won() { bl.mark('good'); bl.lock(); pb.set(WASH_DONE); pb.mark('good'); },
      solve() { bl.set([8, 12]); }
    };
  }
},

/* 3 */ {
  prompt: 'Share $35 between Mia and Dee in the ratio ' + rt(3, 4) + '. How much does each person get?',
  why: () => whyBox(partsPic(bar([['Mia, $15', 3, 'y'], ['Dee, $20', 4, 'p']], '$35', '$5')), 19, [
    mx('3 + 4 = 7') + ' parts, so one part is ' + mx('35 ÷ 7 = 5') + ' dollars.',
    'Mia: ' + mx('3 × 5 = 15') + '. Dee: ' + mx('4 × 5 = 20') + '. Check: ' + mx('15 + 20 = 35') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(M35, '$35', '?'));
    const bl = makeBlanks(ctl, '<span>Mia gets $</span>{}<span>and Dee gets $</span>{}', ctx, ['Mia’s share in dollars', 'Dee’s share in dollars']);
    return {
      check() {
        return gradePair(bl, [15, 20], 35, {
          own(a, b) {
            if (a === 3 && b === 4) return '3 and 4 are the numbers of parts, not the dollars. $3 and $4 add to only $7, and there is $35 to share. Find what one part is worth first.';
            if (a === 5 && b === 5) return '$5 is one part. Mia has 3 parts and Dee has 4.';
          },
          swap: 'The shares are the wrong way round. Mia has 3 parts and Dee has 4, so Dee gets more.',
          first: 'Mia’s share is right: 3 parts. Dee has 4 parts of the same size.',
          second: 'Dee’s share is right: 4 parts. Mia has 3 parts of the same size.',
          sum: s => 'Those shares add to $' + s + ', but there is $35 to share. Add the parts, find what one part is worth, then multiply.',
          hint: 'Those shares add to $35, but they are not 3 parts and 4 parts of the same size. Count the parts in the bar and find what one part is worth.'
        });
      },
      win: () => 'Mia gets $15 and Dee gets $20. There are ' + mx('3 + 4 = 7') + ' parts, each ' + mx('35 ÷ 7 = 5') + ' dollars.',
      won() { bl.mark('good'); bl.lock(); pb.set(bar([['Mia, $15', 3, 'y'], ['Dee, $20', 4, 'p']], '$35', '$5')); pb.mark('good'); },
      solve() { bl.set([15, 20]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To share in a ratio: add the parts, find <b>one part</b>, then multiply.',
  sub: '$20 in the ratio ' + rt(2, 3) + ': there are ' + mx('2 + 3 = 5') + ' parts, one part is ' + mx('20 ÷ 5 = 4') + ' dollars, and the shares are ' + mx('2 × 4 = 8') + ' and ' + mx('3 × 4 = 12') + ' dollars.',
  show(stage) { stage.append(h(partsPic(WASH_DONE))); }
},

/* 5 */ {
  prompt: 'Share 24 lollies between Cam and Ava in the ratio ' + rt(1, 3) + '. How many does each person get?',
  why: () => whyBox(partsPic(bar([['Cam, 6', 1, 'y'], ['Ava, 18', 3, 'p']], '24 lollies', '6')), 19, [
    mx('1 + 3 = 4') + ' parts, so one part is ' + mx('24 ÷ 4 = 6') + ' lollies.',
    'Cam: ' + mx('1 × 6 = 6') + '. Ava: ' + mx('3 × 6 = 18') + '. Check: ' + mx('6 + 18 = 24') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(LOL, '24 lollies', '?'));
    const bl = makeBlanks(ctl, '<span>Cam gets</span>{}<span>and Ava gets</span>{}', ctx, ['Cam’s lollies', 'Ava’s lollies']);
    return {
      check() {
        return gradePair(bl, [6, 18], 24, {
          own(a, b) {
            if (a === 8 && b === 16) return 'You divided 24 by 3, but 3 is only Ava’s parts. Cam has a part as well, so count every part in the bar before you divide.';
            if (a === 12 && b === 12) return 'That is an equal share, which is the ratio ' + rt(1, 1) + '. In ' + rt(1, 3) + ' Ava gets 3 parts and Cam gets 1.';
            if (a === 1 && b === 3) return '1 and 3 are the numbers of parts, not the lollies. They add to only 4, and there are 24 lollies to share.';
          },
          swap: 'The shares are the wrong way round. Cam has 1 part and Ava has 3, so Ava gets more.',
          first: 'Cam’s share is right: it is one part. Ava has 3 parts of that size.',
          second: 'Ava’s share is right: it is 3 parts. Cam has 1 part of the same size.',
          sum: s => 'Those shares add to ' + s + ', but there are 24 lollies to share. Add the parts, find one part, then multiply.',
          hint: 'Those shares add to 24, but Ava’s share must be 3 times Cam’s. Count the parts in the bar and find how many lollies one part is.'
        });
      },
      win: () => 'Cam gets 6 and Ava gets 18. There are ' + mx('1 + 3 = 4') + ' parts, each ' + mx('24 ÷ 4 = 6') + ' lollies.',
      won() { bl.mark('good'); bl.lock(); pb.set(bar([['Cam, 6', 1, 'y'], ['Ava, 18', 3, 'p']], '24 lollies', '6')); pb.mark('good'); },
      solve() { bl.set([6, 18]); }
    };
  }
},

/* 6 */ {
  prompt: '$48 is shared between Ben, Cam and Dee in the ratio ' + rt(1, 2, 3) + '. How much is one part?',
  why: () => whyBox(partsPic(bar(THREE, '$48', '$8')), 19, [
    mx('1 + 2 + 3 = 6') + ' equal parts make the $48.',
    mx('48 ÷ 6 = 8') + ', so one part is $8.'
  ]),
  then: {
    prompt: 'How much is the largest share?',
    why: () => whyBox(partsPic(bar([['Ben, $8', 1, 'y'], ['Cam, $16', 2, 'p'], ['Dee, $24', 3, 'w']], '$48', '$8')), 19, [
      'The largest share is Dee’s 3 parts: ' + mx('3 × 8 = 24') + '.',
      'Check: ' + mx('8 + 16 + 24 = 48') + ', the whole amount.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pb = p1.pb;
      const ans = makeAnswer(ctl, 'Largest share: $', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 24) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 16) return '$16 is 2 parts, the middle share. The largest share is the one with the most parts.';
          if (v === 8) return '$8 is one part, the smallest share. The largest share is the one with the most parts.';
          if (v === 3) return '3 is the number of parts in the largest share. Each of those parts is $8.';
          if (v === 48) return '$48 is all the money. The largest share is only some of the 6 parts.';
          return 'The largest share is Dee’s: count her parts in the bar. Each part is $8.';
        },
        win: () => '$24. Dee has 3 parts and ' + mx('3 × 8 = 24') + '. The three shares are $8, $16 and $24.',
        won() { ans.mark('good'); ans.lock(); pb.set(bar([['Ben, $8', 1, 'y'], ['Cam, $16', 2, 'p'], ['Dee, $24', 3, 'w']], '$48', '$8')); pb.mark('good'); },
        solve() { ans.set(24); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(THREE, '$48', '?'));
    const ans = makeAnswer(ctl, 'One part: $', ctx);
    return {
      pb,
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 16) return '$16 is 48 ÷ 3. There are three people, but they do not get one part each. Count every part in the bar.';
        if (v === 6) return '6 is the number of parts. Share the $48 equally between them.';
        if (v === 24) return '$24 is half of $48. The bar has more than 2 parts: count them all.';
        if (v === 48) return '$48 is the whole bar. One part is much less than that.';
        return 'Add the parts of the ratio to find how many there are, then share the $48 equally between them.';
      },
      win: () => '$8. There are ' + mx('1 + 2 + 3 = 6') + ' parts and ' + mx('48 ÷ 6 = 8') + '.',
      won() { ans.mark('good'); ans.lock(); pb.set({ amt: '$8' }); },
      solve() { ans.set(8); },
      recap: () => '$48 shared ' + rt(1, 2, 3) + ' is 6 parts of $8.'
    };
  }
},

/* 7 */ {
  prompt: 'An hour of homework time is split between study and breaks in the ratio ' + rt(5, 1) + '. How many minutes are there of each?',
  why: () => whyBox(partsPic(bar([['study, 50 minutes', 5, 'y'], ['breaks', 1, 'p']], '1 hour = 60 minutes', '10')), 19, [
    'An hour is 60 minutes. ' + mx('5 + 1 = 6') + ' parts, so one part is ' + mx('60 ÷ 6 = 10') + ' minutes.',
    'Study: ' + mx('5 × 10 = 50') + ' minutes. Breaks: ' + mx('1 × 10 = 10') + ' minutes.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(HOUR, '1 hour', '?'));
    const bl = makeBlanks(ctl, '<span>Study:</span>{}<span>min</span><span>Breaks:</span>{}<span>min</span>', ctx, ['Minutes of study', 'Minutes of breaks']);
    return {
      check() {
        return gradePair(bl, [50, 10], 60, {
          own(a, b) {
            if (a === 5 && b === 1) return '5 and 1 are the numbers of parts, not the minutes. They add to only 6 minutes, and an hour has 60.';
            if (a === 55 && b === 5) return 'You took 5 minutes off for breaks. That adds to 60, but 55 is 11 times 5, not 5 times. Count the parts in the bar and find how many minutes one part is.';
            if (a === 30 && b === 30) return 'That is an equal split, which is the ratio ' + rt(1, 1) + '. In ' + rt(5, 1) + ' study has 5 parts and breaks have 1.';
            if (a + b === 100) return 'Those add to 100. An hour has 60 minutes, not 100.';
          },
          swap: 'The two numbers are the wrong way round. Study is named first and has 5 parts, so it gets more minutes.',
          first: 'The study time is right: 5 parts. Breaks are 1 part of the same size.',
          second: 'The break time is right: it is one part. Study is 5 parts of that size.',
          sum: s => 'Those add to ' + s + (s === 1 ? ' minute' : ' minutes') + '. The whole bar is 1 hour, which is 60 minutes.',
          hint: 'Those add to 60 minutes, but study must be 5 times the breaks. Count the parts in the bar and find how many minutes one part is.'
        });
      },
      win: () => '50 minutes of study and 10 minutes of breaks. An hour is 60 minutes, and ' + mx('60 ÷ 6 = 10') + ' minutes for each part.',
      won() { bl.mark('good'); bl.lock(); pb.set(bar([['study, 50 minutes', 5, 'y'], ['breaks', 1, 'p']], '1 hour = 60 minutes', '10')); pb.mark('good'); },
      solve() { bl.set([50, 10]); }
    };
  }
},

/* 8 */ {
  prompt: 'Leo has to share $30 between Ava and Ben in the ratio ' + rt(1, 2) + '. He gives them $15 each, “because there are two people”. What should the shares be?',
  why: () => whyBox(partsPic(bar([['Ava, $10', 1, 'y'], ['Ben, $20', 2, 'p']], '$30', '$10')), 19, [
    'Two people, but ' + mx('1 + 2 = 3') + ' parts. One part is ' + mx('30 ÷ 3 = 10') + ' dollars.',
    'Ava: ' + mx('1 × 10 = 10') + '. Ben: ' + mx('2 × 10 = 20') + '. $15 each would be the ratio ' + rt(1, 1) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>Ava gets $</span>{}<span>and Ben gets $</span>{}', ctx, ['Ava’s share in dollars', 'Ben’s share in dollars']);
    return {
      check() {
        return gradePair(bl, [10, 20], 30, {
          own(a, b) {
            if (a === 15 && b === 15) return 'That is Leo’s answer. Equal shares are the ratio ' + rt(1, 1) + '. In ' + rt(1, 2) + ' Ben gets twice as much as Ava. Count the parts, not the people.';
            if (a === 1 && b === 2) return '1 and 2 are the numbers of parts, not the dollars. They add to only $3, and there is $30 to share.';
          },
          swap: 'The shares are the wrong way round. Ava is named first and has 1 part. Ben has 2 parts, so he gets more.',
          first: 'Ava’s share is right: it is one part. Ben has 2 parts of that size.',
          second: 'Ben’s share is right: it is 2 parts. Ava has 1 part of the same size.',
          sum: s => 'Those shares add to $' + s + ', but there is $30 to share. Add the parts of the ratio, find one part, then multiply.',
          hint: 'Those shares add to $30, but Ben’s share must be twice Ava’s. Add the parts of the ratio to find how many equal parts the $30 makes.'
        });
      },
      win: () => 'Ava gets $10 and Ben gets $20. There are ' + mx('1 + 2 = 3') + ' parts, so one part is ' + mx('30 ÷ 3 = 10') + ' dollars. Count the parts, not the people.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([10, 20]); }
    };
  }
},

/* 9 */ {
  prompt: 'Concentrate and water are mixed in the ratio ' + rt(1, 4) + ' to make 500 mL of cordial drink. What fraction of the drink is concentrate?',
  why: () => whyBox(partsPic(DRINK()), 19, [
    mx('1 + 4 = 5') + ' equal parts make the drink.',
    'Concentrate is 1 of the 5 parts: ' + fr(1, 5) + ' of the drink. Water is the other ' + fr(4, 5, '.')
  ]),
  then: {
    prompt: 'How many millilitres of concentrate are in the drink?',
    why: () => whyBox(partsPic(DRINK('100 mL', '')), 19, [
      'Concentrate is ' + fr(1, 5) + ' of 500 mL.',
      mx('500 ÷ 5 = 100') + ', so there is 100 mL of concentrate.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pb = p1.pb;
      pb.set(DRINK('?', ''));
      const ans = makeAnswer(ctl, 'Concentrate:', ctx, 'mL');
      return {
        check() {
          const v = ans.value();
          if (v === 100) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 125) return '125 is 500 ÷ 4. That shares the whole drink between the 4 parts of water and leaves nothing for the concentrate. The drink has 5 parts.';
          if (v === 400) return 'That is the water, which is 4 of the 5 parts. The question asks for the concentrate, which is 1 part.';
          if (v === 5) return '5 is the number of parts. How many millilitres is one of them?';
          if (v === 250) return '250 mL is half the drink. Concentrate is only 1 part out of 5.';
          return 'Concentrate is 1 of the 5 equal parts of the 500 mL. Share the 500 mL equally between the 5 parts.';
        },
        win: () => '100 mL. ' + fr(1, 5) + ' of 500 mL is ' + mx('500 ÷ 5 = 100') + ' mL.',
        won() { ans.mark('good'); ans.lock(); pb.set(DRINK('100 mL', '')); pb.mark('good'); },
        solve() { ans.set(100); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, DRINK());
    const bl = makeFrac(ctl, 'Fraction that is concentrate:', ctx);
    return {
      pb,
      check() {
        return gradeFrac(bl, [1, 5], {
          any: true,
          own(a, b) {
            if (a === 1 && b === 4) return 'The 4 is the parts of water, which is the other group, not the whole drink. The denominator counts every part of the drink.';
            if (a === 4 && b === 5) return 'That is the fraction of the drink that is water. The question asks for the concentrate.';
            if (a === 4 && b === 1) return 'That compares the water with the concentrate. For a fraction of the drink, put the concentrate parts over all the parts.';
            if (a === 1) return 'The numerator is right: 1 part is concentrate. For the denominator, count every part in the bar.';
            if (b === 5) return 'The denominator is right: the drink is 5 parts. For the numerator, count the parts that are concentrate.';
          },
          hint: 'The numerator counts the parts that are concentrate. The denominator counts all the parts in the bar.'
        });
      },
      win: () => fr(1, 5, '.') + ' The drink is ' + mx('1 + 4 = 5') + ' parts, and 1 of them is concentrate.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 5]); },
      recap: () => 'Concentrate to water is ' + rt(1, 4) + ', so concentrate is ' + fr(1, 5) + ' of the 500 mL drink.'
    };
  }
},

/* 10 */ {
  prompt: 'The same 500 mL drink has 100 mL of concentrate. How many millilitres of water does it have?',
  why: () => whyBox(partsPic(DRINK('100 mL', '100 mL')), 19, [
    'Each of the 5 parts is 100 mL, and water is 4 of them: ' + mx('4 × 100 = 400') + ' mL.',
    'Check: ' + mx('100 + 400 = 500') + ' mL, the whole drink.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, DRINK('100 mL', '?'));
    const ans = makeAnswer(ctl, 'Water:', ctx, 'mL');
    return {
      check() {
        const v = ans.value();
        if (v === 400) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 375) return '375 is three quarters of 500. The drink has 5 equal parts, not 4, and each part is the same size as the concentrate part.';
        if (v === 100) return '100 mL is one part, the concentrate. Water has 4 parts of that size.';
        if (v === 4) return '4 is the number of parts of water. Each of those parts is 100 mL.';
        if (v === 500) return '500 mL is the whole drink. Some of it is concentrate.';
        if (v === 125) return '125 is 500 ÷ 4, but the drink has 5 parts. Each part is the same size as the concentrate part.';
        return 'Water is 4 of the 5 parts, and every part is the same size as the concentrate part.';
      },
      win: () => '400 mL. Water is 4 parts of 100 mL: ' + mx('4 × 100 = 400') + '. Concentrate and water add to 500 mL.',
      won() { ans.mark('good'); ans.lock(); pb.set(DRINK('100 mL', '100 mL')); pb.mark('good'); },
      solve() { ans.set(400); }
    };
  }
},

/* 11 */ {
  prompt: 'Which calculation gives the amount of water in the drink?',
  sub: 'Concentrate to water is ' + rt(1, 4) + ', and the drink is 500 mL.',
  why: () => whyBox(partsPic(DRINK('0.2', '0.2')), 19, [
    'Each part is ' + fr(1, 5) + ' of the drink, which is 0.2. Water is 4 parts: ' + fr(4, 5) + ' = 0.8.',
    mx('0.8 × 500 = 400') + ' mL of water. ' + mx('0.2 × 500 = 100') + ' mL is the concentrate.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('0.8 × 500'), mx('0.4 × 500'), mx('500 ÷ 4'), mx('0.2 × 500')], ctx);
    ch.wrap.classList.add('sr-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '0.4 is 4 tenths. Water is 4 parts out of 5, not 4 out of 10. Write that fraction as a decimal.';
        if (s === 2) return mx('500 ÷ 4') + ' shares the drink into 4 parts, but it has 5 parts: 1 of concentrate and 4 of water.';
        return '0.2 is ' + fr(1, 5, ',') + ' which is the concentrate. Water is the other 4 parts.';
      },
      win: () => mx('0.8 × 500 = 400') + '. Water is ' + fr(4, 5) + ' of the drink, and ' + fr(4, 5) + ' = 0.8.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A ratio of ' + rt(1, 4) + ' means <b>' + fr(1, 5) + '</b> of the whole and <b>' + fr(4, 5) + '</b> of the whole.',
  sub: fr(1, 5) + ' = 0.2 and ' + fr(4, 5) + ' = 0.8, so the 500 mL drink is ' + mx('0.2 × 500 = 100') + ' mL of concentrate and ' + mx('0.8 × 500 = 400') + ' mL of water.',
  show(stage) { stage.append(h(partsPic(DRINK('100 mL', '100 mL')))); }
},

/* 13 */ {
  prompt: 'Concrete is made from cement, sand and gravel in the ratio ' + rt(1, 2, 3) + '. A job needs 24 buckets altogether. How many buckets of gravel is that?',
  why: () => whyBox(partsPic(bar([['cement', 1, 'y'], ['sand', 2, 'p'], ['gravel, 12', 3, 'w']], '24 buckets', '4')), 19, [
    mx('1 + 2 + 3 = 6') + ' parts, so one part is ' + mx('24 ÷ 6 = 4') + ' buckets.',
    'Gravel is 3 parts: ' + mx('3 × 4 = 12') + ' buckets. Cement is 4 buckets and sand is 8.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Gravel:', ctx, 'buckets');
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 4) return '4 buckets is one part. In ' + rt(1, 2, 3) + ' gravel has more than one part.';
        if (v === 8) return '8 is 24 ÷ 3. There are three materials, but they do not get equal shares. Add the parts of the ratio to find how many equal parts the 24 buckets make.';
        if (v === 6) return '6 is the number of parts. How many buckets is each part? Then count the parts of gravel.';
        if (v === 24) return '24 buckets is the whole job. Gravel is only some of the parts.';
        if (v === 3) return '3 is the number of parts of gravel. How many buckets is each part?';
        return 'Add the parts of the ratio, find how many buckets one part is, then multiply by the number of parts of gravel.';
      },
      win: () => '12 buckets. There are ' + mx('1 + 2 + 3 = 6') + ' parts, one part is ' + mx('24 ÷ 6 = 4') + ' buckets, and gravel is ' + mx('3 × 4 = 12') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(12); }
    };
  }
},

/* 14 */ {
  prompt: 'Blue paint and white paint are mixed in the ratio ' + rt(2, 5) + '. You use 6 L of blue. How many litres of white do you need?',
  why: () => whyBox(partsPic(bar([['blue, 6 L', 2, 'g'], ['white, 15 L', 5, 'w']], '', '3 L')), 19, [
    'The 6 L of blue is 2 parts, so one part is ' + mx('6 ÷ 2 = 3') + ' litres.',
    'White is 5 parts: ' + mx('5 × 3 = 15') + ' litres.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar(PAINT));
    const ans = makeAnswer(ctl, 'White:', ctx, 'L');
    const one = 'The 6 L of blue is 2 parts. How much is one part?';
    return {
      check() {
        const v = ans.value();
        if (v === 15) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 9) return '9 is 5 + 4. The blue went up by 4, from 2 to 6, but adding the same number to the white changes the mix. ' + one;
        if (v === 30) return '30 is 6 × 5. That makes every part 6 L, but 6 L is both blue parts together. ' + one;
        if (v === 3) return '3 L is one part. White has 5 parts.';
        if (v === 21) return '21 L is all the paint, blue and white together. The question asks for the white.';
        if (v === 5) return '5 is the number of parts of white. Each part is more than 1 L. ' + one;
        return one + ' White is 5 parts of that size.';
      },
      win: () => '15 L. One part is ' + mx('6 ÷ 2 = 3') + ' litres, and white is ' + mx('5 × 3 = 15') + ' litres.',
      won() { ans.mark('good'); ans.lock(); pb.set(bar([['blue, 6 L', 2, 'g'], ['white, 15 L', 5, 'w']], '', '3 L')); pb.mark('good'); },
      solve() { ans.set(15); }
    };
  }
},

/* 15 */ {
  prompt: 'Ava and Ben share some money in the ratio ' + rt(3, 2) + '. Ava gets $18. How much money was shared altogether?',
  why: () => whyBox(partsPic(bar([['Ava, $18', 3, 'y'], ['Ben, $12', 2, 'p']], '$30', '$6')), 19, [
    'Ava’s $18 is 3 parts, so one part is ' + mx('18 ÷ 3 = 6') + ' dollars.',
    'There are ' + mx('3 + 2 = 5') + ' parts altogether: ' + mx('5 × 6 = 30') + ' dollars.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Shared altogether: $', ctx);
    const one = 'Ava’s $18 is 3 parts. Find one part.';
    return {
      check() {
        const v = ans.value();
        if (v === 30) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 12) return '$12 is Ben’s share. The question asks for all the money, Ava’s share and Ben’s together.';
        if (v === 27) return '27 is 18 × 3 ÷ 2. The $18 is already Ava’s 3 parts. ' + one + ' Then count all the parts.';
        if (v === 6) return '$6 is one part. The money shared altogether is every part, Ava’s and Ben’s.';
        if (v === 90) return '90 is 18 × 5. That makes every part $18, but $18 is Ava’s 3 parts together. ' + one;
        if (v === 18) return '$18 is only Ava’s share. Ben gets some money as well.';
        return one + ' The money shared altogether is all 5 parts.';
      },
      win: () => '$30. One part is ' + mx('18 ÷ 3 = 6') + ' dollars, and all 5 parts make ' + mx('5 × 6 = 30') + ' dollars.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(30); }
    };
  }
},

/* 16 */ {
  prompt: 'Three students are asked to share $40 in the ratio ' + rt(3, 5) + '. Agree or disagree with each one.',
  why: () => whyBox(partsPic(bar([['$15', 3, 'y'], ['$25', 5, 'p']], '$40', '$5')), 19, [
    mx('3 + 5 = 8') + ' parts, so one part is ' + mx('40 ÷ 8 = 5') + ' dollars. The shares are ' + mx('3 × 5 = 15') + ' and ' + mx('5 × 5 = 25') + ' dollars.',
    'The first share is 3 of the 8 parts, so it is also ' + fr(3, 8) + ' of $40. $3 and $5 would share only $8.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“$3 and $5.”', agree: false,
        hint: 'Add Ava’s two shares. Do they make $40?', why: '3 and 5 are the numbers of parts. $3 and $5 add to only $8.' },
      { who: who[1], say: '“There are 8 parts and each is $5, so $15 and $25.”', agree: true,
        hint: 'Check each step: add the parts, divide $40 by that number, then multiply.', why: mx('3 + 5 = 8') + ', ' + mx('40 ÷ 8 = 5') + ', then ' + mx('3 × 5 = 15') + ' and ' + mx('5 × 5 = 25') + '.' },
      { who: who[2], say: '“' + fr(3, 8) + ' of $40 is $15, and the rest is $25.”', agree: true,
        hint: 'Find one eighth of $40, then three of them. What is left of the $40?', why: mx('40 ÷ 8 × 3 = 15') + ' and ' + mx('40 − 15 = 25') + '. A ratio gives each share as a fraction of the whole.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right: $15 and $25. Ben finds one part and multiplies. Cam uses the fraction of the whole.',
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
    '<li>' + art('2 + 3') + '<span>Add the parts of the ratio to find how many equal parts there are: ' + rt(2, 3) + ' makes 5 parts.</span></li>' +
    '<li>' + art('20 ÷ 5') + '<span>One part is the total divided by the number of parts: $20 in 5 parts is $4 a part.</span></li>' +
    '<li>' + art('× 4') + '<span>Each share is its number of parts times one part: $8 and $12. The shares add to the total.</span></li>' +
    '<li>' + art(fr(1, 5)) + '<span>A ratio gives each share as a fraction of the whole: ' + rt(1, 4) + ' means ' + fr(1, 5) + ' and ' + fr(4, 5, '.') + '</span></li></ul>'));
}
