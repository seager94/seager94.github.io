/* Powers of powers and the zero index (Year 8, AC9M8N02) */
const TERMS = ['power', 'base', 'index'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// "2^3 × 2^4 = 2^(3 + 4)" -> maths markup. ^3, ^(3 + 4) and ^{} (an answer box) become raised indices; "-" becomes a minus sign.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="pz-bx">{}</sup>')
    .replace(/\^(\d+)/g, '<sup>$1</sup>') + '</span>';
}

/* ---------- answer components ---------- */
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
    wrap,
    sel,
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
    filled: () => inp.value.trim() !== '',
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Answer boxes inside an expression: mx('2^3 × 2^2 = 2^{}'). Each box takes a whole number.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer pz-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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

// Agree / Disagree with each student. claims: [{ who, say, agree, hint, why }]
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

/* ---------- factor strip ---------- */
// A factor tile is a yellow square showing one factor. Tiles in a group sit edge to edge: they are multiplied together.
const ftile = (b, off) => '<span class="pz-t' + (off ? ' off' : '') + '">' + b + '</span>';
const tiles = (b, n, off) => { let t = ''; for (let i = 0; i < n; i++) t += ftile(b, i < (off || 0)); return t; };
// One group: { b: base, n: tiles, lab: HTML under the brace, dots: true draws a strip too long to show in full }
function grpHTML(g) {
  const row = g.dots ? tiles(g.b, 3) + '<span class="pz-dots">…</span>' + ftile(g.b) : tiles(g.b, g.n);
  return '<span class="pz-g"><span class="pz-row">' + row + '</span><span class="pz-br"></span><span class="pz-lab">' + (g.lab || '') + '</span></span>';
}
const opHTML = t => '<span class="pz-op">' + t + '</span>';
// A still strip: groups with a × between them. joined: the groups sit end to end as one strip, each still over its own brace.
const stripPic = (groups, joined) => '<div class="pz-strip' + (joined ? ' pz-join' : '') + '">' + groups.map((g, i) => (i && !joined ? opHTML('×') : '') + grpHTML(g)).join('') + '</div>';
// A still division: top tiles over bottom tiles, with the first `cut` pairs cancelled.
const fracHTML = (b, top, bot, cut) => '<span class="pz-frac"><span class="pz-row">' + tiles(b, top, cut) + '</span><span class="pz-bar"></span><span class="pz-row">' + tiles(b, bot, cut) + '</span></span>';
const fracPic = (b, top, bot, cut, before) => '<div class="pz-strip">' + (before ? '<span class="pz-divl">' + before + '</span>' : '') + fracHTML(b, top, bot, cut) + '</div>';

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="pz-wy"><div class="pz-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="pz-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';

// A card with one box in an expression, for an index or a value. o: { expr, ans, pic, fb(n, attempt), win }
function indexCard(o) {
  return function (stage, ctl, ctx) {
    if (o.pic) stage.append(h(o.pic)); else stage.hidden = true;
    const bl = makeBlanks(ctl, mx(o.expr), ctx);
    return {
      check(attempt) {
        const n = bl.vals()[0];
        if (n === o.ans) return true;
        bl.mark('bad');
        if (isNaN(n)) return WHOLE;
        return o.fb(n, attempt);
      },
      win: o.win,
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([o.ans]); }
    };
  };
}

/* ---------- pattern ladder ---------- */
// Rows of "power = value", read downwards, with the step between rows written beside the values.
// A value is a number, or null for the row still to be worked out (a blue ?).
const val = v => v == null ? '<span class="pz-n pz-q">?</span>' : '<span class="pz-n">' + v + '</span>';
const R = (b, n, v) => [mx(b + '^' + n), v];
function ladHTML(rows, step) {
  return '<div class="pz-lad">' + rows.map((r, i) => (i && step ? '<div class="pz-st">↓ ÷ ' + step + '</div>' : '') +
    '<div class="pz-r"><span class="pz-p">' + r[0] + '</span><span class="pz-e">=</span><span class="pz-v">' + val(r[1]) + '</span></div>').join('') + '</div>';
}
const LAD3 = last => [R(3, 4, 81), R(3, 3, 27), R(3, 2, 9), R(3, 1, 3), R(3, 0, last)];

/* ---------- groups of strips, and 6 split into 2 × 3 ---------- */
// n groups of b^m with a × between them: (b^m)^n written out.
const groupsPic = (b, m, n, lab) => stripPic(Array.from({ length: n }, () => ({ b, n: m, lab: lab === false ? '' : mx(b + '^' + m) })));
// The 3s are a second known number beside the 2s, so they are purple.
const t3 = () => '<span class="pz-t pz-alt">3</span>';
const rowG = (html, lab) => '<span class="pz-g"><span class="pz-row">' + html + '</span><span class="pz-br"></span><span class="pz-lab">' + lab + '</span></span>';
// 6^3 as three groups of 2 × 3, or regrouped as 2^3 × 3^3.
const sixPic = regrouped => '<div class="pz-strip">' + (regrouped
  ? rowG(tiles(2, 3), mx('2^3')) + opHTML('×') + rowG(t3().repeat(3), mx('3^3'))
  : [0, 1, 2].map(i => (i ? opHTML('×') : '') + rowG(ftile(2) + t3(), '6')).join('')) + '</div>';
// 2^3 × 3^3 over 2^3, with the 2s cancelled when cut is true.
const sixFrac = (cut, before) => '<div class="pz-strip">' + (before ? '<span class="pz-divl">' + before + '</span>' : '') +
  '<span class="pz-frac"><span class="pz-row">' + tiles(2, 3, cut ? 3 : 0) + t3().repeat(3) + '</span><span class="pz-bar"></span><span class="pz-row">' + tiles(2, 3, cut ? 3 : 0) + '</span></span></div>';

// A card that asks for one whole number in a labelled box. o: { label, ans, pic, fb(v, attempt), win }
function answerCard(o) {
  return function (stage, ctl, ctx) {
    if (o.pic) stage.append(h(o.pic)); else stage.hidden = true;
    const ans = makeAnswer(ctl, o.label, ctx);
    return {
      check(attempt) {
        const v = ans.value();
        if (v === o.ans) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        return o.fb(v, attempt);
      },
      win: o.win,
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(o.ans); }
    };
  };
}

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'A game level has ' + mx('3^2') + ' rooms, each with ' + mx('3^2') + ' chests, each with ' + mx('3^2') + ' coins. That is ' + mx('(3^2)^3') + ' coins. How many 3s are multiplied altogether?',
  sub: 'Games stack rooms, chests and coins like this, and the numbers grow fast. ' + mx('(3^2)^3') + ' means ' + mx('3^2 × 3^2 × 3^2') + '.',
  why: () => whyBox(groupsPic(3, 2, 3), 0, [
    mx('(3^2)^3') + ' means ' + mx('3^2 × 3^2 × 3^2') + ': 3 groups, with two 3s in each.',
    '3 groups of 2 is ' + mx('3 × 2 = 6') + ' threes multiplied.']),
  then: {
    prompt: 'Multiplying joins the groups into one strip. Write ' + mx('(3^2)^3') + ' as one power of 3.',
    sub: 'The base stays 3. Type the index in the box.',
    reset: false,
    why: () => whyBox(stripPic([{ b: 3, n: 6, lab: mx('3^6') }]), 0, [
      'Three groups of two 3s make ' + mx('3 × 2 = 6') + ' threes, so ' + mx('(3^2)^3 = 3^6') + '.',
      'Check: ' + mx('9 × 9 × 9 = 729') + ' and ' + mx('3^6 = 729') + '. ' + mx('3^5') + ' is only 243.']),
    build(stage, ctl, ctx, p1) {
      p1.join();
      const bl = makeBlanks(ctl, mx('(3^2)^3 = 3^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 6) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 5) return '5 is 2 + 3. That would be ' + mx('3^2 × 3^3') + ': a group of two 3s and a group of three. Here the 3 outside the brackets says how many groups of ' + mx('3^2') + ' there are. Count the tiles.';
          if (n === 8) return '8 is 2 × 2 × 2. The 2 is how many 3s are in each group, and the 3 is how many groups there are. Count the tiles.';
          if (n === 9) return '9 is the value of one group, ' + mx('3^2') + '. The index counts the 3s on the joined strip.';
          if (n === 729) return '729 is the value: the number of coins. The box is for the index, which counts the 3s on the strip.';
          if (n === 23) return 'The 2 and the 3 are two separate indices, not the number 23. Count the 3s on the joined strip.';
          return 'The index counts the 3s on the joined strip. Count the tiles.';
        },
        win: () => mx('(3^2)^3 = 3^6') + '. Three groups of two 3s is ' + mx('3 × 2 = 6') + ' threes. The level holds ' + mx('3^6 = 729') + ' coins.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([6]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const strip = h('<div class="pz-hold">' + groupsPic(3, 2, 3) + '</div>');
    stage.append(strip);
    const ans = makeAnswer(ctl, 'Number of 3s multiplied', ctx);
    const joined = lab => { strip.innerHTML = stripPic([{ b: 3, n: 6, lab }]); };
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 5) return '5 is 2 + 3. But the picture is not a group of two and a group of three. Count the groups, then count every tile.';
        if (v === 3) return '3 is the number of groups. Each group has more than one 3 in it. Count every tile.';
        if (v === 2) return '2 is how many 3s are in one group. Count the 3s in all of the groups.';
        if (v === 9) return '9 is the value of one group, ' + mx('3^2') + '. The question is how many 3s are multiplied. Count the tiles.';
        if (v === 8) return '8 is 2 × 2 × 2. Each tile is one 3. Count the tiles in all of the groups.';
        if (v === 729) return '729 is the number of coins. The question is how many 3s are multiplied to make it. Count the tiles.';
        return attempt < 2 ? 'Each tile is one 3. Count the tiles in every group.'
                           : 'The × signs mean the groups are multiplied too, so every tile counts.';
      },
      win: () => 'Six. There are 3 groups with two 3s in each.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(6); },
      recap: () => mx('(3^2)^3') + ' has six 3s multiplied.',
      // Part 2: the groups join into one strip; settle() writes its power underneath once it is answered.
      join() { joined('6 threes'); },
      settle() { joined('6 threes: ' + mx('3^6')); }
    };
  }
},

/* 2 */ {
  prompt: 'Write ' + mx('(5^2)^4') + ' as one power of 5.',
  sub: 'The index outside the brackets says how many groups of ' + mx('5^2') + ' are multiplied.',
  why: () => whyBox(groupsPic(5, 2, 4), 0, [
    mx('(5^2)^4') + ' is 4 groups with two 5s in each: ' + mx('4 × 2 = 8') + ' fives, so ' + mx('5^8') + '.',
    mx('5^6') + ' would be ' + mx('5^2 × 5^4') + ', a group of two joined to a group of four. Check: ' + mx('25 × 25 × 25 × 25 = 390,625') + ', which is ' + mx('5^8') + '. ' + mx('5^6') + ' is only 15,625.']),
  build: indexCard({
    expr: '(5^2)^4 = 5^{}', ans: 8,
    pic: groupsPic(5, 2, 4),
    fb(n, attempt) {
      if (n === 6) return '6 is 2 + 4. That would be ' + mx('5^2 × 5^4') + ': a group of two 5s and a group of four. Here the 4 says how many groups of ' + mx('5^2') + ' there are. Count the tiles.';
      if (n === 16) return '16 is 2 × 2 × 2 × 2, and also 4 × 4. The 2 is how many 5s are in each group, and the 4 is how many groups there are.';
      if (n === 4) return '4 is the number of groups. Each group has two 5s in it. Count every tile.';
      if (n === 24) return 'The 2 and the 4 are two separate indices, not the number 24. Count the 5s in the picture.';
      return attempt < 2 ? 'The index counts the 5s once the groups are joined. Count the tiles.'
                         : 'There are 4 groups, with two 5s in each.';
    },
    win: () => mx('(5^2)^4 = 5^8') + '. Four groups of two 5s is ' + mx('4 × 2 = 8') + ' fives. The base stays 5.'
  })
},

/* 3 */ {
  prompt: 'Write ' + mx('(7^4)^3') + ' as one power of 7.',
  sub: 'Picture the groups: how many are there, and how many 7s are in each?',
  why: () => whyBox(groupsPic(7, 4, 3), 0, [
    mx('(7^4)^3') + ' means ' + mx('7^4 × 7^4 × 7^4') + ': three groups of four 7s. ' + mx('3 × 4 = 12') + ' sevens, so ' + mx('7^12') + '.',
    mx('7^7') + ' would be ' + mx('7^4 × 7^3') + ', a group of four joined to a group of three.']),
  build: indexCard({
    expr: '(7^4)^3 = 7^{}', ans: 12,
    fb(n, attempt) {
      if (n === 7) return '7 is 4 + 3. That would be ' + mx('7^4 × 7^3') + '. Here there are three groups, and each one has four 7s.';
      if (n === 64) return '64 is 4 × 4 × 4. The 4 is how many 7s are in each group, and the 3 is how many groups there are.';
      if (n === 81) return '81 is 3 × 3 × 3 × 3. The 4 is how many 7s are in each group, and the 3 is how many groups there are.';
      if (n === 43) return 'The 4 and the 3 are two separate indices, not the number 43. Picture three groups of four 7s.';
      if (n === 3 || n === 4) return 'That is one of the two indices. Picture ' + mx('7^4 × 7^4 × 7^4') + ' and count every 7.';
      return attempt < 2 ? mx('(7^4)^3') + ' means ' + mx('7^4 × 7^4 × 7^4') + '. How many 7s is that altogether?'
                         : 'Three groups, with four 7s in each.';
    },
    win: () => mx('(7^4)^3 = 7^12') + '. Three groups of four 7s is twelve 7s, not seven.'
  })
},

/* 4 */ {
  prompt: 'These look alike, but they are not the same. Write each as one power of 4.',
  why: () => whyBox(stripPic([{ b: 4, n: 3, lab: mx('4^3') }, { b: 4, n: 2, lab: mx('4^2') }]) + groupsPic(4, 3, 2), 0, [
    mx('4^3 × 4^2') + ' joins three 4s to two 4s: ' + mx('3 + 2 = 5') + ', so ' + mx('4^5') + '.',
    mx('(4^3)^2') + ' is ' + mx('4^3 × 4^3') + ', two groups of three 4s: ' + mx('2 × 3 = 6') + ', so ' + mx('4^6') + '. Values: ' + mx('4^5 = 1024') + ' and ' + mx('4^6 = 4096') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="pz-ln">' + mx('4^3 × 4^2 = 4^{}') + '</span><span class="pz-ln">' + mx('(4^3)^2 = 4^{}') + '</span>', ctx, ['Index for 4 cubed times 4 squared', 'Index for 4 cubed, all squared']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLES; }
        if (a === 5 && b === 6) return true;
        if (a === 5 && b === 5) { bl.mark('bad', [1]); return 'The first line is right. But ' + mx('(4^3)^2') + ' means ' + mx('4^3 × 4^3') + ': two groups of three 4s. Is that the same number of 4s as ' + mx('4^3 × 4^2') + '?'; }
        if (a === 6 && b === 6) { bl.mark('bad', [0]); return 'The second line is right. But ' + mx('4^3 × 4^2') + ' is three 4s joined to two 4s. Is that six 4s?'; }
        if (a === 6 && b === 5) { bl.mark('bad'); return 'Check each line against its strips. One joins a strip of three 4s to a strip of two. The other is two groups of three 4s.'; }
        if (a !== 5) {
          bl.mark('bad', b === 6 ? [0] : [0, 1]);
          return 'Start with the first line: ' + mx('4^3 × 4^2') + ' joins three 4s to two more 4s. How many 4s is that?';
        }
        bl.mark('bad', [1]);
        if (b === 9) return '9 is 3 × 3. The 2 outside the brackets does not square the 3. It says there are two groups of ' + mx('4^3') + '.';
        if (b === 8) return '8 is 2 × 2 × 2. The 3 is how many 4s are in each group, and the 2 is how many groups there are.';
        return 'The first line is right. ' + mx('(4^3)^2') + ' means ' + mx('4^3 × 4^3') + ': two groups of three 4s.';
      },
      win: () => mx('4^3 × 4^2 = 4^5') + ' and ' + mx('(4^3)^2 = 4^6') + '. Joining two strips of 4s adds the indices. Repeating a group multiplies them.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([5, 6]); }
    };
  }
},

/* 5 */ {
  bridge: true,
  prompt: 'A power of a power: <b>multiply the indices</b>.',
  sub: mx('(5^2)^4') + ' is 4 groups of two 5s, so ' + mx('(5^2)^4 = 5^(2 × 4) = 5^8') + '. Multiplying two powers of the same base adds the indices; a power of a power multiplies them.',
  show(stage) { stage.append(h(groupsPic(5, 2, 4)), h('<div class="live">4 groups of 2: ' + mx('5^(2 × 4) = 5^8') + '</div>')); }
},

/* 6 */ {
  prompt: 'Read down the pattern. Each step down divides by 3. What is ' + mx('3^0') + '?',
  sub: 'The index goes down by 1 at each step.',
  why: () => whyBox(ladHTML(LAD3(1), 3), 0, [
    mx('3^3') + ' has one fewer 3 than ' + mx('3^4') + ', and taking away a factor of 3 is dividing by 3: 81, 27, 9, 3.',
    'One more step is ' + mx('3 ÷ 3 = 1') + ', so ' + mx('3^0 = 1') + '. It is not 0: dividing 3 by 3 cannot give 0.']),
  build(stage, ctl, ctx) {
    const box = h('<div>' + ladHTML(LAD3(null), 3) + '</div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('3^0 = {}'), ctx);
    return {
      check(attempt) {
        const v = bl.vals()[0];
        if (v === 1) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 0) return 'An index of 0 does not make the value 0. Use the pattern: the row above is 3, and every step down divides by 3. Is ' + mx('3 ÷ 3') + ' equal to 0?';
        if (v === 3) return '3 is ' + mx('3^1') + ', the row above. Go one more step down the pattern.';
        if (v === 9 || v === 27 || v === 81) return 'That value is higher up the pattern. The values get smaller on the way down: divide the row above by 3.';
        return attempt < 2 ? 'Each step down divides by 3. The row above ' + mx('3^0') + ' is 3.'
                           : 'Work out ' + mx('3 ÷ 3') + '. That is the next value in the pattern.';
      },
      win: () => mx('3^0 = 1') + '. One more step down the pattern is ' + mx('3 ÷ 3') + '. An index of 0 gives 1, not 0.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = ladHTML(LAD3(1), 3); },
      solve() { bl.set([1]); }
    };
  }
},

/* 7 */ {
  prompt: 'Work out the value of ' + mx('6^3 ÷ 6^3') + '.',
  sub: 'What is a number divided by itself?',
  why: () => whyBox(fracPic(6, 3, 3, 3), 0, [
    'Every 6 on top cancels with a 6 underneath. Each pair is ' + mx('6 ÷ 6 = 1') + ', so the value is ' + mx('1 × 1 × 1 = 1') + '.',
    'Check: ' + mx('6^3 = 216') + ', and ' + mx('216 ÷ 216 = 1') + '.']),
  then: {
    prompt: 'Now use the dividing law on the same calculation. Write ' + mx('6^3 ÷ 6^3') + ' as one power of 6.',
    sub: 'To divide powers of the same base, subtract the indices.',
    reset: false,
    why: () => whyBox(fracPic(6, 3, 3, 3), 0, [
      'The dividing law subtracts the indices: ' + mx('3 − 3 = 0') + ', so ' + mx('6^3 ÷ 6^3 = 6^0') + '.',
      'Dividing gave 1 and the law gives ' + mx('6^0') + ' for the same calculation. So ' + mx('6^0 = 1') + ', not 0.']),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('6^3 ÷ 6^3 = 6^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 0) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 1) return '1 is the value. The box is for the index: what does the dividing law do with the indices 3 and 3?';
          if (n === 6) return '6 is 3 + 3. Adding is for multiplying powers. What does dividing do to the indices?';
          if (n === 9) return '9 is 3 × 3. That is for a power of a power. What does dividing do to the indices?';
          if (n === 3) return 'Dividing by ' + mx('6^3') + ' cancels three 6s out of the three on top. How many are left?';
          return 'Dividing subtracts the indices. Take the index underneath away from the index on top.';
        },
        win: () => mx('6^3 ÷ 6^3 = 6^(3 − 3) = 6^0') + '. Dividing gave 1 and the law gives ' + mx('6^0') + ', so ' + mx('6^0 = 1') + '.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const box = h('<div class="pz-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(box, live);
    const draw = cut => { box.innerHTML = fracPic(6, 3, 3, cut, mx('6^3 ÷ 6^3') + ' ='); };
    draw(0);
    const bl = makeBlanks(ctl, mx('6^3 ÷ 6^3 = {}'), ctx);
    return {
      check(attempt) {
        const v = bl.vals()[0];
        if (v === 1) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 0) return 'Cancelling does not leave nothing. Each cancelled pair is ' + mx('6 ÷ 6') + '. What is a number divided by itself?';
        if (v === 6) return 'No 6 is left over: every 6 on top has a partner underneath. Each pair is ' + mx('6 ÷ 6') + '. What is that worth?';
        if (v === 216) return '216 is ' + mx('6^3') + ' on its own. It still has to be divided by ' + mx('6^3') + '.';
        return attempt < 2 ? mx('6^3') + ' is 216, so this is ' + mx('216 ÷ 216') + '.'
                           : 'What do you get when a number is divided by itself?';
      },
      win: () => '1. Every 6 on top cancels with a 6 underneath, and each pair is ' + mx('6 ÷ 6 = 1') + '.',
      won() { bl.mark('good'); bl.lock(); draw(3); live.innerHTML = 'Value: 1'; },
      solve() { bl.set([1]); },
      recap: () => 'By dividing, ' + mx('6^3 ÷ 6^3 = 1') + '.',
      settle() { live.innerHTML = 'Value: 1. By the law: ' + mx('6^0'); }
    };
  }
},

/* 8 */ {
  prompt: 'What is the value of ' + mx('9^0') + '?',
  why: () => whyBox(ladHTML([R(9, 2, 81), R(9, 1, 9), R(9, 0, 1)], 9), 0, [
    'Step down the pattern, dividing by 9 each time: 81, then 9, then ' + mx('9 ÷ 9 = 1') + '.',
    'The dividing law agrees: ' + mx('9^2 ÷ 9^2 = 9^0') + ', and ' + mx('81 ÷ 81 = 1') + '. 9 on its own is ' + mx('9^1') + ', and 0 would be ' + mx('9 × 0') + '.']),
  build: indexCard({
    expr: '9^0 = {}', ans: 1,
    fb(v, attempt) {
      if (v === 0) return 'An index of 0 does not make the value 0. Think of the pattern: ' + mx('9^2') + ' is 81, ' + mx('9^1') + ' is 9, and each step down divides by 9.';
      if (v === 9) return '9 on its own is ' + mx('9^1') + ', one factor of 9. ' + mx('9^0') + ' is one more step down the pattern.';
      if (v === 81) return '81 is ' + mx('9^2') + '. ' + mx('9^0') + ' is two steps further down the pattern, dividing by 9 each time.';
      return attempt < 2 ? mx('9^0') + ' is what the dividing law gives for ' + mx('9^2 ÷ 9^2') + '. What is a number divided by itself?'
                         : 'Step down the pattern: 81, then 9, then divide by 9 once more.';
    },
    win: () => mx('9^0 = 1') + '. One step down from ' + mx('9^1 = 9') + ' is ' + mx('9 ÷ 9') + '. It is not 0, and it is not 9.'
  })
},

/* 9 */ {
  prompt: 'Work out ' + mx('4^0 + 4^1') + '.',
  why: () => whyBox(ladHTML([R(4, 2, 16), R(4, 1, 4), R(4, 0, 1)], 4), 0, [
    mx('4^1') + ' is one factor of 4, so it is 4. ' + mx('4^0') + ' is one step further down the pattern: ' + mx('4 ÷ 4 = 1') + '.',
    mx('4^0 + 4^1 = 1 + 4 = 5') + '. The powers are added here, so no index law is used: work out each value.']),
  build: indexCard({
    expr: '4^0 + 4^1 = {}', ans: 5,
    fb(v, attempt) {
      if (v === 4) return '4 would be right if ' + mx('4^0') + ' were 0. An index of 0 does not make the value 0. Step down the pattern: 16, then 4, then one more step.';
      if (v === 1) return '1 is the value of one of the two powers. Work out the other one as well, then add the two values.';
      if (v === 8) return '8 treats ' + mx('4^0') + ' as 4. But 4 on its own is ' + mx('4^1') + '. ' + mx('4^0') + ' is one more step down the pattern.';
      if (v === 2) return '2 treats both powers as 1. ' + mx('4^1') + ' is one factor of 4.';
      if (v === 0) return 'Neither power is 0. Work out each one: ' + mx('4^1') + ' is one factor of 4, and ' + mx('4^0') + ' is one step down the pattern from it.';
      return attempt < 2 ? 'Work out each power on its own, then add the two values.'
                         : mx('4^1') + ' is one factor of 4. ' + mx('4^0') + ' is that value divided by 4.';
    },
    win: () => mx('4^0 + 4^1 = 1 + 4 = 5') + '. ' + mx('4^0') + ' is 1, not 0, so it does add something.'
  })
},

/* 10 */ {
  prompt: 'Choose every expression that equals 1.',
  sub: 'More than one is right.',
  why: () => whyBox(fracPic(8, 2, 2, 2, mx('8^2 ÷ 8^2') + ' ='), 0, [
    mx('12^0 = 1') + '. ' + mx('8^2 ÷ 8^2') + ' is ' + mx('64 ÷ 64 = 1') + '. ' + mx('1^6') + ' is six 1s multiplied, which is 1.',
    mx('0 × 12 = 0') + ': multiplying by 0 is not the same as an index of 0. ' + mx('2^0 + 2^0 = 1 + 1 = 2') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('0 × 12'), mx('12^0'), mx('2^0 + 2^0'), mx('8^2 ÷ 8^2'), mx('1^6')], ctx, true);
    ch.wrap.classList.add('pz-five');
    return {
      check() {
        const s = ch.sel();
        if (s.includes(0)) { ch.mark(0, 'bad'); return mx('0 × 12') + ' is multiplying by 0, which is not the same as an index of 0. What is 12 lots of nothing?'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'Work out each ' + mx('2^0') + ' in ' + mx('2^0 + 2^0') + ', then add the two values. Do they add to 1?'; }
        if (!s.includes(1)) return 'There is another one. Look at ' + mx('12^0') + ': an index of 0 does not make the value 0. Think of ' + mx('12^2 ÷ 12^2') + '.';
        if (!s.includes(3)) return 'There is another one. Look for a number divided by itself.';
        if (!s.includes(4)) return 'There is another one. ' + mx('1^6') + ' means six 1s multiplied. What is ' + mx('1 × 1 × 1 × 1 × 1 × 1') + '?';
        return true;
      },
      win: () => mx('12^0') + ', ' + mx('8^2 ÷ 8^2') + ' and ' + mx('1^6') + ' all equal 1. ' + mx('0 × 12') + ' is 0, and ' + mx('2^0 + 2^0') + ' is ' + mx('1 + 1 = 2') + '.',
      won() { [1, 3, 4].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([1, 3, 4]); }
    };
  }
},

/* 11 */ {
  bridge: true,
  prompt: 'Any number except 0, raised to the power 0, is <b>1</b>.',
  sub: 'The pattern and the dividing law agree: ' + mx('3^0 = 1') + ', ' + mx('6^0 = 1') + ' and ' + mx('9^0 = 1') + '. An index of 0 does not make the value 0. (0 is left out because the law would need ' + mx('0 ÷ 0') + ', which has no value.)',
  show(stage) { stage.append(h(ladHTML([R(3, 2, 9), R(3, 1, 3), R(3, 0, 1)], 3))); }
},

/* 12 */ {
  prompt: 'To divide ' + mx('6^3') + ' by ' + mx('2^3') + ', first split every 6 into ' + mx('2 × 3') + '. Write ' + mx('6^3') + ' as a power of 2 times a power of 3.',
  sub: 'The bases 6 and 2 are different, so the dividing law cannot be used yet.',
  why: () => whyBox(sixPic(true), 0, [
    mx('6^3 = (2 × 3) × (2 × 3) × (2 × 3)') + '. Multiplying can be done in any order, so put the 2s together and the 3s together.',
    'There are three 2s and three 3s: ' + mx('6^3 = 2^3 × 3^3') + '. Check: ' + mx('8 × 27 = 216') + ', and ' + mx('6^3 = 216') + '.']),
  then: {
    prompt: 'Now divide by ' + mx('2^3') + '. Write what is left as one power of 3.',
    reset: false,
    why: () => whyBox(sixFrac(true), 0, [
      'The three 2s underneath cancel the three 2s on top. No 3 cancels, because there is no 3 under the line.',
      'Three 3s are left: ' + mx('6^3 ÷ 2^3 = 2^3 × 3^3 ÷ 2^3 = 3^3') + '.']),
    build(stage, ctl, ctx, p1) {
      p1.divide(false);
      const bl = makeBlanks(ctl, mx('2^3 × 3^3 ÷ 2^3 = 3^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 3) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 0) return '0 is 3 − 3. But the 2s under the line cancel 2s, not 3s. How many 3s are on top, and does anything cancel them?';
          if (n === 6) return '6 is 3 + 3. Nothing is joined onto the 3s here. The 2s cancel, and the 3s stay as they are.';
          if (n === 9) return '9 is 3 × 3. The index counts the 3s left on top once the 2s have cancelled.';
          if (n === 27) return '27 is the value. The box is for the index: how many 3s are left on top?';
          if (n === 1) return 'Only the 2s cancel. Every 3 on top is still there. Count them.';
          return 'The 2s under the line cancel the 2s on top. Count the 3s that are left.';
        },
        win: () => mx('6^3 ÷ 2^3 = 3^3') + '. The three 2s cancel and the three 3s are left.',
        won() { bl.mark('good'); bl.lock(); p1.divide(true); },
        solve() { bl.set([3]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const box = h('<div class="pz-hold">' + sixPic(false) + '</div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('6^3 = 2^{} × 3^{}'), ctx, ['Index of 2', 'Index of 3']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLES; }
        if (a === 3 && b === 3) return true;
        if (a === 1 && b === 1) { bl.mark('bad'); return mx('2^1 × 3^1') + ' is just one 6. There are three 6s here, and each one gives a 2 and a 3.'; }
        if (a === 6 && b === 6) { bl.mark('bad'); return 'There are six tiles altogether, but they are not all 2s. Count the 2s on their own, then the 3s on their own.'; }
        if (a === 2 && b === 3) { bl.mark('bad', [0]); return 'Those are the two numbers that 6 splits into. The boxes are for indices: how many 2s are there, and how many 3s?'; }
        if (a !== 3 && b !== 3) { bl.mark('bad'); return 'Each 6 is ' + mx('2 × 3') + '. Count the yellow 2s for the first box and the purple 3s for the second.'; }
        if (a !== 3) { bl.mark('bad', [0]); return 'The index of 3 is right. Count the yellow 2s: each of the three 6s gives one.'; }
        bl.mark('bad', [1]);
        return 'The index of 2 is right. Count the purple 3s: each of the three 6s gives one.';
      },
      win: () => mx('6^3 = 2^3 × 3^3') + '. Each of the three 6s gives one 2 and one 3.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = sixPic(true); },
      solve() { bl.set([3, 3]); },
      recap: () => mx('6^3 = 2^3 × 3^3'),
      // Part 2: the stage shows the division, with the 2s cancelled once it is answered.
      divide(cut) { box.innerHTML = sixFrac(cut, mx('6^3 ÷ 2^3') + ' ='); }
    };
  }
},

/* 13 */ {
  prompt: 'A cube with 2 cm sides is enlarged to a cube with 6 cm sides. How many times bigger is its volume?',
  sub: 'The volume of a cube is its side length cubed.',
  why: () => whyBox(sixFrac(true, mx('6^3 ÷ 2^3') + ' ='), 0, [
    'The volumes are ' + mx('6^3') + ' and ' + mx('2^3') + ' cubic centimetres. ' + mx('6^3 ÷ 2^3 = 2^3 × 3^3 ÷ 2^3 = 3^3') + ', which is 27.',
    'Check: ' + mx('216 ÷ 8 = 27') + '. Each side is 3 times as long, and volume multiplies three sides, so it is ' + mx('3 × 3 × 3') + ' times bigger.']),
  build: answerCard({
    label: 'Times bigger', ans: 27,
    fb(v, attempt) {
      if (v === 3) return '3 is how many times longer each side is. Volume uses three sides multiplied together, so compare ' + mx('6^3') + ' with ' + mx('2^3') + '.';
      if (v === 9) return '9 is 3 × 3, which is how many times bigger one face is. A volume multiplies three sides. Compare ' + mx('6^3') + ' with ' + mx('2^3') + '.';
      if (v === 208) return '208 is 216 − 8, how many more cubic centimetres. “How many times bigger” means divide the volumes.';
      if (v === 4) return '4 is 6 − 2, how much longer each side is. Find the two volumes, then divide one by the other.';
      if (v === 216) return '216 is the volume of the big cube. Divide it by the volume of the small cube.';
      if (v === 8) return '8 is the volume of the small cube. How many of those fit into the big cube’s volume?';
      return attempt < 2 ? 'The volumes are ' + mx('6^3') + ' and ' + mx('2^3') + '. Divide the big one by the small one.'
                         : 'You wrote ' + mx('6^3 ÷ 2^3') + ' as one power of 3 on the last card. Work out its value.';
    },
    win: () => '27 times. ' + mx('6^3 ÷ 2^3 = 3^3 = 27') + ': each side is 3 times as long, and volume multiplies three sides.'
  })
},

/* 14 */ {
  prompt: 'Write ' + mx('(2^2)^3 × 2^4') + ' as one power of 2.',
  sub: 'Do the power of a power first.',
  why: () => whyBox(stripPic([0, 1, 2].map(() => ({ b: 2, n: 2, lab: mx('2^2') })).concat({ b: 2, n: 4, lab: mx('2^4') })), 0, [
    mx('(2^2)^3') + ' is three groups of two 2s: ' + mx('2^6') + '. Then ' + mx('2^6 × 2^4') + ' joins four more 2s on: ' + mx('6 + 4 = 10') + ', so ' + mx('2^10') + '.',
    'Check: ' + mx('64 × 16 = 1024') + ', and ' + mx('2^10 = 1024') + '.']),
  build: indexCard({
    expr: '(2^2)^3 × 2^4 = 2^{}', ans: 10,
    fb(n, attempt) {
      if (n === 9) return '9 is 2 + 3 + 4. ' + mx('(2^2)^3') + ' is three groups of two 2s. How many 2s is that, before the four more join on?';
      if (n === 24) return '24 is 2 × 3 × 4. The first step is right, but multiplying by ' + mx('2^4') + ' joins four more 2s onto the strip. It does not multiply the count by 4.';
      if (n === 6) return '6 is the index of ' + mx('(2^2)^3') + ' on its own. It is still multiplied by ' + mx('2^4') + '.';
      if (n === 20) return '20 is (2 + 3) × 4. A power of a power multiplies the indices, and multiplying two powers adds them. Check which is which.';
      if (n === 12) return 'Check the two steps: ' + mx('(2^2)^3') + ' is three groups of two 2s, and then ' + mx('2^4') + ' joins four more on.';
      return attempt < 2 ? 'Do it in two steps. Write ' + mx('(2^2)^3') + ' as one power of 2, then multiply that by ' + mx('2^4') + '.'
                         : 'Three groups of two 2s, and then four more 2s joined on.';
    },
    win: () => mx('(2^2)^3 × 2^4 = 2^6 × 2^4 = 2^10') + '. Multiply the indices for the power of a power, then add for the product.'
  })
},

/* 15 */ {
  prompt: 'Work out the value of ' + mx('5^6 ÷ (5^2)^3') + '.',
  why: () => whyBox(fracPic(5, 6, 6, 6), 0, [
    mx('(5^2)^3') + ' is three groups of two 5s: ' + mx('5^6') + '. So this is ' + mx('5^6 ÷ 5^6 = 5^(6 − 6) = 5^0') + '.',
    mx('5^0 = 1') + '. Check: ' + mx('15,625 ÷ 15,625 = 1') + '.']),
  build: answerCard({
    label: mx('5^6 ÷ (5^2)^3') + ' =', ans: 1,
    fb(v, attempt) {
      if (v === 0) return '0 is the index you are left with, not the value. What is a power of 5 with that index worth?';
      if (v === 5) return 'Check two things. ' + mx('(5^2)^3') + ' is three groups of two 5s, not 2 + 3 fives. And a 5 on its own is ' + mx('5^1') + ', so an index of 0 is worth something else.';
      if (v === 25) return 'Check ' + mx('(5^2)^3') + ' first: three groups of two 5s. Then see how many 5s are left on top after the pairs cancel.';
      if (v === 15625) return '15,625 is ' + mx('5^6') + ' on its own. It still has to be divided by ' + mx('(5^2)^3') + '.';
      return attempt < 2 ? 'Do it in two steps. Write ' + mx('(5^2)^3') + ' as one power of 5, then divide.'
                         : 'Once the bottom is one power of 5, compare it with the top. What is a number divided by itself?';
    },
    win: () => '1. ' + mx('(5^2)^3 = 5^6') + ', so this is ' + mx('5^6 ÷ 5^6 = 5^0') + ', and ' + mx('5^0 = 1') + '.'
  })
},

/* 16 */ {
  prompt: 'Work out the value of ' + mx('(10^3)^2 ÷ 10^4') + '.',
  sub: 'Write it as one power of 10 first, then give its value.',
  why: () => whyBox(fracPic(10, 6, 4, 4), 0, [
    mx('(10^3)^2') + ' is two groups of three 10s: ' + mx('10^6') + '. Dividing by ' + mx('10^4') + ' cancels four of them: ' + mx('10^(6 − 4) = 10^2') + '.',
    mx('10^2 = 100') + '. Check: ' + mx('1,000,000 ÷ 10,000 = 100') + '.']),
  build: answerCard({
    label: mx('(10^3)^2 ÷ 10^4') + ' =', ans: 100,
    fb(v, attempt) {
      if (v === 10) return '10 is ' + mx('10^1') + '. Check ' + mx('(10^3)^2') + ': it is two groups of three 10s, not 3 + 2 tens. How many 10s is that?';
      if (v === 1000) return '1000 is ' + mx('10^3') + '. ' + mx('(10^3)^2') + ' is two groups of three 10s, and dividing by ' + mx('10^4') + ' cancels four of them. Count what is left.';
      if (v === 2) return '2 is the index of what is left. The question asks for its value as a whole number.';
      if (v === 20) return 'An index does not multiply the base. It counts how many 10s are multiplied together.';
      if (v === 1) return 'Not every 10 cancels. ' + mx('(10^3)^2') + ' has more than four 10s. Count them, then take away the four that cancel.';
      return attempt < 2 ? 'Do it in two steps. Write ' + mx('(10^3)^2') + ' as one power of 10, then divide by ' + mx('10^4') + '.'
                         : 'Two groups of three 10s on top, four 10s underneath. Cancel the pairs and work out the value of what is left.';
    },
    win: () => '100. ' + mx('(10^3)^2 = 10^6') + ', and ' + mx('10^6 ÷ 10^4 = 10^2 = 100') + '.'
  })
},

/* 17 */ {
  prompt: 'Three students say what ' + mx('8^0') + ' is. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(ladHTML([R(8, 2, 64), R(8, 1, 8), R(8, 0, 1)], 8), 0, [
    'The pattern: 64, then 8, then ' + mx('8 ÷ 8 = 1') + '. The dividing law: ' + mx('8^2 ÷ 8^2 = 8^(2 − 2) = 8^0') + ', and ' + mx('64 ÷ 64 = 1') + '.',
    'Both give ' + mx('8^0 = 1') + '. An index of 0 means every 8 has been divided out, and what is left is 1, not 0.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“0. Nothing is being multiplied.”', agree: false,
        hint: 'Test it: ' + mx('8^2 ÷ 8^2') + ' is ' + mx('8^0') + ' by the dividing law. What is ' + mx('64 ÷ 64') + '?',
        why: mx('8^2 ÷ 8^2 = 8^0') + ', and ' + mx('64 ÷ 64') + ' is 1, not 0. When every 8 cancels, 1 is left.' },
      { who: who[1], say: '“1. ' + mx('8^2 ÷ 8^2') + ' is 1, and the dividing law calls it ' + mx('8^0') + '.”', agree: true,
        hint: 'Check both of Ben’s steps: ' + mx('64 ÷ 64') + ' for the value, and ' + mx('2 − 2') + ' for the index.',
        why: 'Right. Dividing gives 1 and the law gives ' + mx('8^0') + ' for the same calculation.' },
      { who: who[2], say: '“1. 64, then 8, then divide by 8 once more.”', agree: true,
        hint: 'Cam is stepping down the pattern ' + mx('8^2') + ', ' + mx('8^1') + ', ' + mx('8^0') + '. What does each step down divide by?',
        why: 'Right. Each step down divides by 8, and ' + mx('8 ÷ 8 = 1') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right: ' + mx('8^0 = 1') + '. Ben used the dividing law and Cam used the pattern. Ava read the 0 as “nothing”, but dividing out every 8 leaves 1.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A power of a power'], [5, 'The zero index'], [11, 'The laws together']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Groups of factors multiply the indices, and an index of 0 gives 1.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = e => '<span class="art">' + mx(e) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('3^6') + '<span>A power of a power: multiply the indices. ' + mx('(3^2)^3 = 3^6') + ', three groups of two 3s.</span></li>' +
    '<li>' + art('4^5') + '<span>Multiplying powers of the same base adds the indices, ' + mx('4^3 × 4^2 = 4^5') + '. A power of a power multiplies them, ' + mx('(4^3)^2 = 4^6') + '.</span></li>' +
    '<li>' + art('1') + '<span>Any number except 0 to the power 0 is 1: ' + mx('6^3 ÷ 6^3 = 6^0 = 1') + '.</span></li>' +
    '<li>' + art('3^3') + '<span>Write each part as powers of the same base, then use the laws in turn: ' + mx('6^3 ÷ 2^3 = 2^3 × 3^3 ÷ 2^3 = 3^3') + '.</span></li></ul>'));
}
