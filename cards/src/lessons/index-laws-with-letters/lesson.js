/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "3x^2 × 4x^3 = {}x^{}" -> maths markup. Every lower-case letter is a variable (y gets its own colour);
// ^3, ^-2, ^(2 + 3), ^? and ^{} (an answer box) become raised indices; "-" becomes a minus sign.
function mi(s) {
  return String(s).replace(/-/g, '−')
    .replace(/[a-z]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="xl-bx">{}</sup>')
    .replace(/\^(−?\d+|\?)/g, '<sup>$1</sup>');
}
const M = html => '<span class="m">' + html + '</span>';
const mx = s => M(mi(s));
// A stacked fraction, for use inside M(...). t and b are HTML.
const fr = (t, b) => '<span class="xl-fr"><span>' + t + '</span><span class="xl-fd">' + b + '</span></span>';
const fx = (t, b) => M(fr(mi(t), mi(b)));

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
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// Answer boxes inside an expression: mx('3x^2 × 4x^3 = {}x^{}'). Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', (inp.closest('sup') ? 'Index, box ' : 'Number, box ') + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Rows that each need one option picked. rows: [{ lab, ans, why: [feedback for each wrong option] }]; opts are shared.
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="xl-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="xl-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      els.forEach(e => e.row.classList.remove('bad', 'good'));
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Agree / Disagree with each student. claims: [{ who, say, agree, hint, why }]
function claimsCard(claims, win) {
  return function (stage, ctl, ctx) {
    stage.hidden = true;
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
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them give hints.';
      },
      win,
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  };
}

/* ---------- factor tiles ---------- */
// One tile is one factor. A yellow tile shows a known number. A blue tile is one factor of x (or a), a purple tile one
// factor of y: letter tiles are blank, and the letter is written in the label underneath.
// Tokens: '3' yellow 3; 'x' blue; 'y' purple; 'x:2' blue showing the value 2; a leading '!' crosses the tile out (cancelled).
function tile(t) {
  const off = t[0] === '!';
  if (off) t = t.slice(1);
  const p = t.split(':'), k = /^\d/.test(p[0]) ? 'n' : p[0] === 'y' ? 'y' : 'v';
  return '<span class="xl-t ' + k + (off ? ' off' : '') + '">' + (k === 'n' ? p[0] : p[1] || '') + '</span>';
}
const trow = s => '<span class="xl-row">' + s.split(' ').map(tile).join('') + '</span>';
const grp = (s, lab) => '<span class="xl-g">' + trow(s) + '<span class="xl-br"></span><span class="xl-lab">' + (lab || '') + '</span></span>';
const op = t => '<span class="xl-op">' + t + '</span>';
// A still strip: groups [tokens, label] with a × between them. say is the screen-reader description.
const strip = (groups, say) => '<div class="xl-strip" role="img" aria-label="' + say + '">' + groups.map((g, i) => (i ? op('×') : '') + grp(g[0], g[1])).join('') + '</div>';
// A division: top tiles over bottom tiles. after is HTML drawn to the right (the result).
const fracT = (top, bot, say, after) => '<div class="xl-strip xl-mid" role="img" aria-label="' + say + '"><span class="xl-frac">' + trow(top) + '<span class="xl-bar"></span>' + trow(bot) + '</span>' + (after || '') + '</div>';
const put = (stage, html) => { stage.replaceChildren(h('<div class="xl-pic">' + html + '</div>')); };
// The rectangle for card 1: side lengths on the sides, area inside.
const rectPic = area => '<div class="xl-rw" role="img" aria-label="A rectangle with sides 3 x squared and 4 x cubed"><span class="xl-rt">' + mx('4x^3') + '</span><span class="xl-rs">' + mx('3x^2') + '</span><span class="xl-rect">' + area + '</span></div>';

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="xl-wy"><div class="xl-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="xl-wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}

const WHOLE = 'Type a whole number in each box. Use the minus key for a negative number.';

// A card answered by boxes inside an expression.
// cfg: { stage(stage, p1), html, ans: [..], wrong(vals, attempt) -> feedback, win, after(stage), recap }
function blanksCard(cfg) {
  return function (stage, ctl, ctx, p1) {
    if (cfg.stage) cfg.stage(stage, p1); else if (!p1) stage.hidden = true;
    const bl = makeBlanks(ctl, cfg.html, ctx);
    return {
      check(attempt) {
        const v = bl.vals();
        if (v.some(isNaN)) { bl.mark('bad'); return WHOLE; }
        if (v.every((x, i) => x === cfg.ans[i])) return true;
        bl.mark('bad');
        return cfg.wrong(v, attempt);
      },
      win: cfg.win,
      won() { bl.mark('good'); bl.lock(); if (cfg.after) cfg.after(stage); },
      solve() { bl.set(cfg.ans); },
      recap: cfg.recap
    };
  };
}

/* ---------- pictures used on more than one screen ---------- */
const S_MULT = () => strip([['3 x x', mx('3x^2')], ['4 x x x', mx('4x^3')]], '3 times x times x, times 4 times x times x times x');
const S_MULT_DONE = () => strip([['3 4', mx('3 × 4 = 12')], ['x x x x x', mx('x^2 × x^3 = x^5')]], 'The numbers 3 and 4 together, then 5 factors of x');
const S_2X = () => strip([['2 x', mx('2x')], ['2 x', mx('2x')], ['2 x', mx('2x')]], 'Three groups, each 2 times x');
const S_2X_DONE = () => strip([['2 2 2', mx('2 × 2 × 2 = 8')], ['x x x', mx('x^3')]], 'Three 2s together, then 3 factors of x');
const S_XY = () => strip([['2 x x y', mx('2x^2y')], ['3 x y y y', mx('3xy^3')]], '2 times x times x times y, times 3 times x times y times y times y');
const S_XY_DONE = () => strip([['2 3', mx('2 × 3 = 6')], ['x x x', mx('x^3')], ['y y y y', mx('y^4')]], 'The numbers 2 and 3, then 3 factors of x, then 4 factors of y');
const F_NEG = cut => fracT(cut ? '!x !x !x' : 'x x x', cut ? '!x !x !x x x' : 'x x x x x', '3 factors of x over 5 factors of x' + (cut ? ', with 3 pairs cancelled' : ''));

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'A rectangle is ' + mx('3x^2') + ' wide and ' + mx('4x^3') + ' long. What is its area?',
  sub: 'Formulas for areas and volumes multiply terms like these. Each yellow tile is a number. Each blue tile is one factor of ' + mx('x') + '.',
  why: () => whyBox(S_MULT_DONE(), 0, [
    'Area is width × length: ' + mx('3 × x × x × 4 × x × x × x') + '. Multiplying can be done in any order, so put the numbers together: ' + mx('3 × 4 = 12') + '.',
    'That leaves ' + mx('2 + 3 = 5') + ' factors of ' + mx('x') + ', which is ' + mx('x^5') + '. The area is ' + mx('12x^5') + '.']),
  build: blanksCard({
    stage(stage) { put(stage, rectPic('Area = ?') + S_MULT()); },
    html: mx('3x^2 × 4x^3 = {}x^{}'),
    ans: [12, 5],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 7 && n === 5) return 'The index is right. But 7 is 3 + 4, and nothing here is added. The 3 and the 4 are ordinary numbers, multiplied like the sides of any rectangle.';
      if (c === 12 && n === 6) return 'The number is right. But 6 is 2 × 3. Each blue tile is one factor of ' + mx('x') + ': count the blue tiles in both groups.';
      if (c === 7) return 'Nothing here is added, so the 3 and the 4 don’t make 7. Then count the blue tiles for the index.';
      if (c === 12) return 'The number is right. The index counts the factors of ' + mx('x') + ': count the blue tiles in both groups together.';
      if (n === 5) return 'The index is right. Area is side × side, so what happens to the 3 and the 4?';
      return 'Do it in two parts. The yellow numbers are multiplied. Then count the blue tiles for the index.';
    },
    win: () => mx('3x^2 × 4x^3 = 12x^5') + '. The numbers multiply: ' + mx('3 × 4 = 12') + '. The blue tiles join: 2 and 3 make 5 factors of ' + mx('x') + '.',
    after(stage) { put(stage, rectPic('Area = ' + mx('12x^5')) + S_MULT_DONE()); }
  })
},

/* 2 */ {
  prompt: 'Kai and Mia also worked out ' + mx('3x^2 × 4x^3') + '. Neither got ' + mx('12x^5') + '. What went wrong each time?',
  sub: 'Choose one for each student.',
  why: () => whyBox(S_MULT(), 0, [
    'Kai’s 7 is ' + mx('3 + 4') + '. Adding is the law for indices. The 3 and the 4 are ordinary numbers being multiplied, so they make 12.',
    'Mia’s 6 is ' + mx('2 × 3') + '. The strip has ' + mx('2 + 3 = 5') + ' blue tiles, not 6. Joining two groups adds their counts.']),
  build(stage, ctl, ctx) {
    put(stage, S_MULT());
    const pk = makePick(ctl, [
      { lab: 'Kai wrote ' + mx('7x^5') + '.', ans: 0, why: ['',
        'Kai’s index is 5, and 2 × 3 is not 5, so he did not multiply the indices. Look at his 7 instead.',
        'Look at the yellow tiles. The 3 and the 4 are multiplied. Does that make 7?'] },
      { lab: 'Mia wrote ' + mx('12x^6') + '.', ans: 1, why: [
        'Mia’s number is 12, not 7, so she did not add 3 and 4. Look at her index instead.', '',
        'Count the blue tiles on the strip. Are there 6?'] }
    ], ['Added 3 + 4', 'Multiplied 2 × 3', 'No mistake'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Kai used the index law on the numbers in front. Mia multiplied the indices. Each got one part right and one part wrong.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 3 */ {
  bridge: true,
  prompt: 'To multiply terms, <b>multiply the coefficients</b> and <b>add the indices</b> of the same letter.',
  sub: 'The coefficient is the number in front, like the 3 in ' + mx('3x^2') + '. Index laws are only for indices. Coefficients are ordinary numbers: ' + mx('3x^2 × 4x^3 = 12x^5') + '.',
  show(stage) { stage.append(h(S_MULT_DONE())); }
},

/* 4 */ {
  prompt: 'Simplify ' + mx('12a^5 ÷ 3a^2') + '.',
  sub: 'The division is drawn as a fraction. Each blue tile is one factor of ' + mx('a') + '.',
  why: () => whyBox(fracT('12 !a !a a a a', '3 !a !a', '12 and 5 factors of a, over 3 and 2 factors of a, with 2 pairs cancelled'), 0, [
    'The coefficients are divided: ' + mx('12 ÷ 3 = 4') + '. Each ' + mx('a') + ' underneath cancels one on top, leaving ' + mx('5 − 2 = 3') + ' of them: ' + mx('4a^3') + '.',
    'Check with ' + mx('a = 2') + ': ' + mx('384 ÷ 12 = 32') + ', and ' + mx('4a^3') + ' is ' + mx('4 × 8 = 32') + '. But ' + mx('9a^3') + ' would be 72.']),
  build: blanksCard({
    stage(stage) { put(stage, fracT('12 a a a a a', '3 a a', '12 and 5 factors of a, over 3 and 2 factors of a')); },
    html: M(fr(mi('12a^5'), mi('3a^2')) + ' = ' + mi('{}a^{}')),
    ans: [4, 3],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 9) return '9 is 12 − 3. Subtracting is the law for indices, and it is only for indices. The 12 and the 3 are ordinary numbers being divided.';
      if (c === 36) return '36 is 12 × 3. This is a division, so the coefficients are divided.';
      if (c === 4 && n === 7) return 'The number is right. But dividing cancels tiles in pairs, so the top loses factors of ' + mx('a') + '. It does not gain them.';
      if (c === 4) return 'The number is right. Each blue tile underneath cancels one on top. Count the blue tiles that are left.';
      if (n === 3) return 'The index is right. Now the coefficients: how many 3s make 12?';
      return 'Do it in two parts. Divide the yellow numbers. Then cancel blue tiles in pairs and count what is left.';
    },
    win: () => mx('12a^5 ÷ 3a^2 = 4a^3') + '. The coefficients are divided: ' + mx('12 ÷ 3 = 4') + '. The indices are subtracted: ' + mx('5 − 2 = 3') + '.',
    after(stage) { put(stage, fracT('12 !a !a a a a', '3 !a !a', '12 and 5 factors of a, over 3 and 2 factors of a, with 2 pairs cancelled', op('=') + grp('4 a a a', mx('4a^3')))); }
  })
},

/* 5 */ {
  prompt: 'Write ' + mx('(2x)^3') + ' without brackets.',
  sub: mx('(2x)^3') + ' means three lots of ' + mx('2x') + ' multiplied together. Count each kind of tile.',
  why: () => whyBox(S_2X_DONE(), 0, [
    mx('(2x)^3 = 2x × 2x × 2x') + '. That has three 2s, ' + mx('2 × 2 × 2 = 8') + ', and three factors of ' + mx('x') + ', so it is ' + mx('8x^3') + '.',
    'Check with ' + mx('x = 1') + ': ' + mx('(2 × 1)^3 = 8') + '. But ' + mx('2x^3') + ' gives 2 and ' + mx('6x^3') + ' gives 6.']),
  build: blanksCard({
    stage(stage) { put(stage, S_2X()); },
    html: mx('(2x)^3 = {}x^{}'),
    ans: [8, 3],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 2 && n === 3) return 'That raises only the letter. The 2 is inside the brackets too, so every group has a yellow 2. What do three 2s multiplied make?';
      if (c === 6) return '6 is 2 × 3, or 2 + 2 + 2. The three yellow 2s are multiplied together, not added.';
      if (c === 8 && n === 1) return 'The number is right. Each group also has one factor of ' + mx('x') + '. Count the blue tiles.';
      if (c === 8) return 'The number is right. The index counts the blue tiles on the strip.';
      if (n === 3) return 'The index is right. Now the number: the strip has three yellow 2s, all multiplied together.';
      return 'Count each kind of tile. The yellow 2s are multiplied together. The blue tiles give the index.';
    },
    win: () => mx('(2x)^3 = 8x^3') + '. The power applies to the 2 as well as the ' + mx('x') + ': ' + mx('2 × 2 × 2 = 8') + '. It is not ' + mx('2x^3') + ' or ' + mx('6x^3') + '.',
    after(stage) { put(stage, S_2X_DONE()); }
  })
},

/* 6 */ {
  prompt: 'Write ' + mx('(x^2)^3') + ' as one power of ' + mx('x') + '.',
  sub: 'Three groups of ' + mx('x^2') + ' multiplied together.',
  why: () => whyBox(strip([['x x', mx('x^2')], ['x x', mx('x^2')], ['x x', mx('x^2')]], 'Three groups, each x times x'), 0, [
    'Three groups of two factors make ' + mx('3 × 2 = 6') + ' factors of ' + mx('x') + ', so ' + mx('(x^2)^3 = x^6') + '.',
    'Check with ' + mx('x = 2') + ': ' + mx('(2^2)^3 = 4^3 = 64') + ', and ' + mx('2^6 = 64') + '. But ' + mx('2^5') + ' is only 32.']),
  then: {
    prompt: 'Now each bracket also holds a 5. Write ' + mx('(5x^2)^3') + ' without brackets.',
    why: () => whyBox(strip([['5 5 5', mx('5 × 5 × 5 = 125')], ['x x x x x x', mx('x^6')]], 'Three 5s together, then 6 factors of x'), 0, [
      mx('(5x^2)^3 = 5x^2 × 5x^2 × 5x^2') + '. The three 5s multiply: ' + mx('5 × 5 × 5 = 125') + '. The blue tiles are the same six as before.',
      'The number is raised to the power: ' + mx('5^3') + '. The index is multiplied by the power: ' + mx('2 × 3') + '. So ' + mx('(5x^2)^3 = 125x^6') + '.']),
    build: blanksCard({
      stage(stage) { put(stage, strip([['5 x x', mx('5x^2')], ['5 x x', mx('5x^2')], ['5 x x', mx('5x^2')]], 'Three groups, each 5 times x times x')); },
      html: mx('(5x^2)^3 = {}x^{}'),
      ans: [125, 6],
      wrong(v) {
        const c = v[0], n = v[1];
        if (c === 5) return 'That raises only the letter. Every group has a yellow 5 as well, and the three 5s are multiplied together.';
        if (c === 15) return '15 is 5 × 3, or 5 + 5 + 5. The three yellow 5s are multiplied together, not added.';
        if (c === 25) return '25 is two 5s multiplied. Count the yellow tiles: how many 5s are there?';
        if (c === 125) return 'The number is right. The blue tiles have not changed since part 1.';
        if (n === 6) return 'The index is right. Now the number: three yellow 5s, all multiplied together.';
        return 'Count each kind of tile. The yellow 5s are multiplied together. The blue tiles give the index.';
      },
      win: () => mx('(5x^2)^3 = 125x^6') + '. The 5 is raised to the power 3: ' + mx('5 × 5 × 5 = 125') + '. The index 2 is multiplied by 3.',
      after(stage) { put(stage, strip([['5 5 5', mx('5 × 5 × 5 = 125')], ['x x x x x x', mx('x^6')]], 'Three 5s together, then 6 factors of x')); }
    })
  },
  build: blanksCard({
    stage(stage) { put(stage, strip([['x x', mx('x^2')], ['x x', mx('x^2')], ['x x', mx('x^2')]], 'Three groups, each x times x')); },
    html: mx('(x^2)^3 = x^{}'),
    ans: [6],
    wrong(v) {
      const n = v[0];
      if (n === 5) return '5 is 2 + 3. Adding is for two powers multiplied, like ' + mx('x^2 × x^3') + '. Here there are three groups of two tiles. Count them.';
      if (n === 8) return '8 is ' + mx('2^3') + '. The index counts blue tiles: three groups with two in each.';
      if (n === 9) return '9 is ' + mx('3^2') + '. The index counts blue tiles: three groups with two in each.';
      return 'The index counts the factors of ' + mx('x') + '. Count the blue tiles in all three groups.';
    },
    win: () => mx('(x^2)^3 = x^6') + '. Three groups of two factors is ' + mx('3 × 2 = 6') + ' factors. A power of a power multiplies the indices.',
    recap: () => mx('(x^2)^3 = x^6') + ': three groups of two factors of ' + mx('x') + '.'
  })
},

/* 7 */ {
  bridge: true,
  prompt: 'A power outside brackets applies to <b>every factor inside</b>: ' + mx('(2x)^3 = 2^3 × x^3 = 8x^3') + '.',
  sub: 'The number is raised to the power, so three 2s are multiplied. A letter that already has an index has it multiplied: ' + mx('(5x^2)^3 = 125x^6') + '.',
  show(stage) { stage.append(h(S_2X())); }
},

/* 8 */ {
  prompt: 'Simplify ' + mx('5x^4 × x') + '.',
  sub: 'No tiles this time. Picture them if it helps.',
  why: () => whyBox(strip([['5 x x x x', mx('5x^4')], ['x', mx('x = x^1')]], '5 and 4 factors of x, times 1 factor of x'), 0, [
    mx('x') + ' on its own is one factor of ' + mx('x') + ', so its index is 1: ' + mx('x = x^1') + '. Then ' + mx('4 + 1 = 5') + '. Its coefficient is 1 as well, and ' + mx('5 × 1 = 5') + '.',
    'Check with ' + mx('x = 2') + ': ' + mx('5x^4') + ' is ' + mx('5 × 16 = 80') + ', and ' + mx('80 × 2 = 160') + '. ' + mx('5x^5') + ' is ' + mx('5 × 32 = 160') + ' too.']),
  build: blanksCard({
    stage(stage) { put(stage, '<div class="xl-big">' + mx('5x^4 × x') + '</div>'); },
    html: mx('5x^4 × x = {}x^{}'),
    ans: [5, 5],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 5 && n === 4) return 'The index has not changed, but one more ' + mx('x') + ' was multiplied on. ' + mx('x') + ' on its own is one factor of ' + mx('x') + '. What index does that give it?';
      if (c === 6) return 'The ' + mx('x') + ' has no number in front, which means 1 lot of ' + mx('x') + '. Coefficients are multiplied, not added.';
      if (c === 0) return 'A term with no number in front has the coefficient 1, not 0. ' + mx('x') + ' means ' + mx('1x') + '.';
      if (c === 5) return 'The number is right. ' + mx('5x^4') + ' has four factors of ' + mx('x') + ', and one more is multiplied on.';
      if (n === 5) return 'The index is right. The ' + mx('x') + ' has no number in front, which means 1 lot of ' + mx('x') + '. What is 5 × 1?';
      return mx('x') + ' on its own means ' + mx('1x^1') + ': one lot of one factor of ' + mx('x') + '. Multiply the coefficients, then add the indices.';
    },
    win: () => mx('5x^4 × x = 5x^5') + '. A letter on its own has a hidden index 1, so ' + mx('x = x^1') + ' and the indices add: ' + mx('4 + 1 = 5') + '.',
    after(stage) { put(stage, strip([['5 x x x x', mx('5x^4')], ['x', mx('x = x^1')]], '5 and 4 factors of x, times 1 factor of x')); }
  })
},

/* 9 */ {
  prompt: 'Simplify ' + mx('2x^2y × 3xy^3') + '.',
  sub: 'Each purple tile is one factor of ' + mx('y') + '. ' + mx('x') + ' and ' + mx('y') + ' can be different numbers.',
  why: () => whyBox(S_XY_DONE(), 0, [
    'Coefficients: ' + mx('2 × 3 = 6') + '. Factors of ' + mx('x') + ': ' + mx('2 + 1 = 3') + '. Factors of ' + mx('y') + ': ' + mx('1 + 3 = 4') + '. So the answer is ' + mx('6x^3y^4') + '.',
    mx('x') + ' and ' + mx('y') + ' can be different numbers, so blue and purple tiles are counted separately. Their indices are never added to each other.']),
  build: blanksCard({
    stage(stage) { put(stage, S_XY()); },
    html: mx('2x^2y × 3xy^3 = {}x^{}y^{}'),
    ans: [6, 3, 4],
    wrong(v) {
      const c = v[0], a = v[1], b = v[2];
      if (c === 5) return '5 is 2 + 3. The index law is only for indices. The 2 and the 3 are coefficients, and this is a multiplication.';
      if (c !== 6) return 'Start with the yellow tiles. The coefficients 2 and 3 are multiplied.';
      if (a === 2 && b === 3) return 'A letter with no index shown still counts as one factor. Count all the blue tiles, then all the purple tiles.';
      if (a === 4 && b === 3) return 'Your two counts are the wrong way round. Blue tiles are factors of ' + mx('x') + ' and purple tiles are factors of ' + mx('y') + '.';
      if (a === 7 || b === 7) return mx('x') + ' and ' + mx('y') + ' are different letters, so their tiles can’t be pooled. Count the blue tiles and the purple tiles separately.';
      if (a === 3) return 'The number and the index of ' + mx('x') + ' are right. Now count the purple tiles in both groups.';
      if (b === 4) return 'The number and the index of ' + mx('y') + ' are right. Now count the blue tiles in both groups. The second group has one too.';
      return 'The number is right. Count the blue tiles in both groups for ' + mx('x') + ', then the purple tiles for ' + mx('y') + '.';
    },
    win: () => mx('2x^2y × 3xy^3 = 6x^3y^4') + '. Coefficients: ' + mx('2 × 3') + '. Index of ' + mx('x') + ': ' + mx('2 + 1') + '. Index of ' + mx('y') + ': ' + mx('1 + 3') + '. Each letter is handled on its own.',
    after(stage) { put(stage, S_XY_DONE()); }
  })
},

/* 10 */ {
  bridge: true,
  prompt: 'Each letter keeps <b>its own index</b>, and a letter with no index shown has the <b>index 1</b>: ' + mx('x = x^1') + '.',
  sub: 'In ' + mx('2x^2y × 3xy^3') + ' the blue tiles are counted with blue and the purple with purple: ' + mx('6x^3y^4') + '.',
  show(stage) { stage.append(h(S_XY_DONE())); }
},

/* 11 */ {
  prompt: 'Simplify ' + mx('(2xy)^3 ÷ xy^4') + ' in two steps. First, write the top without brackets.',
  why: () => whyBox(strip([['2 x y', mx('2xy')], ['2 x y', mx('2xy')], ['2 x y', mx('2xy')]], 'Three groups, each 2 times x times y'), 0, [
    'Three lots of ' + mx('2xy') + ' multiplied have three 2s, three factors of ' + mx('x') + ' and three factors of ' + mx('y') + '.',
    mx('2 × 2 × 2 = 8') + ', so ' + mx('(2xy)^3 = 8x^3y^3') + '. The power applies to every factor in the brackets.']),
  then: {
    prompt: 'Now divide. Write the index of each letter. An index can be negative.',
    why: () => whyBox(fracT('8 !x x x !y !y !y', '!x !y !y !y y', '8, 3 factors of x and 3 factors of y, over 1 factor of x and 4 factors of y, with pairs cancelled'), 0, [
      'One pair of blue tiles cancels, leaving ' + mx('3 − 1 = 2') + ' on top. Three pairs of purple tiles cancel, leaving one underneath: ' + mx('3 − 4 = -1') + '.',
      'So the answer is ' + mx('8x^2y^-1') + '. A negative index means the factor is left underneath: ' + fx('8x^2', 'y') + '.']),
    build: blanksCard({
      stage(stage) { put(stage, '<div class="xl-big">' + fx('8x^3y^3', 'xy^4') + '</div>'); },
      html: M(fr(mi('8x^3y^3'), mi('xy^4')) + ' = ' + mi('8x^{}y^{}')),
      ans: [2, -1],
      wrong(v) {
        const a = v[0], b = v[1];
        if (a === 4 && b === 7) return 'Those are the indices added. Dividing cancels factors, so subtract: top index minus bottom index, one letter at a time.';
        if (a === 3) return 'The ' + mx('x') + ' underneath has a hidden index 1, and it cancels one of the three on top.';
        if (b === 1) return 'For ' + mx('y') + ' there are 3 factors on top and 4 underneath. It is top minus bottom, so the answer is less than 0.';
        if (a === 2 && b === 0) return 'The index of ' + mx('x') + ' is right. The ' + mx('y') + ' factors don’t cancel exactly: there are 3 on top and 4 underneath.';
        if (a === 2) return 'The index of ' + mx('x') + ' is right. For ' + mx('y') + ': 3 factors on top and 4 underneath. Top index minus bottom index.';
        if (b === -1) return 'The index of ' + mx('y') + ' is right. For ' + mx('x') + ': 3 factors on top, and the ' + mx('x') + ' underneath is ' + mx('x^1') + '.';
        return 'Take one letter at a time: top index minus bottom index. The ' + mx('x') + ' underneath has the hidden index 1.';
      },
      win: () => mx('8x^2y^-1') + '. For ' + mx('x') + ': ' + mx('3 − 1 = 2') + '. For ' + mx('y') + ': ' + mx('3 − 4 = -1') + '. One ' + mx('y') + ' is left underneath, so this is also ' + fx('8x^2', 'y') + '.',
      after(stage) { put(stage, '<div class="xl-big">' + M(fr(mi('8x^3y^3'), mi('xy^4')) + ' = ' + mi('8x^2y^-1') + ' = ' + fr(mi('8x^2'), mi('y'))) + '</div>'); }
    })
  },
  build: blanksCard({
    stage(stage) { put(stage, '<div class="xl-big">' + fx('(2xy)^3', 'xy^4') + '</div>'); },
    html: mx('(2xy)^3 = {}x^{}y^{}'),
    ans: [8, 3, 3],
    wrong(v) {
      const c = v[0], a = v[1], b = v[2];
      if (c === 2) return 'The 2 is inside the brackets, so the power applies to it too. Write out ' + mx('2xy × 2xy × 2xy') + ' and look at the numbers.';
      if (c === 6) return '6 is 2 × 3. The power 3 means three 2s multiplied together, not 2 lots of 3.';
      if (c !== 8) return 'Write it out: ' + mx('2xy × 2xy × 2xy') + '. Multiply the three 2s first.';
      if (a === 1 || b === 1) return 'The number is right. The power applies to every factor inside the brackets, so each letter is multiplied three times.';
      if (a === 3) return 'The number and the index of ' + mx('x') + ' are right. ' + mx('y') + ' is inside the same brackets, so it is treated the same way.';
      if (b === 3) return 'The number and the index of ' + mx('y') + ' are right. ' + mx('x') + ' is inside the same brackets, so it is treated the same way.';
      return 'The number is right. In ' + mx('2xy × 2xy × 2xy') + ', count the factors of ' + mx('x') + ' and the factors of ' + mx('y') + '.';
    },
    win: () => mx('(2xy)^3 = 8x^3y^3') + '. Every factor in the brackets is raised to the power 3, and ' + mx('2 × 2 × 2 = 8') + '.',
    recap: () => 'The top is ' + mx('(2xy)^3 = 8x^3y^3') + '.'
  })
},

/* 12 */ {
  prompt: 'Check ' + mx('3x^2 × 4x^3 = 12x^5') + ' by putting ' + mx('x = 2') + ' into both sides.',
  sub: 'Work out the power first, then multiply by the number in front.',
  why: () => whyBox(strip([['3 x:2 x:2', mx('3 × 4 = 12')], ['4 x:2 x:2 x:2', mx('4 × 8 = 32')]], '3 times 2 times 2, times 4 times 2 times 2 times 2'), 0, [
    'Left side: ' + mx('12 × 32 = 384') + '. Right side: ' + mx('12x^5') + ' is ' + mx('12 × 32 = 384') + ', because ' + mx('2^5 = 32') + '. They match.',
    'Kai’s ' + mx('7x^5') + ' gives ' + mx('7 × 32 = 224') + ' and Mia’s ' + mx('12x^6') + ' gives ' + mx('12 × 64 = 768') + '. Putting a number in catches both mistakes.']),
  build: blanksCard({
    html: '<span class="xl-ln">' + mx('3x^2 × 4x^3 = {} × {} = {}') + '</span><span class="xl-ln">' + mx('12x^5 = {}') + '</span>',
    ans: [12, 32, 384, 384],
    wrong(v) {
      const p = v[0], q = v[1], r = v[2], s = v[3];
      if (p === 36) return '36 is ' + mx('(3 × 2)^2') + '. In ' + mx('3x^2') + ' only the ' + mx('x') + ' is squared. Work out ' + mx('2^2') + ' first, then multiply by 3.';
      if (p !== 12) return 'Look at the first box. ' + mx('3x^2') + ' means ' + mx('3 × x × x') + ', and ' + mx('x') + ' is 2.';
      if (q === 512) return '512 is ' + mx('(4 × 2)^3') + '. In ' + mx('4x^3') + ' only the ' + mx('x') + ' is cubed. Work out ' + mx('2^3') + ' first, then multiply by 4.';
      if (q === 24) return '24 is 4 × 2 × 3. ' + mx('x^3') + ' means ' + mx('2 × 2 × 2') + ', not 2 × 3.';
      if (q !== 32) return 'The first box is right. For the second, ' + mx('4x^3') + ' means ' + mx('4 × x × x × x') + ', and ' + mx('x') + ' is 2.';
      if (r !== 384) return 'The first two boxes are right. The third box is those two numbers multiplied together.';
      if (s === 120) return '120 is 12 × 2 × 5. ' + mx('2^5') + ' means five 2s multiplied together, not 2 × 5.';
      if (s === 32) return '32 is ' + mx('2^5') + '. It still has to be multiplied by 12.';
      return 'The top line is right. For the last box, ' + mx('12x^5') + ' means 12 × ' + mx('2^5') + ', and ' + mx('2^5') + ' is five 2s multiplied together.';
    },
    win: () => 'Both sides are 384, so the answer passes the check. ' + mx('7x^5') + ' would give 224 and ' + mx('12x^6') + ' would give 768, so a check like this catches both mistakes.'
  })
},

/* 13 */ {
  prompt: 'Write ' + mx('x^3 ÷ x^5') + ' as one power of ' + mx('x') + '.',
  sub: 'This time there are more factors underneath than on top.',
  why: () => whyBox(F_NEG(true), 0, [
    'Top index minus bottom index: ' + mx('3 − 5 = -2') + ', so ' + mx('x^3 ÷ x^5 = x^-2') + '.',
    'It is not ' + mx('x^2') + '. Check with ' + mx('x = 2') + ': ' + mx('8 ÷ 32') + ' is a quarter, but ' + mx('2^2') + ' is 4.']),
  then: {
    prompt: 'Three pairs cancel. Each pair makes 1. Write what is left as a fraction with a positive index.',
    why: () => whyBox(F_NEG(true), 0, [
      'Each cancelled pair is ' + mx('x ÷ x = 1') + ', so the top is 1, not 0. Two factors of ' + mx('x') + ' are left underneath: ' + fx('1', 'x^2') + '.',
      'So ' + mx('x^-2') + ' and ' + fx('1', 'x^2') + ' are the same thing. With ' + mx('x = 2') + ' both are a quarter. A negative index does not make a negative number.']),
    build: blanksCard({
      html: M(mi('x^-2') + ' = ' + fr('{}', mi('x^{}'))),
      ans: [1, 2],
      wrong(v) {
        const t = v[0], n = v[1];
        if (t === 0) return 'A cancelled pair is ' + mx('x ÷ x') + ', which is 1, not 0. So what number is left on top when every tile there has cancelled?';
        if (t < 0) return 'A negative index does not make the number negative. Each cancelled pair on top leaves a 1.';
        if (n < 0) return 'Write it with a positive index. Putting the factors underneath the line already does the job of the minus sign.';
        if (t !== 1) return 'Every tile on top has cancelled, and each cancelled pair is ' + mx('x ÷ x = 1') + '. What is 1 × 1 × 1?';
        return 'The top is right. Count the blue tiles left underneath that are not crossed out.';
      },
      win: () => mx('x^-2') + ' is the same as ' + fx('1', 'x^2') + '. A negative index means the factors are underneath. It does not make the number negative.'
    })
  },
  build: blanksCard({
    stage(stage) { put(stage, F_NEG(false)); },
    html: M(fr(mi('x^3'), mi('x^5')) + ' = ' + mi('x^{}')),
    ans: [-2],
    wrong(v) {
      const n = v[0];
      if (n === 2) return '2 is 5 − 3, which is the wrong way round. It is top index minus bottom index, and the bottom has more.';
      if (n === 8) return '8 is 3 + 5. Adding is for multiplying. Dividing cancels tiles, so the indices are subtracted.';
      if (n === 15) return '15 is 3 × 5. Dividing cancels tiles in pairs, so the indices are subtracted.';
      if (n === -8 || n === -15) return 'A negative index is the right idea. But dividing subtracts the indices: top index minus bottom index.';
      return 'Dividing subtracts the indices: top index minus bottom index. The answer can be less than 0.';
    },
    win: () => mx('x^3 ÷ x^5 = x^-2') + '. Top index minus bottom index: ' + mx('3 − 5 = -2') + '. The index is negative because more factors are underneath.',
    after(stage) { put(stage, F_NEG(true)); },
    recap: () => mx('x^3 ÷ x^5 = x^-2') + ', because ' + mx('3 − 5 = -2') + '.'
  })
},

/* 14 */ {
  prompt: 'Three students simplify ' + mx('(3x^2)^2') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(strip([['3 x x', mx('3x^2')], ['3 x x', mx('3x^2')]], 'Two groups, each 3 times x times x'), 0, [
    mx('(3x^2)^2 = 3x^2 × 3x^2') + '. Coefficients: ' + mx('3 × 3 = 9') + '. Indices: ' + mx('2 + 2 = 4') + '. So it is ' + mx('9x^4') + '.',
    'Check with ' + mx('x = 2') + ': ' + mx('(3 × 4)^2 = 144') + ', and ' + mx('9x^4') + ' is ' + mx('9 × 16 = 144') + '. Lena’s gives 48 and Priya’s gives 96.']),
  build: claimsCard([
    { who: 'Lena', say: '“I got ' + mx('3x^4') + '. The power multiplies the index: 2 × 2 = 4.”', agree: false,
      hint: 'Write it as ' + mx('3x^2 × 3x^2') + '. How many 3s are multiplied?',
      why: 'She raised only the letter. The 3 is inside the brackets too: ' + mx('3 × 3 = 9') + '.' },
    { who: 'Omar', say: '“I got ' + mx('9x^4') + '. It is ' + mx('3x^2 × 3x^2') + ', so 3 × 3 and ' + mx('x^2 × x^2') + '.”', agree: true,
      hint: 'Write it as two brackets multiplied and check each part of what he says.',
      why: 'Right. ' + mx('3 × 3 = 9') + ' and ' + mx('2 + 2 = 4') + '.' },
    { who: 'Priya', say: '“I got ' + mx('6x^4') + ', because 3 × 2 = 6 and 2 × 2 = 4.”', agree: false,
      hint: 'Test ' + mx('x = 1') + ': ' + mx('(3 × 1)^2') + ' is 3 × 3. Does her answer give that?',
      why: 'She multiplied the 3 by the index. Squaring 3 means ' + mx('3 × 3') + ', not 3 × 2.' }
  ], () => 'Omar has it. Lena left the 3 out of the power. Priya treated the 3 like an index. The coefficient is a number in the brackets, so it is squared: ' + mx('3^2 = 9') + '.')
},

/* 15 */ {
  prompt: 'Three students explain why ' + mx('3x^2 × 4x^3 = 12x^5') + '. Whose explanation shows why it works?',
  why: () => whyBox(S_MULT_DONE(), 0, [
    mx('3x^2 × 4x^3') + ' is a string of factors: ' + mx('3 × x × x × 4 × x × x × x') + '. The numbers multiply to 12, and ' + mx('x') + ' appears ' + mx('2 + 3 = 5') + ' times.',
    'An index counts factors of a letter. A coefficient is just a number. That is why the two are never treated the same way.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      '<b>Ava:</b> “You multiply the numbers and add the indices. That is the rule.”',
      '<b>Ben:</b> “It is ' + mx('3 × x × x × 4 × x × x × x') + '. The numbers make 12 and there are 5 factors of ' + mx('x') + '.”',
      '<b>Cam:</b> “The big numbers get multiplied and the small ones get added, so 12 and 5.”'
    ], ctx);
    $('.choices', ctl).classList.add('xl-one');
    const why = [
      'Ava states the rule, but a rule is not a reason. Which explanation says what the index is counting?', '',
      'Cam gets 12 and 5, but size has nothing to do with it. Which explanation says what each number is doing?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ben’s. Written out, the coefficients are numbers being multiplied, and the index counts the factors of ' + mx('x') + '. That is why 3 and 4 make 12 while 2 and 3 make 5.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
}
];

const SECTIONS = [[0, 'Multiplying terms'], [3, 'Dividing'], [4, 'Powers of brackets'], [7, 'Hidden indices and two letters'], [10, 'Putting it together'], [13, 'Check the working'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Coefficients are numbers. Indices count factors.';
  subEl.hidden = false; subEl.textContent = 'Handle them separately. Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + trow('3 4') + '</span><span>Coefficients are ordinary numbers, so multiply or divide them: ' + mx('3x^2 × 4x^3 = 12x^5') + ', not ' + mx('7x^5') + '.</span></li>' +
    '<li><span class="art">' + trow('x x') + '</span><span>For the same letter, add the indices to multiply and subtract them to divide: ' + mx('12a^5 ÷ 3a^2 = 4a^3') + '.</span></li>' +
    '<li><span class="art">' + trow('2 x') + '</span><span>A power outside brackets applies to every factor inside: ' + mx('(2x)^3 = 8x^3') + ', not ' + mx('2x^3') + ' or ' + mx('6x^3') + '.</span></li>' +
    '<li><span class="art">' + trow('x y') + '</span><span>Each letter keeps its own index, and ' + mx('x') + ' means ' + mx('x^1') + '. More factors underneath gives a negative index: ' + mx('x^3 ÷ x^5 = x^-2') + '.</span></li></ul>'));
}
