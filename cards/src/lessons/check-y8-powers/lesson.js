/* Level Check: Index laws with numbers (Year 8, AC9M8N02) */

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// "2^3 × 2^4 = 2^(3 + 4)" -> maths markup. ^3, ^(3 + 4) and ^{} (an answer box) become raised indices; "-" becomes a minus sign.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="yp-bx">{}</sup>')
    .replace(/\^(\d+)/g, '<sup>$1</sup>') + '</span>';
}

/* ---------- answer components ---------- */
function makeChoices(host, items, ctx) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      btns.forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('bad', 'good'); });
      ctx.touch(true);
    };
    wrap.append(b);
    return b;
  });
  host.append(wrap);
  return {
    wrap,
    sel: () => btns.findIndex(b => b.getAttribute('aria-pressed') === 'true'),
    mark: (i, c) => btns[i].classList.add(c),
    set: k => btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k)),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// An answer box inside an expression: mx('2^3 × 2^2 = 2^{}'). The box takes a whole number.
function makeBlanks(host, html, ctx) {
  const row = h('<div class="answer yp-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="7">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.setAttribute('aria-label', inp.closest('sup') ? 'Index' : 'Answer');
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/,/g, ''); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- factor strip ---------- */
// A factor tile is a yellow square showing one factor. Tiles in a group sit edge to edge: they are multiplied together.
const ftile = (b, off) => '<span class="yp-t' + (off ? ' off' : '') + '">' + b + '</span>';
const tiles = (b, n, off) => { let t = ''; for (let i = 0; i < n; i++) t += ftile(b, i < (off || 0)); return t; };
// One group: { b: base, n: tiles, lab: HTML under the brace }
const grpHTML = g => '<span class="yp-g"><span class="yp-row">' + tiles(g.b, g.n) + '</span><span class="yp-br"></span><span class="yp-lab">' + (g.lab || '') + '</span></span>';
const opHTML = t => '<span class="yp-op">' + t + '</span>';
// A still strip: groups with a × between them. joined: the groups sit end to end as one strip, each still over its own brace.
const stripPic = (groups, joined) => '<div class="yp-strip' + (joined ? ' yp-join' : '') + '">' + groups.map((g, i) => (i && !joined ? opHTML('×') : '') + grpHTML(g)).join('') + '</div>';
// n groups of b^m with a × between them: (b^m)^n written out.
const groupsPic = (b, m, n) => stripPic(Array.from({ length: n }, () => ({ b, n: m, lab: mx(b + '^' + m) })));
// A still division: top tiles over bottom tiles, with the first `cut` pairs cancelled.
const fracPic = (b, top, bot, cut) => '<div class="yp-strip"><span class="yp-frac"><span class="yp-row">' + tiles(b, top, cut) + '</span><span class="yp-bar"></span><span class="yp-row">' + tiles(b, bot, cut) + '</span></span></div>';

/* ---------- pattern ladder ---------- */
// Rows of "power = value", read downwards, with the step between rows written beside the values.
const R = (b, n, v) => [mx(b + '^' + n), v];
function ladHTML(rows, step) {
  return '<div class="yp-lad">' + rows.map((r, i) => (i ? '<div class="yp-st">↓ ÷ ' + step + '</div>' : '') +
    '<div class="yp-r"><span class="yp-p">' + r[0] + '</span><span class="yp-e">=</span><span class="yp-v"><span class="yp-n">' + r[1] + '</span></span></div>').join('') + '</div>';
}

// Why? panels: the question's picture, small and still, beside two lines of working.
const whyBox = (pic, lines) => '<div class="yp-wy"><div class="yp-wy-pic">' + pic + '</div><div class="yp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const WHOLE = 'Type a whole number, using digits only.';

// A question with one box in an expression, for an index or a value.
// o: { expr, ans, own: { wrong answer: its feedback }, last: the feedback for any other wrong answer, win }
function boxCard(o) {
  return function (stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(o.expr), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === o.ans) return true;
        bl.mark('bad');
        if (isNaN(n)) return WHOLE;
        return o.own[n] || o.last;
      },
      win: o.win,
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([o.ans]); }
    };
  };
}

/* ---------- questions ---------- */
const MD = 'multiplying-and-dividing-powers', PZ = 'powers-of-powers-and-zero';
const VALUE = 'That is the value. The box is for the index: how many times is the base multiplied?';

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Index laws with numbers',
  sub: 'There are 8 questions, mixed from the two lessons on multiplying and dividing powers, and on powers of powers and the zero index. After two tries, the check shows the answer and moves on.'
},

/* 1: multiplying powers of the same base (planned: multiplying the indices) */ {
  from: MD,
  prompt: 'Write ' + mx('4^3 × 4^6') + ' as one power of 4.',
  sub: 'Type the index in the box.',
  why: () => whyBox(stripPic([{ b: 4, n: 3, lab: mx('4^3') }, { b: 4, n: 6, lab: mx('4^6') }], true), [
    'Three 4s joined to six 4s make ' + mx('3 + 6 = 9') + ' fours, so ' + mx('4^3 × 4^6 = 4^9') + '.',
    mx('4^18') + ' would be ' + mx('(4^3)^6') + ', six groups of three 4s. Check: ' + mx('64 × 4096 = 262,144') + ', and ' + mx('4^9 = 262,144') + '.']),
  build: boxCard({
    expr: '4^3 × 4^6 = 4^{}', ans: 9,
    own: {
      18: '18 is 3 × 6. Multiplying the indices is for a power of a power, such as ' + mx('(4^3)^6') + '. Here a strip of three 4s is joined to a strip of six 4s. How many 4s is that?',
      3: '3 is 6 − 3. Subtracting is for dividing powers. Here a strip of three 4s is joined to a strip of six 4s.',
      36: 'The 3 and the 6 are two separate indices, not the number 36. Picture a strip of three 4s joined to a strip of six 4s.',
      16: 'The base does not change: every factor is still a 4. The box is for the index, which counts the 4s.',
      262144: VALUE
    },
    last: 'Picture a strip of three 4s joined to a strip of six 4s. The index counts the 4s on the joined strip.',
    win: () => mx('4^3 × 4^6 = 4^9') + '. Three 4s joined to six 4s is ' + mx('3 + 6 = 9') + ' fours. The base stays 4.'
  })
},

/* 2: a power of a power (planned: adding the indices) */ {
  from: PZ,
  prompt: 'Write ' + mx('(2^5)^2') + ' as one power of 2.',
  sub: 'Type the index in the box.',
  why: () => whyBox(groupsPic(2, 5, 2), [
    mx('(2^5)^2') + ' means ' + mx('2^5 × 2^5') + ': 2 groups with five 2s in each. ' + mx('2 × 5 = 10') + ' twos, so ' + mx('2^10') + '.',
    mx('2^7') + ' would be ' + mx('2^5 × 2^2') + '. Check: ' + mx('32 × 32 = 1024') + ', and ' + mx('2^10 = 1024') + '. ' + mx('2^7') + ' is only 128.']),
  build: boxCard({
    expr: '(2^5)^2 = 2^{}', ans: 10,
    own: {
      7: '7 is 5 + 2. That would be ' + mx('2^5 × 2^2') + ': a group of five 2s and a group of two. Here the 2 outside the brackets says how many groups of ' + mx('2^5') + ' there are.',
      25: '25 is 5 × 5. The 2 outside the brackets does not square the 5. It says there are two groups of ' + mx('2^5') + '.',
      32: '32 is the value of one group, ' + mx('2^5') + '. The index counts the 2s in all of the groups.',
      3: '3 is 5 − 2. Subtracting is for dividing powers. ' + mx('(2^5)^2') + ' means ' + mx('2^5 × 2^5') + '.',
      5: '5 is how many 2s are in one group. The 2 outside the brackets says how many groups there are.',
      52: 'The 5 and the 2 are two separate indices, not the number 52. Picture two groups of five 2s.',
      1024: VALUE
    },
    last: mx('(2^5)^2') + ' means ' + mx('2^5 × 2^5') + '. How many 2s is that altogether?',
    win: () => mx('(2^5)^2 = 2^10') + '. Two groups of five 2s is ' + mx('2 × 5 = 10') + ' twos, not seven.'
  })
},

/* 3: dividing powers of the same base (planned: adding the indices) */ {
  from: MD,
  prompt: 'Write ' + mx('9^7 ÷ 9^4') + ' as one power of 9.',
  sub: 'Type the index in the box.',
  why: () => whyBox(fracPic(9, 7, 4, 4), [
    'The four 9s underneath cancel four of the seven 9s on top. ' + mx('7 − 4 = 3') + ' are left, so ' + mx('9^7 ÷ 9^4 = 9^3') + '.',
    mx('9^11') + ' would be ' + mx('9^7 × 9^4') + '. Check: ' + mx('4,782,969 ÷ 6561 = 729') + ', and ' + mx('9^3 = 729') + '.']),
  build: boxCard({
    expr: '9^7 ÷ 9^4 = 9^{}', ans: 3,
    own: {
      11: '11 is 7 + 4. Adding is for multiplying powers. Dividing by ' + mx('9^4') + ' cancels some of the seven 9s on top. How many are left?',
      28: '28 is 7 × 4. Multiplying the indices is for a power of a power. Dividing by ' + mx('9^4') + ' cancels some of the seven 9s on top.',
      4: '4 is how many 9s cancel. The index counts the 9s left on top.',
      1: 'The base stays 9. Dividing by ' + mx('9^4') + ' cancels four of the seven 9s on top. Count the 9s that are left.',
      729: VALUE
    },
    last: 'Picture seven 9s on top and four 9s underneath. Cancel the pairs and count the 9s left on top.',
    win: () => mx('9^7 ÷ 9^4 = 9^3') + '. Four of the seven 9s cancel, and ' + mx('7 − 4 = 3') + ' are left.'
  })
},

/* 4: the zero index (target: an index of 0 gives 0, or gives the base) */ {
  from: PZ,
  prompt: 'What is the value of ' + mx('11^0') + '?',
  why: () => whyBox(ladHTML([R(11, 2, 121), R(11, 1, 11), R(11, 0, 1)], 11), [
    'Step down the pattern, dividing by 11 each time: 121, then 11, then ' + mx('11 ÷ 11 = 1') + '.',
    'The dividing law agrees: ' + mx('11^2 ÷ 11^2 = 11^0') + ', and ' + mx('121 ÷ 121 = 1') + '. 11 on its own is ' + mx('11^1') + ', and 0 would be ' + mx('11 × 0') + '.']),
  build: boxCard({
    expr: '11^0 = {}', ans: 1,
    own: {
      0: 'An index of 0 does not make the value 0. Think of the pattern: ' + mx('11^2') + ' is 121, ' + mx('11^1') + ' is 11, and each step down divides by 11.',
      11: '11 on its own is ' + mx('11^1') + ', one factor of 11. ' + mx('11^0') + ' is one more step down the pattern, and each step down divides by 11.',
      121: '121 is ' + mx('11^2') + '. ' + mx('11^0') + ' is two steps further down the pattern, dividing by 11 each time.',
      110: 'The 0 is an index, not a digit to write after the 11. Think of ' + mx('11^2 ÷ 11^2') + ', which the dividing law writes as ' + mx('11^0') + '.'
    },
    last: mx('11^0') + ' is what the dividing law gives for ' + mx('11^2 ÷ 11^2') + '. What is a number divided by itself?',
    win: () => mx('11^0 = 1') + '. One step down from ' + mx('11^1 = 11') + ' is ' + mx('11 ÷ 11') + '. It is not 0, and it is not 11.'
  })
},

/* 5: multiplying powers again, after a power of a power (target: multiplying the indices) */ {
  from: MD,
  prompt: 'Write ' + mx('5^2 × 5^6') + ' as one power of 5.',
  sub: 'Type the index in the box.',
  why: () => whyBox(stripPic([{ b: 5, n: 2, lab: mx('5^2') }, { b: 5, n: 6, lab: mx('5^6') }], true), [
    'Two 5s joined to six 5s make ' + mx('2 + 6 = 8') + ' fives, so ' + mx('5^2 × 5^6 = 5^8') + '.',
    mx('5^12') + ' would be ' + mx('(5^2)^6') + ', six groups of two 5s. Check: ' + mx('25 × 15,625 = 390,625') + ', and ' + mx('5^8 = 390,625') + '.']),
  build: boxCard({
    expr: '5^2 × 5^6 = 5^{}', ans: 8,
    own: {
      12: '12 is 2 × 6. That would be ' + mx('(5^2)^6') + ': six groups of two 5s. Here there are only two strips, one of two 5s and one of six 5s, joined end to end.',
      4: '4 is 6 − 2. Subtracting is for dividing powers. Here a strip of two 5s is joined to a strip of six 5s.',
      26: 'The 2 and the 6 are two separate indices, not the number 26. Picture a strip of two 5s joined to a strip of six 5s.',
      25: 'The base does not change: every factor is still a 5. The box is for the index, which counts the 5s.',
      390625: VALUE
    },
    last: 'Picture a strip of two 5s joined to a strip of six 5s. The index counts the 5s on the joined strip.',
    win: () => mx('5^2 × 5^6 = 5^8') + '. Two 5s joined to six 5s is ' + mx('2 + 6 = 8') + ' fives, not twelve.'
  })
},

/* 6: a power of a power again (target: adding the indices) */ {
  from: PZ,
  prompt: 'Write ' + mx('(3^2)^5') + ' as one power of 3.',
  sub: 'Type the index in the box.',
  why: () => whyBox(groupsPic(3, 2, 5), [
    mx('(3^2)^5') + ' is 5 groups with two 3s in each: ' + mx('5 × 2 = 10') + ' threes, so ' + mx('3^10') + '.',
    mx('3^7') + ' would be ' + mx('3^2 × 3^5') + '. Check: ' + mx('9 × 9 × 9 × 9 × 9 = 59,049') + ', and ' + mx('3^10 = 59,049') + '. ' + mx('3^7') + ' is only 2187.']),
  build: boxCard({
    expr: '(3^2)^5 = 3^{}', ans: 10,
    own: {
      7: '7 is 2 + 5. That would be ' + mx('3^2 × 3^5') + ': a group of two 3s and a group of five. Here the 5 outside the brackets says how many groups of ' + mx('3^2') + ' there are.',
      32: '32 is 2 × 2 × 2 × 2 × 2. The 2 is how many 3s are in each group, and the 5 is how many groups there are.',
      25: '25 is 5 × 5. The 5 is how many groups there are, and each group has two 3s in it.',
      5: '5 is the number of groups. Each group has two 3s in it. Count every 3.',
      3: '3 is 5 − 2. Subtracting is for dividing powers. ' + mx('(3^2)^5') + ' is five groups of ' + mx('3^2') + ' multiplied together.',
      9: '9 is the value of one group, ' + mx('3^2') + '. The index counts the 3s in all of the groups.',
      59049: VALUE
    },
    last: mx('(3^2)^5') + ' means ' + mx('3^2 × 3^2 × 3^2 × 3^2 × 3^2') + '. How many 3s is that altogether?',
    win: () => mx('(3^2)^5 = 3^10') + '. Five groups of two 3s is ' + mx('5 × 2 = 10') + ' threes, not seven.'
  })
},

/* 7: the laws need one base (target: using a law across different bases) */ {
  from: MD,
  prompt: 'Which of these cannot be written as one power using an index law?',
  why: () => whyBox(stripPic([{ b: 2, n: 5, lab: mx('2^5 = 32') }, { b: 5, n: 2, lab: mx('5^2 = 25') }]), [
    'The others each have one base: ' + mx('2^5 × 2^2 = 2^7') + ', ' + mx('(2^5)^2 = 2^10') + ' and ' + mx('5^5 ÷ 5^2 = 5^3') + '.',
    mx('2^5 × 5^2') + ' is five 2s and two 5s. That is not a strip of one number, so work out the values instead: ' + mx('32 × 25 = 800') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('2^5 × 2^2'), mx('(2^5)^2'), mx('2^5 × 5^2'), mx('5^5 ÷ 5^2')], ctx);
    ch.wrap.classList.add('yp-four');
    const fb = [
      'Look at the bases in ' + mx('2^5 × 2^2') + '. Both strips are 2s, so can they join into one strip of 2s?',
      mx('(2^5)^2') + ' means ' + mx('2^5 × 2^5') + ': two groups of five 2s. Every factor is a 2, so can it be one power of 2?',
      null,
      'Look at the bases in ' + mx('5^5 ÷ 5^2') + '. Can a 5 underneath cancel with a 5 on top?'
    ];
    return {
      check() { const s = ch.sel(); if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('2^5 × 5^2') + '. Its bases are different: five 2s and two 5s do not make a strip of one number. Its value is ' + mx('32 × 25 = 800') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set(2); }
    };
  }
},

/* 8: two laws in one calculation, ending at an index of 1 */ {
  from: PZ,
  prompt: 'Work out the value of ' + mx('10^7 ÷ (10^2)^3') + '.',
  why: () => whyBox(fracPic(10, 7, 6, 6), [
    mx('(10^2)^3') + ' is three groups of two 10s: ' + mx('10^6') + '. Dividing by it cancels six of the seven 10s on top: ' + mx('10^(7 − 6) = 10^1') + '.',
    mx('10^1') + ' is one factor of 10, so the value is 10. Check: ' + mx('10,000,000 ÷ 1,000,000 = 10') + '.']),
  build: boxCard({
    expr: '10^7 ÷ (10^2)^3 = {}', ans: 10,
    own: {
      1: '1 is the index of what is left, not its value. What is a power of 10 with that index worth?',
      100: '100 would come from ' + mx('(10^2)^3 = 10^5') + ', which adds the indices. ' + mx('(10^2)^3') + ' is three groups of two 10s. Count them, cancel that many of the seven 10s on top, then count the 10s that are left.',
      10000: '10,000 is ' + mx('10^7 ÷ 10^3') + '. The number you divide by is ' + mx('(10^2)^3') + ': three groups of two 10s, which is more than three 10s.',
      100000: '100,000 is ' + mx('10^7 ÷ 10^2') + '. The number you divide by is ' + mx('(10^2)^3') + ', which is three groups of ' + mx('10^2') + '.',
      1000000: '1,000,000 is the value of ' + mx('(10^2)^3') + ' on its own. ' + mx('10^7') + ' still has to be divided by it.',
      10000000: '10,000,000 is ' + mx('10^7') + ' on its own. It still has to be divided by ' + mx('(10^2)^3') + '.',
      0: 'Not every 10 cancels, and cancelling never leaves 0. Write ' + mx('(10^2)^3') + ' as one power of 10, then see how many 10s are left on top.'
    },
    last: 'Do it in two steps. Write ' + mx('(10^2)^3') + ' as one power of 10, then divide ' + mx('10^7') + ' by it.',
    win: () => '10. ' + mx('(10^2)^3 = 10^6') + ', and ' + mx('10^7 ÷ 10^6 = 10^1 = 10') + '.'
  })
}
];

const SECTIONS = [[0, 'Level Check']];
