// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"8": [1, 0, 2, 3]};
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
  const f = '<span class="cr-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="cr-nw">' + f + after + '</span>' : f;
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
// A leading $, a trailing unit and a trailing .0 or .00 are ignored. value() is the number, or NaN.
function makeAnswer(host, before, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + before + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="7">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const raw = () => inp.value.trim().replace(/^\$\s*/, '').replace(/\s*mL$/i, '').replace(/\.0{1,2}$/, '').trim();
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
  const row = h('<div class="answer cr-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="6">') + '</div>');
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
const FBX = '<span class="cr-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// A ratio typed as two boxes with a colon between them.
const COLON = '<span class="m">:</span>';
const RNAMES = ['First number of the ratio', 'Second number of the ratio'];
const makeRatio = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>{}' + COLON + '{}', ctx, RNAMES);

const WHOLE = 'Type a whole number in each box, using digits only.';
const ONE = 'Type a whole number, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The part goes on top (the numerator). The whole goes on the bottom (the denominator).';

// Marks a fraction typed as two boxes. want: [a, b]. o: { any: true (every equal fraction is right), own(a, b): this question's feedback,
// hint: the fallback }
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
  return o.hint;
}

// Marks a ratio typed as two boxes. want: [a, b]. o: { own(a, b): this question's feedback, swap: the two numbers in the other order,
// equal: an equivalent ratio that is not the one wanted, hint: the fallback }
function gradeRatio(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  const same = a > 0 && a * want[1] === b * want[0];
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0] && o.swap) return o.swap;
  if (same && o.equal) return o.equal;
  return o.hint;
}

// Marks two shares typed in two boxes. want: [a, b]. total: what the shares must add to.
// o: { own(a, b): this question's feedback, swap: the shares the wrong way round, first, second: one share right,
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

/* ---------- counters ---------- */
// Two rows of counters: y yellow (the first group) over p purple (the second group).
// o: { nums: true (the count at the end of each row), sets: s (draw the counters in s equal sets, each in a box), cap: text under the picture }
const dots = (n, c) => new Array(n + 1).join('<i class="cr-d ' + c + '"></i>');
function cntPic(y, p, o) {
  o = o || {};
  const groups = [[y, 'y'], [p, 'p']];
  let body;
  if (o.sets) {
    body = '';
    for (let k = 0; k < o.sets; k++) body += '<div class="cr-set">' + groups.map(g => '<div class="cr-sr">' + dots(g[0] / o.sets, g[1]) + '</div>').join('') + '</div>';
    body = '<div class="cr-sets">' + body + '</div>';
  } else {
    body = '<div class="cr-cnt">' + groups.map(g => '<div class="cr-dots">' + dots(g[0], g[1]) + '</div>' + (o.nums ? '<b class="cr-n">' + g[0] + '</b>' : '<span></span>')).join('') + '</div>';
  }
  const say = y + ' yellow counters and ' + p + ' purple counters' + (o.sets ? ', drawn in ' + o.sets + ' equal sets' : '');
  return '<div class="cr-pic" role="img" aria-label="' + say + '">' + body + (o.cap ? '<p class="cr-cap">' + o.cap + '</p>' : '') + '</div>';
}
const cntBox = (y, p, o) => '<div class="cr-box">' + cntPic(y, p, o) + '</div>';
// A still picture on a question that can be redrawn when the question is answered.
function makePic(host, html) {
  const box = h('<div class="cr-box"></div>');
  box.innerHTML = html;
  host.append(box);
  return {
    set(x) { box.innerHTML = x; },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

/* ---------- part bar ---------- */
// One bar cut into equal parts, each part belonging to a group.
// o: { groups: [{ name: label under the group's parts, n: parts, c: 'y' yellow (the first group) or 'p' purple (the second group),
//      amt: text on each of its parts, replacing o.amt }],
//      amt: text on every part ('?' for a number still to find; '' for none), total: text over the whole bar ('' for none) }
const PW = 360, PH = 44;
function partsSvg(o) {
  const N = o.groups.reduce((s, g) => s + g.n, 0), L = 10, w = PW / N, top = o.total ? 32 : 4;
  let s = '', x = L, j = 0;
  if (o.total) {
    s += '<path class="cr-br" d="M' + L + ' 26v-6h' + PW + 'v6"/><text class="cr-ptot" x="' + (L + PW / 2) + '" y="13" text-anchor="middle">' + o.total + '</text>';
  }
  o.groups.forEach(g => {
    const x0 = x, amt = g.amt !== undefined ? g.amt : o.amt;
    for (let k = 0; k < g.n; k++, j++) {
      s += '<rect class="cr-pt ' + g.c + '" x="' + x.toFixed(2) + '" y="' + top + '" width="' + w.toFixed(2) + '" height="' + PH + '"/>';
      if (amt) s += '<text class="cr-pa ' + g.c + (amt === '?' ? ' q' : '') + '" x="' + (x + w / 2).toFixed(2) + '" y="' + (top + PH / 2 + (amt === '?' ? 7 : 5)) + '" text-anchor="middle">' + amt + '</text>';
      x += w;
    }
    if (g.name) {
      const y = top + PH + 6;
      s += '<path class="cr-br" d="M' + (x0 + 4).toFixed(2) + ' ' + y + 'v6h' + (x - x0 - 8).toFixed(2) + 'v-6"/><text class="cr-pn" x="' + ((x0 + x) / 2).toFixed(2) + '" y="' + (y + 23) + '" text-anchor="middle">' + g.name + '</text>';
    }
  });
  x = L; j = 0;
  o.groups.forEach(g => {
    for (let k = 0; k < g.n; k++, j++) {
      if (j > 0) s += '<line class="cr-pl' + (k === 0 ? ' grp' : '') + '" x1="' + x.toFixed(2) + '" y1="' + top + '" x2="' + x.toFixed(2) + '" y2="' + (top + PH) + '"/>';
      x += w;
    }
  });
  s += '<rect class="cr-po" x="' + L + '" y="' + top + '" width="' + PW + '" height="' + PH + '" rx="3"/>';
  const say = 'A bar cut into equal parts: ' + andList(o.groups.map(g => { const amt = g.amt !== undefined ? g.amt : o.amt; return (g.n === 1 ? 'a part for ' : 'some parts for ') + g.name + (amt ? ', each labelled ' + (amt === '?' ? 'with a question mark' : amt) : ''); })) + (o.total ? '. The whole bar is ' + o.total : '');
  return '<svg class="cr-parts" viewBox="0 0 ' + (PW + 2 * L) + ' ' + (top + PH + (o.groups.some(g => g.name) ? 34 : 4)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const partsPic = o => '<div class="cr-pbox">' + partsSvg(o) + '</div>';
// The bar on a question. set(changes) redraws it.
function makeParts(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="cr-pbox"></div>');
  box.innerHTML = partsSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = partsSvg(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}
const bar = (groups, total, amt) => ({ groups: groups.map(g => ({ name: g[0], n: g[1], c: g[2], amt: g[3] })), total: total || '', amt: amt || '' });

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cr-wy"><div class="cr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- questions ---------- */
const RA = 'ratios', SR = 'sharing-in-a-ratio';
const M45_DONE = bar([['Mia, $20', 4, 'y'], ['Leo, $25', 5, 'p']], '$45', '$5');
const FRUIT = bar([['apple', 3, 'y'], ['pear', 7, 'p']], 'the whole mix');
const STICK_DONE = bar([['Cam, 6', 1, 'y'], ['Dee, 30', 5, 'p']], '36 stickers', '6');
const DRINK_DONE = bar([['concentrate', 1, 'y'], ['water', 3, 'p']], '2000 mL', '500 mL');
const AB_DONE = bar([['Ava, $14', 2, 'y'], ['Ben, $21', 3, 'p']], '', '$7');

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Ratios',
  sub: 'There are 8 questions, mixed from the lessons “What is a ratio?” and “Sharing in a ratio”. Read what each one asks for: a ratio, a fraction or a share. After two tries, the check shows the answer and moves on.'
},

/* 1: a ratio from a picture, in simplest form */ {
  from: RA,
  prompt: 'Write the ratio of yellow counters to purple counters in simplest form.',
  why: () => whyBox(cntBox(4, 6, { sets: 2, cap: '2 equal sets of 2 yellow and 3 purple' }), 13, [
    'There are 4 yellow and 6 purple counters: ' + rt(4, 6) + '. Both numbers can be divided by 2.',
    mx('4 ÷ 2 = 2') + ' and ' + mx('6 ÷ 2 = 3') + ', so the simplest form is ' + rt(2, 3) + ', the mix in one set.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, cntPic(4, 6));
    const bl = makeRatio(ctl, 'Yellow to purple:', ctx);
    const div = 'Divide both numbers by the same number.';
    return {
      check() {
        return gradeRatio(bl, [2, 3], {
          own(a, b) {
            if (a === 4 && b === 6) return 'You have counted the counters correctly, and yellow is first. But that ratio is not in simplest form: a number bigger than 1 divides into both 4 and 6.';
            if (a > 0 && a * 3 === b * 2) return;
            if (a === 6 && b === 4) return 'That is purple to yellow, and it is not in simplest form. Yellow is named first, so its number goes first. Then divide both numbers by the same number.';
            if (a === 10 || b === 10) return '10 is all the counters. This ratio compares the yellow counters with the purple counters, so neither number is the total.';
            if (a === 2 && b === 5) return 'That compares the yellow counters with all 10 counters. This ratio compares yellow with purple, so the second number comes from the purple counters only.';
            if (a === 2 && b === 4) return 'You took 2 from each number. Subtracting the same number changes the mix. ' + div;
            if (a === 2) return 'The first number is right: the 4 yellow counters were divided by 2. Divide the purple counters by 2 as well.';
            if (b === 3) return 'The second number is right: the 6 purple counters were divided by 2. Divide the yellow counters by 2 as well.';
          },
          swap: 'Those are the right numbers in the wrong order. Yellow is named first, so the yellow number goes first.',
          equal: 'That is equal to the ratio of the counters, but it is not the simplest form. Keep dividing both numbers until no number bigger than 1 divides both.',
          hint: 'Count the yellow counters, then the purple counters. Then divide both numbers by the same number, until no number bigger than 1 divides both.'
        });
      },
      win: () => rt(2, 3) + '. There are 4 yellow and 6 purple counters, and dividing both numbers by 2 gives the simplest form.',
      won() { bl.mark('good'); bl.lock(); pic.set(cntPic(4, 6, { sets: 2, cap: '2 equal sets of 2 yellow and 3 purple' })); pic.mark('good'); },
      solve() { bl.set([2, 3]); }
    };
  }
},

/* 2: sharing an amount in a ratio */ {
  from: SR,
  prompt: 'Share $45 between Mia and Leo in the ratio ' + rt(4, 5) + '. How much does each person get?',
  why: () => whyBox(partsPic(M45_DONE), 19, [
    mx('4 + 5 = 9') + ' parts, so one part is ' + mx('45 ÷ 9 = 5') + ' dollars.',
    'Mia: ' + mx('4 × 5 = 20') + '. Leo: ' + mx('5 × 5 = 25') + '. Check: ' + mx('20 + 25 = 45') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar([['Mia', 4, 'y'], ['Leo', 5, 'p']], '$45', '?'));
    const bl = makeBlanks(ctl, '<span>Mia gets $</span>{}<span>and Leo gets $</span>{}', ctx, ['Mia’s share in dollars', 'Leo’s share in dollars']);
    return {
      check() {
        return gradePair(bl, [20, 25], 45, {
          own(a, b) {
            if (a === 4 && b === 5) return '4 and 5 are the numbers of parts, not the dollars. $4 and $5 add to only $9, and there is $45 to share. Find what one part is worth first.';
            if (a === 5 && b === 5) return '$5 is one part. Mia has 4 parts and Leo has 5.';
            if (a === 9 && b === 9) return '9 is the number of parts in the bar. Share the $45 equally between those parts, then count each person’s parts.';
          },
          swap: 'The shares are the wrong way round. Mia is named first and has 4 parts. Leo has 5 parts, so he gets more.',
          first: 'Mia’s share is right: 4 parts. Leo has 5 parts of the same size.',
          second: 'Leo’s share is right: 5 parts. Mia has 4 parts of the same size.',
          sum: s => 'Those shares add to $' + s + ', but there is $45 to share. Add the parts, find what one part is worth, then multiply.',
          hint: 'Those shares add to $45, but they are not 4 parts and 5 parts of the same size. Count the parts in the bar and find what one part is worth.'
        });
      },
      win: () => 'Mia gets $20 and Leo gets $25. There are ' + mx('4 + 5 = 9') + ' parts, each ' + mx('45 ÷ 9 = 5') + ' dollars.',
      won() { bl.mark('good'); bl.lock(); pb.set(M45_DONE); pb.mark('good'); },
      solve() { bl.set([20, 25]); }
    };
  }
},

/* 3: part to whole (the other group is read as the whole) */ {
  from: RA,
  prompt: 'A fruit mix has apple and pear in the ratio ' + rt(3, 7) + '. What fraction of the mix is apple?',
  why: () => whyBox(partsPic(FRUIT), 19, [
    mx('3 + 7 = 10') + ' equal parts make the whole mix, and 3 of them are apple: ' + fr(3, 10, '.'),
    'The 7 in ' + rt(3, 7) + ' is the pear, the other group. It is not the whole mix, so the fraction is not ' + fr(3, 7, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, 'Fraction that is apple:', ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 10], {
          any: true,
          own(a, b) {
            if (a === 3 && b === 7) return 'The 7 is the parts of pear. That is the other group, not the whole mix. The denominator counts every part of the mix, apple and pear together.';
            if (a === 7 && b === 10) return 'That is the fraction of the mix that is pear. The question asks for the apple.';
            if (a === 7 && b === 3) return 'That compares the pear with the apple. For a fraction of the mix, put the apple parts over all the parts.';
            if (a === 3 && b === 4) return 'The 3 is right for the apple. The whole mix is not 4 parts: add the apple parts and the pear parts.';
            if (a === 3) return 'The numerator is right: 3 parts are apple. For the denominator, count every part of the mix, apple and pear together.';
            if (b === 10) return 'The denominator is right: the whole mix is 10 parts. For the numerator, count the parts that are apple.';
          },
          hint: 'Add the parts of the ratio to find the whole mix. Then put the apple parts over that total.'
        });
      },
      win: () => fr(3, 10, '.') + ' The mix is ' + mx('3 + 7 = 10') + ' parts, and 3 of them are apple.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([3, 10]); }
    };
  }
},

/* 4: sharing with no bar (an equal share for two people) */ {
  from: SR,
  prompt: 'Cam and Dee share 36 stickers in the ratio ' + rt(1, 5) + '. How many stickers does each person get?',
  why: () => whyBox(partsPic(STICK_DONE), 19, [
    'Two people, but ' + mx('1 + 5 = 6') + ' parts. One part is ' + mx('36 ÷ 6 = 6') + ' stickers.',
    'Cam: ' + mx('1 × 6 = 6') + '. Dee: ' + mx('5 × 6 = 30') + '. 18 each would be the ratio ' + rt(1, 1) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>Cam gets</span>{}<span>and Dee gets</span>{}', ctx, ['Cam’s stickers', 'Dee’s stickers']);
    return {
      check() {
        return gradePair(bl, [6, 30], 36, {
          own(a, b) {
            if (a === 18 && b === 18) return 'That is an equal share, which is the ratio ' + rt(1, 1) + '. In ' + rt(1, 5) + ' Dee gets 5 times as many as Cam. Count the parts, not the people.';
            if (a === 1 && b === 5) return '1 and 5 are the numbers of parts, not the stickers. They add to only 6, and there are 36 stickers to share.';
            if (a === 6 && b === 6) return '6 stickers is one part, so Cam’s share is right. Dee has more than one part.';
            if (a === 7 && b === 29) return 'Those add to 36, but 29 is not 5 times 7. Dividing 36 by 5 leaves out Cam’s part. Count every part before you divide.';
          },
          swap: 'The shares are the wrong way round. Cam is named first and has 1 part. Dee has 5 parts, so she gets more.',
          first: 'Cam’s share is right: it is one part. Dee has 5 parts of that size.',
          second: 'Dee’s share is right: it is 5 parts. Cam has 1 part of the same size.',
          sum: s => 'Those shares add to ' + s + ', but there are 36 stickers to share. Add the parts of the ratio, find one part, then multiply.',
          hint: 'Those shares add to 36, but Dee’s share must be 5 times Cam’s. Add the parts of the ratio to find how many equal parts the 36 stickers make.'
        });
      },
      win: () => 'Cam gets 6 and Dee gets 30. There are ' + mx('1 + 5 = 6') + ' parts, so one part is ' + mx('36 ÷ 6 = 6') + ' stickers.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([6, 30]); }
    };
  }
},

/* 5: an equivalent ratio (adding in place of multiplying) */ {
  from: RA,
  prompt: 'Find the missing number that makes these ratios equal.',
  why: () => whyBox(cntBox(20, 8, { sets: 4, cap: '4 equal sets of 5 yellow and 2 purple' }), 17, [
    '5 was multiplied by 4 to make 20, because ' + mx('20 ÷ 5 = 4') + '.',
    'Multiply the 2 by 4 as well: ' + mx('2 × 4 = 8') + ', so ' + rt(5, 2) + ' = ' + rt(20, 8) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="m">5&nbsp;:&nbsp;2 = 20&nbsp;:</span>{}', ctx, ['The missing number']);
    const mult = '5 was multiplied by a number to make 20. Multiply 2 by the same number.';
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 8) return true;
        bl.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 17) return '17 keeps the gap the same: 20 is 15 more than 5, and 17 is 15 more than 2. Adding the same number to each part changes the mix. ' + mult;
        if (v === 4) return '4 is the number that 5 was multiplied by to make 20. Multiply the 2 by it as well.';
        if (v === 40) return '40 is 2 × 20. The 5 was not multiplied by 20: it was multiplied by a smaller number to make 20. Multiply the 2 by that number.';
        if (v === 50) return '50 is 20 × 5 ÷ 2. In ' + rt(5, 2) + ' the second number is the smaller one, so the missing number is less than 20. ' + mult;
        if (v === 10) return '10 is 2 × 5. The 5 was not multiplied by 5 to make 20. ' + mult;
        if (v === 2) return 'The first number has changed from 5 to 20, so the second number must change as well. ' + mult;
        return mult;
      },
      win: () => '8. ' + mx('5 × 4 = 20') + ' and ' + mx('2 × 4 = 8') + ', so ' + rt(5, 2) + ' = ' + rt(20, 8) + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([8]); }
    };
  }
},

/* 6: one share of a mixture */ {
  from: SR,
  prompt: 'Concentrate and water are mixed in the ratio ' + rt(1, 3) + ' to make 2000 mL of cordial drink. How many millilitres of concentrate are in the drink?',
  why: () => whyBox(partsPic(DRINK_DONE), 19, [
    mx('1 + 3 = 4') + ' equal parts make the 2000 mL, so one part is ' + mx('2000 ÷ 4 = 500') + ' mL.',
    'Concentrate is 1 part: 500 mL. Water is ' + mx('3 × 500 = 1500') + ' mL.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Concentrate:', ctx, 'mL');
    return {
      check() {
        const v = ans.value();
        if (v === 500) return true;
        ans.mark('bad');
        if (/^66[67]\.\d+$/.test(ans.raw()) || v === 667 || v === 666) return 'That is 2000 ÷ 3. The 3 is only the parts of water. Concentrate has a part as well, so count every part of the drink before you divide.';
        if (isNaN(v)) return ONE;
        if (v === 1000) return '1000 mL is half the drink. Two things are mixed, but not in equal amounts: ' + rt(1, 3) + ' means 3 times as much water as concentrate.';
        if (v === 1500) return 'That is the water, which is 3 of the parts. The question asks for the concentrate, which is 1 part.';
        if (v === 4) return '4 is the number of parts in the drink. How many millilitres is one of them?';
        if (v === 2000) return '2000 mL is the whole drink. Most of it is water.';
        if (v === 3 || v === 1) return 'That is a number from the ratio, which counts parts. The question asks for millilitres. Add the parts, then share the 2000 mL equally between them.';
        return 'Add the parts of the ratio to find how many equal parts the drink has. Concentrate is 1 of those parts of the 2000 mL.';
      },
      win: () => '500 mL. The drink is ' + mx('1 + 3 = 4') + ' parts, and one part is ' + mx('2000 ÷ 4 = 500') + ' mL.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(500); }
    };
  }
},

/* 7: equivalent ratios (adding the same number to each part) */ {
  from: RA,
  prompt: 'Which ratio is NOT equal to ' + rt(6, 9) + '?',
  why: () => whyBox(cntBox(6, 9, { sets: 3, cap: '6 yellow and 9 purple: 3 equal sets of 2 yellow and 3 purple' }), 16, [
    'Divide both parts of ' + rt(6, 9) + ' by 3 for ' + rt(2, 3) + ', multiply both by 2 for ' + rt(12, 18) + ', or multiply both by 10 for ' + rt(60, 90) + '.',
    rt(7, 10) + ' adds 1 to each part. No number multiplies 6 to make 7 and 9 to make 10, so it is a different mix.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [rt(7, 10), rt(2, 3), rt(12, 18), rt(60, 90)], ctx);
    ch.wrap.classList.add('cr-four');
    const look = 'Look for the ratio that was not made by multiplying or dividing both parts.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'The numbers are smaller, but 6 and 9 were both divided by 3 to make 2 and 3. Dividing every part by the same number keeps the ratio. ' + look;
        if (s === 2) return '6 and 9 were both doubled to make 12 and 18. Multiplying every part by the same number keeps the ratio. ' + look;
        return 'The numbers are much bigger, but 6 and 9 were both multiplied by 10 to make 60 and 90. Multiplying every part by the same number keeps the ratio. ' + look;
      },
      win: () => rt(7, 10) + ' is not equal to ' + rt(6, 9) + '. It adds 1 to each part, and adding the same number to each part changes the mix.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 8: working from one share to the other */ {
  from: SR,
  prompt: 'Ava and Ben share some money in the ratio ' + rt(2, 3) + '. Ava’s share, the smaller one, is $14. How much is Ben’s share?',
  why: () => whyBox(partsPic(AB_DONE), 19, [
    'Ava’s $14 is 2 parts, so one part is ' + mx('14 ÷ 2 = 7') + ' dollars.',
    'Ben has 3 parts: ' + mx('3 × 7 = 21') + ' dollars.'
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, bar([['Ava, $14', 2, 'y'], ['Ben, $ ?', 3, 'p']]));
    const ans = makeAnswer(ctl, 'Ben’s share: $', ctx);
    const one = 'Ava’s $14 is 2 parts. How much is one part?';
    return {
      check() {
        const v = ans.value();
        if (v === 21) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 15) return '15 is 14 + 1. In the ratio 3 is 1 more than 2, but that is 1 more part, not 1 more dollar. ' + one;
        if (v === 7) return '$7 is one part. Ben has 3 parts.';
        if (v === 35) return '$35 is all the money, Ava’s share and Ben’s together. The question asks for Ben’s share.';
        if (v === 42) return '42 is 14 × 3. That makes every part $14, but $14 is both of Ava’s parts together. ' + one;
        if (v === 28) return '28 is 14 × 2. Ben does not have twice as much as Ava: he has 3 parts and she has 2. ' + one;
        if (v === 3) return '3 is the number of parts Ben has. Each part is worth more than $1. ' + one;
        if (v === 14) return '$14 is Ava’s share. Ben has more parts than Ava, so he gets more.';
        return one + ' Ben has 3 parts of that size.';
      },
      win: () => '$21. One part is ' + mx('14 ÷ 2 = 7') + ' dollars, and Ben has ' + mx('3 × 7 = 21') + ' dollars.',
      won() { ans.mark('good'); ans.lock(); pb.set(AB_DONE); pb.mark('good'); },
      solve() { ans.set(21); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
