/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// −4 with a true minus sign, and (−4) for a negative that follows an operation.
const neg = n => n < 0 ? '−' + (-n) : String(n);
const br = n => n < 0 ? '(−' + (-n) + ')' : String(n);

// "−3x + 5 = 17" -> maths markup. A lower-case letter, with or without a coefficient or minus sign, becomes a variable.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[−(]*\d*[a-z]\)?$/.test(t) ? t.replace(/[a-z]/, c => '<i class="v">' + c + '</i>') : t).join(' ') + '</span>';
}

/* ---------- drawn objects ---------- */
// Number line from o.min to o.max with a tick every o.step (default 1). Zero is drawn heavier.
// o.dots: [{ v, kind: 't' (known number, yellow) | 'x' (the variable, blue), lab, row }] with the label under the dot.
// o.hops: [{ a, b, lab }] arrows above the line from a to b. o.rows fixes the number of label rows.
function lineSVG(o) {
  const step = o.step || 1, u = 500 / ((o.max - o.min) / step);
  const X = v => 30 + (v - o.min) / step * u;
  const dots = o.dots || [], hops = o.hops || [];
  const rows = o.rows != null ? o.rows : dots.reduce((m, d) => d.lab ? Math.max(m, (d.row || 0) + 1) : m, 0);
  let g = '<line class="en-axis" x1="14" y1="94" x2="546" y2="94"/>';
  for (let v = o.min; v <= o.max; v += step) {
    const z = v === 0;
    g += '<line class="en-tick' + (z ? ' z' : '') + '" x1="' + X(v) + '" y1="' + (z ? 82 : 88) + '" x2="' + X(v) + '" y2="' + (z ? 106 : 100) + '"/>' +
      '<text class="en-num' + (z ? ' z' : '') + '" x="' + X(v) + '" y="125" text-anchor="middle">' + neg(v) + '</text>';
  }
  hops.forEach(p => {
    const a = X(p.a), b = X(p.b), m = (a + b) / 2, c = Math.max(12, 80 - Math.abs(b - a) * 0.55);
    const len = Math.hypot(b - m, 82 - c), dx = (b - m) / len, dy = (82 - c) / len;
    const bx = b - dx * 11, by = 82 - dy * 11;
    g += '<path class="en-arc" d="M' + a + ' 80 Q' + m + ' ' + c + ' ' + (b - dx * 7).toFixed(1) + ' ' + (82 - dy * 7).toFixed(1) + '"/>' +
      '<path class="en-head" d="M' + b + ' 82 L' + (bx - dy * 5.5).toFixed(1) + ' ' + (by + dx * 5.5).toFixed(1) + ' L' + (bx + dy * 5.5).toFixed(1) + ' ' + (by - dx * 5.5).toFixed(1) + ' Z"/>' +
      '<text class="en-hl" x="' + m + '" y="' + ((80 + c) / 2 - 9).toFixed(1) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  dots.forEach(d => {
    g += '<circle class="en-' + d.kind + '" cx="' + X(d.v) + '" cy="94" r="' + (d.kind === 'x' ? 10 : 9) + '"/>';
    if (d.lab) g += '<text class="en-lab" x="' + Math.max(40, Math.min(520, X(d.v))) + '" y="' + (147 + (d.row || 0) * 21) + '" text-anchor="middle">' + d.lab + '</text>';
  });
  return '<svg class="en-line" viewBox="0 0 560 ' + (132 + rows * 22) + '" role="img" aria-label="' + (o.label || 'Number line') + '">' + g + '</svg>';
}
const xLab = v => '<tspan class="en-v">x</tspan> = ' + neg(v);
// A still number line on the stage that a card redraws as the student works.
function lineStage(stage, base) {
  const hold = h('<div class="en-hold"></div>');
  stage.append(hold);
  const draw = extra => { hold.innerHTML = lineSVG(Object.assign({}, base, extra || {})); };
  draw();
  return draw;
}

/* ---------- components ---------- */
// Number line the student marks: tap or drag along it, or use the arrow keys. The hop from the mark is only
// drawn by show(true), after Check, so placing the mark never gives the answer away.
function makePick(host, o, ctx) {
  let x = null, hop = false, locked = false, down = false;
  const box = h('<div class="en-pick" tabindex="0" role="slider" aria-label="' + o.name + '" aria-valuemin="' + o.min + '" aria-valuemax="' + o.max + '"></div>');
  host.append(box);
  function draw() {
    const dots = [{ v: o.target, kind: 't', lab: o.tLab, row: 0 }];
    if (x != null) dots.push({ v: x, kind: 'x', lab: locked ? xLab(x) : o.xLab, row: 1 });
    const hops = hop && x != null && x + o.hop <= o.max ? [{ a: x, b: x + o.hop, lab: '+ ' + o.hop }] : [];
    box.innerHTML = lineSVG({ min: o.min, max: o.max, dots, hops, rows: 2, label: o.name + (x == null ? ': not marked yet.' : ': ' + neg(x) + '.') });
    if (x != null) { box.setAttribute('aria-valuenow', x); box.setAttribute('aria-valuetext', neg(x)); }
  }
  const put = v => { if (locked || (v === x && !hop)) return; x = v; hop = false; draw(); ctx.touch(true); };
  const at = e => {
    const r = box.firstElementChild.getBoundingClientRect();
    const v = Math.round(o.min + ((e.clientX - r.left) / r.width * 560 - 30) / (500 / (o.max - o.min)));
    return Math.max(o.min, Math.min(o.max, v));
  };
  box.addEventListener('pointerdown', e => {
    if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    down = true;
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    put(at(e));
  });
  box.addEventListener('pointermove', e => { if (down) put(at(e)); });
  const up = () => { down = false; };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  box.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    put(Math.max(o.min, Math.min(o.max, (x == null ? 0 : x) + d)));
  });
  draw();
  return {
    value: () => x,
    set(v) { x = v; hop = false; draw(); },
    show(on) { hop = on; draw(); },
    lock() { locked = true; hop = true; draw(); box.removeAttribute('tabindex'); }
  };
}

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

// Answer boxes inside an expression: mx('x =') + '{}'. Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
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
const WHOLE = 'Type a whole number. Use the minus key for a negative.';

// One line of working: choose an operation and a number, and it is done to both sides.
function makeStep(stage, ctl, lhs, rhs, ctx) {
  const OPS = ['+', '−', '×', '÷'], NAMES = { '+': 'add', '−': 'subtract', '×': 'multiply by', '÷': 'divide by' };
  let op = null, k = null, fin = '', locked = false;
  const work = h('<div class="work"></div>');
  stage.append(work);
  const row = h('<div class="answer"><span>Do</span><div class="yn" role="group" aria-label="Operation"></div><input type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Number"><span>to both sides</span></div>');
  const yn = $('.yn', row), inp = $('input', row);
  const btns = OPS.map(o => {
    const b = h('<button type="button" aria-pressed="false" aria-label="' + NAMES[o] + '">' + o + '</button>');
    b.onclick = () => { if (!locked) { op = o; paint(); } };
    yn.append(b);
    return b;
  });
  inp.addEventListener('input', () => { const v = inp.value.trim(); k = /^\d+$/.test(v) ? +v : null; paint(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  ctl.append(row);
  const line = (l, r, cls) => '<span class="l' + (cls ? ' ' + cls : '') + '">' + l + '</span><span class="' + (cls || '') + '">=</span><span class="r' + (cls ? ' ' + cls : '') + '">' + r + '</span>';
  const blank = '<span class="blank">?</span>';
  function paint() {
    btns.forEach((b, i) => b.setAttribute('aria-pressed', OPS[i] === op));
    const tail = ' ' + (op ? '<span class="m">' + op + '</span>' : blank) + ' ' + (k == null ? blank : '<span class="m">' + k + '</span>');
    work.innerHTML = line(mx(lhs), mx(rhs)) + line(mx(lhs) + tail, mx(rhs) + tail) + fin;
    if (!locked) ctx.touch(op != null && k != null);
  }
  paint();
  return {
    op: () => op, k: () => k,
    set(o, n) { op = o; k = n; inp.value = n; paint(); },
    // Add a line of working under the step; last = true makes it the green final line.
    finish(l, r, last) { fin += line(mx(l), mx(r), last ? 'fin' : ''); paint(); },
    lock() { locked = true; inp.disabled = true; btns.forEach(b => { b.disabled = true; }); }
  };
}

/* ---------- still diagrams for Why? panels and bridges ---------- */
// The card's picture (max-width in rem; 0 leaves it at its own width) above two short lines of working.
const whyBox = (pic, width, lines) => '<div class="why-fig"><div class="en-fig"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div></div>' +
  lines.map(l => '<p class="why-ln">' + l + '</p>').join('');
// Lines of working, lined up on the equals sign. A third entry of true makes a line the green final line.
const workLines = rows => '<div class="work">' + rows.map(r => '<span class="l' + (r[2] ? ' fin' : '') + '">' + r[0] + '</span><span' + (r[2] ? ' class="fin"' : '') + '>=</span><span class="r' + (r[2] ? ' fin' : '') + '">' + r[1] + '</span>').join('') + '</div>';
// Working on the stage that a card adds lines to.
function workStage(stage, rows) {
  const hold = h('<div class="en-hold"></div>');
  stage.append(hold);
  const show = r => { hold.innerHTML = workLines(r); };
  show(rows);
  return show;
}

const HOPS3 = [{ a: 0, b: -4, lab: '−4' }, { a: -4, b: -8, lab: '−4' }, { a: -8, b: -12, lab: '−4' }];
const BANK = [{ a: -20, b: -5, lab: '+ 15' }, { a: -5, b: 10, lab: '+ 15' }, { a: 10, b: 25, lab: '+ 15' }];

const cards = [

/* 1 */ {
  prompt: 'The temperature rose 7 degrees and is now 3 °C. Mark where it started.',
  sub: 'A frost warning depends on how cold it was before sunrise. As an equation: ' + mx('x + 7 = 3') + '. Tap or drag on the number line.',
  why: () => whyBox(lineSVG({ min: -10, max: 10, dots: [{ v: 3, kind: 't', lab: '3 °C now' }, { v: -4, kind: 'x', lab: xLab(-4) }], hops: [{ a: 3, b: -4, lab: '− 7' }], label: 'Number line. A hop of 7 to the left from 3 lands on −4.' }), 30, [
    'The rise of 7 ended at 3. Undo it by going back down 7 from 3: you pass zero and land on −4.',
    mx('x = 3 − 7 = −4') + '. Check: −4 + 7 = 3.']),
  build(stage, ctl, ctx) {
    const pk = makePick(stage, { min: -10, max: 10, target: 3, hop: 7, tLab: '3 °C now', xLab: 'start', name: 'Starting temperature' }, ctx);
    return {
      check(attempt) {
        const x = pk.value();
        if (x === -4) return true;
        pk.show(true);
        if (x === 10) return '10 is 3 + 7. That takes the 3 °C and rises another 7, to 17 °C. The rise has already happened: 3 °C is where it ended. Go back the other way.';
        if (x === 3) return '3 °C is where the temperature ended up. It started 7 degrees colder than that.';
        if (x === 4) return 'From 4 °C, a rise of 7 lands on 11 °C, not 3 °C. To end at only 3 °C after rising 7, the start has to be below zero.';
        const land = x + 7, hot = land > 3;
        return 'From ' + neg(x) + ' °C, a rise of 7 lands on ' + neg(land) + ' °C. That is too ' + (hot ? 'warm' : 'cold') + ', so start further ' + (hot ? 'left' : 'right') + '.' +
          (attempt >= 2 ? ' Or work backwards: start at 3 and go down 7.' : '');
      },
      win: () => mx('x = −4') + '. Going down 7 from 3 undoes the rise: 3 − 7 = −4. Check: −4 + 7 = 3.',
      won() { pk.lock(); },
      solve() { pk.set(-4); }
    };
  }
},

/* 2 */ {
  prompt: 'Solve ' + mx('x − 5 = −8') + '. A hop of 5 to the left lands on the yellow −8. Where did it start?',
  why: () => whyBox(lineSVG({ min: -14, max: 2, dots: [{ v: -8, kind: 't', lab: '−8' }, { v: -3, kind: 'x', lab: xLab(-3) }], hops: [{ a: -8, b: -3, lab: '+ 5' }], label: 'Number line. A hop of 5 to the right from −8 lands on −3.' }), 30, [
    'The hop of 5 to the left landed on −8. Undo it: hop 5 to the right from −8.',
    mx('x = −8 + 5 = −3') + '. Check: −3 − 5 = −8.']),
  build(stage, ctl, ctx) {
    const base = { min: -14, max: 2, label: 'Number line. A hop of 5 to the left lands on −8.' };
    const draw = lineStage(stage, Object.assign({ dots: [{ v: -8, kind: 't', lab: 'lands on −8' }] }, base));
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -3) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === -13) return '−13 is −8 − 5, which hops left again. Check: −13 − 5 = −18, not −8. The hop has already happened, so go back the other way.';
        if (v === -8) return '−8 is where the hop lands. ' + mx('x') + ' is where it starts, 5 to the right of −8.';
        if (v === 3) return 'Check: 3 − 5 = −2, not −8. Hop 5 to the right from −8. Do you get as far as zero?';
        if (v === 13) return 'Check: 13 − 5 = 8, not −8. The hop lands on negative 8, to the left of zero.';
        return 'Check: ' + neg(v) + ' − 5 = ' + neg(v - 5) + ', not −8. Start at −8 and hop 5 to the right.';
      },
      win: () => mx('x = −3') + '. Adding 5 undoes subtracting 5: −8 + 5 = −3. Check: −3 − 5 = −8.',
      won() {
        draw({ dots: [{ v: -8, kind: 't', lab: '−8' }, { v: -3, kind: 'x', lab: xLab(-3) }], hops: [{ a: -3, b: -8, lab: '− 5' }], label: 'Number line. A hop of 5 to the left from −3 lands on −8.' });
        ans.mark('good'); ans.lock();
      },
      solve() { ans.set([-3]); }
    };
  }
},

/* 3 */ {
  bridge: true,
  prompt: 'You undid each hop by hopping back, and wrote it as doing the <b>same thing to both sides</b>. The <b>solution can be negative</b>.',
  show(stage) { stage.append(h(workLines([[mx('x − 5'), '−8'], [mx('x − 5 + 5'), '−8 + 5'], [mx('x'), '−3', true]]))); }
},

/* 4 */ {
  prompt: mx('3x = −12') + '. Three equal hops from 0 land on the yellow −12. How long is each hop?',
  sub: mx('3x') + ' means 3 × ' + mx('x') + '. A hop to the left is a negative number.',
  why: () => whyBox(lineSVG({ min: -14, max: 2, dots: [{ v: -12, kind: 't', lab: '−12' }], hops: HOPS3, label: 'Number line. Three hops of −4 from 0 land on −12.' }), 30, [
    'Three equal hops from 0 land on −12, so each hop is −12 ÷ 3 = −4.',
    'A negative shared into 3 equal parts stays negative: ' + mx('x = −4') + '. Check: 3 × (−4) = −12.']),
  build(stage, ctl, ctx) {
    const base = { min: -14, max: 2, dots: [{ v: -12, kind: 't', lab: '3 hops land on −12' }], label: 'Number line. Three equal hops from 0 land on −12.' };
    const draw = lineStage(stage, base);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -4) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 4) return 'Check: 3 × 4 = 12, not −12. Three hops of 4 go to the right of 0. Which way do these hops go?';
        if (v === -15) return '−15 is −12 − 3. But ' + mx('3x') + ' means 3 × ' + mx('x') + ', and subtracting does not undo multiplying. Share −12 into 3 equal hops.';
        if (v === -9) return '−9 is −12 + 3. But ' + mx('3x') + ' means 3 × ' + mx('x') + ', and adding does not undo multiplying. Share −12 into 3 equal hops.';
        if (v === -36) return '−36 is −12 × 3, which multiplies again. Check: 3 × (−36) = −108, not −12. What undoes multiplying by 3?';
        if (v === -12) return '−12 is where all three hops land. One hop is one of 3 equal parts of that.';
        return 'Check: 3 × ' + br(v) + ' = ' + neg(3 * v) + ', not −12. Share −12 into 3 equal hops.';
      },
      win: () => mx('x = −4') + '. Dividing both sides by 3 undoes the × 3: −12 ÷ 3 = −4. Check: 3 × (−4) = −12.',
      won() { draw({ dots: [{ v: -12, kind: 't', lab: '−12' }], hops: HOPS3, label: 'Number line. Three hops of −4 from 0 land on −12.' }); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-4]); }
    };
  }
},

/* 5 */ {
  prompt: 'Solve ' + mx('−3x = 12') + '. Both sides have been divided by −3. What is ' + mx('x') + '?',
  sub: mx('−3x') + ' means −3 × ' + mx('x') + '.',
  why: () => whyBox(lineSVG({ min: -12, max: 12, step: 4, dots: [{ v: 12, kind: 't', lab: '−3<tspan class="en-v">x</tspan> = 12' }, { v: -12, kind: 't', lab: '3<tspan class="en-v">x</tspan> = −12' }], hops: HOPS3, label: 'Number line. −3x is at 12, so 3x is at −12: three hops of −4 from 0.' }), 30, [
    mx('−3x') + ' is the opposite of ' + mx('3x') + '. If ' + mx('−3x') + ' is 12, then ' + mx('3x') + ' is −12: three hops of −4, the same picture as the last card.',
    mx('x = 12 ÷ (−3) = −4') + '. Check: −3 × (−4) = 12.']),
  build(stage, ctl, ctx) {
    const rows = [[mx('−3x'), '12'], [mx('−3x') + ' ÷ (−3)', '12 ÷ (−3)']];
    const show = workStage(stage, rows);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -4) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 4) return 'Check: −3 × 4 = −12, not 12. Look at the signs in 12 ÷ (−3): a positive number divided by a negative number.';
        if (v === -36) return '−36 is 12 × (−3), which multiplies by −3 again. Check: −3 × (−36) = 108, not 12. Work out 12 ÷ (−3).';
        if (v === 36) return '36 is 12 × 3. Check: −3 × 36 = −108, not 12. Work out 12 ÷ (−3).';
        if (v === 15) return '15 is 12 + 3. But ' + mx('−3x') + ' means −3 × ' + mx('x') + ', and adding does not undo multiplying. Work out 12 ÷ (−3).';
        if (v === 9) return '9 is 12 − 3. But ' + mx('−3x') + ' means −3 × ' + mx('x') + ', and subtracting does not undo multiplying. Work out 12 ÷ (−3).';
        return 'Check: −3 × ' + br(v) + ' = ' + neg(-3 * v) + ', not 12. Work out 12 ÷ (−3), and watch the sign.';
      },
      win: () => mx('x = −4') + '. A positive divided by a negative is negative: 12 ÷ (−3) = −4. Check: −3 × (−4) = 12.',
      won() { show(rows.concat([[mx('x'), '−4', true]])); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-4]); }
    };
  }
},

/* 6 */ {
  prompt: mx('−x = 6') + '. The opposite of ' + mx('x') + ' is 6. What is ' + mx('x') + '?',
  sub: mx('−x') + ' means −1 × ' + mx('x') + '.',
  why: () => whyBox(lineSVG({ min: -8, max: 8, dots: [{ v: 6, kind: 't', lab: '−<tspan class="en-v">x</tspan> = 6' }, { v: -6, kind: 'x', lab: xLab(-6) }], label: 'Number line. −x is at 6 and x is at −6, the same distance from 0 on opposite sides.' }), 30, [
    mx('x') + ' and ' + mx('−x') + ' are opposites: the same distance from 0, on opposite sides. ' + mx('−x') + ' is at 6, so ' + mx('x') + ' is at −6.',
    'In symbols, divide both sides by −1: ' + mx('x = 6 ÷ (−1) = −6') + '.']),
  build(stage, ctl, ctx) {
    const base = { min: -8, max: 8, rows: 1, label: 'Number line. −x is at 6.' };
    const draw = lineStage(stage, Object.assign({ dots: [{ v: 6, kind: 't', lab: '−<tspan class="en-v">x</tspan> = 6' }] }, base));
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -6) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 6) return 'If ' + mx('x') + ' were 6, then ' + mx('−x') + ' would be −6, not 6. The equation says the opposite of ' + mx('x') + ' is 6.';
        if (v === -1 || v === 1) return 'The 1 is the number multiplying ' + mx('x') + ', not ' + mx('x') + ' itself: −1 × ' + mx('x') + ' = 6.';
        if (v === 5 || v === 7) return 'Nothing is added to ' + mx('x') + ' or taken away from it here. ' + mx('−x') + ' is −1 × ' + mx('x') + '. Which number has 6 as its opposite?';
        return 'Check: −1 × ' + br(v) + ' = ' + neg(-v) + ', not 6. Which number has 6 as its opposite?';
      },
      win: () => mx('x = −6') + '. The opposite of −6 is 6. In symbols, divide both sides by −1: 6 ÷ (−1) = −6.',
      won() {
        draw({ dots: [{ v: 6, kind: 't', lab: '−<tspan class="en-v">x</tspan> = 6' }, { v: -6, kind: 'x', lab: xLab(-6) }], label: 'Number line. −x is at 6 and x is at −6.' });
        ans.mark('good'); ans.lock();
      },
      solve() { ans.set([-6]); }
    };
  }
},

/* 7 */ {
  bridge: true,
  prompt: 'To undo multiplying by a negative number, divide both sides by that same negative number. <b>Dividing by a negative changes the sign.</b>',
  show(stage) { stage.append(h(workLines([[mx('−3x'), '12'], [mx('−3x') + ' ÷ (−3)', '12 ÷ (−3)'], [mx('x'), '−4', true]]))); }
},

/* 8 */ {
  prompt: 'Solve ' + mx('2x − 9 = −1') + '. What do you do to both sides first?',
  sub: 'Choose an operation and type a number.',
  why: () => whyBox(workLines([[mx('2x − 9'), '−1'], [mx('2x − 9 + 9'), '−1 + 9'], [mx('2x'), '8', true]]), 0, [
    mx('2x − 9') + ' was built in two steps: multiply ' + mx('x') + ' by 2, then take away 9. Undo the last step first.',
    'Adding 9 to both sides: −1 + 9 = 8, so ' + mx('2x = 8') + '.']),
  build(stage, ctl, ctx) {
    const st = makeStep(stage, ctl, '2x − 9', '−1', ctx);
    return {
      st,
      check() {
        const o = st.op(), n = st.k();
        if (o === '+' && n === 9) return true;
        if (o === '−') return 'Taking away another ' + n + ' moves further from ' + mx('2x') + '. The left side is ' + mx('2x') + ' with 9 taken away. What puts the 9 back?';
        if (o === '+') return 'Adding is the right move, but adding ' + n + ' leaves ' + (n < 9 ? mx('2x − ' + (9 - n)) : mx('2x + ' + (n - 9))) + ', not ' + mx('2x') + ' on its own. Add back exactly what was taken away.';
        if (o === '÷' && n === 2) return 'Dividing by 2 now would have to divide the 9 as well, and that makes halves. Undo the − 9 first, then divide.';
        return mx('2x − 9') + ' was built in two steps: × 2, then − 9. Undo the last step first. What undoes taking away 9?';
      },
      win: () => mx('2x − 9 + 9 = −1 + 9') + ', so ' + mx('2x = 8') + '. Adding 9 undoes the − 9, and −1 + 9 = 8.',
      won() { st.finish('2x', '8'); st.lock(); },
      solve() { st.set('+', 9); },
      recap: () => mx('2x − 9 = −1') + ': add 9 to both sides, so ' + mx('2x = 8') + '.'
    };
  },
  then: {
    prompt: 'Now ' + mx('2x = 8') + '. Finish it: what is ' + mx('x') + '?',
    why: () => whyBox(workLines([[mx('2x − 9'), '−1'], [mx('2x'), '8'], [mx('x'), '4', true]]), 0, [
      'Dividing both sides by 2 undoes the × 2: 8 ÷ 2 = 4.',
      'Check: 2 × 4 − 9 = 8 − 9 = −1. An equation with negatives in it can still have a positive solution.']),
    build(stage, ctl, ctx, p1) {
      const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
      return {
        check() {
          const v = ans.vals()[0];
          if (v === 4) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === -4) return 'Check: 2 × (−4) = −8, not 8. Both 8 and 2 are positive here, so look at the sign again.';
          if (v === 6) return '6 is 8 − 2. But ' + mx('2x') + ' means 2 × ' + mx('x') + ', and subtracting does not undo multiplying.';
          if (v === 16) return '16 is 8 × 2, which multiplies again. What undoes multiplying by 2?';
          if (v === 8) return '8 is ' + mx('2x') + ', two lots of ' + mx('x') + '. One more step gives ' + mx('x') + ' on its own.';
          return 'Check: 2 × ' + br(v) + ' − 9 = ' + neg(2 * v - 9) + ', not −1. Divide both sides of ' + mx('2x = 8') + ' by 2.';
        },
        win: () => mx('x = 4') + '. Check: 2 × 4 − 9 = 8 − 9 = −1. An equation with negatives in it can still have a positive solution.',
        won() { p1.st.finish('x', '4', true); ans.mark('good'); ans.lock(); },
        solve() { ans.set([4]); }
      };
    }
  }
},

/* 9 */ {
  prompt: 'Solve ' + mx('−3x + 5 = 17') + '. Fill in each line of working.',
  why: () => whyBox(workLines([[mx('−3x + 5'), '17'], [mx('−3x'), '12'], [mx('x'), '−4', true]]), 0, [
    'Undo the + 5 first: 17 − 5 = 12, so ' + mx('−3x = 12') + '.',
    'Then divide both sides by −3. A positive divided by a negative is negative: 12 ÷ (−3) = −4.']),
  build(stage, ctl, ctx) {
    const show = workStage(stage, [[mx('−3x + 5'), '17']]);
    const ans = makeBlanks(ctl, '<span class="en-ln">' + mx('−3x =') + '{}<small>subtract 5 from both sides</small></span>' +
      '<span class="en-ln">' + mx('x =') + '{}<small>divide both sides by −3</small></span>', ctx);
    return {
      check() {
        const v = ans.vals(), a = v[0], b = v[1];
        if (a === 12 && b === -4) return true;
        ans.mark('bad');
        if (isNaN(a) || isNaN(b)) return 'Type a whole number in each box. Use the minus key for a negative.';
        if (a === 22) return 'First box: 22 is 17 + 5. The + 5 is already on the left, so adding 5 again does not undo it. Subtract 5 from both sides.';
        if (a !== 12) return 'First box: taking 5 from the left side leaves ' + mx('−3x') + '. What does taking 5 from 17 leave on the right?';
        if (b === 4) return 'Second box: check −3 × 4 + 5 = −7, not 17. Look at the signs in 12 ÷ (−3).';
        if (b === -36 || b === 36) return 'Second box: that multiplies 12 by 3. To undo × (−3), divide 12 by −3.';
        if (b === 9 || b === 15) return 'Second box: ' + mx('−3x') + ' means −3 × ' + mx('x') + ', so adding or subtracting 3 does not undo it. Divide 12 by −3.';
        return 'Second box: check −3 × ' + br(b) + ' + 5 = ' + neg(-3 * b + 5) + ', not 17. Divide 12 by −3, and watch the sign.';
      },
      win: () => mx('−3x = 12') + ', so ' + mx('x = 12 ÷ (−3) = −4') + '. Check: −3 × (−4) + 5 = 12 + 5 = 17.',
      won() { show([[mx('−3x + 5'), '17'], [mx('−3x'), '12'], [mx('x'), '−4', true]]); ans.mark('good'); ans.lock(); },
      solve() { ans.set([12, -4]); }
    };
  }
},

/* 10 */ {
  prompt: 'Solve ' + mx('4x + 11 = 3') + '.',
  sub: 'Work it out on paper, one line for each step, then type the solution.',
  why: () => whyBox(workLines([[mx('4x + 11'), '3'], [mx('4x'), '−8'], [mx('x'), '−2', true]]), 0, [
    'Undo the + 11 first: 3 − 11 = −8, so ' + mx('4x = −8') + '.',
    'Then divide both sides by 4. A negative divided by a positive is negative: −8 ÷ 4 = −2.']),
  build(stage, ctl, ctx) {
    const show = workStage(stage, [[mx('4x + 11'), '3']]);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      show,
      check() {
        const v = ans.vals()[0];
        if (v === -2) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 2) return 'Check: 4 × 2 + 11 = 19, not 3. Look again at 3 − 11: which side of zero is it?';
        if (v === -8) return '−8 is ' + mx('4x') + ', four lots of ' + mx('x') + '. One more step: undo the × 4.';
        if (v === 8) return 'Check: 4 × 8 + 11 = 43, not 3. 3 − 11 goes below zero, and that gives ' + mx('4x') + ', not ' + mx('x') + '.';
        if (v === -32) return '−32 is −8 × 4, which multiplies again. To undo × 4, divide.';
        return 'Check: 4 × ' + br(v) + ' + 11 = ' + neg(4 * v + 11) + ', not 3. Subtract 11 from both sides first, then divide by 4.';
      },
      win: () => mx('x = −2') + '. Subtract 11 from both sides: ' + mx('4x = −8') + '. Then −8 ÷ 4 = −2.',
      won() { show([[mx('4x + 11'), '3'], [mx('4x'), '−8'], [mx('x'), '−2', true]]); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-2]); },
      recap: () => mx('4x + 11 = 3') + ', so ' + mx('x = −2') + '.'
    };
  },
  then: {
    prompt: 'Check ' + mx('x = −2') + ' by substituting it into ' + mx('4x + 11') + '.',
    sub: 'The negative number goes in brackets.',
    why: () => whyBox(lineSVG({ min: -10, max: 6, dots: [{ v: -8, kind: 't', lab: '4 × (−2) = −8' }, { v: 3, kind: 't', lab: '3' }], hops: [{ a: -8, b: 3, lab: '+ 11' }], label: 'Number line. A hop of 11 to the right from −8 lands on 3.' }), 30, [
      '4 × (−2) is four lots of −2, which is −8. Adding 11 hops right from −8, past zero, to 3.',
      'The left side comes to 3 and the right side is 3, so −2 is the solution.']),
    build(stage, ctl, ctx, p1) {
      const ans = makeBlanks(ctl, mx('4 × (−2) + 11 =') + '{}' + mx('+ 11 =') + '{}', ctx);
      return {
        check() {
          const v = ans.vals(), a = v[0], b = v[1];
          if (a === -8 && b === 3) return true;
          ans.mark('bad');
          if (isNaN(a) || isNaN(b)) return 'Type a whole number in each box. Use the minus key for a negative.';
          if (a === 8) return 'First box: 4 × (−2) is four lots of −2. Which side of zero is that?';
          if (a === 2 || a === -6) return 'First box: 4 × (−2) means four lots of −2. It is not 4 + (−2) or −2 − 4.';
          if (a !== -8) return 'First box: 4 × (−2) is four lots of −2: (−2) + (−2) + (−2) + (−2).';
          if (b === -19) return 'Second box: −19 goes down 11 from −8. Adding 11 goes up.';
          if (b === 19) return 'Second box: 19 is 8 + 11, but the first number is −8. Start at −8 and go up 11.';
          return 'Second box: start at −8 on a number line and go up 11.';
        },
        win: () => '4 × (−2) + 11 = −8 + 11 = 3, and the right side is 3. Both sides match, so ' + mx('x = −2') + ' is the solution.',
        won() { p1.show([[mx('4x + 11'), '3'], ['4 × (−2) + 11', '3'], ['−8 + 11', '3'], ['3', '3', true]]); ans.mark('good'); ans.lock(); },
        solve() { ans.set([-8, 3]); }
      };
    }
  }
},

/* 11 */ {
  prompt: 'Solve ' + mx('5 − 2x = 11') + '.',
  sub: mx('5 − 2x') + ' is 5 with two lots of ' + mx('x') + ' taken away. It is the same as ' + mx('−2x + 5') + '.',
  why: () => whyBox(workLines([[mx('5 − 2x'), '11'], [mx('−2x'), '6'], [mx('x'), '−3', true]]), 0, [
    'Subtract 5 from both sides: 11 − 5 = 6. The minus stays with the ' + mx('2x') + ', so ' + mx('−2x = 6') + '.',
    'Then divide both sides by −2: 6 ÷ (−2) = −3.']),
  build(stage, ctl, ctx) {
    const show = workStage(stage, [[mx('5 − 2x'), '11']]);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      show,
      check() {
        const v = ans.vals()[0];
        if (v === -3) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 3) return 'Check: 5 − 2 × 3 = −1, not 11. Once the 5 is gone, the left side is ' + mx('−2x') + ', not ' + mx('2x') + '. Watch the sign when you divide.';
        if (v === -8) return '−8 comes from 11 + 5 = 16. The 5 on the left is positive, so subtract 5 from both sides to undo it.';
        if (v === 8) return 'Check: 5 − 2 × 8 = −11, not 11. Subtract 5 from both sides, and keep the minus with the ' + mx('2x') + '.';
        if (v === 6) return '6 is 11 − 5, and that is ' + mx('−2x') + ', not ' + mx('x') + '. One more step: divide both sides by −2.';
        return 'Check: 5 − 2 × ' + br(v) + ' = ' + neg(5 - 2 * v) + ', not 11. Subtract 5 from both sides, then divide by −2.';
      },
      win: () => mx('x = −3') + '. Subtract 5 from both sides: ' + mx('−2x = 6') + '. Then 6 ÷ (−2) = −3.',
      won() { show([[mx('5 − 2x'), '11'], [mx('−2x'), '6'], [mx('x'), '−3', true]]); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-3]); },
      recap: () => mx('5 − 2x = 11') + ', so ' + mx('x = −3') + '.'
    };
  },
  then: {
    prompt: 'Check ' + mx('x = −3') + ' by substituting it into ' + mx('5 − 2x') + '.',
    why: () => whyBox(lineSVG({ min: -4, max: 12, dots: [{ v: 5, kind: 't', lab: '5' }, { v: 11, kind: 't', lab: '11' }], hops: [{ a: 5, b: 11, lab: '− (−6)' }], label: 'Number line. Taking away −6 from 5 hops 6 to the right and lands on 11.' }), 30, [
      '2 × (−3) = −6. Taking away −6 is the same as adding 6, so the hop from 5 goes right.',
      '5 − (−6) = 5 + 6 = 11, which matches the right side. So −3 is the solution.']),
    build(stage, ctl, ctx, p1) {
      const ans = makeBlanks(ctl, mx('5 − 2 × (−3) = 5 +') + '{}' + mx('=') + '{}', ctx);
      return {
        check() {
          const v = ans.vals(), a = v[0], b = v[1];
          if (a === 6 && b === 11) return true;
          ans.mark('bad');
          if (isNaN(a) || isNaN(b)) return 'Type a whole number in each box. Use the minus key for a negative.';
          if (a === -6) return 'First box: 2 × (−3) is −6, and taking away a negative is the same as adding its opposite. The plus is already written, so type the number that is added.';
          if (a !== 6) return 'First box: work out 2 × (−3) first. Taking that away from 5 is the same as adding its opposite.';
          if (b === -1) return 'Second box: −1 is 5 − 6. The line says 5 + 6.';
          return 'Second box: add your first box to 5.';
        },
        win: () => '5 − 2 × (−3) = 5 + 6 = 11, and the right side is 11. Both sides match, so ' + mx('x = −3') + ' is the solution.',
        won() { p1.show([[mx('5 − 2x'), '11'], ['5 − 2 × (−3)', '11'], ['5 + 6', '11'], ['11', '11', true]]); ans.mark('good'); ans.lock(); },
        solve() { ans.set([6, 11]); }
      };
    }
  }
},

/* 12 */ {
  bridge: true,
  prompt: 'Putting the solution back into the equation is <b>substitution</b>. Write a negative solution <b>in brackets</b>, so its sign stays with it.',
  show(stage) { stage.append(h(workLines([[mx('5 − 2x'), '11'], ['5 − 2 × (−3)', '11'], ['5 + 6', '11', true]]))); }
},

/* 13 */ {
  prompt: 'Three students solved ' + mx('−2x + 7 = 15') + '. Whose working is right?',
  why: () => whyBox(workLines([[mx('−2x + 7'), '15'], ['−2 × (−4) + 7', '15'], ['8 + 7', '15', true]]), 0, [
    'Substituting sorts them out. Ava: −2 × (−4) + 7 = 8 + 7 = 15, which matches.',
    'Ben: −2 × 4 + 7 = −1. Cy: −2 × (−11) + 7 = 29. Neither gives 15.']),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="note">' + mx('−2x + 7 = 15') + '</div>'));
    const ch = makeChoices(ctl, [
      '<b>Ben:</b> ' + mx('−2x = 8') + ', so ' + mx('x = 4'),
      '<b>Ava:</b> ' + mx('−2x = 8') + ', so ' + mx('x = −4'),
      '<b>Cy:</b> ' + mx('−2x = 22') + ', so ' + mx('x = −11')
    ], ctx);
    const why = [
      'Substitute Ben’s answer: −2 × 4 + 7 = −1, not 15. Ben’s first line is fine. Look at the sign of 8 ÷ (−2).',
      '',
      'Substitute Cy’s answer: −2 × (−11) + 7 = 29, not 15. Cy added 7 to both sides, but + 7 is undone by subtracting 7.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ava is right: 15 − 7 = 8, then 8 ÷ (−2) = −4. Ben lost the negative sign when dividing. Cy added 7 again instead of undoing it.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'Zara’s bank balance is −$20: she owes the bank $20. She deposits $15 each week. After how many weeks is her balance $25?',
  sub: 'After ' + mx('w') + ' weeks: ' + mx('−20 + 15w = 25') + '.',
  why: () => whyBox(lineSVG({ min: -20, max: 25, step: 5, dots: [{ v: -20, kind: 't', lab: 'start −$20' }, { v: 25, kind: 't', lab: '$25' }], hops: BANK, label: 'Number line. Three hops of 15 from −20 land on 25.' }), 30, [
    'From −20 up to 25 is a rise of 45: add 20 to both sides to get ' + mx('15w = 45') + '.',
    'Each deposit is a hop of 15, and 45 ÷ 15 = 3 hops. So ' + mx('w = 3') + '.']),
  build(stage, ctl, ctx) {
    const base = { min: -20, max: 25, step: 5, dots: [{ v: -20, kind: 't', lab: 'start −$20' }, { v: 25, kind: 't', lab: '$25' }], label: 'Number line of the balance in dollars, from −20 to 25. It starts at −20 and has to reach 25.' };
    const draw = lineStage(stage, base);
    const ans = makeBlanks(ctl, mx('w =') + '{}<span>weeks</span>', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === 3) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 45) return '$45 is how far the balance has to rise, from −$20 up to $25. Each week adds $15 of that.';
        if (v === 5) return '5 is 25 − 20. But the balance starts at −20, below zero. To undo the −20, add 20 to both sides.';
        if (v < 0) return 'Check: −20 + 15 × ' + br(v) + ' = ' + neg(-20 + 15 * v) + ', not 25. The deposits make the balance go up, so the number of weeks is positive.';
        return 'Check: −20 + 15 × ' + v + ' = ' + neg(-20 + 15 * v) + ', not 25. Add 20 to both sides first, then divide by 15.';
      },
      win: () => mx('w = 3') + '. Add 20 to both sides: ' + mx('15w = 45') + '. Then 45 ÷ 15 = 3 weeks. Check: −20 + 15 × 3 = 25.',
      won() { draw({ hops: BANK, label: 'Number line. Three hops of 15 from −20 land on 25.' }); ans.mark('good'); ans.lock(); },
      solve() { ans.set([3]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students solve ' + mx('−5x = 20') + ' in different ways. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(workLines([[mx('−5x'), '20'], [mx('−5x') + ' ÷ (−5)', '20 ÷ (−5)'], [mx('x'), '−4', true]]), 0, [
    'The number multiplying ' + mx('x') + ' is −5, sign included. Dividing both sides by −5 gives 20 ÷ (−5) = −4.',
    'Check: −5 × (−4) = 20. Jai’s 4 fails the check: −5 × 4 = −20.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Jai', say: '“20 ÷ 5 = 4, so ' + mx('x = 4') + '. The minus sign drops off when you divide.”', agree: false, hint: 'Jai: substitute ' + mx('x = 4') + ' into ' + mx('−5x = 20') + '. Is it true?', why: 'Check: −5 × 4 = −20, not 20. The number multiplying ' + mx('x') + ' is −5, so divide by −5, and the sign changes.' },
      { who: 'Mia', say: '“Divide both sides by −5: 20 ÷ (−5) = −4, so ' + mx('x = −4') + '.”', agree: true, hint: 'Mia: what undoes multiplying by −5?', why: 'Dividing by −5 undoes multiplying by −5. Check: −5 × (−4) = 20.' },
      { who: 'Tom', say: '“Change the sign of both sides: ' + mx('5x = −20') + '. Then divide by 5, so ' + mx('x = −4') + '.”', agree: true, hint: 'Tom: do both sides stay equal in each line? Substitute ' + mx('x = −4') + ' to check.', why: 'Changing the sign of both sides multiplies both by −1, so they stay equal. Then −20 ÷ 5 = −4.' }
    ];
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
    const explain = (i, cls) => { rows[i].row.classList.add(cls); if (!$('.why', rows[i].row)) rows[i].row.append(h('<p class="why">' + claims[i].why + '</p>')); };
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        return (wrong.length === 1 ? '1 choice needs another look. ' : wrong.length + ' choices need another look. ') + wrong.map(i => claims[i].hint).join(' ');
      },
      win: () => 'Mia and Tom are right: −5 × (−4) = 20. Jai lost the negative sign. Divide by the whole number in front of ' + mx('x') + ', sign included.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good'); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Hop back'], [3, 'Negative times'], [7, 'Two steps'], [12, 'Use it'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Negatives follow the same rules.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const t = (cls, s) => '<span class="tile ' + cls + ' still">' + s + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + t('op', '+') + t('op', '−') + '</span><span>Undo what was done, on both sides. The solution can be negative: ' + mx('x + 7 = 3') + ' gives ' + mx('x = −4') + '.</span></li>' +
    '<li><span class="art">' + t('op', '÷') + t('num', '−3') + '</span><span>Divide by the number in front of the letter, sign included. Dividing by a negative changes the sign: ' + mx('−3x = 12') + ' gives ' + mx('x = −4') + ', not 4.</span></li>' +
    '<li><span class="art">' + t('op', '±') + t('op', '÷') + '</span><span>With two steps, undo the adding or subtracting first, then the multiplying: ' + mx('4x + 11 = 3') + ', ' + mx('4x = −8') + ', ' + mx('x = −2') + '.</span></li>' +
    '<li><span class="art">' + t('num', '(−2)') + '</span><span>Check by substituting, with a negative in brackets: 4 × (−2) + 11 = −8 + 11 = 3.</span></li></ul>'));
}
