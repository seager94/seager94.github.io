// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['power', 'index', 'expanded notation', 'place value'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"3": [1, 2, 0, 3], "13": [1, 0, 2], "15": [1, 2, 0]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// Commas in whole numbers of five or more digits: 7000, 40,600, 2,400,000.
const fmt = n => n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ',') : String(n);
// 10 to the power n, set in the maths font.
const p10 = n => '10<sup>' + n + '</sup>';
const pw = n => '<span class="m">' + p10(n) + '</span>';
const tens = n => Array(n).fill(10).join(' × ');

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

// A whole number typed in a box. Commas and spaces between groups of three digits are accepted: 50290, 50,290 and 50 290.
function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="12"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) || /^\d{1,3}([, ]\d{3})+$/.test(v) ? +v.replace(/[, ]/g, '') : NaN; },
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
  const row = h('<div class="answer p10-blanks">' + html.replace(/\^\{\}/g, '<sup class="p10-bx">{}</sup>')
    .replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="9">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : inp.closest('sup') ? 'Index' : 'Answer');
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) || /^\d{1,3}([, ]\d{3})+$/.test(s) ? +s.replace(/[, ]/g, '') : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';

// One row for each item, with every option as a button. items: [{ name: html, say: words for a screen reader, want: index of the right option }]
function makeMatch(host, items, opts, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const wrap = h('<div class="p10-match"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="p10-mr"><span class="p10-mn">' + it.name + ' <span class="m">=</span></span>' +
      '<div class="p10-opts" role="group" aria-label="Name of ' + it.say + '">' + opts.map(o => '<button type="button" class="p10-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.p10-opt')];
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="p10-wy"><div class="p10-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="p10-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- repeated-factor tiles of 10 ---------- */
// n yellow tiles, each showing 10. The tiles touch because they are multiplied together.
// lab: true writes the power and its value under a brace.
function tensPic(n, lab) {
  return '<div class="p10-strip" role="img" aria-label="' + n + ' tiles, each showing 10, multiplied together' + (lab ? ': 10 to the power ' + n + ', which is ' + fmt(Math.pow(10, n)) : '') + '"><span class="p10-g"><span class="p10-row">' +
    '<span class="p10-t">10</span>'.repeat(n) + '</span>' + (lab ? '<span class="p10-br"></span><span class="p10-lab">' + p10(n) + ' = ' + fmt(Math.pow(10, n)) + '</span>' : '') + '</span></div>';
}

/* ---------- place value chart ---------- */
const PLACES = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Hundred thousands', 'Millions', 'Ten millions'];
// A place value chart, built as a small table. Each column is one place; a number's digits sit in the columns (yellow: known).
// o: { nums: the numbers, one row each, cols: the number of columns (default: enough for the largest number),
//      names: true for a row of place names, vals: true for a row of 1000, 100, 10, 1, pows: true for a row of powers of 10
//      (the ones column is headed 1), ask: [the powers shown as 10 with a blue ?], hi: the power whose column is highlighted, blank: true leaves the digit cells empty }
function pvHTML(o) {
  const nums = o.nums || [], digs = nums.map(n => String(n).split('').reverse().map(Number));
  const cols = o.cols || Math.max(...digs.map(d => d.length));
  const ks = Array.from({ length: cols }, (_, i) => cols - 1 - i), ask = o.ask || [];
  const cl = k => o.hi === k ? ' class="hi"' : '';
  let s = '';
  if (o.names) s += '<tr class="p10-nm">' + ks.map(k => '<th scope="col"' + cl(k) + '>' + PLACES[k] + '</th>').join('') + '</tr>';
  if (o.vals) s += '<tr class="p10-vl">' + ks.map(k => '<th' + (o.names ? '' : ' scope="col"') + cl(k) + '>' + fmt(Math.pow(10, k)) + '</th>').join('') + '</tr>';
  if (o.pows) s += '<tr class="p10-pw">' + ks.map(k => '<th' + (o.names || o.vals ? '' : ' scope="col"') + cl(k) + '>' + (k === 0 ? '1' : ask.includes(k) ? '10<sup class="q">?</sup>' : p10(k)) + '</th>').join('') + '</tr>';
  digs.forEach(d => { s += '<tr class="p10-dg">' + ks.map(k => '<td' + cl(k) + '>' + (k < d.length && !o.blank ? '<span class="p10-d">' + d[k] + '</span>' : '') + '</td>').join('') + '</tr>'; });
  return '<div class="p10-pvbox" style="--cols:' + cols + '"><table class="p10-pv" aria-label="Place value chart' + (nums.length && !o.blank ? ' showing ' + andList(nums.map(fmt)) : '') + '">' + s + '</table></div>';
}
// The chart on a card: update(more) redraws it with other options.
function makePV(host, o) {
  const box = h('<div class="p10-pvhost"></div>');
  const draw = () => { box.innerHTML = pvHTML(o); };
  draw();
  host.append(box);
  return { update(more) { Object.assign(o, more); draw(); }, mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); } };
}

/* ---------- expanded notation ---------- */
// The value of digits times powers of 10: expVal([3, 7, 5], [3, 2, 1]) is 3750.
const expVal = (digs, idx) => digs.reduce((t, d, i) => t + d * Math.pow(10, idx[i]), 0);
const expStr = (digs, idx) => digs.map((d, i) => d + ' × ' + p10(idx[i])).join(' + ');
// Feedback for indices that do not make the number: what the student's own line is worth.
function expFb(n, digs, v) {
  if (v.includes(0)) return 'Every digit in this line is in the tens column or higher, so each index is at least 1. Each index is the number of zeros in what its digit’s column is worth.';
  if (v.every(x => x >= 0 && x <= 9)) {
    const got = expVal(digs, v);
    return 'Your line makes ' + mx(digs.map((d, i) => fmt(d * Math.pow(10, v[i]))).join(' + ') + ' = ' + fmt(got)) + ', which is ' + (got > n ? 'more' : 'less') + ' than ' + fmt(n) + '. Each index is the number of zeros in what its digit’s column is worth: 10, 100, 1000 and so on.';
  }
  return 'Each box is an index: the number of 10s multiplied to make that place. Find the place of each digit first.';
}

/* ---------- cards ---------- */
const NAMES = ['one hundred', 'ten thousand', 'one million', 'one billion'];
const MATCH = [{ e: 6, want: 2 }, { e: 2, want: 0 }, { e: 9, want: 3 }, { e: 4, want: 1 }];
const ZEROS = { 2: 100, 4: 10000, 6: 1000000, 9: 1000000000 };

const cards = [

/* 1 */ {
  prompt: mx('100,000 = 10 × 10 × 10 × 10 × 10') + '. How many 10s are multiplied?',
  sub: 'About one hundred thousand people fit in the MCG. Powers of 10 are a short way to write large numbers like this.',
  why: () => whyBox(tensPic(5), 13, [
    'There are five 10s in the multiplication, one for each tile.',
    'Each 10 puts one more zero on the end: 10, then 100, then 1000, then 10,000, then 100,000.'
  ]),
  then: {
    prompt: 'Five 10s are multiplied. Write 100,000 as 10 with an index.',
    why: () => whyBox(tensPic(5, true), 13, [
      'The index counts the 10s that are multiplied: ' + mx('10 × 10 × 10 × 10 × 10 = ' + p10(5)) + '.',
      '100,000 has 6 digits but only 5 zeros. The index matches the zeros, not the digits.'
    ]),
    build(stage, ctl, ctx) {
      const bl = makeBlanks(ctl, '<span class="m">100,000 = 10^{}</span>', ctx, ['The index on 10']);
      const count = 'The index counts the 10s that are multiplied. Count the tiles.';
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 5) return true;
          bl.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 6) return '6 is the number of digits in 100,000. ' + count;
          if (v === 50) return '50 is ' + mx('10 × 5') + '. The index is not a product. ' + count;
          if (v === 10) return '10 is the number being multiplied. ' + count;
          if (v === 4) return pw(4) + ' is 10,000, which has one zero fewer than 100,000. ' + count;
          return count;
        },
        win: () => mx('100,000 = ' + p10(5)) + ': five 10s multiplied, and five zeros.',
        won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(tensPic(5, true))); },
        solve() { bl.set([5]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(tensPic(5)));
    const ans = makeAnswer(ctl, 'Number of 10s', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 6) return '100,000 has 6 digits, but the question is about the multiplication. Count the 10s in ' + mx(tens(5)) + ', or count the tiles.';
        if (v === 50) return '50 is ' + mx('10 + 10 + 10 + 10 + 10') + '. The question asks how many 10s there are, not what they add to.';
        if (v === 4) return '4 is the number of × signs. Count the 10s themselves, or count the tiles.';
        if (v === 100000) return '100,000 is what the 10s multiply to make. Count how many 10s there are.';
        return 'Count the 10s in ' + mx(tens(5)) + '. Each tile is one 10.';
      },
      win: () => 'Five 10s are multiplied to make 100,000.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(5); },
      recap: () => mx('100,000 = ' + tens(5)) + ': five 10s.'
    };
  }
},

/* 2 */ {
  prompt: 'What is ' + pw(3) + '?',
  why: () => whyBox(tensPic(3, true), 9, [
    pw(3) + ' is three 10s multiplied: ' + mx('10 × 10 × 10 = 1000') + '.',
    'It is not ' + mx('10 × 3 = 30') + '. The index counts the 10s; it does not multiply the 10.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, pw(3) + ' <span class="m">=</span>', ctx);
    const three = pw(3) + ' is three 10s multiplied: ' + mx('10 × 10 × 10') + '.';
    return {
      check() {
        const v = ans.value();
        if (v === 1000) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 30) return '30 is ' + mx('10 × 3') + '. The index is not a multiplier. ' + three;
        if (v === 13) return '13 is ' + mx('10 + 3') + '. The index is not added on. ' + three;
        if (v === 103) return 'The small 3 is not a digit of the number. ' + three;
        if (v === 100) return '100 is ' + mx('10 × 10') + ', which is ' + pw(2) + ': one 10 too few. ' + three;
        if (v === 10000) return '10,000 is ' + pw(4) + ': one 10 too many. ' + three;
        if (v === 300) return '300 is ' + mx('3 × 100') + '. There is no 3 in the multiplication: the 3 only counts the 10s. ' + three;
        return three + ' Multiply them one at a time.';
      },
      win: () => mx(p10(3) + ' = 10 × 10 × 10 = 1000') + ', not 30.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(tensPic(3, true))); },
      solve() { ans.set(1000); }
    };
  }
},

/* 3 */ {
  prompt: 'Which number is ' + pw(6) + '?',
  why: () => whyBox(tensPic(6, true), 15, [
    pw(6) + ' is six 10s multiplied, which is a 1 followed by six zeros: 1,000,000.',
    'That is one million. One hundred thousand is ' + pw(5) + ', ten million is ' + pw(7) + ', and sixty is ' + mx('10 × 6') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['One million', 'Sixty', 'One hundred thousand', 'Ten million'], ctx);
    const six = ' Write a 1, then one zero for each of the six 10s, and read the number.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Sixty is ' + mx('10 × 6') + '. The index is not a multiplier: ' + pw(6) + ' is six 10s multiplied together.';
        if (s === 2) return 'One hundred thousand is 100,000, which has five zeros. That is ' + pw(5) + '.' + six;
        return 'Ten million is 10,000,000, which has seven zeros. That is ' + pw(7) + '.' + six;
      },
      win: () => mx(p10(6) + ' = 1,000,000') + ', one million: a 1 followed by six zeros.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 4 */ {
  prompt: 'How many digits does ' + pw(7) + ' have when it is written out in full?',
  why: () => whyBox(tensPic(7, true), 17, [
    pw(7) + ' is seven 10s multiplied: 10,000,000. It has seven zeros.',
    'The 1 in front is a digit too, so there are ' + mx('7 + 1 = 8') + ' digits.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Number of digits', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 7) return pw(7) + ' has 7 zeros. Is anything written in front of the zeros?';
        if (v === 70) return '70 is ' + mx('10 × 7') + '. The index is not a multiplier. Write ' + pw(7) + ' out in full, then count its digits.';
        if (v === 10000000) return 'That is ' + pw(7) + ' written out in full. Now count how many digits it has.';
        if (v === 2) return '2 is the number of digits in 10. ' + pw(7) + ' is seven 10s multiplied together: write it out in full, then count.';
        if (v === 9) return 'Check the zeros. ' + pw(7) + ' has one zero for each 10 that is multiplied, and one more digit in front.';
        return 'Write ' + pw(7) + ' out in full: a 1, then one zero for each 10 that is multiplied. Then count every digit.';
      },
      win: () => '8 digits: ' + mx(p10(7) + ' = 10,000,000') + ' has seven zeros and a 1 in front.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(tensPic(7, true))); },
      solve() { ans.set(8); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>power of 10</b> is 10s multiplied together: ' + mx(p10(5) + ' = ' + tens(5) + ' = 100,000') + '. The <b>index</b> counts the 10s.',
  sub: 'The index gives the number of zeros as well: ' + pw(5) + ' is a 1 followed by 5 zeros. Another name for the index is the exponent.',
  show(stage) { stage.append(h(tensPic(5, true))); }
},

/* 6 */ {
  prompt: 'The place value chart shows 7000. Which power of 10 is missing from the column that holds the 7?',
  why: () => whyBox(pvHTML({ nums: [7000], names: true, pows: true, hi: 3 }), 15, [
    'Each column is worth 10 times the column on its right: 1, then ' + pw(1) + ', ' + pw(2) + ', ' + pw(3) + '.',
    'The 7 is in the thousands column, and ' + mx('1000 = ' + p10(3)) + ', so ' + mx('7000 = 7 × ' + p10(3)) + '. The number has 4 digits, but the right-hand column is the ones, so the indices stop at 3.'
  ]),
  build(stage, ctl, ctx) {
    const pv = makePV(stage, { nums: [7000], names: true, pows: true, ask: [3], hi: 3 });
    const bl = makeBlanks(ctl, '<span class="m">7000 = 7 × 10^{}</span>', ctx, ['The index on 10']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 3) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 4) return '7000 has 4 digits, but ' + pw(4) + ' is 10,000, and ' + mx('7 × 10,000 = 70,000') + '. The column on the far right is the ones, so the tens column is the ' + pw(1) + ' column.';
        if (v === 1000) return '1000 is what the column is worth. The box is the index: how many 10s multiply to make 1000?';
        if (v === 0 || v > 9) return 'The box is the index: how many 10s multiply to make the value of the 7’s column? Follow the pattern in the columns to its right.';
        return mx('7 × ' + p10(v) + ' = ' + fmt(7 * Math.pow(10, v))) + ', not 7000. Follow the pattern in the columns to the right of the 7.';
      },
      win: () => mx('7000 = 7 × ' + p10(3)) + '. The thousands column is the ' + pw(3) + ' column.',
      won() { bl.mark('good'); bl.lock(); pv.update({ ask: [] }); pv.mark('good'); },
      solve() { bl.set([3]); }
    };
  }
},

/* 7 */ {
  prompt: 'The chart shows 3750. Each digit is multiplied by what its column is worth. Fill in the two boxes.',
  why: () => whyBox(pvHTML({ nums: [3750], names: true, vals: true }), 15, [
    'The 7 is in the hundreds column and the 5 is in the tens column.',
    mx('3 × 1000 + 7 × 100 + 5 × 10 = 3000 + 700 + 50 = 3750') + '. The 0 ones add nothing.'
  ]),
  then: {
    prompt: 'Now write 1000, 100 and 10 as powers of 10.',
    why: () => whyBox(pvHTML({ nums: [3750], names: true, vals: true, pows: true }), 15, [
      mx('1000 = ' + p10(3)) + ', ' + mx('100 = ' + p10(2)) + ' and ' + mx('10 = ' + p10(1)) + ': the index is the number of zeros.',
      mx('3750 = ' + expStr([3, 7, 5], [3, 2, 1])) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, '<span class="m">3750 = 3 × 10^{} + 7 × 10^{} + 5 × 10^{}</span>', ctx, ['The index for the thousands', 'The index for the hundreds', 'The index for the tens']);
      return {
        check() {
          const v = bl.vals(), want = [3, 2, 1], bad = [0, 1, 2].filter(i => v[i] !== want[i]);
          if (!bad.length) return true;
          bl.mark('bad', bad);
          if (v.some(isNaN)) return WHOLES;
          if (v[0] === 4 && v[1] === 3 && v[2] === 2) return pw(4) + ' is 10,000, but the 3 is in the thousands column. The index is the number of zeros in 1000, in 100 and in 10.';
          if (v[0] === 1000 && v[1] === 100 && v[2] === 10) return 'Those are the values of the columns. Each box is an index: the number of 10s multiplied to make 1000, to make 100 and to make 10.';
          if (v[0] === 3 && v[1] === 2 && v[2] === 0) return 'The first two are right. The 5 is in the tens column. How many 10s does it take to make 10?';
          return expFb(3750, [3, 7, 5], v);
        },
        win: () => mx('3750 = ' + expStr([3, 7, 5], [3, 2, 1])) + '.',
        won() { bl.mark('good'); bl.lock(); p1.pv.update({ pows: true }); },
        solve() { bl.set([3, 2, 1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pv = makePV(stage, { nums: [3750], names: true });
    const bl = makeBlanks(ctl, '<span class="m">3750 = 3 × 1000 + 7 × {} + 5 × {}</span>', ctx, ['What the 7’s column is worth', 'What the 5’s column is worth']);
    return {
      pv,
      check() {
        const v = bl.vals(), bad = [];
        if (v[0] !== 100) bad.push(0);
        if (v[1] !== 10) bad.push(1);
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 700 || v[1] === 50) return (v[0] === 700 ? '700 is what the 7 is worth altogether, and ' + mx('7 × 700') + ' would be 4900.' : '50 is what the 5 is worth altogether, and ' + mx('5 × 50') + ' would be 250.') + ' Each box is what one of that column is worth.';
        if (v[0] === 2 && v[1] === 1) return 'Those look like indices. Each box here is a number: what one of the 7’s column is worth, and what one of the 5’s column is worth.';
        if (v[0] === 10 && v[1] === 1) return 'Your line makes ' + mx('3000 + 70 + 5 = 3075') + ', not 3750. Read the name of the column above each digit.';
        const got = 3000 + 7 * v[0] + 5 * v[1];
        if (got !== 3750 && got < 1000000) return 'Your line makes ' + mx('3000 + ' + fmt(7 * v[0]) + ' + ' + fmt(5 * v[1]) + ' = ' + fmt(got)) + ', not 3750. Read the name of the column above each digit.';
        return 'Read the name of the column above each digit. Each box is what one of that column is worth.';
      },
      win: () => mx('3750 = 3 × 1000 + 7 × 100 + 5 × 10') + '.',
      won() { bl.mark('good'); bl.lock(); pv.update({ vals: true }); },
      solve() { bl.set([100, 10]); },
      recap: () => mx('3750 = 3 × 1000 + 7 × 100 + 5 × 10') + '.'
    };
  }
},

/* 8 */ {
  prompt: 'The chart shows 40,600. Write it as each digit times a power of 10. The zeros add nothing, so they are left out.',
  why: () => whyBox(pvHTML({ nums: [40600], names: true, pows: true }), 19, [
    'The 4 is in the ten thousands column, ' + mx('10,000 = ' + p10(4)) + ', and the 6 is in the hundreds column, ' + mx('100 = ' + p10(2)) + '.',
    mx('40,600 = ' + expStr([4, 6], [4, 2])) + '. It has 5 digits, but its first digit is in the ' + pw(4) + ' column.'
  ]),
  build(stage, ctl, ctx) {
    const pv = makePV(stage, { nums: [40600], names: true });
    const bl = makeBlanks(ctl, '<span class="m">40,600 = 4 × 10^{} + 6 × 10^{}</span>', ctx, ['The index for the 4', 'The index for the 6']);
    return {
      check() {
        const v = bl.vals(), bad = [];
        if (v[0] !== 4) bad.push(0);
        if (v[1] !== 2) bad.push(1);
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 5 && v[1] === 3) return 'Those count the digits from each digit to the end: 5 and 3. But ' + pw(5) + ' is 100,000, which has 6 digits. Count the places after each digit instead, which is the number of zeros in its column’s value.';
        if (v[0] === 4 && v[1] === 3) return 'The 4 is right. ' + mx('6 × ' + p10(3)) + ' is 6000, but the 6 is in the hundreds column. How many zeros does one hundred have?';
        if (v[0] === 10000 || v[1] === 100) return 'A box here holds what a column is worth. Each box is an index: the number of 10s multiplied to make that value.';
        return expFb(40600, [4, 6], v);
      },
      win: () => mx('40,600 = ' + expStr([4, 6], [4, 2])) + ': 4 ten thousands and 6 hundreds.',
      won() { bl.mark('good'); bl.lock(); pv.update({ pows: true }); pv.mark('good'); },
      solve() { bl.set([4, 2]); }
    };
  }
},

/* 9 */ {
  prompt: 'Write ' + mx(expStr([5, 2, 9], [4, 2, 1])) + ' as one number.',
  why: () => whyBox(pvHTML({ nums: [50290], pows: true }), 16, [
    mx('5 × 10,000 + 2 × 100 + 9 × 10 = 50,000 + 200 + 90 = 50,290') + '.',
    'There is no ' + pw(3) + ' part and no ones part, so those columns hold a 0. Without the zeros the other digits would slide into the wrong columns.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'The number', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 50290) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 5290) return '5290 puts the 5 in the thousands column, which is ' + pw(3) + '. The 5 belongs in the ' + pw(4) + ' column, and a column with no digit still needs a 0 to hold its place.';
        if (v === 529) return '529 is the three digits with nothing to hold their places. ' + mx('5 × ' + p10(4)) + ' is 50,000. Give every column from ' + pw(4) + ' down to the ones a digit, using 0 where a power is missing.';
        if (v === 50029 || v === 50209) return 'Check the last two parts. ' + mx('2 × ' + p10(2)) + ' is 200 and ' + mx('9 × ' + p10(1)) + ' is 90. Which column is left with a 0?';
        if (v === 52900) return '52,900 is ' + mx(expStr([5, 2, 9], [4, 3, 2])) + '. The 2 and the 9 are each one column too far to the left.';
        if (v === 500290 || v === 502900) return 'That number has 6 digits, so its 5 is in the ' + pw(5) + ' column. ' + mx('5 × ' + p10(4)) + ' is 50,000, which has 5 digits.';
        if (v === 16) return '16 is ' + mx('5 + 2 + 9') + '. Work out each part first: ' + mx('5 × ' + p10(4)) + ', ' + mx('2 × ' + p10(2)) + ' and ' + mx('9 × ' + p10(1)) + '.';
        return 'Work out the three parts one at a time, ' + mx('5 × ' + p10(4)) + ', ' + mx('2 × ' + p10(2)) + ' and ' + mx('9 × ' + p10(1)) + ', then add them.';
      },
      win: () => mx('50,000 + 200 + 90 = 50,290') + '. The zeros hold the thousands and ones places.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(pvHTML({ nums: [50290], pows: true }))); },
      solve() { ans.set('50,290'); }
    };
  }
},

/* 10 */ {
  prompt: 'Fill in the box to finish writing 6208 as each digit times what its place is worth.',
  why: () => whyBox(pvHTML({ nums: [6208], names: true, pows: true, hi: 0 }), 15, [
    '6208 has a 0 in the tens column, so there is no ' + pw(1) + ' part. The 8 is in the ones column.',
    mx('6208 = 6 × ' + p10(3) + ' + 2 × ' + p10(2) + ' + 8 × 1') + '. With ' + mx('8 × 10') + ' the number would be 6280.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="m">6208 = 6 × 10<sup>3</sup> + 2 × 10<sup>2</sup> + 8 × {}</span>', ctx, ['What the 8’s place is worth']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 1) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10) return mx('8 × 10') + ' is 80, which would make the number 6280. 6208 has a 0 in its tens column. Which column is the 8 in?';
        if (v === 0) return mx('8 × 0') + ' is 0, so the 8 would add nothing and the number would be 6200. What is one of the 8’s place worth?';
        if (v === 8) return mx('8 × 8') + ' is 64. The box is what one of the 8’s place is worth, not the digit itself.';
        if (v === 100) return mx('8 × 100') + ' is 800, but the hundreds digit of 6208 is the 2. Which column is the 8 in?';
        return 'Your line makes ' + mx('6000 + 200 + ' + fmt(8 * v) + ' = ' + fmt(6200 + 8 * v)) + ', not 6208. Which column is the 8 in?';
      },
      win: () => mx('6208 = 6 × ' + p10(3) + ' + 2 × ' + p10(2) + ' + 8 × 1') + '. The 0 tens are left out, and the 8 is in the ones.',
      won() { bl.mark('good'); bl.lock(); stage.hidden = false; stage.append(h(pvHTML({ nums: [6208], names: true, pows: true, hi: 0 }))); },
      solve() { bl.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Expanded notation</b> writes each digit times the power of 10 for its place: ' + mx('3750 = ' + expStr([3, 7, 5], [3, 2, 1])) + '.',
  sub: 'A zero digit adds nothing, so its power is left out. A digit in the ones place is written × 1.',
  show(stage) { stage.append(h(pvHTML({ nums: [3750], names: true, pows: true }))); }
},

/* 12 */ {
  prompt: 'A city has 2,400,000 people. Write 2,400,000 in expanded notation.',
  why: () => whyBox(pvHTML({ nums: [2400000], pows: true }), 19, [
    'The 2 is in the millions column, ' + mx('1,000,000 = ' + p10(6)) + '. The 4 is one column to its right, ' + pw(5) + '.',
    mx('2,400,000 = ' + expStr([2, 4], [6, 5])) + '. Five zeros follow the 4, and six digits follow the 2.'
  ]),
  then: {
    prompt: 'A second city has ten times as many people: 24,000,000. Fill in the index.',
    why: () => whyBox(pvHTML({ nums: [2400000, 24000000], pows: true }), 20, [
      'Multiplying by 10 moves every digit one column to the left, so each index goes up by 1.',
      mx(expStr([2, 4], [6, 5])) + ' becomes ' + mx(expStr([2, 4], [7, 6])) + '.'
    ]),
    build(stage, ctl, ctx) {
      const bl = makeBlanks(ctl, '<span class="m">24,000,000 = 2 × 10^{} + 4 × 10<sup>6</sup></span>', ctx, ['The index for the 2']);
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 7) return true;
          bl.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 8) return '24,000,000 has 8 digits, but ' + pw(8) + ' is 100,000,000, which has 9. Count the digits after the 2 instead.';
          if (v === 6) return pw(6) + ' is now the 4’s column, and the 2 is in a different column from the 4. Count the digits after the 2.';
          if (v === 60) return '60 is ' + mx('6 × 10') + '. Multiplying the number by 10 does not multiply the index by 10: it moves each digit one column to the left.';
          if (v >= 1 && v <= 9) return mx('2 × ' + p10(v) + ' = ' + fmt(2 * Math.pow(10, v))) + ', but the 2 in 24,000,000 is worth 20,000,000. Count the digits after the 2.';
          return 'The box is an index. Multiplying by 10 moves every digit one column to the left: what does that do to the index of the 2?';
        },
        win: () => mx('24,000,000 = ' + expStr([2, 4], [7, 6])) + '. Ten times as many moves each digit one place to the left.',
        won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(pvHTML({ nums: [2400000, 24000000], pows: true }))); },
        solve() { bl.set([7]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="m">2,400,000 = 2 × 10^{} + 4 × 10^{}</span>', ctx, ['The index for the 2', 'The index for the 4']);
    return {
      check() {
        const v = bl.vals(), bad = [];
        if (v[0] !== 6) bad.push(0);
        if (v[1] !== 5) bad.push(1);
        if (!bad.length) return true;
        bl.mark('bad', bad);
        if (isNaN(v[0]) || isNaN(v[1])) return WHOLES;
        if (v[0] === 7 && v[1] === 6) return '2,400,000 has 7 digits, but ' + pw(7) + ' is 10,000,000, which has 8. Count the digits after the 2, and after the 4.';
        if (v[0] === 6 && v[1] === 6) return 'The 2 is right. The 2 and the 4 are in different columns, so they cannot have the same power of 10. The 4 is one column to the right of the 2.';
        if (v[0] === 6 && v[1] === 4) return 'The 2 is right. ' + mx('4 × ' + p10(4)) + ' is 40,000, but the 4 in 2,400,000 is worth 400,000.';
        if (v[0] === 5 && v[1] === 4) return mx('2 × ' + p10(5)) + ' is 200,000, but the 2 is worth 2,000,000. Count the digits after the 2, and after the 4.';
        return expFb(2400000, [2, 4], v);
      },
      win: () => mx('2,400,000 = ' + expStr([2, 4], [6, 5])) + ': 2 millions and 4 hundred thousands.',
      won() { bl.mark('good'); bl.lock(); stage.hidden = false; stage.append(h(pvHTML({ nums: [2400000], pows: true }))); },
      solve() { bl.set([6, 5]); },
      recap: () => mx('2,400,000 = ' + expStr([2, 4], [6, 5])) + '.'
    };
  }
},

/* 13 */ {
  prompt: 'Which is larger, ' + mx('9 × ' + p10(4)) + ' or ' + mx('2 × ' + p10(5)) + '?',
  why: () => whyBox(pvHTML({ nums: [90000, 200000], pows: true }), 17, [
    mx('9 × ' + p10(4) + ' = 90,000') + ' and ' + mx('2 × ' + p10(5) + ' = 200,000') + '.',
    '200,000 has a digit in the ' + pw(5) + ' column and 90,000 does not. The power of 10 matters more than the digit in front.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('2 × ' + p10(5)), mx('9 × ' + p10(4)), 'They are equal'], ctx);
    ch.wrap.classList.add('p10-three');
    const out = ' Write each one out in full, then compare the number of digits.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '9 is more than 2, but the two digits are in different columns. ' + pw(5) + ' is ten times ' + pw(4) + '.' + out;
        return 'A smaller digit in front can still make a different number when its power of 10 is higher.' + out;
      },
      win: () => mx('2 × ' + p10(5) + ' = 200,000') + ' is larger than ' + mx('9 × ' + p10(4) + ' = 90,000') + '. The higher power of 10 wins.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 14 */ {
  prompt: 'Match each power of 10 to its name.',
  why: () => whyBox('<div class="p10-list" role="img" aria-label="10 to the power 2 is 100. 10 to the power 4 is 10,000. 10 to the power 6 is 1,000,000. 10 to the power 9 is 1,000,000,000.">' +
    [2, 4, 6, 9].map(e => '<span>' + p10(e) + '</span><span>= ' + fmt(ZEROS[e]) + '</span>').join('') + '</div>', 14, [
    'The index is the number of zeros: 2 zeros in one hundred, 4 in ten thousand, 6 in one million.',
    'One billion is a thousand millions: ' + mx(p10(3) + ' × ' + p10(6)) + ', which has ' + mx('3 + 6 = 9') + ' zeros.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const mt = makeMatch(ctl, MATCH.map(m => ({ name: pw(m.e), say: '10 to the power ' + m.e, want: m.want })), NAMES.map(n => n[0].toUpperCase() + n.slice(1)), ctx);
    const zeros = [2, 4, 6, 9];
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => mt.bad(i));
        const i = wrong[0], e = MATCH[i].e, p = mt.picks()[i];
        return 'Look at ' + pw(e) + '. ' + NAMES[p][0].toUpperCase() + NAMES[p].slice(1) + ' is ' + fmt(ZEROS[zeros[p]]) + ', which has ' + zeros[p] + ' zeros. How many zeros does ' + pw(e) + ' have?' +
          (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
      },
      win: () => mx(p10(2) + ' = 100') + ', ' + mx(p10(4) + ' = 10,000') + ', ' + mx(p10(6) + ' = 1,000,000') + ' and ' + mx(p10(9) + ' = 1,000,000,000') + '.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Zoe writes 305 in expanded notation as ' + mx(expStr([3, 5], [2, 1])) + '. Is she right?',
  why: () => whyBox(pvHTML({ nums: [305], names: true, pows: true, hi: 0 }), 12, [
    'Zoe’s line makes ' + mx('300 + 50 = 350') + ', not 305.',
    '305 has a 0 in the tens column, so the ' + pw(1) + ' part is left out. The 5 is in the ones column: ' + mx('305 = 3 × ' + p10(2) + ' + 5 × 1') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      'No. The 5 is in the ones column: ' + mx('3 × ' + p10(2) + ' + 5 × 1'),
      'Yes, she is right.',
      'No. It should be ' + mx(expStr([3, 5], [3, 1]))
    ], ctx);
    ch.wrap.classList.add('p10-wide');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Work out Zoe’s line: ' + mx('3 × ' + p10(2)) + ' is 300 and ' + mx('5 × ' + p10(1)) + ' is 50. Do they add to 305?';
        return mx('3 × ' + p10(3)) + ' is 3000, which is already more than 305. 305 has 3 digits, but its first digit is in the hundreds column.';
      },
      win: () => 'Zoe’s line makes 350. In 305 the tens digit is 0, so the 5 is in the ones: ' + mx('305 = 3 × ' + p10(2) + ' + 5 × 1') + '.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 16 */ {
  prompt: '“What is ' + pw(4) + '?” Agree or disagree with each student.',
  why: () => whyBox(tensPic(4, true), 11, [
    pw(4) + ' is four 10s multiplied: ' + mx('10 × 10 × 10 × 10 = 10,000') + ', a 1 with four zeros. Ben and Cam are both right.',
    'Ava multiplied 10 by the index. ' + mx('10 × 4 = 40') + ' is four 10s added, not multiplied.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“40, because ' + mx('10 × 4 = 40') + '.”', agree: false,
        hint: mx('10 × 4') + ' is four 10s added together. What does the index tell you to do with the 10s?', why: 'The index is not a multiplier. ' + pw(4) + ' is four 10s multiplied together, which is far more than 40.' },
      { who: who[1], say: '“10,000. Four 10s multiplied.”', agree: true,
        hint: 'Work out ' + mx('10 × 10 × 10 × 10') + ' one step at a time.', why: mx('10 × 10 × 10 × 10 = 10,000') + '. The index counts the 10s.' },
      { who: who[2], say: '“10,000. A 1 with four zeros.”', agree: true,
        hint: 'Each 10 that is multiplied puts one more zero after the 1. How many zeros do four 10s give?', why: 'The index of a power of 10 is its number of zeros, so ' + pw(4) + ' is a 1 with four zeros.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + mx(p10(4) + ' = 10,000') + '. Ava read the index as a multiplier.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Tens multiplied'], [5, 'Place value'], [11, 'Use it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Each place to the left of the ones is a power of 10.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(p10(5)) + '<span>A power of 10 is 10s multiplied: ' + pw(5) + ' is five 10s, a 1 followed by five zeros. It is not ' + mx('10 × 5') + '.</span></li>' +
    '<li>' + art(p10(3)) + '<span>Each place is ten times the place on its right: tens are ' + pw(1) + ', hundreds are ' + pw(2) + ', thousands are ' + pw(3) + '.</span></li>' +
    '<li>' + art('3750') + '<span>Expanded notation is each digit times the power of 10 for its place: ' + mx(expStr([3, 7, 5], [3, 2, 1])) + '.</span></li>' +
    '<li>' + art('305') + '<span>A zero digit means that power is left out: ' + mx('305 = 3 × ' + p10(2) + ' + 5 × 1') + '.</span></li></ul>'));
}
