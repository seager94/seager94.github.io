/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "2^-3 × a^n" -> maths markup. ^3, ^-3, ^n, ^(3 + 4), ^? and ^{} (an answer box) become raised indices;
// "-" becomes a minus sign; every lower-case letter is a variable. Pass maths only, never words.
function mi(s) {
  return String(s).replace(/-/g, '−')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="zn-bx">{}</sup>')
    .replace(/\^(−?(?:\d+|[a-z])|\?)/g, '<sup>$1</sup>')
    .replace(/<[^>]+>|([a-z])/g, (m, c) => c ? '<i class="v">' + c + '</i>' : m);
}
const mx = s => '<span class="m">' + mi(s) + '</span>';
// A stacked fraction. a and b are HTML (a number, or mi('a^n')).
const fr = (a, b) => '<span class="zn-fr"><span>' + a + '</span><span>' + b + '</span></span>';
// Two answer boxes stacked as a fraction, for makeBlanks.
const FRBOX = '<span class="zn-fr zn-box"><span>{}</span><span>{}</span></span>';
const FRLAB = ['Top number', 'Bottom number'];
// Is n/d the same value as N/D? Equivalent fractions count.
const same = (n, d, N, D) => d !== 0 && n * D === N * d;

/* ---------- drag engine (pointer events: mouse, touch, pen) ---------- */
function dropAt(x, y, accept) {
  for (const n of document.elementsFromPoint(x, y)) {
    const t = n.closest ? n.closest('[data-drop]') : null;
    if (t && accept.includes(t.getAttribute('data-drop'))) return t;
  }
  return null;
}
function draggable(node, opt) {
  node.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (node.disabled) return;
    const sx = e.clientX, sy = e.clientY;
    let g = null, hot = null;
    const move = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
        if (opt.ghost) g = h('<div>' + opt.ghost() + '</div>');
        else { g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px'; }
        g.classList.add('drag-ghost');
        document.body.append(g);
        node.classList.add('dragging');
      }
      g.style.left = ev.clientX + 'px';
      g.style.top = ev.clientY + 'px';
      const t = dropAt(ev.clientX, ev.clientY, opt.accept);
      if (t !== hot) { if (hot) hot.classList.remove('drop-hot'); hot = t; if (hot) hot.classList.add('drop-hot'); }
    };
    const end = ev => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', end);
      node.removeEventListener('pointercancel', end);
      if (!g) return;                       // it was a tap: the click handler deals with it
      g.remove();
      node.classList.remove('dragging');
      if (hot) hot.classList.remove('drop-hot');
      const stop = c => { c.stopImmediatePropagation(); c.preventDefault(); };
      node.addEventListener('click', stop, true);
      setTimeout(() => node.removeEventListener('click', stop, true), 60);
      if (ev.type === 'pointerup' && hot) opt.onDrop(hot, ev);
    };
    try { node.setPointerCapture(e.pointerId); } catch (_) {}
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  });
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
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Answer boxes inside an expression: mx('4^2 ÷ 4^5 = 4^{}') or mx('2^-1 =') + FRBOX.
// Each box takes a whole number, negatives allowed. labels names the boxes for screen readers.
function makeBlanks(host, html, ctx, labels) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="5">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', labels ? labels[i] : inp.closest('sup') ? 'Index' : 'Answer');
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Sort chips into labelled boxes: drag a chip, or tap it and then tap a box.
function sorter(cfg) {
  return function (stage, ctl, ctx) {
    const items = cfg.items, place = items.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins' + (cfg.cls ? ' ' + cfg.cls : '') + '">' + cfg.bins.map(b => '<div class="bin" data-drop="' + b[0] + '"><button type="button" class="bin-h">' + b[1] + '</button><div class="bin-c"></div></div>').join('') + '</div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop="' + w + '"] .bin-c', bins);
    const chips = items.map((it, i) => {
      const c = h('<button type="button" class="chip" aria-label="' + it.say + '">' + mx(it.e) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: cfg.bins.map(b => b[0]).concat('tray'), onDrop: t => move(i, t.getAttribute('data-drop')) });
      return c;
    });
    function move(i, where) {
      if (locked) return;
      place[i] = where; sel = null;
      chips.forEach(c => c.classList.remove('bad'));
      draw(); ctx.touch(place.every(p => p !== 'tray'));
    }
    function draw() {
      chips.forEach((c, i) => { const host = hostOf(place[i]); if (c.parentNode !== host) host.append(c); c.classList.toggle('sel', sel === i); });
    }
    bins.querySelectorAll('.bin').forEach(b => b.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, b.getAttribute('data-drop')); }));
    tray.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, 'tray'); });
    draw();
    return {
      check() {
        const wrong = items.map((it, i) => place[i] !== it.bin ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        return (wrong.length === 1 ? '1 card is' : wrong.length + ' cards are') + ' in the wrong box. ' + items[wrong[0]].why;
      },
      win: cfg.win,
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel'); c.classList.add('good'); }); },
      solve() { items.forEach((it, i) => { place[i] = it.bin; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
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

/* ---------- pattern ladder ---------- */
// Rows of "power = value", read downwards, with the step between rows written beside the values.
// A value is a number, [top, bottom] for a fraction, or null for a row still to be worked out.
const val = v => v == null ? '<span class="zn-n zn-q">?</span>'
  : '<span class="zn-n">' + (Array.isArray(v) ? fr(v[0], v[1]) : String(v).replace('-', '−')) + '</span>';
const R = (b, n, v) => [mx(b + '^' + n), v];
function ladHTML(rows, step) {
  return '<div class="zn-lad">' + rows.map((r, i) => (i && step ? '<div class="zn-st">' + step + '</div>' : '') +
    '<div class="zn-r"><span class="zn-p">' + r[0] + '</span><span class="zn-e">=</span><span class="zn-v">' + val(r[1]) + '</span></div>').join('') + '</div>';
}
const DOWN2 = '↓ ÷ 2';
// (1/3) to an index, for the ladder with a fraction as its base.
const third = n => '<span class="m">(' + fr(1, 3) + ')<sup>' + String(n).replace('-', '−') + '</sup></span>';

/* ---------- factor strip ---------- */
// A factor tile is a yellow square showing one factor. Tiles in a group sit edge to edge: they are multiplied together.
const ftile = (b, off) => '<span class="zn-t' + (off ? ' off' : '') + '">' + b + '</span>';
const tiles = (b, n, off) => { let t = ''; for (let i = 0; i < n; i++) t += ftile(b, i < (off || 0)); return t; };
// One group: { b: base, n: tiles, lab: HTML under the brace }
function grpHTML(g) {
  return '<span class="zn-g"><span class="zn-row">' + tiles(g.b, g.n) + '</span><span class="zn-br"></span><span class="zn-lab">' + (g.lab || '') + '</span></span>';
}
const opHTML = t => '<span class="zn-op">' + t + '</span>';
// A still division: top tiles over bottom tiles, with the first `cut` pairs cancelled. top = 0 draws a 1 on top.
const fracHTML = (b, top, bot, cut) => '<span class="zn-frac">' + (top ? '<span class="zn-row">' + tiles(b, top, cut) + '</span>' : '<span class="zn-one">1</span>') +
  '<span class="zn-bar"></span><span class="zn-row">' + tiles(b, bot, cut) + '</span></span>';
const divl = t => '<span class="zn-divl">' + t + '</span>';
const fracPic = (b, top, bot, cut, before, after) => '<div class="zn-strip">' + (before ? divl(before) : '') + fracHTML(b, top, bot, cut) + (after ? divl(after) : '') + '</div>';

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="zn-wy"><div class="zn-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="zn-wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}

const WHOLE = 'Type a whole number in each box.';
const NOZERO = 'The bottom number of a fraction can’t be 0.';

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'Read down the pattern. Each time the index goes down by 1, the value is divided by what number?',
  sub: 'Tiny sizes, like the width of a hair in metres, are written with negative indices. This pattern is where they come from.',
  why: () => whyBox(ladHTML([R(2, 4, 16), R(2, 3, 8), R(2, 2, 4), R(2, 1, 2)], DOWN2), 0, [
    mx('2^4') + ' is ' + mx('2 × 2 × 2 × 2 = 16') + '. ' + mx('2^3') + ' has one fewer 2: ' + mx('2 × 2 × 2 = 8') + '.',
    'Taking away one factor of 2 is dividing by 2: ' + mx('16 ÷ 2 = 8') + ', ' + mx('8 ÷ 2 = 4') + ' and ' + mx('4 ÷ 2 = 2') + '.']),
  then: {
    prompt: 'Keep the pattern going one more step. What is ' + mx('2^0') + '?',
    why: () => whyBox(ladHTML([R(2, 3, 8), R(2, 2, 4), R(2, 1, 2), R(2, 0, 1)], DOWN2), 0, [
      'The step from ' + mx('2^1') + ' to ' + mx('2^0') + ' is the same as every other step: divide by 2. ' + mx('2 ÷ 2 = 1') + '.',
      'It is not 0. Dividing by 2 can never give 0, and the pattern 16, 8, 4, 2 would break.']),
    build(stage, ctl, ctx, p1) {
      p1.extend();
      const bl = makeBlanks(ctl, mx('2^0 = {}'), ctx);
      return {
        check(attempt) {
          const v = bl.vals()[0];
          if (v === 1) return true;
          bl.mark('bad');
          if (isNaN(v)) return 'Type a whole number in the box.';
          if (v === 0) return 'An index of 0 doesn’t make the value 0. Use the pattern: the row above is 2, and every step down divides by 2. Is ' + mx('2 ÷ 2') + ' equal to 0?';
          if (v === 2) return '2 is ' + mx('2^1') + ', the row above. Go one more step down the pattern.';
          if (v < 0) return 'Every value in the pattern is positive, and dividing a positive number by 2 keeps it positive.';
          return attempt < 2 ? 'Each step down divides by 2. The row above ' + mx('2^0') + ' is 2.'
                             : 'Work out ' + mx('2 ÷ 2') + '. That is the next value in the pattern.';
        },
        win: () => mx('2^0 = 1') + '. One more step down the pattern is ' + mx('2 ÷ 2') + '. An index of 0 gives 1, not 0.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    let step = '?', more = false, last = null;
    const box = h('<div></div>');
    stage.append(box);
    const draw = () => { box.innerHTML = ladHTML([R(2, 4, 16), R(2, 3, 8), R(2, 2, 4), R(2, 1, 2)].concat(more ? [R(2, 0, last)] : []), '↓ ÷ ' + step); };
    draw();
    const ans = makeAnswer(ctl, 'Each step down divides by', ctx);
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 8) return '16 − 8 is 8, but that is subtracting, and the next step would not match. Find the number that 16, 8 and 4 are each divided by to get the row below.';
        if (v === 1) return '1 is how much the index goes down. Look at the values instead: 16, then 8, then 4, then 2.';
        if (v === 4) return mx('16 ÷ 4') + ' is 4, which is two rows down. Compare each value with the row straight below it.';
        return attempt < 2 ? 'Compare each value with the one below it: 16 and 8, 8 and 4, 4 and 2.'
                           : 'What do you divide 16 by to get 8? Check that it also works for 8 and 4.';
      },
      win: () => 'Each step down divides by 2. ' + mx('2^3') + ' has one fewer 2 than ' + mx('2^4') + ', and taking away a factor of 2 is the same as dividing by 2.',
      won() { ans.mark('good'); ans.lock(); step = '2'; draw(); },
      solve() { ans.set(2); },
      recap: () => 'Each step down the pattern divides by 2.',
      // Part 2: the pattern grows a row for 2^0; settle() fills it in once it is answered.
      extend() { more = true; draw(); },
      settle() { last = 1; draw(); }
    };
  }
},

/* 2 */ {
  prompt: 'The pattern doesn’t stop at ' + mx('2^0') + '. What is ' + mx('2^-1') + '?',
  sub: 'Type your answer as a fraction: top number, then bottom number.',
  why: () => whyBox(ladHTML([R(2, 2, 4), R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2])], DOWN2), 0, [
    'Every step down divides by 2, and the row above is ' + mx('2^0 = 1') + '. So ' + mx('2^-1') + ' is ' + mx('1 ÷ 2') + ', which is ' + fr(1, 2) + '.',
    'Halving a positive number gives a smaller positive number. The pattern never reaches 0 and never goes below it.']),
  build(stage, ctl, ctx) {
    const box = h('<div>' + ladHTML([R(2, 2, 4), R(2, 1, 2), R(2, 0, 1), R(2, -1, null)], DOWN2) + '</div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('2^-1 =') + FRBOX, ctx, FRLAB);
    return {
      check(attempt) {
        const [n, d] = bl.vals();
        if (isNaN(n) || isNaN(d)) { bl.mark('bad'); return WHOLE; }
        if (same(n, d, 1, 2)) return true;
        bl.mark('bad');
        if (d === 0) return NOZERO;
        if (n / d < 0) return 'A negative index doesn’t make the value negative. The row above is 1, and dividing 1 by 2 can’t go below zero.';
        if (n === 0) return 'Dividing by 2 never gives 0. The row above is 1: what is half of 1?';
        if (same(n, d, 2, 1)) return 'That multiplies by 2, which is going up the pattern. Going down, each value is divided by 2.';
        if (same(n, d, 1, 1)) return '1 is ' + mx('2^0') + ', the row above. Go one more step down: divide by 2 again.';
        return attempt < 2 ? 'The row above is 1. Divide it by 2 and write the result as a fraction.'
                           : 'The step is the same as before: ÷ 2. What fraction do you get when 1 is shared between 2?';
      },
      win: () => mx('2^-1 =') + ' ' + fr(1, 2) + '. One more step down is ' + mx('1 ÷ 2') + '. The value is smaller than 1, but it is not negative.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = ladHTML([R(2, 2, 4), R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2])], DOWN2); },
      solve() { bl.set([1, 2]); }
    };
  }
},

/* 3 */ {
  prompt: 'One more step down. What is ' + mx('2^-2') + '?',
  why: () => whyBox(ladHTML([R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, [1, 4])], DOWN2), 0, [
    mx('2^-2') + ' is one more step down: half of ' + fr(1, 2) + ' is ' + fr(1, 4) + '.',
    'The 4 underneath is ' + mx('2^2') + '. So ' + mx('2^-2') + ' is 1 over ' + mx('2^2') + ': the negative index puts the power underneath.']),
  build(stage, ctl, ctx) {
    const box = h('<div>' + ladHTML([R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, null)], DOWN2) + '</div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('2^-2 =') + FRBOX, ctx, FRLAB);
    return {
      check(attempt) {
        const [n, d] = bl.vals();
        if (isNaN(n) || isNaN(d)) { bl.mark('bad'); return WHOLE; }
        if (same(n, d, 1, 4)) return true;
        bl.mark('bad');
        if (d === 0) return NOZERO;
        if (n / d < 0) return 'A negative index doesn’t make the value negative. Halving a half gives something smaller, but still above zero.';
        if (n === 0) return 'Halving never reaches 0. The row above is a half: what is half of a half?';
        if (same(n, d, 1, 2)) return 'That is ' + mx('2^-1') + ', the row above. Divide it by 2 once more.';
        if (same(n, d, 1, 3)) return 'The bottom number doesn’t go up by 1 each step. Each step halves the value: what is half of a half?';
        if (same(n, d, 1, 1)) return 'Dividing a half by 2 makes it smaller, not bigger. What is half of a half?';
        if (same(n, d, 4, 1)) return '4 is ' + mx('2^2') + '. Going down the pattern the values get smaller: the row above is a half.';
        return attempt < 2 ? 'The row above is a half. Divide it by 2.'
                           : 'Half of a half: think of cutting half a pizza into 2 equal pieces. What fraction of the whole pizza is each piece?';
      },
      win: () => mx('2^-2 =') + ' ' + fr(1, 4) + '. Notice the 4 underneath: it is ' + mx('2^2') + '. So ' + mx('2^-2') + ' is 1 over ' + mx('2^2') + '.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = ladHTML([R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, [1, 4])], DOWN2); },
      solve() { bl.set([1, 4]); }
    };
  }
},

/* 4 */ {
  bridge: true,
  prompt: 'An index of 0 gives 1: <b>' + mx('a^0 = 1') + '</b>. A negative index means 1 over the power: <b>' + mx('a^-n =') + ' ' + fr(1, mi('a^n')) + '</b>.',
  sub: 'You found ' + mx('2^0 = 1') + ', ' + mx('2^-1 =') + ' ' + fr(1, 2) + ' and ' + mx('2^-2 =') + ' ' + fr(1, mi('2^2')) + '. The values get smaller, but they never go below zero.',
  show(stage) { stage.append(h('<div>' + ladHTML([R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, [1, 4])], DOWN2) + '</div>')); }
},

/* 5 */ {
  prompt: 'Use the index law for dividing to write ' + mx('3^4 ÷ 3^4') + ' as one power of 3.',
  sub: 'The strip shows the four 3s you divide by under the line.',
  why: () => whyBox(fracPic(3, 4, 4, 0), 0, [
    'Dividing powers with the same base subtracts the indices: ' + mx('4 − 4 = 0') + ', so ' + mx('3^4 ÷ 3^4 = 3^0') + '.',
    'The law works the same way when the two indices are equal. It simply gives an index of 0.']),
  then: {
    prompt: 'Now divide instead. Every 3 on top cancels with a 3 underneath. What is the value of ' + mx('3^4 ÷ 3^4') + '?',
    why: () => whyBox(fracPic(3, 4, 4, 4), 0, [
      'Each cancelled pair is ' + mx('3 ÷ 3 = 1') + ', so the value is ' + mx('1 × 1 × 1 × 1 = 1') + '. Check: ' + mx('81 ÷ 81 = 1') + '.',
      'The law says ' + mx('3^0') + ' and dividing says 1. They are the same calculation, so ' + mx('3^0 = 1') + '. It is not 0.']),
    build(stage, ctl, ctx, p1) {
      p1.cancel();
      const bl = makeBlanks(ctl, mx('3^4 ÷ 3^4 = {}'), ctx);
      return {
        check(attempt) {
          const v = bl.vals()[0];
          if (v === 1) return true;
          bl.mark('bad');
          if (isNaN(v)) return 'Type a whole number in the box.';
          if (v === 0) return 'Cancelling doesn’t leave nothing. Each cancelled pair is ' + mx('3 ÷ 3') + '. What is a number divided by itself?';
          if (v === 3) return 'No 3 is left over: all four on top cancelled. Each pair is ' + mx('3 ÷ 3') + '. What is that worth?';
          if (v === 81) return '81 is ' + mx('3^4') + ' on its own. It still has to be divided by ' + mx('3^4') + '.';
          return attempt < 2 ? mx('3^4') + ' is 81, so this is ' + mx('81 ÷ 81') + '.'
                             : 'What do you get when any number is divided by itself?';
        },
        win: () => '1. The law gave ' + mx('3^0') + ' and dividing gave 1, for the same calculation. So ' + mx('3^0 = 1') + '.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const box = h('<div></div>');
    stage.append(box);
    const draw = (cut, after) => { box.innerHTML = fracPic(3, 4, 4, cut, mx('3^4 ÷ 3^4') + ' =', after); };
    draw(0);
    const bl = makeBlanks(ctl, mx('3^4 ÷ 3^4 = 3^{}'), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === 0) return true;
        bl.mark('bad');
        if (isNaN(n)) return 'Type a whole number in the box.';
        if (n === 1) return 'You may be thinking of the value. The box is the index: what does the dividing law do with the indices 4 and 4?';
        if (n === 8) return '8 is 4 + 4. Adding is for multiplying powers. What does dividing do to the indices?';
        if (n === 16) return '16 is 4 × 4. That is for a power of a power. What does dividing do to the indices?';
        if (n === 4) return 'Dividing by ' + mx('3^4') + ' takes four 3s away from the four on top. How many are left?';
        return 'Dividing subtracts the indices. Take the index underneath away from the index on top.';
      },
      win: () => mx('3^4 ÷ 3^4 = 3^(4 − 4) = 3^0') + '. The law gives an index of 0. Next, find out what that is worth.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([0]); },
      recap: () => 'By the index law, ' + mx('3^4 ÷ 3^4 = 3^0') + '.',
      cancel() { draw(4); },
      settle() { draw(4, '= 1'); }
    };
  }
},

/* 6 */ {
  prompt: 'Three students say what ' + mx('5^0') + ' equals. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(fracPic(5, 2, 2, 2, mx('5^2 ÷ 5^2') + ' ='), 0, [
    'By the law, ' + mx('5^2 ÷ 5^2 = 5^(2 − 2) = 5^0') + '. By dividing, ' + mx('25 ÷ 25 = 1') + '. So ' + mx('5^0 = 1') + '.',
    'An index of 0 doesn’t mean “nothing”. 0 would be ' + mx('5 × 0') + ', and 5 on its own is ' + mx('5^1') + '.']),
  build: claimsCard([
    { who: 'Mia', say: '“' + mx('5^0 = 0') + ', because there are zero 5s, so there is nothing there.”', agree: false,
      hint: 'Test it: ' + mx('5^2 ÷ 5^2') + ' is ' + mx('5^0') + ' by the law. What is ' + mx('25 ÷ 25') + '?',
      why: mx('5^2 ÷ 5^2 = 5^0') + ', and ' + mx('25 ÷ 25') + ' is 1, not 0. When every 5 cancels, 1 is left.' },
    { who: 'Leo', say: '“' + mx('5^0 = 1') + ', because ' + mx('5^2 ÷ 5^2') + ' is ' + mx('5^0') + ', and a number divided by itself is 1.”', agree: true,
      hint: 'Check both of Leo’s steps: ' + mx('2 − 2') + ' for the index, and ' + mx('25 ÷ 25') + ' for the value.',
      why: 'Right. The law gives ' + mx('5^0') + ' and dividing gives 1, so they are equal.' },
    { who: 'Zoe', say: '“' + mx('5^0 = 5') + ', because an index of 0 does nothing to the 5.”', agree: false,
      hint: 'A single 5 is one factor of 5. Which index counts one factor?',
      why: '5 on its own is ' + mx('5^1') + '. ' + mx('5^0') + ' is one step further down: ' + mx('5 ÷ 5 = 1') + '.' }
  ], () => 'Leo has it: ' + mx('5^0 = 1') + '. Mia read the 0 as “nothing”, but ' + mx('5^0') + ' is what is left when every 5 cancels, and that is 1.')
},

/* 7 */ {
  prompt: 'What is ' + mx('2^-3') + '?',
  why: () => whyBox(ladHTML([R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, [1, 4]), R(2, -3, [1, 8])], DOWN2), 0, [
    'Three steps down from ' + mx('2^0 = 1') + ', dividing by 2 each time: ' + fr(1, 2) + ', ' + fr(1, 4) + ', ' + fr(1, 8) + '. So ' + mx('2^-3') + ' is 1 over ' + mx('2^3') + '.',
    mx('-8') + ' is ' + mx('-(2^3)') + ', which is a different thing. The minus sign in ' + mx('2^-3') + ' is on the index, so it says “divide”, not “below zero”.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('-8'), mx('-6'), fr(1, 8), fr(1, 6)].map((x, i) => i > 1 ? '<span class="m">' + x + '</span>' : x), ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'The minus sign is on the index, not on the number. Think of the halving pattern: 1, then a half, then a quarter. Did the values ever go below zero?',
      mx('-6') + ' is ' + mx('2 × -3') + '. An index is never multiplied by the base, and a negative index doesn’t make the value negative.',
      '',
      'A fraction is the right idea. But the bottom is ' + mx('2^3') + ', which means ' + mx('2 × 2 × 2') + ', not ' + mx('2 × 3') + '.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('2^-3 =') + ' ' + fr(1, mi('2^3')) + ' ' + mx('=') + ' ' + fr(1, 8) + '. The negative index means 1 over the power, so the value is small and positive. It is not ' + mx('-8') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  bridge: true,
  prompt: 'A negative index means <b>divide by the power</b>. It makes the value <b>small, not negative</b>.',
  sub: mx('2^-3') + ' is 1 over three 2s multiplied. The minus sign belongs to the index, so the answer stays above zero.',
  show(stage) { stage.append(h(fracPic(2, 0, 3, 0, mx('2^-3') + ' =', '= ' + fr(1, 8)))); }
},

/* 9 */ {
  prompt: 'Which decimal equals ' + mx('10^-2') + '?',
  sub: 'The same pattern works for powers of 10. Each step down divides by 10.',
  why: () => whyBox(ladHTML([R(10, 1, 10), R(10, 0, 1), R(10, -1, [1, 10]), R(10, -2, [1, 100])], '↓ ÷ 10'), 0, [
    mx('10^-2') + ' is 1 over ' + mx('10^2') + ', and ' + mx('10^2 = 10 × 10 = 100') + '. So ' + mx('10^-2') + ' is ' + fr(1, 100) + '.',
    'One hundredth as a decimal is 0.01. Each step down the powers of 10 moves the 1 one decimal place to the right.']),
  build(stage, ctl, ctx) {
    const rows = v => [R(10, 2, 100), R(10, 1, 10), R(10, 0, 1), R(10, -1, [1, 10]), R(10, -2, v)];
    const box = h('<div>' + ladHTML(rows(null), '↓ ÷ 10') + '</div>');
    stage.append(box);
    const ch = makeChoices(ctl, [mx('0.1'), mx('0.02'), mx('0.01'), mx('-100')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      '0.1 is one tenth, which is ' + mx('10^-1') + ', the row above. Divide by 10 once more.',
      'The bottom of the fraction is ' + mx('10^2') + ', which is ' + mx('10 × 10') + ', not ' + mx('10 × 2') + '. And check where the 1 sits in the decimal.',
      '',
      'A negative index doesn’t make the value negative. The row above is one tenth, and dividing it by 10 gives something smaller but still above zero.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('10^-2 =') + ' ' + fr(1, mi('10^2')) + ' ' + mx('=') + ' ' + fr(1, 100) + ', which is 0.01. Small, and still positive.',
      won() { ch.mark(2, 'good'); ch.lock(); box.innerHTML = ladHTML(rows([1, 100]), '↓ ÷ 10'); },
      solve() { ch.set([2]); }
    };
  }
},

/* 10 */ {
  prompt: 'What is ' + third(-2) + '?',
  sub: 'The pattern works for any base. Here each step down divides by ' + fr(1, 3) + '.',
  why: () => whyBox(ladHTML([[third(1), [1, 3]], [third(0), 1], [third(-1), 3], [third(-2), 9]], '↓ ÷ ' + fr(1, 3)), 0, [
    'Dividing by ' + fr(1, 3) + ' is the same as multiplying by 3: ' + mx('1 ÷') + ' ' + fr(1, 3) + ' ' + mx('= 3') + ', then ' + mx('3 ÷') + ' ' + fr(1, 3) + ' ' + mx('= 9') + '.',
    'The rule agrees: ' + third(2) + ' is ' + fr(1, 9) + ', and 1 over ' + fr(1, 9) + ' is 9. A negative index never made the value negative: it turned the fraction upside down.']),
  build(stage, ctl, ctx) {
    const rows = (a, b) => [[third(1), [1, 3]], [third(0), 1], [third(-1), a], [third(-2), b]];
    const box = h('<div>' + ladHTML(rows(null, null), '↓ ÷ ' + fr(1, 3)) + '</div>');
    stage.append(box);
    const M = x => '<span class="m">' + x + '</span>';
    const ch = makeChoices(ctl, [M(fr(1, 9)), mx('-9'), mx('9'), M('−' + fr(1, 9))], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'That is ' + third(2) + ', with a positive index. Going down this pattern divides by a third each time. How many thirds fit into 1?',
      'A negative index doesn’t make the value negative. Every value in the pattern is positive, and dividing a positive number by a third keeps it positive.',
      '',
      'Two things to check. A negative index doesn’t make the value negative. And dividing by a third makes a number bigger: how many thirds fit into 1?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '9. Dividing by a third is multiplying by 3, so the pattern goes 1, 3, 9. With a base smaller than 1, a negative index gives a value bigger than 1.',
      won() { ch.mark(2, 'good'); ch.lock(); box.innerHTML = ladHTML(rows(3, 9), '↓ ÷ ' + fr(1, 3)); },
      solve() { ch.set([2]); }
    };
  }
},

/* 11 */ {
  prompt: 'Write ' + mx('5^3 × 5^-5') + ' as one power of 5, then as a fraction.',
  sub: 'The strip shows ' + mx('5^-5') + ' as 1 over five 5s.',
  why: () => whyBox(fracPic(5, 3, 5, 3), 0, [
    mx('5^3 × 5^-5') + ' puts three 5s on top and five 5s underneath. Three pairs cancel, leaving 1 over ' + mx('5 × 5') + '.',
    'The law agrees: ' + mx('3 + -5 = -2') + ', and ' + mx('5^-2') + ' is 1 over ' + mx('5^2') + ', which is ' + fr(1, 25) + '. Check: ' + mx('125 ÷ 3125 =') + ' ' + fr(1, 25) + '.']),
  build(stage, ctl, ctx) {
    const box = h('<div class="zn-strip">' + grpHTML({ b: 5, n: 3, lab: mx('5^3') }) + opHTML('×') +
      '<span class="zn-g">' + fracHTML(5, 0, 5, 0) + '<span class="zn-lab">' + mx('5^-5') + '</span></span></div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('5^3 × 5^-5 = 5^{} =') + FRBOX, ctx, ['Index', 'Top number', 'Bottom number']);
    return {
      check() {
        const [k, n, d] = bl.vals();
        if (isNaN(k) || isNaN(n) || isNaN(d)) { bl.mark('bad'); return WHOLE; }
        if (k === -2 && same(n, d, 1, 25)) return true;
        bl.mark('bad');
        if (k !== -2) {
          if (k === 8) return '8 is 3 + 5. The second index is ' + mx('-5') + ', so add 3 and ' + mx('-5') + '.';
          if (k === -15) return mx('-15') + ' is ' + mx('3 × -5') + '. Multiplying powers with the same base adds the indices.';
          if (k === 2) return 'Check the sign of the index. There are more 5s underneath than on top, so ' + mx('3 + -5') + ' is below zero.';
          if (k === -8) return mx('-8') + ' is ' + mx('-3 + -5') + '. Only the second index is negative: add 3 and ' + mx('-5') + '.';
          return 'Start with the index. Multiplying powers with the same base adds the indices, even when one is negative: 3 and ' + mx('-5') + '.';
        }
        if (d === 0) return 'The index is right. ' + NOZERO;
        if (n / d < 0) return 'The index is right. But a negative index doesn’t make the value negative: it means 1 over the power.';
        if (same(n, d, 25, 1)) return 'The index is right. 25 is ' + mx('5^2') + ', but the index here is negative. Where does the power go?';
        if (same(n, d, 1, 10)) return 'The index is right. The bottom of the fraction is ' + mx('5^2') + ', which means ' + mx('5 × 5') + ', not ' + mx('5 × 2') + '.';
        return 'The index is right. Now the fraction: a negative index means 1 over the power. Three pairs of 5s cancel, so count the 5s left underneath.';
      },
      win: () => mx('5^3 × 5^-5 = 5^-2 =') + ' ' + fr(1, 25) + '. Adding the indices still works: ' + mx('3 + -5 = -2') + '. Three of the five 5s underneath cancel.',
      won() { bl.mark('good'); bl.lock(); box.outerHTML = fracPic(5, 3, 5, 3, '', '= ' + fr(1, mi('5 × 5'))); },
      solve() { bl.set([-2, 1, 25]); }
    };
  }
},

/* 12 */ {
  prompt: 'Write ' + mx('4^2 ÷ 4^5') + ' as one power of 4.',
  why: () => whyBox(fracPic(4, 2, 5, 2), 0, [
    'Dividing subtracts the indices: ' + mx('2 − 5 = -3') + ', so ' + mx('4^2 ÷ 4^5 = 4^-3') + '.',
    'On the strip, both 4s on top cancel and three 4s are left underneath. The negative index counts the factors left under the line.']),
  then: {
    prompt: 'Now write ' + mx('4^-3') + ' as a fraction.',
    why: () => whyBox(fracPic(4, 2, 5, 2), 0, [
      'After cancelling, the top is 1 and the bottom is ' + mx('4 × 4 × 4 = 64') + '. So ' + mx('4^-3') + ' is ' + fr(1, 64) + '.',
      'Check with the values: ' + mx('4^2 ÷ 4^5 = 16 ÷ 1024') + ', and ' + mx('1024 ÷ 16 = 64') + ', so the answer is one sixty-fourth.']),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('4^-3 =') + FRBOX, ctx, FRLAB);
      return {
        check(attempt) {
          const [n, d] = bl.vals();
          if (isNaN(n) || isNaN(d)) { bl.mark('bad'); return WHOLE; }
          if (same(n, d, 1, 64)) return true;
          bl.mark('bad');
          if (d === 0) return NOZERO;
          if (n / d < 0) return 'A negative index doesn’t make the value negative. Look at the strip: it is 1 over some 4s, and nothing there is below zero.';
          if (same(n, d, 1, 12)) return 'The bottom is ' + mx('4^3') + ', which means ' + mx('4 × 4 × 4') + ', not ' + mx('4 × 3') + '.';
          if (same(n, d, 64, 1)) return '64 is ' + mx('4^3') + '. The index is ' + mx('-3') + ', and the strip shows where those three 4s are: under the line.';
          if (same(n, d, 1, 81)) return '81 is ' + mx('3^4') + '. Here the base is 4 and there are three of them underneath.';
          if (same(n, d, 1, 16)) return '16 is ' + mx('4 × 4') + '. Count the 4s left underneath on the strip.';
          return attempt < 2 ? 'Look at the strip. Everything on top has cancelled, which leaves 1 on top. Multiply the 4s left underneath.'
                             : 'It is 1 over ' + mx('4 × 4 × 4') + '. Work out the bottom number.';
        },
        win: () => mx('4^-3 =') + ' ' + fr(1, mi('4^3')) + ' ' + mx('=') + ' ' + fr(1, 64) + '. The three 4s left under the line make 64.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([1, 64]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const box = h('<div></div>');
    stage.append(box);
    const draw = (cut, after) => { box.innerHTML = fracPic(4, 2, 5, cut, mx('4^2 ÷ 4^5') + ' =', after); };
    draw(0);
    const bl = makeBlanks(ctl, mx('4^2 ÷ 4^5 = 4^{}'), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === -3) return true;
        bl.mark('bad');
        if (isNaN(n)) return 'Type a whole number in the box. It can be negative.';
        if (n === 3) return '3 is 5 − 2. The law takes the index underneath away from the index on top, in that order. There are more 4s underneath than on top.';
        if (n === 7) return '7 is 2 + 5. Adding is for multiplying powers. What does dividing do to the indices?';
        if (n === 10) return '10 is 2 × 5. That is for a power of a power. What does dividing do to the indices?';
        if (n === -7) return 'Dividing subtracts the second index from the first. Start at 2 and take away 5.';
        return 'Dividing subtracts the indices: start with the index on top and take away the index underneath. The answer can be below zero.';
      },
      win: () => mx('4^2 ÷ 4^5 = 4^(2 − 5) = 4^-3') + '. Both 4s on top cancel, and three 4s are left under the line.',
      won() { bl.mark('good'); bl.lock(); draw(2); },
      solve() { bl.set([-3]); },
      recap: () => mx('4^2 ÷ 4^5 = 4^-3') + ': three 4s are left under the line.',
      settle() { draw(2, '= ' + fr(1, 64)); }
    };
  }
},

/* 13 */ {
  prompt: mx('x') + ' can be any number except 0. What is ' + mx('x^0') + '?',
  why: () => whyBox(fracPic(7, 3, 3, 3, mx('7^3 ÷ 7^3') + ' ='), 0, [
    'Try any number for ' + mx('x') + ', say 7. By the law, ' + mx('7^3 ÷ 7^3 = 7^0') + '. By dividing, ' + mx('343 ÷ 343 = 1') + '.',
    'Every base except 0 works the same way, so ' + mx('x^0 = 1') + '. With 0 the division would be ' + mx('0 ÷ 0') + ', and you can’t divide by 0.']),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="live zn-big">' + mx('x^3 ÷ x^3 = x^(3 − 3) = x^0') + '</div>'));
    const ch = makeChoices(ctl, [mx('0'), mx('1'), mx('x'), 'It depends on ' + mx('x')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'That would make ' + mx('x^3 ÷ x^3') + ' equal to 0. Try a number: if ' + mx('x') + ' is 2, what is ' + mx('8 ÷ 8') + '?',
      '',
      'One ' + mx('x') + ' on its own is ' + mx('x^1') + '. In ' + mx('x^3 ÷ x^3') + ' every ' + mx('x') + ' on top cancels with one underneath. What is a number divided by itself?',
      'Try two values. If ' + mx('x') + ' is 2, it is ' + mx('8 ÷ 8') + '. If ' + mx('x') + ' is 5, it is ' + mx('125 ÷ 125') + '. Are the answers different?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '1. ' + mx('x^3 ÷ x^3') + ' is a number divided by itself, which is always 1. So ' + mx('x^0 = 1') + ' for every ' + mx('x') + ' except 0, where the division can’t be done.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'Sort each power by its value.',
  sub: 'Drag each card into a box, or tap it and then tap a box.',
  why: () => whyBox(ladHTML([R(3, 2, 9), R(7, 0, 1), R(10, -1, [1, 10]), R(2, -3, [1, 8])]), 0, [
    'A positive index multiplies: ' + mx('3^2 = 9') + '. An index of 0 gives exactly 1: ' + mx('7^0 = 1') + '.',
    'A negative index means 1 over the power: ' + mx('10^-1') + ' is ' + fr(1, 10) + ' and ' + mx('2^-3') + ' is ' + fr(1, 8) + '. Both are between 0 and 1. No power here is negative.']),
  build: sorter({
    cls: 'zn-b3',
    items: [
      { e: '2^-3', say: '2 to the power negative 3', bin: 'mid', why: mx('2^-3') + ' has a negative index, so it is 1 over ' + mx('2^3') + '. Is that above or below 1?' },
      { e: '7^0', say: '7 to the power 0', bin: 'one', why: 'Think of ' + mx('7^0') + ' as ' + mx('7^2 ÷ 7^2') + ': a number divided by itself.' },
      { e: '3^2', say: '3 to the power 2', bin: 'big', why: mx('3^2') + ' means ' + mx('3 × 3') + '.' },
      { e: '10^-1', say: '10 to the power negative 1', bin: 'mid', why: mx('10^-1') + ' is 1 over 10. A negative index gives a small positive number, never a negative one.' }
    ],
    bins: [['mid', 'Between 0 and 1'], ['one', 'Exactly 1'], ['big', 'More than 1']],
    win: () => mx('2^-3') + ' is ' + fr(1, 8) + ' and ' + mx('10^-1') + ' is ' + fr(1, 10) + ', both between 0 and 1. ' + mx('7^0 = 1') + ' and ' + mx('3^2 = 9') + '. None of them is 0, and none is negative.'
  })
},

/* 15 */ {
  prompt: 'Three students explain why ' + mx('2^-3') + ' is ' + fr(1, 8) + '. Whose explanation shows why it works?',
  why: () => whyBox(ladHTML([R(2, 1, 2), R(2, 0, 1), R(2, -1, [1, 2]), R(2, -2, [1, 4]), R(2, -3, [1, 8])], DOWN2), 0, [
    'Going down one index takes away a factor of 2, which divides by 2. Carrying on past ' + mx('2^1') + ' gives 1, then ' + fr(1, 2) + ', ' + fr(1, 4) + ' and ' + fr(1, 8) + '.',
    'That is where both rules come from: ' + mx('a^0 = 1') + ', and ' + mx('a^-n') + ' is 1 over ' + mx('a^n') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      '<b>Ava:</b> “A negative index turns the number into a fraction. That is the rule.”',
      '<b>Ben:</b> “Each time the index goes down by 1, you divide by 2. Starting from ' + mx('2^0 = 1') + ', three more steps give a half, a quarter, then an eighth.”',
      '<b>Cam:</b> “The minus sign makes the number smaller, and an eighth is smaller than 8.”'
    ], ctx);
    $('.choices', ctl).classList.add('zn-one');
    const why = [
      'Ava states the rule, but a rule is not a reason. Which explanation shows where the fraction comes from?', '',
      'Cam is right that it gets smaller, but “smaller” doesn’t say why it is exactly an eighth and not a quarter, or a negative number. Which explanation gets to an eighth step by step?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ben’s. Going down one index always divides by the base. That one pattern gives ' + mx('2^0 = 1') + ' and then the fractions, and it never reaches 0 or goes negative.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
}
];

const SECTIONS = [[0, 'A halving pattern'], [4, 'Index zero'], [6, 'Negative indices'], [10, 'Using the index laws'], [12, 'Any base'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Zero and negative indices come from one pattern.';
  subEl.hidden = false; subEl.textContent = 'Going down one index divides by the base. Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const t = v => val(v);
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + t(4) + t(2) + t(1) + '</span><span>Each step down in the index divides by the base: ' + mx('2^2 = 4') + ', ' + mx('2^1 = 2') + ', ' + mx('2^0 = 1') + ', ' + mx('2^-1 =') + ' ' + fr(1, 2) + '.</span></li>' +
    '<li><span class="art">' + t(1) + '</span><span>An index of 0 gives 1, not 0: ' + mx('3^4 ÷ 3^4 = 3^0 = 1') + '. It works for every base except 0.</span></li>' +
    '<li><span class="art">' + t([1, 8]) + '</span><span>A negative index means 1 over the power: ' + mx('2^-3') + ' is ' + fr(1, 8) + '. Small and positive, not ' + mx('-8') + '.</span></li>' +
    '<li><span class="art">' + t([1, 25]) + '</span><span>The index laws still work: ' + mx('5^3 × 5^-5 = 5^-2') + ', which is ' + fr(1, 25) + '.</span></li></ul>'));
}
