/* Multiplying and dividing powers (Year 8, AC9M8N02) */
const TERMS = ['power', 'base', 'index'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// "2^3 × 2^4 = 2^(3 + 4)" -> maths markup. ^3, ^(3 + 4) and ^{} (an answer box) become raised indices; "-" becomes a minus sign.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="mp-bx">{}</sup>')
    .replace(/\^(\d+)/g, '<sup>$1</sup>') + '</span>';
}

/* ---------- answer components ---------- */
function makeChoices(host, items, ctx) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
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
    set: i => btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)),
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
  const row = h('<div class="answer mp-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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

// One choice per row. rows: [{ lab, ans: index of the right option, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="mp-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="mp-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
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
      return rows[wrong[0]].why[pick[wrong[0]]] + (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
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
const ftile = (b, off) => '<span class="mp-t' + (off ? ' off' : '') + '">' + b + '</span>';
const tiles = (b, n, off) => { let t = ''; for (let i = 0; i < n; i++) t += ftile(b, i < (off || 0)); return t; };
// One group: { b: base, n: tiles, lab: HTML under the brace, dots: true draws a strip too long to show in full }
function grpHTML(g) {
  const row = g.dots ? tiles(g.b, 3) + '<span class="mp-dots">…</span>' + ftile(g.b) : tiles(g.b, g.n);
  return '<span class="mp-g"><span class="mp-row">' + row + '</span><span class="mp-br"></span><span class="mp-lab">' + (g.lab || '') + '</span></span>';
}
const opHTML = t => '<span class="mp-op">' + t + '</span>';
// A still strip: groups with a × between them. joined: the groups sit end to end as one strip, each still over its own brace.
const stripPic = (groups, joined) => '<div class="mp-strip' + (joined ? ' mp-join' : '') + '">' + groups.map((g, i) => (i && !joined ? opHTML('×') : '') + grpHTML(g)).join('') + '</div>';
// A still division: top tiles over bottom tiles, with the first `cut` pairs cancelled.
const fracHTML = (b, top, bot, cut) => '<span class="mp-frac"><span class="mp-row">' + tiles(b, top, cut) + '</span><span class="mp-bar"></span><span class="mp-row">' + tiles(b, bot, cut) + '</span></span>';
const fracPic = (b, top, bot, cut, before) => '<div class="mp-strip">' + (before ? '<span class="mp-divl">' + before + '</span>' : '') + fracHTML(b, top, bot, cut) + '</div>';

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="mp-wy"><div class="mp-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="mp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';

// A card that asks for one index: a ^ b (op) a ^ c = a ^ [ ]. o: { expr, ans, pic, fb(n, attempt), win }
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

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'A sheet of paper folded 3 times has ' + mx('2^3') + ' layers. Two more folds multiply that by ' + mx('2^2') + '. How many 2s are multiplied altogether?',
  sub: 'Each fold doubles the layers, which is why paper gets too thick to fold after only a few folds.',
  why: () => whyBox(stripPic([{ b: 2, n: 3, lab: mx('2^3') }, { b: 2, n: 2, lab: mx('2^2') }]), 0, [
    mx('2^3') + ' means three 2s multiplied, one for each fold: ' + mx('2 × 2 × 2 = 8') + ' layers. ' + mx('2^2') + ' is two more 2s: ' + mx('2 × 2 = 4') + '.',
    'Three tiles and two more tiles make ' + mx('3 + 2 = 5') + ' twos multiplied.']),
  then: {
    prompt: 'Multiplying joins the two strips into one. Write ' + mx('2^3 × 2^2') + ' as one power of 2.',
    sub: 'The base stays 2. Type the index in the box.',
    reset: false,
    why: () => whyBox(stripPic([{ b: 2, n: 5, lab: mx('2^5') }]), 0, [
      '3 twos joined to 2 twos make ' + mx('3 + 2 = 5') + ' twos, so ' + mx('2^3 × 2^2 = 2^5') + '.',
      'Check: ' + mx('8 × 4 = 32') + ' and ' + mx('2^5 = 32') + '. ' + mx('2^6') + ' is 64, one fold too many.']),
    build(stage, ctl, ctx, p1) {
      p1.join();
      const bl = makeBlanks(ctl, mx('2^3 × 2^2 = 2^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 5) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 6) return '6 is 3 × 2. Look at the joined strip: are there six 2s on it? The index counts the tiles.';
          if (n === 32) return '32 is the value: the number of layers. The box is for the index, which counts the 2s on the strip.';
          return 'The index counts the 2s on the joined strip. Count the tiles.';
        },
        win: () => mx('2^3 × 2^2 = 2^5') + '. Three 2s joined to two 2s make five 2s. Five folds give ' + mx('2^5 = 32') + ' layers.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([5]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const strip = h('<div class="mp-hold">' + stripPic([{ b: 2, n: 3, lab: '3 folds: ' + mx('2^3') }, { b: 2, n: 2, lab: '2 more: ' + mx('2^2') }]) + '</div>');
    stage.append(strip);
    const ans = makeAnswer(ctl, 'Number of 2s multiplied', ctx);
    const joined = lab => { strip.innerHTML = stripPic([{ b: 2, n: 5, lab }]); };
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 6) return '6 is 3 × 2. Each tile is one 2. Count the tiles in the first group, then keep counting through the second.';
        if (v === 32) return '32 is the number of layers. The question is how many 2s are multiplied to make it. Count the tiles.';
        if (v === 3) return 'That is the first group only. The second group’s 2s are multiplied in as well.';
        if (v === 2) return 'There are more than two 2s. Count every tile that shows a 2, in both groups.';
        if (v === 10) return '10 is 2 + 2 + 2 + 2 + 2. The question asks how many 2s there are, not what they add to.';
        return attempt < 2 ? 'Each tile is one 2. Count the tiles in both groups.'
                           : 'The × between the groups means they are multiplied too, so every tile counts.';
      },
      win: () => 'Five. Three 2s for the first three folds, then two more 2s.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(5); },
      recap: () => mx('2^3 × 2^2') + ' has five 2s multiplied.',
      // Part 2: the two groups join into one strip; settle() writes its power underneath once it is answered.
      join() { joined('5 twos'); },
      settle() { joined('5 twos: ' + mx('2^5')); }
    };
  }
},

/* 2 */ {
  prompt: 'Write ' + mx('3^2 × 3^3') + ' as one power of 3.',
  sub: 'The two strips are already joined. Type the index.',
  why: () => whyBox(stripPic([{ b: 3, n: 2, lab: mx('3^2') }, { b: 3, n: 3, lab: mx('3^3') }], true), 0, [
    'Two 3s joined to three 3s make ' + mx('2 + 3 = 5') + ' threes, so ' + mx('3^2 × 3^3 = 3^5') + '.',
    'Check: ' + mx('9 × 27 = 243') + ', and ' + mx('3^5 = 243') + '. ' + mx('3^6') + ' is 729, three times too big.']),
  build: indexCard({
    expr: '3^2 × 3^3 = 3^{}', ans: 5,
    pic: stripPic([{ b: 3, n: 2, lab: mx('3^2') }, { b: 3, n: 3, lab: mx('3^3') }], true),
    fb(n, attempt) {
      if (n === 6) return '6 is 2 × 3. Look at the joined strip: are there six 3s on it? Count the tiles.';
      if (n === 243) return '243 is the value. The box is for the index, which counts the 3s on the strip.';
      if (n === 2 || n === 3) return 'That is one group only. The index of the answer counts every 3 on the joined strip.';
      if (n === 9) return '9 is 3 × 3, the bases multiplied. The base stays 3; the box counts the tiles on the joined strip.';
      return attempt < 2 ? 'The index counts the 3s on the joined strip. Count the tiles.'
                         : 'Count the 3s over the first brace, then keep counting through the second.';
    },
    win: () => mx('3^2 × 3^3 = 3^5') + '. Two 3s joined to three 3s make five 3s. The base stays 3.'
  })
},

/* 3 */ {
  prompt: 'Write ' + mx('6^3 × 6^4') + ' as one power of 6.',
  sub: 'Picture the two strips joined.',
  why: () => whyBox(stripPic([{ b: 6, n: 3, lab: mx('6^3') }, { b: 6, n: 4, lab: mx('6^4') }], true), 0, [
    'Three 6s, then four more: ' + mx('3 + 4 = 7') + ' sixes multiplied, so ' + mx('6^3 × 6^4 = 6^7') + '.',
    mx('6^12') + ' would need twelve 6s. Joining two strips adds the counts; it does not multiply them.']),
  build: indexCard({
    expr: '6^3 × 6^4 = 6^{}', ans: 7,
    pic: stripPic([{ b: 6, n: 3, lab: mx('6^3') }, { b: 6, n: 4, lab: mx('6^4') }]),
    fb(n, attempt) {
      if (n === 12) return '12 is 3 × 4. Count the factors: three 6s, and then four more. Is that twelve 6s?';
      if (n === 1) return '1 is 4 − 3. Nothing is taken away here: the two strips are joined.';
      if (n === 3 || n === 4) return 'That is one strip only. Multiplying joins the other strip onto it.';
      if (n === 36) return '36 is 6 × 6, the bases multiplied. Every tile still shows 6; the box counts the tiles.';
      return attempt < 2 ? 'The index counts the 6s once the strips are joined: three, and then four more.'
                         : 'Count the tiles in the first strip, then keep counting through the second.';
    },
    win: () => mx('6^3 × 6^4 = 6^7') + '. Three 6s and four more make seven 6s, not twelve.'
  })
},

/* 4 */ {
  prompt: 'Write ' + mx('9^4 × 9') + ' as one power of 9.',
  why: () => whyBox(stripPic([{ b: 9, n: 4, lab: mx('9^4') }, { b: 9, n: 1, lab: mx('9^1') }], true), 0, [
    'A 9 on its own is one factor of 9, so it is ' + mx('9^1') + '.',
    'Four 9s and one more make ' + mx('4 + 1 = 5') + ' nines: ' + mx('9^4 × 9 = 9^5') + '.']),
  build: indexCard({
    expr: '9^4 × 9 = 9^{}', ans: 5,
    pic: stripPic([{ b: 9, n: 4, lab: mx('9^4') }, { b: 9, n: 1, lab: '9' }]),
    fb(n, attempt) {
      if (n === 4) return 'The 9 on its own is one more factor of 9. It has an index too, even though it is not written. Count its tile.';
      if (n === 36) return '36 is 4 × 9. The second 9 is a factor, not an index. The box counts the tiles that show 9.';
      if (n === 13) return '13 is 4 + 9. The second 9 is a factor, not an index. It adds one tile to the strip.';
      if (n === 8) return 'The 9 on its own is one tile. It does not double the strip.';
      return attempt < 2 ? 'Count the tiles: the four 9s in the first strip, and the 9 on its own.'
                         : 'A number on its own is one factor: 9 is the same as 9 with an index of 1.';
    },
    win: () => mx('9^4 × 9 = 9^5') + '. A 9 on its own is ' + mx('9^1') + ', one more factor.'
  })
},

/* 5 */ {
  bridge: true,
  prompt: 'To multiply powers of the same base, <b>add the indices</b>.',
  sub: 'The <b>index</b> (also called the exponent) counts the factors, and multiplying joins the two strips: ' + mx('6^3 × 6^4 = 6^(3 + 4) = 6^7') + '. The <b>base</b> stays 6.',
  show(stage) { stage.append(h(stripPic([{ b: 6, n: 3, lab: mx('6^3') }, { b: 6, n: 4, lab: mx('6^4') }])), h(stripPic([{ b: 6, n: 7, lab: mx('6^(3 + 4) = 6^7') }]))); }
},

/* 6 */ {
  prompt: 'This shows ' + mx('2^7 ÷ 2^3') + ', with the 2s you divide by under the line. Cancel every pair you can. How many 2s are left on top?',
  sub: 'A 2 on top divided by a 2 underneath is 1, so the pair cancels. Tap a 2 that has a partner.',
  why: () => whyBox(fracPic(2, 7, 3, 3), 0, [
    'The line means divide. ' + mx('2 ÷ 2 = 1') + ', and multiplying by 1 changes nothing, so a 2 on top cancels with a 2 underneath.',
    'There are three 2s underneath, so three pairs cancel. ' + mx('7 − 3 = 4') + ' twos are left on top.']),
  then: {
    prompt: 'Write ' + mx('2^7 ÷ 2^3') + ' as one power of 2.',
    reset: false,
    why: () => whyBox(fracPic(2, 7, 3, 3), 0, [
      'Dividing by ' + mx('2^3') + ' cancels 3 of the seven 2s. ' + mx('7 − 3 = 4') + ' are left, so ' + mx('2^7 ÷ 2^3 = 2^4') + '.',
      'Check: ' + mx('2^7 = 128') + ' and ' + mx('2^3 = 8') + '. ' + mx('128 ÷ 8 = 16') + ', and ' + mx('2^4 = 16') + '.']),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('2^7 ÷ 2^3 = 2^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 4) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 10) return '10 is 7 + 3. Adding is for multiplying, when strips join. Dividing cancelled some 2s, so count the ones that are not crossed out.';
          if (n === 21) return '21 is 7 × 3. Dividing cancelled some of the 2s. Count the ones that are not crossed out.';
          if (n === 3) return '3 is how many 2s were cancelled. The answer is what is left on top.';
          if (n === 16) return '16 is the value of what is left. The box is for the index: how many 2s are left on top?';
          if (n === 7) return '7 is the index you started with. Three of those 2s were cancelled.';
          return 'Look at the top row. The index is the number of 2s that are not crossed out.';
        },
        win: () => mx('2^7 ÷ 2^3 = 2^4') + '. Three of the seven 2s cancelled, so ' + mx('7 − 3 = 4') + ' are left. The base stays 2.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([4]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const TOP = 7, BOT = 3, cut = [false, false, false];
    let locked = false;
    const wrap = h('<div class="mp-strip"><span class="mp-divl">' + mx('2^7 ÷ 2^3') + ' =</span><span class="mp-frac"></span></div>');
    const live = h('<div class="live"></div>');
    stage.append(wrap, live);
    const frac = $('.mp-frac', wrap);
    const ans = makeAnswer(ctl, '2s left on top', ctx);
    function draw(focus) {
      const row = top => '<span class="mp-row">' + Array.from({ length: top ? TOP : BOT }, (_, i) => i < BOT
        ? '<button type="button" class="mp-t' + (cut[i] ? ' off' : '') + '" data-i="' + i + '" data-r="' + (top ? 't' : 'b') + '"' + (locked ? ' disabled' : '') + ' aria-label="2 ' + (top ? 'on top' : 'underneath') + ', pair ' + (i + 1) + (cut[i] ? ', cancelled. Tap to put it back.' : '. Tap to cancel the pair.') + '">2</button>'
        : ftile(2)).join('') + '</span>';
      frac.innerHTML = row(true) + '<span class="mp-bar"></span>' + row(false);
      if (focus) { const b = frac.querySelector('[data-r="' + focus[0] + '"][data-i="' + focus[1] + '"]'); if (b) b.focus({ preventScroll: true }); }
    }
    const count = () => cut.filter(Boolean).length;
    const note = () => { live.innerHTML = '<span class="lab">Pairs cancelled</span>' + count(); };
    frac.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked) return;
      const i = +b.getAttribute('data-i');
      cut[i] = !cut[i];
      draw([b.getAttribute('data-r'), i]); note(); ctx.touch(ans.filled());
    });
    draw(); note();
    return {
      check(attempt) {
        const v = ans.value(), k = count();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10) return '10 is 7 + 3. Nothing is joined here. Each 2 under the line cancels one on top, so count the 2s on top that are left.';
        if (k < BOT) return (k === 0 ? 'Nothing is cancelled yet.' : 'There is still a 2 under the line.') + ' A 2 on top and the 2 under it make 2 ÷ 2, which is 1. Tap it to cancel the pair, then count again.';
        if (v === 7) return '7 is every 2 on top. Count only the ones that are not crossed out.';
        if (v === 3) return '3 is how many pairs cancelled. Count the 2s on top that are not crossed out.';
        if (v === 0) return 'Every 2 under the line cancels, but the top row still has 2s that are not crossed out. Count those.';
        return attempt < 2 ? 'Count the 2s on the top row that are not crossed out.'
                           : 'Seven 2s started on top and one cancelled for each 2 underneath. Count the ones still yellow.';
      },
      win: () => 'Four. Each pair is ' + mx('2 ÷ 2 = 1') + ', so cancelling it does not change the value. Three pairs cancel, and every 2 under the line has gone.',
      won() { locked = true; cut.fill(true); draw(); note(); ans.mark('good'); ans.lock(); },
      solve() { cut.fill(true); draw(); note(); ans.set(4); },
      recap: () => 'Three pairs cancel in ' + mx('2^7 ÷ 2^3') + ', leaving four 2s on top.',
      settle() { live.innerHTML = '4 twos left: ' + mx('2^4'); }
    };
  }
},

/* 7 */ {
  prompt: 'Write ' + mx('10^7 ÷ 10^3') + ' as one power of 10.',
  sub: 'Picture the pairs cancelling.',
  why: () => whyBox(fracPic(10, 7, 3, 3), 0, [
    'Three 10s underneath cancel three of the seven 10s on top. ' + mx('7 − 3 = 4') + ' are left: ' + mx('10^4') + '.',
    'Check: ' + mx('10,000,000 ÷ 1000 = 10,000') + ', and ' + mx('10^4') + ' is 10,000.']),
  build: indexCard({
    expr: '10^7 ÷ 10^3 = 10^{}', ans: 4,
    pic: fracPic(10, 7, 3, 0),
    fb(n, attempt) {
      if (n === 10) return '10 is 7 + 3. Adding is for multiplying, when strips join. Here the 10s underneath cancel 10s on top.';
      if (n === 21) return '21 is 7 × 3. The index counts the 10s left on top after the pairs cancel.';
      if (n === 3) return '3 is how many 10s cancel. The answer is how many are left on top.';
      if (n === 7) return '7 is the index you started with. Each 10 under the line cancels one of those.';
      return attempt < 2 ? 'Each 10 under the line cancels one 10 on top. How many 10s on top have no partner?'
                         : 'Seven 10s on top, three underneath. Cancel the pairs in your head and count what is left on top.';
    },
    win: () => mx('10^7 ÷ 10^3 = 10^4') + '. Three of the seven 10s cancel. That is ' + mx('10,000,000 ÷ 1000 = 10,000') + '.'
  })
},

/* 8 */ {
  prompt: 'Write ' + mx('3^5 ÷ 3^4') + ' as one power of 3.',
  why: () => whyBox(fracPic(3, 5, 4, 4), 0, [
    'Four 3s underneath cancel four of the five 3s on top. One 3 is left: ' + mx('3^(5 − 4) = 3^1') + '.',
    'Check: ' + mx('243 ÷ 81 = 3') + ', and ' + mx('3^1') + ' is 3.']),
  build: indexCard({
    expr: '3^5 ÷ 3^4 = 3^{}', ans: 1,
    fb(n, attempt) {
      if (n === 0) return 'Four pairs cancel, but there are five 3s on top. Is every 3 on top cancelled?';
      if (n === 9) return '9 is 5 + 4. Adding is for multiplying, when strips join. Dividing cancels a 3 on top for each 3 underneath.';
      if (n === 20) return '20 is 5 × 4. Dividing cancels a 3 on top for each 3 underneath. Count the 3s that are left.';
      if (n === 3) return '3 is the value of what is left. The box is for the index: how many 3s are left on top?';
      if (n === 4) return '4 is how many 3s cancel. The answer is how many are left on top.';
      return attempt < 2 ? 'Picture five 3s on top and four underneath. After the pairs cancel, how many 3s are left on top?'
                         : 'Each 3 under the line cancels one on top. Five on top, four underneath.';
    },
    win: () => mx('3^5 ÷ 3^4 = 3^1') + '. Four of the five 3s cancel and one 3 is left, so the value is 3.'
  })
},

/* 9 */ {
  prompt: 'Write ' + mx('6^8 ÷ 6^2') + ' as one power of 6.',
  why: () => whyBox(fracPic(6, 8, 2, 2), 0, [
    'Dividing by ' + mx('6^2') + ' cancels 2 of the eight 6s. ' + mx('8 − 2 = 6') + ' are left: ' + mx('6^8 ÷ 6^2 = 6^6') + '.',
    mx('6^4') + ' would mean four 6s cancelled, but only two 6s are under the line. The indices are subtracted, not divided.']),
  build: indexCard({
    expr: '6^8 ÷ 6^2 = 6^{}', ans: 6,
    fb(n, attempt) {
      if (n === 4) return '4 is 8 ÷ 2. The powers are divided, but that does not divide the indices. Two 6s are under the line: how many of the eight 6s on top can they cancel?';
      if (n === 10) return '10 is 8 + 2. Adding is for multiplying, when strips join. Dividing cancels a 6 on top for each 6 underneath.';
      if (n === 16) return '16 is 8 × 2. Dividing cancels a 6 on top for each 6 underneath. Count the 6s that are left.';
      if (n === 2) return '2 is how many 6s cancel. The answer is how many are left on top.';
      return attempt < 2 ? 'Picture eight 6s on top and two underneath. After the pairs cancel, how many 6s are left on top?'
                         : 'Each 6 under the line cancels one on top. Eight on top, two underneath.';
    },
    win: () => mx('6^8 ÷ 6^2 = 6^6') + '. Two of the eight 6s cancel. Subtract the indices: ' + mx('8 − 2 = 6') + ', not ' + mx('8 ÷ 2') + '.'
  })
},

/* 10 */ {
  bridge: true,
  prompt: 'To divide powers of the same base, <b>subtract the indices</b>.',
  sub: 'Each factor underneath cancels one on top: ' + mx('2^7 ÷ 2^3 = 2^(7 − 3) = 2^4') + '. The base stays 2.',
  show(stage) { stage.append(h(fracPic(2, 7, 3, 3, mx('2^7 ÷ 2^3') + ' =')), h('<div class="live">4 twos left: ' + mx('2^(7 − 3) = 2^4') + '</div>')); }
},

/* 11 */ {
  prompt: 'What is ' + mx('2^4 × 5^2') + '?',
  sub: 'Look at each base before you choose.',
  why: () => whyBox(stripPic([{ b: 2, n: 4, lab: mx('2^4 = 16') }, { b: 5, n: 2, lab: mx('5^2 = 25') }]), 0, [
    'The strip has four 2s and two 5s. It is not a strip of 2s only or of 5s only, so adding the indices does not count anything.',
    'Work out the values: ' + mx('16 × 25 = 400') + '. ' + mx('7^6') + ' is 117,649, and ' + mx('10^6') + ' is 1,000,000 with ' + mx('10^8') + ' bigger still, so none of those can be right.']),
  build(stage, ctl, ctx) {
    stage.append(h(stripPic([{ b: 2, n: 4, lab: mx('2^4') }, { b: 5, n: 2, lab: mx('5^2') }])));
    const ch = makeChoices(ctl, [mx('7^6'), mx('10^6'), mx('10^8'), 'Not one power by this law. It is ' + mx('16 × 25 = 400') + '.'], ctx);
    ch.wrap.classList.add('mp-four');
    const why = [
      mx('7^6') + ' adds the bases and adds the indices. Look at the strip: does any tile show a 7?',
      mx('10^6') + ' multiplies the bases and adds the indices. Look at the strip: are there six 10s on it, or 2s and 5s?',
      mx('10^8') + ' multiplies the bases and multiplies the indices. Look at the strip: are there eight 10s on it, or 2s and 5s?'
    ];
    return {
      check() { const s = ch.sel(); if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'The bases are different, so the strips do not join into a strip of one number. Work out the values instead: ' + mx('16 × 25 = 400') + '.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set(3); }
    };
  }
},

/* 12 */ {
  prompt: 'Does adding or subtracting the indices work for each of these?',
  sub: 'It works only when both powers have the same base.',
  why: () => whyBox(stripPic([{ b: 2, n: 4, lab: mx('2^4') }, { b: 5, n: 4, lab: mx('5^4') }]), 0, [
    'Same base: ' + mx('4^3 × 4^5 = 4^8') + ', ' + mx('9^6 ÷ 9^2 = 9^4') + ' and ' + mx('7 × 7^4 = 7^5') + ', because 7 is ' + mx('7^1') + '.',
    'In ' + mx('2^4 × 5^4') + ' the indices match but the bases do not, so the strip is four 2s and four 5s. In ' + mx('3^5 ÷ 2^5') + ' a 3 cannot cancel with a 2.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const yes = (e, w) => ({ lab: mx(e), ans: 0, why: [null, w] }), no = (e, w) => ({ lab: mx(e), ans: 1, why: [w, null] });
    const pk = makePick(ctl, [
      yes('4^3 × 4^5', 'Look at the bases in ' + mx('4^3 × 4^5') + '. Both strips are 4s, so can they join into one strip of 4s?'),
      no('2^4 × 5^4', 'In ' + mx('2^4 × 5^4') + ' the indices match, but look at the bases. Would the joined strip be 2s only, or 5s only?'),
      yes('9^6 ÷ 9^2', 'Look at the bases in ' + mx('9^6 ÷ 9^2') + '. Can a 9 underneath cancel with a 9 on top?'),
      no('3^5 ÷ 2^5', 'In ' + mx('3^5 ÷ 2^5') + ' the indices match, but look at the bases. Can a 3 on top cancel with a 2 underneath?'),
      yes('7 × 7^4', 'In ' + mx('7 × 7^4') + ' the 7 on its own is one factor of 7. Is that the same base as ' + mx('7^4') + '?')
    ], ['Works', 'Does not work'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => mx('4^3 × 4^5 = 4^8') + ', ' + mx('9^6 ÷ 9^2 = 9^4') + ' and ' + mx('7 × 7^4 = 7^5') + '. The other two have different bases, so adding or subtracting the indices does not work.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 13 */ {
  prompt: 'Check the law with values. Work out each line.',
  sub: 'Adding the indices says ' + mx('2^2 × 2^4 = 2^6') + '. If that is right, the two values match.',
  why: () => whyBox(stripPic([{ b: 2, n: 2, lab: mx('2^2 = 4') }, { b: 2, n: 4, lab: mx('2^4 = 16') }], true), 0, [
    mx('2^2 × 2^4 = 4 × 16 = 64') + '.',
    mx('2^6 = 2 × 2 × 2 × 2 × 2 × 2 = 64') + ' as well. Both are the same six 2s multiplied, so the values have to match.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="mp-ln">' + mx('2^2 × 2^4 = 4 × 16 =') + ' {}</span><span class="mp-ln">' + mx('2^6 =') + ' {}</span>', ctx, ['4 times 16', '2 to the power of 6']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLES; }
        if (a === 64 && b === 64) return true;
        if (a !== 64) {
          bl.mark('bad', [0]);
          if (a === 20) return '20 is 4 + 16. The two values are multiplied.';
          if (a === 8) return '8 is 2 × 4, the indices multiplied. The first line already has the values: multiply 4 by 16.';
          return 'Check the first line: 4 × 16. Double 16, then double it again.';
        }
        bl.mark('bad', [1]);
        if (b === 12) return '12 is 2 × 6. ' + mx('2^6') + ' means six 2s multiplied: 2, 4, 8, and keep doubling.';
        if (b === 36) return '36 is ' + mx('6^2') + ', six times six. ' + mx('2^6') + ' has base 2: six 2s multiplied.';
        if (b === 32 || b === 128) return 'Close: that is one doubling out. Start at 2 and double until six 2s have been multiplied.';
        return 'The first line is right. ' + mx('2^6') + ' means six 2s multiplied: 2, 4, 8, and keep doubling.';
      },
      win: () => 'Both are 64. ' + mx('2^2 × 2^4') + ' and ' + mx('2^6') + ' are the same six 2s multiplied, so the law gives the right value.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([64, 64]); }
    };
  }
},

/* 14 */ {
  prompt: 'Simplify ' + mx('5^3 × 5^4 ÷ 5^2') + ' in two steps. First, write ' + mx('5^3 × 5^4') + ' as one power of 5.',
  why: () => whyBox(stripPic([{ b: 5, n: 3, lab: mx('5^3') }, { b: 5, n: 4, lab: mx('5^4') }], true), 0, [
    'Work from left to right, so the multiplication comes first.',
    'Three 5s joined to four 5s make ' + mx('3 + 4 = 7') + ' fives: ' + mx('5^3 × 5^4 = 5^7') + '.']),
  then: {
    prompt: 'Now divide by ' + mx('5^2') + '. Write the result as one power of 5.',
    reset: false,
    why: () => whyBox(fracPic(5, 7, 2, 2), 0, [
      'Dividing by ' + mx('5^2') + ' cancels 2 of the seven 5s. ' + mx('7 − 2 = 5') + ' are left: ' + mx('5^7 ÷ 5^2 = 5^5') + '.',
      'In one line: ' + mx('5^(3 + 4 − 2) = 5^5') + '. Check: ' + mx('125 × 625 ÷ 25 = 3125') + ', and ' + mx('5^5 = 3125') + '.']),
    build(stage, ctl, ctx, p1) {
      p1.steps(false);
      const bl = makeBlanks(ctl, mx('5^7 ÷ 5^2 = 5^{}'), ctx);
      return {
        check() {
          const n = bl.vals()[0];
          if (n === 5) return true;
          bl.mark('bad');
          if (isNaN(n)) return WHOLE;
          if (n === 9) return '9 is 7 + 2. Adding was for the first step, when the strips joined. This step divides, so 5s cancel.';
          if (n === 14) return '14 is 7 × 2. This step divides: each 5 underneath cancels one of the seven 5s on top.';
          if (n === 2) return '2 is how many 5s cancel. The answer is how many of the seven are left.';
          if (n === 7) return '7 is the index before dividing. Dividing by ' + mx('5^2') + ' cancels some of those 5s.';
          return 'Seven 5s on top and two underneath. After the pairs cancel, how many 5s are left on top?';
        },
        win: () => mx('5^3 × 5^4 ÷ 5^2 = 5^5') + '. Multiplying added the indices, ' + mx('3 + 4 = 7') + ', then dividing subtracted, ' + mx('7 − 2 = 5') + '.',
        won() { bl.mark('good'); bl.lock(); p1.steps(true); },
        solve() { bl.set([5]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const live = h('<div class="live mp-big">' + mx('5^3 × 5^4 ÷ 5^2') + '</div>');
    stage.append(live);
    const bl = makeBlanks(ctl, mx('5^3 × 5^4 = 5^{}'), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === 7) return true;
        bl.mark('bad');
        if (isNaN(n)) return WHOLE;
        if (n === 12) return '12 is 3 × 4. Multiplying the powers joins the strips: three 5s, and then four more.';
        if (n === 5) return 'Do the multiplication only for now: ' + mx('5^3 × 5^4') + '. The division by ' + mx('5^2') + ' is the next step.';
        if (n === 1) return '1 is 4 − 3. Subtracting is for dividing. This step multiplies, so the strips join.';
        if (n === 9) return '9 is 3 + 4 + 2. This step is only ' + mx('5^3 × 5^4') + '. The ' + mx('5^2') + ' is divided by, in the next step.';
        return 'Three 5s joined to four 5s. How many 5s are on the joined strip?';
      },
      win: () => mx('5^3 × 5^4 = 5^7') + '. Three 5s joined to four 5s make seven 5s.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([7]); },
      recap: () => mx('5^3 × 5^4 = 5^7'),
      // Part 2: the stage shows the working so far, and the last step once it is answered.
      steps(done) { live.classList.remove('mp-big'); live.innerHTML = mx('5^3 × 5^4 ÷ 5^2') + ' ' + mx('= 5^7 ÷ 5^2') + (done ? ' ' + mx('= 5^5') : ''); }
    };
  }
},

/* 15 */ {
  prompt: 'Find the missing index.',
  sub: 'The power on the right has nine 4s. Three of them come from ' + mx('4^3') + '.',
  why: () => whyBox(stripPic([{ b: 4, n: 6, lab: mx('4^6') }, { b: 4, n: 3, lab: mx('4^3') }], true), 0, [
    'The joined strip has nine 4s, and ' + mx('4^3') + ' gives three of them. The other strip has ' + mx('9 − 3 = 6') + ' fours.',
    'Check by adding the indices: ' + mx('4^6 × 4^3 = 4^(6 + 3) = 4^9') + '.']),
  build: indexCard({
    expr: '4^{} × 4^3 = 4^9', ans: 6,
    fb(n, attempt) {
      if (n === 3) return '3 is 9 ÷ 3. Test it: ' + mx('4^3 × 4^3') + ' joins three 4s to three more. Is that nine 4s?';
      if (n === 12) return '12 is 9 + 3. Test it: ' + mx('4^12 × 4^3') + ' joins twelve 4s to three more. Is that nine 4s?';
      if (n === 27) return '27 is 9 × 3. The joined strip has only nine 4s, so the missing strip must be shorter than that.';
      if (n === 9) return 'Nine 4s is the whole joined strip. Three of them come from ' + mx('4^3') + ', so the missing strip is shorter.';
      return attempt < 2 ? 'Multiplying joins two strips. One has three 4s and the joined strip has nine. How long is the other strip?'
                         : 'Test your number: add it to 3. Multiplying adds the indices, so the total has to be 9.';
    },
    win: () => mx('4^6 × 4^3 = 4^9') + '. Six 4s joined to three 4s make nine 4s.'
  })
},

/* 16 */ {
  prompt: 'There are ' + mx('2^10') + ' bytes in a kilobyte and ' + mx('2^10') + ' kilobytes in a megabyte. How many bytes are in a megabyte?',
  sub: 'Give the answer as one power of 2.',
  why: () => whyBox(stripPic([{ b: 2, dots: 1, lab: 'ten 2s' }, { b: 2, dots: 1, lab: 'ten 2s' }]), 0, [
    'A megabyte is ' + mx('2^10') + ' lots of ' + mx('2^10') + ' bytes: ' + mx('2^10 × 2^10') + '. Ten 2s joined to ten 2s make ' + mx('10 + 10 = 20') + ' twos, so ' + mx('2^20') + '.',
    mx('2^10 = 1024') + ', and ' + mx('1024 × 1024 = 1,048,576') + ', which is ' + mx('2^20') + '. ' + mx('2^100') + ' has 31 digits, far too many.']),
  build: indexCard({
    expr: '2^10 × 2^10 = 2^{}', ans: 20,
    fb(n, attempt) {
      if (n === 100) return '100 is 10 × 10. Picture the strips: ten 2s joined to ten more 2s. Is the joined strip 100 tiles long?';
      if (n === 10) return mx('2^10') + ' is one kilobyte. A megabyte is ' + mx('2^10') + ' of those, so another ten 2s are multiplied in.';
      if (n === 0) return '0 is 10 − 10. Subtracting is for dividing. Here the two powers are multiplied, so the strips join.';
      if (n === 1024) return '1024 is the value of ' + mx('2^10') + '. The box is for the index of the product.';
      return attempt < 2 ? 'Ten 2s joined to ten more 2s. How many 2s are on the joined strip?'
                         : 'Multiplying powers of the same base joins the strips, so the two indices are added.';
    },
    win: () => mx('2^10 × 2^10 = 2^20') + '. Ten 2s joined to ten 2s make twenty 2s: 1,048,576 bytes in a megabyte.'
  })
},

/* 17 */ {
  prompt: 'Three students simplify ' + mx('7^3 × 7^2') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stripPic([{ b: 7, n: 3, lab: mx('7^3') }, { b: 7, n: 2, lab: mx('7^2') }], true), 0, [
    'An index counts factors. Three 7s joined to two 7s make ' + mx('3 + 2 = 5') + ' sevens, and every tile still shows 7: ' + mx('7^5') + '.',
    'Check: ' + mx('343 × 49 = 16,807') + ', and ' + mx('7^5') + ' is 16,807. ' + mx('7^6') + ' is 117,649 and ' + mx('49^5') + ' is 282,475,249.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + mx('7^6') + '. Multiply the indices.”', agree: false,
        hint: 'Picture the strips: three 7s joined to two 7s. Are there six 7s?',
        why: '3 × 2 multiplies the indices. Joining three 7s to two 7s makes five 7s, not six.' },
      { who: who[1], say: '“' + mx('7^5') + '. Three 7s, then two more.”', agree: true,
        hint: 'Ben counts the factors. What do ' + mx('7^3') + ' and ' + mx('7^2') + ' each mean as 7s multiplied?',
        why: 'Right. ' + mx('7 × 7 × 7') + ' times ' + mx('7 × 7') + ' is five 7s multiplied.' },
      { who: who[2], say: '“' + mx('49^5') + '. Multiply the bases and add the indices.”', agree: false,
        hint: 'Cam’s index is fine. But would any tile on the joined strip show 49?',
        why: 'Every factor is still a 7. Joining strips changes how many tiles there are, not the number on them.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben has it: ' + mx('7^3 × 7^2 = 7^5') + '. Ava multiplied the indices and Cam multiplied the bases. The index counts factors, so joining strips adds the indices and leaves the base alone.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Count the factors'], [5, 'Dividing'], [10, 'Same base only'], [13, 'Together']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Multiplying and dividing powers comes down to counting factors.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = e => '<span class="art">' + mx(e) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('2^3') + '<span>An index counts repeated factors: ' + mx('2^3 = 2 × 2 × 2') + '.</span></li>' +
    '<li>' + art('6^7') + '<span>Same base, multiplying: the strips join, so add the indices. ' + mx('6^3 × 6^4 = 6^7') + ', not ' + mx('6^12') + '.</span></li>' +
    '<li>' + art('2^4') + '<span>Same base, dividing: pairs cancel, so subtract the indices. ' + mx('2^7 ÷ 2^3 = 2^4') + '.</span></li>' +
    '<li>' + art('400') + '<span>Different bases: these laws do not apply, so work out the values. ' + mx('2^4 × 5^2 = 16 × 25 = 400') + '.</span></li></ul>'));
}
