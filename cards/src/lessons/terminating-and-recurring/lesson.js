// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['terminating decimal', 'recurring decimal', 'prime factors', 'denominator', 'simplest form'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="tr-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="tr-nw">' + f + after + '</span>' : f;
};
// A recurring decimal: a dot over the first and the last digit of the repeating block. The dot is drawn with CSS.
// rec('0.', '3') is 0.3 recurring; rec('0.8', '3') is 0.8333...; rec('0.', '45') is 0.454545...
const rec = (pre, block, after) => {
  const d = block.split('').map((c, i) => i === 0 || i === block.length - 1 ? '<span class="tr-d">' + c + '</span>' : c).join('');
  const say = pre + block + (block.length > 1 || !pre.endsWith('.') ? ' with the ' + (block.length > 1 ? 'digits ' : '') + block : '') + ' recurring';
  return '<span class="tr-rec m" role="img" aria-label="' + say + '">' + pre + d + '</span>' + (after ? '<span class="tr-nw">' + after + '</span>' : '');
};
const sup = (b, e) => b + '<sup>' + e + '</sup>';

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="6"></div>');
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

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer tr-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// "a/b = ?/d" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="tr-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="tr-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';
const WHOLE = 'Type a whole number, using digits only.';

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="tr-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 8) + '"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => {
    const v = inp.value.replace(/\s+/g, '');
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return null;
    return v[0] === '.' ? '0' + v : v;
  };
  const value = () => { const t = text(); return t === null ? NaN : parseFloat(t); };
  return {
    text, value,
    is: want => Math.abs(value() - want) < 1e-9,
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a decimal using digits and a point, like 0.75.';

// One choice per row. rows: [{ lab, ans: index of the right option, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="tr-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="tr-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
    list,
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

/* ---------- division, one digit at a time ---------- */
// Each step: the last remainder gets a 0 on the end, that number is divided by d, and the result is a digit and a new remainder.
function expand(n, d, steps) {
  const out = [];
  let r = n % d;
  for (let k = 0; k < steps; k++) {
    const from = r * 10;
    r = from % d;
    out.push({ from, digit: Math.floor(from / d), rem: r });
    if (r === 0) break;
  }
  return out;
}
// o: { steps: how many steps are shown, max: how many columns to leave room for, ask: the step (counting from 1) whose digit is a blue ?
//      and whose remainder is left out }.
// A remainder that has been seen before is ringed in blue, together with its first appearance.
function divHTML(n, d, o) {
  const st = expand(n, d, o.steps), cols = Math.max(o.max || 0, st.length), ask = o.ask || 0;
  const known = st.filter((s, k) => k + 1 !== ask);
  const again = r => r !== 0 && known.filter(s => s.rem === r).length > 1;
  let a = '', b = '', c = '';
  for (let k = 0; k < cols; k++) {
    const s = st[k], q = k + 1 === ask;
    a += '<span class="tr-c">' + (s ? s.from : '') + '</span>';
    b += '<span class="tr-c tr-dg">' + (s ? (q ? '<span class="tr-q">?</span>' : s.digit) : '') + '</span>';
    c += '<span class="tr-c">' + (s && !q ? '<span class="tr-rm' + (again(s.rem) ? ' ring' : '') + '">' + s.rem + '</span>' : '') + '</span>';
  }
  const digits = (ask ? st.slice(0, ask - 1) : st).map(s => s.digit).join('');
  const stops = !ask && st.length && st[st.length - 1].rem === 0;
  const say = 'Dividing ' + n + ' by ' + d + ' one digit at a time. ' + st.map((s, k) => 'Step ' + (k + 1) + ': ' + s.from + ' divided by ' + d + ' is ' +
    (k + 1 === ask ? 'a digit to find' : s.digit + ' remainder ' + s.rem + (again(s.rem) ? ', a remainder seen before' : ''))).join('. ') + '.';
  return '<div class="tr-div" role="img" aria-label="' + say + '">' +
    '<div class="tr-grid" style="grid-template-columns:auto repeat(' + cols + ',minmax(1.7rem,2.7rem))">' +
    '<span class="tr-lb">Divide</span>' + a + '<span class="tr-lb">by ' + d + ': digit</span>' + b + '<span class="tr-lb">Remainder</span>' + c + '</div>' +
    '<p class="tr-res"><span class="m">' + n + ' ÷ ' + d + ' = 0.' + digits + (stops ? '' : '…') + '</span>' + (stops ? ' <small>remainder 0: it stops</small>' : '') + '</p></div>';
}
const NOTE = 'Each remainder gets a 0 on the end. That makes the next number to divide.';
const dividePic = (n, d, steps) => divHTML(n, d, { steps });

// The division on a card. o: { steps, max, ask, button: true (the student works out each new digit with a Next digit button) }
function makeDivide(host, n, d, o) {
  o = Object.assign({ steps: 1 }, o);
  const box = h('<div class="tr-dbox"><div></div></div>');
  const view = box.firstElementChild;
  let btn = null;
  const top = o.max || o.steps;
  function draw() {
    view.innerHTML = divHTML(n, d, o);
    if (btn) btn.disabled = o.steps >= top;
  }
  if (o.button) {
    btn = h('<button type="button" class="btn ghost tr-next">Next digit</button>');
    btn.onclick = () => { if (o.steps < top) { o.steps++; draw(); } };
    box.append(btn);
  }
  draw();
  host.append(box);
  return {
    shown: () => o.steps,
    show(k, ask) { o.steps = k; o.ask = ask || 0; draw(); },
    lock() { if (btn) btn.remove(); btn = null; }
  };
}

/* ---------- prime tiles ---------- */
// The prime factors as a row of yellow tiles, grouped by prime. Tiles in a group touch: they are multiplied together.
// labs: true writes each group in index notation under its brace. name: a number written in front ("24 =").
function tilesPic(list, labs, name) {
  const primes = [...new Set(list)].sort((a, b) => a - b);
  return '<div class="tr-strip" role="img" aria-label="' + (name ? name + ' = ' : 'Prime tiles: ') + list.slice().sort((a, b) => a - b).join(' × ') + '">' +
    (name ? '<span class="tr-nm">' + name + ' =</span>' : '') + primes.map((p, i) => {
      const k = list.filter(x => x === p).length;
      return (i ? '<span class="tr-op">×</span>' : '') + '<span class="tr-g"><span class="tr-row">' + ('<span class="tr-t">' + p + '</span>').repeat(k) + '</span>' +
        (labs ? '<span class="tr-br"></span><span class="tr-lab">' + (k > 1 ? sup(p, k) : p) + '</span>' : '') + '</span>';
    }).join('') + '</div>';
}
const stack = (...pics) => '<div class="tr-stack">' + pics.join('') + '</div>';

// Two decimals lined up by place value. rows: [[name, [digits after the point], more: true for …]]
function placePic() {
  const row = (name, ds, more) => '<tr><th scope="row">' + name + '</th><td>0.</td>' + ds.map((x, i) => '<td' + (i === 2 ? ' class="tr-hot"' : '') + '>' + x + '</td>').join('') + '<td>' + (more ? '…' : '') + '</td></tr>';
  return '<table class="tr-pv"><thead><tr><td></td><td></td><th scope="col">tenths</th><th scope="col">hundredths</th><th scope="col">thousandths</th><td></td></tr></thead><tbody>' +
    row(rec('0.', '3'), [3, 3, 3], true) + row(mx('0.33'), [3, 3, 0], false) + '</tbody></table>';
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="tr-wy"><div class="tr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="tr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const note = () => h('<p class="tr-note">' + NOTE + '</p>');

const cards = [

/* 1 */ {
  prompt: 'Write ' + fr(1, 4) + ' as a decimal.',
  sub: 'Share $1 equally between 4 people and it works out exactly. Share it between 3 people and a cent is always left over. This lesson shows why.',
  why: () => whyBox(dividePic(1, 4, 2), 13, [
    mx('10 ÷ 4 = 2') + ' remainder 2. The remainder gets a 0 on the end: ' + mx('20 ÷ 4 = 5') + ' remainder 0.',
    'A remainder of 0 leaves nothing more to divide, so the decimal stops: ' + fr(1, 4) + ' = 0.25.'
  ]),
  then: {
    prompt: 'Now ' + mx('1 ÷ 3') + '. The first digit is 3, with remainder 1. That makes the next step ' + mx('10 ÷ 3') + ' again. What is the next digit?',
    sub: NOTE,
    why: () => whyBox(dividePic(1, 3, 4), 15, [
      'Every step is ' + mx('10 ÷ 3 = 3') + ' remainder 1. The remainder never reaches 0, so the 3s never stop.',
      'Three shares of 33 cents make 99 cents, which leaves 1 cent of the $1 over.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const dv = makeDivide(stage, 1, 3, { steps: 2, max: 4, ask: 2 });
      const ans = makeAnswer(ctl, 'The next digit:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 3) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 1) return '1 is the remainder. The digit is the number of 3s that fit into 10.';
          if (v === 0) return 'The 0 was put on the end of the remainder to make 10. The digit is the number of 3s that fit into 10.';
          if (v === 10) return '10 is the number being divided. How many 3s fit into 10?';
          if (v > 9) return 'Give just the one digit that comes next. How many 3s fit into 10?';
          return 'This step is the same division as the first step. How many 3s fit into 10?';
        },
        win: () => '3. The remainder is 1 every time, so every step is ' + mx('10 ÷ 3') + ' and the 3s never stop: ' + mx('1 ÷ 3 = 0.333…'),
        won() { ans.mark('good'); ans.lock(); dv.show(4); },
        solve() { ans.set('3'); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, fr(1, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(0.25)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(0.4)) return '0.4 is 4 tenths. The 4 in ' + fr(1, 4) + ' is the number of equal parts. Think of a quarter of a dollar, in cents.';
        if (ans.is(1.4)) return '1.4 is more than 1, and ' + fr(1, 4) + ' is less than 1. Think of a quarter of a dollar, in cents.';
        if (ans.is(0.14)) return '0.14 puts the digits 1 and 4 side by side. Think of a quarter of a dollar, in cents.';
        if (ans.is(25)) return '25 is the number of hundredths. Write 25 hundredths as a decimal: it is less than 1.';
        if (ans.is(0.75)) return '0.75 is three quarters. This is one quarter.';
        if (ans.is(0.025)) return '0.025 is 25 thousandths. A quarter is a number of hundredths.';
        if (v >= 1) return fr(1, 4) + ' is less than one whole, so the decimal starts with 0 and a point.';
        return 'Write ' + fr(1, 4) + ' with a denominator of 100, then read the hundredths as a decimal.';
      },
      win: () => '0.25. ' + fr(1, 4) + ' = ' + fr(25, 100, ',') + ' and the division ' + mx('1 ÷ 4') + ' stops after two digits.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.replaceChildren(h(dividePic(1, 4, 2)), note()); },
      solve() { ans.set('0.25'); },
      recap: () => fr(1, 4) + ' = 0.25. The division reaches a remainder of 0 and stops.'
    };
  }
},

/* 2 */ {
  prompt: mx('1 ÷ 6') + ', one digit at a time. Press Next digit until you can tell: which digit repeats forever?',
  sub: NOTE,
  why: () => whyBox(dividePic(1, 6, 4), 15, [
    mx('10 ÷ 6 = 1') + ' remainder 4. Then ' + mx('40 ÷ 6 = 6') + ' remainder 4.',
    'The remainder is 4 again, so every later step is also ' + mx('40 ÷ 6 = 6') + ' remainder 4: ' + mx('1 ÷ 6 = 0.1666…')
  ]),
  build(stage, ctl, ctx) {
    const dv = makeDivide(stage, 1, 6, { steps: 1, max: 4, button: true });
    const ans = makeAnswer(ctl, 'The digit that repeats:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (dv.shown() < 3) return 'Work out more digits first. Press Next digit until you can see the digits repeating.';
        if (v === 1) return '1 is the first digit, and it comes only once. Which digit comes from the remainder that keeps coming back?';
        if (v === 16) return '1 and 6 are the first two digits, but only one of them comes again. Look at the digits from the second step on.';
        if (v === 4) return '4 is the remainder that keeps coming back. Which digit does it give each time?';
        if (v === 40) return '40 is the number divided at each step. Which digit does that division give each time?';
        return 'The ringed remainder comes again and again. Look at the step after it: which digit does it give each time?';
      },
      win: () => '6. The remainder 4 comes back every time, so each step is ' + mx('40 ÷ 6 = 6') + ' remainder 4: ' + mx('1 ÷ 6 = 0.1666…'),
      won() { ans.mark('good'); ans.lock(); dv.lock(); dv.show(4); },
      solve() { dv.show(4); ans.set('6'); }
    };
  }
},

/* 3 */ {
  prompt: 'Each fraction is written as a decimal. Does the decimal stop, or do its digits repeat forever?',
  sub: 'Up to six decimal places are shown. The … means the digits carry on.',
  why: () => whyBox(dividePic(5, 6, 4), 15, [
    'A decimal stops when the division reaches a remainder of 0: ' + fr(1, 2) + ' = 0.5, ' + fr(3, 8) + ' = 0.375 and ' + fr(7, 20) + ' = 0.35.',
    'For ' + fr(5, 6) + ' the remainder 2 keeps coming back, so the 3s repeat forever. ' + fr(1, 3) + ' and ' + fr(2, 9) + ' repeat in the same way.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const stop = (f, dec, n) => ({ lab: mx(f + ' = ' + dec), ans: 0, why: [null, dec + ' has ' + n + ' after the point and then nothing more. Its division reached a remainder of 0.'] });
    const rep = (f, dec, w) => ({ lab: mx(f + ' = ' + dec), ans: 1, why: [w, null] });
    const pk = makePick(ctl, [
      stop(fr(1, 2), '0.5', 'one digit'),
      rep(fr(1, 3), '0.333333…', 'Look at the … after the 3s. In ' + mx('1 ÷ 3') + ' the remainder is 1 at every step. Does it ever reach 0?'),
      stop(fr(3, 8), '0.375', 'three digits'),
      rep(fr(5, 6), '0.833333…', 'The 8 comes once, but look at the 3s and the … after them. Does the division for ' + fr(5, 6) + ' ever reach a remainder of 0?'),
      stop(fr(7, 20), '0.35', 'two digits'),
      rep(fr(2, 9), '0.222222…', 'Look at the … after the 2s. In ' + mx('2 ÷ 9') + ' the remainder is 2 at every step. Does it ever reach 0?')
    ], ['Stops', 'Repeats'], ctx);
    pk.list.classList.add('tr-two');
    return {
      check() { return pk.judge(); },
      win: () => fr(1, 2, ',') + ' ' + fr(3, 8) + ' and ' + fr(7, 20) + ' stop. ' + fr(1, 3, ',') + ' ' + fr(5, 6) + ' and ' + fr(2, 9) + ' repeat forever: their divisions never reach a remainder of 0.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>terminating</b> decimal stops. A <b>recurring</b> decimal repeats a digit, or a block of digits, forever.',
  sub: 'A dot marks what repeats: ' + mx('0.333…') + ' is written ' + rec('0.', '3', '.') + ' The dot over the 3 says the 3 never stops.',
  show(stage) {
    stage.append(h('<div class="tr-pair"><figure>' + dividePic(1, 4, 2) + '<figcaption><b>Terminating</b>: ' + mx('0.25') + '</figcaption></figure>' +
      '<figure>' + dividePic(1, 3, 3) + '<figcaption><b>Recurring</b>: ' + rec('0.', '3') + '</figcaption></figure></div>'));
  }
},

/* 5 */ {
  prompt: fr(2, 3) + ' = ' + mx('0.6666…') + ' and the 6s never stop. Which is the correct way to write this recurring decimal?',
  why: () => whyBox(dividePic(2, 3, 4), 15, [
    'Every step is ' + mx('20 ÷ 3 = 6') + ' remainder 2, so every digit is 6.',
    'The dot over the 6 says the 6 repeats forever. 0.6, 0.66 and 0.67 all stop, so none of them is equal to ' + fr(2, 3, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('0.6'), mx('0.66'), rec('0.', '6'), mx('0.67')], ctx);
    ch.wrap.classList.add('tr-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '0.6 stops after one digit: it is 6 tenths. Three lots of 0.6 make 1.8, not 2. Which choice shows that the 6s never stop?';
        if (s === 1) return '0.66 stops after two digits: it is 66 hundredths. Three lots of 0.66 make 1.98, not 2. Which choice shows that the 6s never stop?';
        return '0.67 is ' + fr(2, 3) + ' rounded to 2 decimal places. It is close, but three lots of 0.67 make 2.01, not 2. Which choice shows that the 6s never stop?';
      },
      win: () => rec('0.', '6', '.') + ' The dot shows that the 6 repeats forever. The other three all stop, so each is only close to ' + fr(2, 3, '.'),
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 6 */ {
  prompt: fr(5, 11) + ' = ' + mx('0.454545…') + ' Which two digits make the block that repeats?',
  sub: 'Type the block as it first appears after the decimal point, one digit in each box.',
  why: () => whyBox(dividePic(5, 11, 4), 15, [
    'The remainders go 6, 5, 6, 5, so the digits go 4, 5, 4, 5.',
    'The block is 45. A dot goes over its first and its last digit: ' + fr(5, 11) + ' = ' + rec('0.', '45', '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>The block:</span><span class="tr-pairbox">{}{}</span>', ctx, ['First digit of the block', 'Second digit of the block']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (a === 4 && b === 5) return true;
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return 'Type one digit in each box.'; }
        if (a > 9 || b > 9) { bl.mark('bad', [a > 9 ? 0 : 1]); return 'Type one digit in each box.'; }
        if (a === 5 && b === 4) { bl.mark('bad'); return 'Those are the right two digits, in the other order. Which digit comes first after the decimal point?'; }
        if (a === b) { bl.mark('bad'); return 'The two digits of this block are different. Read the first two digits after the decimal point.'; }
        if (a === 0 && b === 4) { bl.mark('bad'); return 'The 0 is in front of the decimal point. The block starts after the point.'; }
        bl.mark('bad', a === 4 ? [1] : b === 5 ? [0] : null);
        return 'Read the digits after the decimal point in order. Where do they start again?';
      },
      win: () => '4 and 5. The block 45 repeats forever, and a dot goes over its first and its last digit: ' + fr(5, 11) + ' = ' + rec('0.', '45', '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([4, 5]); }
    };
  }
},

/* 7 */ {
  prompt: mx('1 ÷ 7') + ', one digit at a time. Press Next digit until a remainder comes back. How many digits are in the repeating block?',
  sub: NOTE,
  why: () => whyBox(dividePic(1, 7, 7), 19, [
    'The remainders go 3, 2, 6, 4, 5, 1 and then 3 again. From there the same steps come round again.',
    'So the digits repeat in a block of 6: ' + mx('1 ÷ 7') + ' = ' + rec('0.', '142857', ',') + ' with a dot over the first and the last digit of the block.'
  ]),
  then: {
    prompt: 'Why can the repeating block for sevenths never be longer than 6 digits?',
    why: () => whyBox(dividePic(1, 7, 7), 19, [
      'A remainder after dividing by 7 is 0, 1, 2, 3, 4, 5 or 6. A remainder of 0 would stop the division.',
      'That leaves 6 remainders. By the 7th step one of them must come back, and then the digits repeat.'
    ]),
    build(stage, ctl, ctx) {
      const ch = makeChoices(ctl, ['A calculator shows only 6 digits.', 'Dividing by 7 can leave only 6 different remainders that are not 0.', 'The length of the block is always the denominator minus 1.'], ctx);
      ch.wrap.classList.add('tr-one');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'The block comes from the division, not from the screen. Look at the remainders: how many different ones can dividing by 7 leave?';
          return 'Test that on ' + mx('1 ÷ 3') + ' and ' + mx('1 ÷ 6') + ': how long were their blocks? Look at what the remainders can be when you divide by 7.';
        },
        win: () => 'Only 6 remainders keep the division going: 1, 2, 3, 4, 5 and 6. So one of them must come back by the 7th step.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const dv = makeDivide(stage, 1, 7, { steps: 1, max: 7, button: true });
    const ans = makeAnswer(ctl, 'Digits in the block:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (dv.shown() < 7) return 'Keep going. Press Next digit until a remainder you have already seen comes back and is ringed.';
        if (v === 7) return 'The last step gave a remainder that was seen before, so the steps start again from there. Count the digits in one block only.';
        if (v === 142857 || v === 428571) return 'That is the block itself. How many digits are in it?';
        if (v === 1) return 'More than one digit repeats here. The digits only start again when a remainder comes back.';
        if (v === 3) return '3 is the remainder that comes back. Count the steps from its first appearance to the next one.';
        return 'Find the two ringed remainders. Count the steps it takes to get from the first one to the second.';
      },
      win: () => '6. The block is 142857, so ' + mx('1 ÷ 7') + ' = ' + rec('0.', '142857', ',') + ' with a dot over the first and the last digit of the block.',
      won() { ans.mark('good'); ans.lock(); dv.lock(); dv.show(7); },
      solve() { dv.show(7); ans.set('6'); },
      recap: () => mx('1 ÷ 7') + ' = ' + rec('0.', '142857', ':') + ' a block of 6 digits.'
    };
  }
},

/* 8 */ {
  prompt: 'A calculator shows ' + mx('2 ÷ 3 = 0.666666667') + '. Does ' + fr(2, 3) + ' terminate?',
  why: () => whyBox(dividePic(2, 3, 4), 15, [
    'Every step is ' + mx('20 ÷ 3 = 6') + ' remainder 2, so every digit is a 6 and none can be a 7.',
    'The screen has room for 9 decimal places. The next digit is a 6, so the calculator rounded the last 6 up to 7.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tr-calc" role="img" aria-label="A calculator screen showing 0.666666667">0.666666667</div>'));
    const ch = makeChoices(ctl, ['Yes. It ends in 7.', 'Yes. It has 9 decimal places.', 'No. The calculator rounded the last digit.'], ctx);
    ch.wrap.classList.add('tr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Work out ' + mx('2 ÷ 3') + ' one digit at a time. The remainder is 2 at every step, so every step is ' + mx('20 ÷ 3') + '. Can that ever give a 7?';
        return 'The screen has room for 9 decimal places. In ' + mx('2 ÷ 3') + ' the remainder is 2 at every step. Does it reach 0 by the 9th step?';
      },
      win: () => 'No. Every digit is 6: ' + fr(2, 3) + ' = ' + rec('0.', '6', '.') + ' The screen ran out of room, so the calculator rounded the last 6 up to 7.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9 */ {
  prompt: 'Every power of 10 is made of 2s and 5s only. Choose every denominator that divides exactly into 10, 100 or 1000.',
  why: () => whyBox(tilesPic([2, 2, 2, 5, 5, 5], true, '1000'), 19, [
    mx('4 = ' + sup(2, 2)) + ', ' + mx('8 = ' + sup(2, 3)) + ', ' + mx('20 = ' + sup(2, 2) + ' × 5') + ' and ' + mx('25 = ' + sup(5, 2)) + '. Each one can be made from the tiles of 1000.',
    '3 and ' + mx('6 = 2 × 3') + ' need a 3, and no power of 10 has a 3 in it.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(stack(tilesPic([2, 5], false, '10'), tilesPic([2, 2, 5, 5], false, '100'), tilesPic([2, 2, 2, 5, 5, 5], false, '1000'))));
    const ch = makeChoices(ctl, ['3', '4', '6', '8', '20', '25'].map(mx), ctx, true);
    ch.wrap.classList.add('tr-six');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 4 && [1, 3, 4, 5].every(i => s.includes(i))) return true;
        if (s.includes(0)) { ch.mark(0, 'bad'); return mx('1000 ÷ 3 = 333') + ' remainder 1, and 10 and 100 leave a remainder of 1 as well. There is no 3 among the tiles.'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return mx('6 = 2 × 3') + '. The tiles have 2s, but a 6 needs a 3 as well. ' + mx('1000 ÷ 6 = 166') + ' remainder 4.'; }
        if (s.filter(i => i !== 3).length === 3) return 'There is one more. It does not divide exactly into 10 or 100, so test it on 1000.';
        return 'There is at least one more. Test each number on 100, and then on 1000.';
      },
      win: () => '4, 8, 20 and 25. Each is made of 2s and 5s only, so it divides exactly into 100 or 1000. 3 and 6 each need a factor of 3.',
      won() { [1, 3, 4, 5].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([1, 3, 4, 5]); }
    };
  }
},

/* 10 */ {
  prompt: 'Look at ' + fr(7, 25, '.') + ' Write its denominator as a power of 5.',
  why: () => whyBox(tilesPic([5, 5], true, '25'), 9, [
    mx('25 = 5 × 5') + ': two 5s multiplied together.',
    'The index counts them: ' + mx('25 = ' + sup(5, 2)) + '.'
  ]),
  then: {
    prompt: mx('100 = ' + sup(2, 2) + ' × ' + sup(5, 2)) + ', so 25 divides exactly into 100. Write ' + fr(7, 25) + ' with a denominator of 100.',
    why: () => whyBox(tilesPic([2, 2, 5, 5], true, '100'), 14, [
      '25 already has the two 5s. It needs the two 2s to make 100: ' + mx('25 × 4 = 100') + '.',
      'Multiply both numbers by 4: ' + fr(7, 25) + ' = ' + fr(28, 100) + ' = 0.28. A number of hundredths is a decimal that stops.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren(h(stack(tilesPic([5, 5], true, '25'), tilesPic([2, 2, 5, 5], true, '100'))));
      const bl = makeBlanks(ctl, fixedFr(7, 25) + EQ + missFr(100, 'top'), ctx, ['The missing numerator']);
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 28) return true;
          bl.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 175) return '175 is ' + mx('7 × 25') + '. The denominator 25 was not multiplied by 25 to make 100. What was it multiplied by?';
          if (v === 7) return 'The parts are now smaller, so the same amount needs more than 7 of them. What was 25 multiplied by to make 100?';
          if (v === 82) return '82 is ' + mx('7 + 75') + '. Adding the same number to both parts changes the amount. What was 25 multiplied by to make 100?';
          if (v === 4) return '4 is what 25 was multiplied by to make 100. Multiply the numerator by 4 as well.';
          if (v === 700) return '700 is ' + mx('7 × 100') + '. The denominator 25 was multiplied by a smaller number to make 100.';
          if (v > 100) return 'That is more than 100 hundredths, which is more than one whole. ' + fr(7, 25) + ' is less than 1.';
          return '25 was multiplied by a number to make 100. Multiply the numerator by the same number.';
        },
        win: () => '28. ' + fr(7, 25) + ' = ' + fr(28, 100) + ' = 0.28, a terminating decimal.',
        won() { bl.mark('good'); bl.lock(); stage.append(h('<p class="tr-res">' + mx(fr(7, 25) + ' = ' + fr(28, 100) + ' = 0.28') + '</p>')); },
        solve() { bl.set([28]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(tilesPic([5, 5], false, '25')));
    const bl = makeBlanks(ctl, '<span class="tr-pow"><span class="m">25 = 5</span><span class="tr-idx">{}</span></span>', ctx, ['The index']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 2) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 5) return sup(5, 5) + ' means five 5s multiplied together, which is far more than 25. Count the tiles.';
        if (v === 25) return 'The index is not the number itself. It counts how many 5s are multiplied to make 25.';
        if (v === 1) return sup(5, 1) + ' is just 5. How many 5s are multiplied to make 25?';
        if (v === 0) return 'The index counts how many 5s are multiplied to make 25. Count the tiles.';
        return 'The index counts how many 5s are multiplied to make 25. Count the tiles.';
      },
      win: () => mx('25 = ' + sup(5, 2)) + '. Two 5s multiply to make 25.',
      won() { bl.mark('good'); bl.lock(); stage.replaceChildren(h(tilesPic([5, 5], true, '25'))); },
      solve() { bl.set([2]); },
      recap: () => 'The denominator of ' + fr(7, 25) + ' is ' + mx('25 = ' + sup(5, 2)) + '.'
    };
  }
},

/* 11 */ {
  prompt: 'The tiles show the prime factors of 24. What does that tell you about ' + fr(7, 24) + ' as a decimal?',
  why: () => whyBox(dividePic(7, 24, 5), 21, [
    mx('24 = ' + sup(2, 3) + ' × 3') + '. No power of 10 has a factor of 3, so 24 never divides exactly into 10, 100, 1000 and so on.',
    'In the division the remainder 16 keeps coming back: ' + fr(7, 24) + ' = ' + mx('0.291666…')
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(tilesPic([2, 2, 2, 3], true, '24')));
    const ch = makeChoices(ctl, ['It terminates, because 24 is even.', 'It does not terminate, because 24 has a factor of 3.', 'It terminates, because 7 is prime.'], ctx);
    ch.wrap.classList.add('tr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '24 is even, so it has 2s, and 2s are also in every power of 10. Now look at the other tile. Is that number a factor of 10, 100 or 1000?';
        return 'The numerator does not decide it: ' + fr(7, 25) + ' terminated because of its denominator, 25. Look at the tiles for 24. Are they all 2s and 5s?';
      },
      win: () => 'It does not terminate. ' + mx('24 = ' + sup(2, 3) + ' × 3') + ', and the 3 means 24 never divides exactly into a power of 10. ' + fr(7, 24) + ' is a recurring decimal.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 12 */ {
  prompt: mx('12 = ' + sup(2, 2) + ' × 3') + '. What does ' + fr(3, 12) + ' do as a decimal?',
  why: () => whyBox(stack(tilesPic([2, 2, 3], true, '12'), tilesPic([2, 2], true, '4')), 12, [
    'Divide both numbers by 3: ' + fr(3, 12) + ' = ' + fr(1, 4, '.') + ' The 3 in the denominator has gone.',
    mx('4 = ' + sup(2, 2)) + ' has only 2s, so ' + fr(1, 4) + ' = ' + fr(25, 100) + ' = 0.25. It terminates.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(tilesPic([2, 2, 3], true, '12')));
    const ch = makeChoices(ctl, ['It recurs, because 12 has a factor of 3.', 'It recurs, because 3 is odd.', 'It terminates, because <span class="tr-nw">' + fr(3, 12) + ' = ' + fr(1, 4) + '.</span>'], ctx);
    ch.wrap.classList.add('tr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '12 does have a factor of 3. But look at the numerator as well. Is ' + fr(3, 12) + ' in simplest form?';
        return 'An odd numerator does not decide it: ' + fr(1, 2) + ' has an odd numerator and is 0.5. Is ' + fr(3, 12) + ' in simplest form?';
      },
      win: () => 'It terminates: ' + fr(3, 12) + ' = ' + fr(1, 4) + ' = 0.25. Simplify first, then look at the denominator.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 13 */ {
  prompt: 'Each denominator is written as a product of its prime factors. Sort the fractions.',
  sub: 'Each fraction is in simplest form.',
  why: () => whyBox(stack(tilesPic([2, 2, 2, 5], true, '40'), tilesPic([2, 3, 3], true, '18')), 13, [
    mx('40 = ' + sup(2, 3) + ' × 5') + ' and ' + mx('125 = ' + sup(5, 3)) + ' have only 2s and 5s: ' + fr(9, 40) + ' = 0.225 and ' + fr(11, 125) + ' = 0.088.',
    mx('18 = 2 × ' + sup(3, 2)) + ' and ' + mx('15 = 3 × 5') + ' each have a 3: ' + fr(5, 18) + ' = ' + rec('0.2', '7') + ' and ' + fr(4, 15) + ' = ' + rec('0.2', '6', '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const lab = (a, b, f) => mx(fr(a, b)) + '<span class="tr-pf">' + mx(b + ' = ' + f) + '</span>';
    const pk = makePick(ctl, [
      { lab: lab(9, 40, sup(2, 3) + ' × 5'), ans: 0, why: [null, mx('40 = 2 × 2 × 2 × 5') + ' has only 2s and 5s. Can 40 divide exactly into 10, 100 or 1000?'] },
      { lab: lab(5, 18, '2 × ' + sup(3, 2)), ans: 1, why: ['18 has two 3s among its prime factors. Can a number with a factor of 3 divide exactly into 10, 100 or 1000?', null] },
      { lab: lab(11, 125, sup(5, 3)), ans: 0, why: [null, '125 is three 5s multiplied together. Pair each 5 with a 2 and you get three 10s. Does 125 divide exactly into 1000?'] },
      { lab: lab(4, 15, '3 × 5'), ans: 1, why: ['15 has a 5, but it also has a 3, and 4 and 15 share no factor to cancel it. Can 15 divide exactly into 10, 100 or 1000?', null] }
    ], ['Terminates', 'Recurs'], ctx);
    pk.list.classList.add('tr-two');
    return {
      check() { return pk.judge(); },
      win: () => fr(9, 40) + ' and ' + fr(11, 125) + ' terminate: their denominators have only 2s and 5s. ' + fr(5, 18) + ' and ' + fr(4, 15) + ' recur: each denominator has a 3.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In <b>simplest form</b>, a fraction <b>terminates</b> only when its denominator has <b>no prime factors other than 2 and 5</b>.',
  sub: 'Any other prime factor, such as 3 or 7, makes it a recurring decimal.',
  show(stage) {
    stage.append(h('<div class="tr-pair"><figure>' + tilesPic([2, 2, 2, 5], true, '40') + '<figcaption>' + mx(fr(9, 40) + ' = 0.225') + '</figcaption></figure>' +
      '<figure>' + tilesPic([2, 3, 3], true, '18') + '<figcaption>' + mx(fr(5, 18) + ' = ') + rec('0.2', '7') + '</figcaption></figure></div>'));
  }
},

/* 15 */ {
  prompt: 'Write ' + fr(3, 8) + ' as a decimal.',
  why: () => whyBox(tilesPic([2, 2, 2], true, '8'), 11, [
    mx('8 = ' + sup(2, 3)) + '. Three 2s need three 5s to make three 10s: ' + mx('8 × 125 = 1000') + '.',
    'So ' + fr(3, 8) + ' is a number of thousandths: ' + fr(3, 8) + ' = ' + fr(375, 1000) + ' = 0.375.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, fr(3, 8) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(0.375)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(0.38)) return '0.38 is ' + fr(3, 8) + ' rounded to 2 decimal places. This decimal terminates, so there is no need to round: write every digit.';
        if (ans.is(3.8)) return '3.8 puts the digits 3 and 8 side by side. ' + fr(3, 8) + ' is less than a half, so the decimal starts with 0 and a point.';
        if (ans.is(0.37) || ans.is(0.3)) return 'Right so far, but the division has not reached a remainder of 0 yet. Keep dividing.';
        if (ans.is(0.4)) return '0.4 is ' + fr(3, 8) + ' rounded to 1 decimal place. This decimal terminates, so there is no need to round: write every digit.';
        if (ans.is(375)) return '375 is the number of thousandths. Write 375 thousandths as a decimal: it is less than 1.';
        if (v >= 1) return fr(3, 8) + ' is less than one whole, so the decimal starts with 0 and a point.';
        return mx('8 = ' + sup(2, 3)) + ', so 8 divides exactly into 1000. Write ' + fr(3, 8) + ' with a denominator of 1000, or divide one digit at a time starting with ' + mx('30 ÷ 8') + '.';
      },
      win: () => '0.375. ' + mx('8 = ' + sup(2, 3)) + ' divides exactly into 1000, so ' + fr(3, 8) + ' = ' + fr(375, 1000, '.'),
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('0.375'); }
    };
  }
},

/* 16 */ {
  prompt: 'Which is greater: ' + rec('0.', '3') + ' or 0.33?',
  why: () => whyBox(placePic(), 17, [
    'The tenths and the hundredths match. In the thousandths place ' + rec('0.', '3') + ' has a 3 and 0.33 has a 0.',
    'So ' + rec('0.', '3') + ' is greater. The gap is small, but it is there.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [rec('0.', '3'), mx('0.33'), 'They are equal.'], ctx);
    ch.wrap.classList.add('tr-three', 'tr-mid');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '0.33 stops after two digits, so it is the same as 0.330. Which digit does ' + rec('0.', '3') + ' have in the thousandths place?';
        return 'The first two decimal places match. Now compare the thousandths: 0.33 is the same as 0.330. Which digit does ' + rec('0.', '3') + ' have there?';
      },
      win: () => rec('0.', '3') + ' is greater. It has a 3 in the thousandths place, where 0.33 has a 0.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 17 */ {
  prompt: 'Is ' + fr(1, 3) + ' equal to 0.33? Agree or disagree with each student.',
  why: () => whyBox(dividePic(1, 3, 3), 13, [
    '0.33 is ' + fr(33, 100, ',') + ' and ' + mx('3 × 0.33 = 0.99') + ', which is short of 1. So 0.33 is ' + fr(1, 3) + ' rounded, not ' + fr(1, 3) + ' itself.',
    'In ' + mx('1 ÷ 3') + ' the remainder is 1 at every step, so the 3s never stop: ' + fr(1, 3) + ' = ' + rec('0.', '3', '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Yes. That is what a calculator shows to 2 decimal places.”', agree: false,
        hint: 'A calculator set to 2 decimal places rounds. Is a rounded number equal to the number it came from? Try ' + mx('3 × 0.33') + '.', why: '0.33 is ' + fr(1, 3) + ' rounded to 2 decimal places. A calculator does not show a recurring decimal in full.' },
      { who: who[1], say: '“No. 0.33 is ' + fr(33, 100, ',') + ' and ' + mx('3 × 0.33') + ' is only 0.99.”', agree: true,
        hint: 'Three thirds make exactly 1. Work out ' + mx('3 × 0.33') + ' and compare it with 1.', why: mx('3 × 0.33 = 0.99') + ', which is less than 1, so 0.33 is less than ' + fr(1, 3, '.') },
      { who: who[2], say: '“No. The 3s go on forever, so write ' + rec('0.', '3', '.') + '”', agree: true,
        hint: 'In ' + mx('1 ÷ 3') + ' the remainder is 1 at every step. Does the division ever stop?', why: 'The dot says the 3 repeats forever: ' + fr(1, 3) + ' = ' + rec('0.', '3', '.') }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. 0.33 stops, but the decimal for ' + fr(1, 3) + ' never does. A calculator rounds what it cannot fit.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Stops or repeats?'], [4, 'Writing recurring decimals'], [8, 'Predict from the denominator'], [14, 'Use it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Every fraction is a decimal that stops or a decimal that repeats.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('1 ÷ 3') + '<span>A division either reaches a remainder of 0 and stops, or a remainder comes back and the digits repeat.</span></li>' +
    '<li>' + art(rec('0.', '45')) + '<span>A dot marks the repeating digits: one dot over a single digit, or a dot over the first and the last digit of a block.</span></li>' +
    '<li>' + art(fr(3, 12)) + '<span>Simplify, then look at the denominator: if its prime factors are only 2s and 5s, the decimal terminates.</span></li>' +
    '<li>' + art('0.67') + '<span>A calculator rounds. It does not show a recurring decimal in full.</span></li></ul>'));
}
